import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';
import { cacheGet, cacheSet, cacheDel } from '@/lib/cache';

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const feed = searchParams.get('feed') || 'forYou';
  const saved = searchParams.get('saved') === 'true';

  const user = await getCurrentUser();

  // If saved posts requested
  if (saved) {
    if (!user) return NextResponse.json({ posts: [] });
    const bookmarks = await prisma.bookmark.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: 'desc' },
      include: {
        post: {
          include: {
            author: { select: { id: true, username: true, displayName: true, avatar: true } },
            _count: { select: { likes: true, replies: true, reposts: true } },
          },
        },
      },
    });
    return NextResponse.json({ posts: bookmarks.map(b => b.post) }, {
      headers: { 'Cache-Control': 'no-store, no-cache, must-revalidate' }
    });
  }

  // If anonymous public "forYou" feed, check Memcached
  const isPublicAnonymous = !user && feed === 'forYou';
  if (isPublicAnonymous) {
    const cached = await cacheGet<any[]>('public_feed');
    if (cached) {
      return NextResponse.json({ posts: cached }, {
        headers: {
          'Cache-Control': 'public, max-age=15, s-maxage=15',
          'X-Cache-Source': 'Memcached',
        }
      });
    }
  }

  let whereClause: any = { parentPostId: null };

  if (feed === 'following' && user) {
    const following = await prisma.follow.findMany({
      where: { followerId: user.id },
      select: { followingId: true },
    });
    const followingIds = following.map(f => f.followingId);
    whereClause.authorId = { in: [...followingIds, user.id] };
  }

  const posts = await prisma.post.findMany({
    where: whereClause,
    orderBy: { createdAt: 'desc' },
    take: 30,
    include: {
      author: {
        select: { id: true, username: true, displayName: true, avatar: true },
      },
      _count: {
        select: { likes: true, replies: true, reposts: true },
      },
      ...(user ? {
        likes: { where: { userId: user.id }, select: { id: true } },
        reposts: { where: { userId: user.id }, select: { id: true } },
      } : {}),
    },
  });

  const formatted = posts.map(p => ({
    ...p,
    isLiked: user ? (p as any).likes?.length > 0 : false,
    isReposted: user ? (p as any).reposts?.length > 0 : false,
  }));

  if (isPublicAnonymous) {
    await cacheSet('public_feed', formatted, 15);
  }

  const cacheHeaders = user
    ? { 'Cache-Control': 'no-store, no-cache, must-revalidate' }
    : { 'Cache-Control': 'public, max-age=15, s-maxage=15' };

  return NextResponse.json({ posts: formatted }, { headers: cacheHeaders });
}

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const { content, mediaUrl } = await req.json();
    if (!content?.trim() && !mediaUrl) {
      return NextResponse.json({ error: 'Content is required' }, { status: 400 });
    }

    const post = await prisma.post.create({
      data: {
        content: content?.trim() || '',
        mediaUrl: mediaUrl || null,
        authorId: user.id,
      },
      include: {
        author: { select: { id: true, username: true, displayName: true, avatar: true } },
      },
    });

    // Invalidate public feed cache
    await cacheDel('public_feed');

    return NextResponse.json({ post });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Error creating post' }, { status: 500 });
  }
}

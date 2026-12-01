import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';
import { cacheGet, cacheSet, cacheDel } from '@/lib/cache';
import { assertSameOrigin, getClientIp, rateLimit, rateLimitResponse, safeErrorMessage } from '@/lib/security';
import { sanitizePostContent } from '@/lib/validate';
import { getBlockedUserIds } from '@/lib/visibility';

const DEFAULT_LIMIT = 20;
const MAX_LIMIT = 50;

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const feed = searchParams.get('feed') || 'forYou';
  const saved = searchParams.get('saved') === 'true';
  const cursor = searchParams.get('cursor') || undefined;
  const limit = Math.min(MAX_LIMIT, Math.max(1, Number(searchParams.get('limit') || DEFAULT_LIMIT)));

  const user = await getCurrentUser();
  const blockedIds = await getBlockedUserIds(user?.id);

  if (saved) {
    if (!user) return NextResponse.json({ posts: [], nextCursor: null }, { headers: { 'Cache-Control': 'no-store' } });
    const bookmarks = await prisma.bookmark.findMany({
      where: { userId: user.id, post: { author: { isSuspended: false, ...(blockedIds.length ? { id: { notIn: blockedIds } } : {}) } } },
      orderBy: { createdAt: 'desc' },
      take: limit + 1,
      ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
      include: {
        post: {
          include: {
            author: { select: { id: true, username: true, displayName: true, avatar: true } },
            quotePost: { include: { author: { select: { id: true, username: true, displayName: true, avatar: true, isSuspended: true } } } },
            _count: { select: { likes: true, replies: true, reposts: true } },
            likes: { where: { userId: user.id }, select: { id: true } },
            reposts: { where: { userId: user.id }, select: { id: true } },
            bookmarks: { where: { userId: user.id }, select: { id: true } },
          },
        },
      },
    });
    const hasMore = bookmarks.length > limit;
    const slice = hasMore ? bookmarks.slice(0, limit) : bookmarks;
    const posts = slice.map((b) => formatPost(b.post, user.id, blockedIds)).filter(Boolean);
    return NextResponse.json({ posts, nextCursor: hasMore ? slice[slice.length - 1].id : null }, {
      headers: { 'Cache-Control': 'no-store, no-cache, must-revalidate' },
    });
  }

  const isPublicAnonymous = !user && feed === 'forYou' && !cursor;
  if (isPublicAnonymous) {
    const cached = await cacheGet<any>('public_feed_v2');
    if (cached) {
      return NextResponse.json(cached, {
        headers: { 'Cache-Control': 'public, max-age=15, s-maxage=15', 'X-Cache-Source': 'Memcached' },
      });
    }
  }

  const whereClause: any = { parentPostId: null, author: { isSuspended: false, ...(blockedIds.length ? { id: { notIn: blockedIds } } : {}) } };
  if (feed === 'following') {
    if (!user) return NextResponse.json({ posts: [], nextCursor: null }, { headers: { 'Cache-Control': 'no-store' } });
    const following = await prisma.follow.findMany({
      where: { followerId: user.id },
      select: { followingId: true },
    });
    const followingIds = following.map((f) => f.followingId);
    whereClause.authorId = { in: [...followingIds, user.id] };
  }

  const posts = await prisma.post.findMany({
    where: whereClause,
    orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
    take: limit + 1,
    ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
    include: {
      author: { select: { id: true, username: true, displayName: true, avatar: true } },
      quotePost: {
        include: {
          author: { select: { id: true, username: true, displayName: true, avatar: true, isSuspended: true } },
        },
      },
      _count: { select: { likes: true, replies: true, reposts: true } },
      ...(user ? {
        likes: { where: { userId: user.id }, select: { id: true } },
        reposts: { where: { userId: user.id }, select: { id: true } },
        bookmarks: { where: { userId: user.id }, select: { id: true } },
      } : {}),
    },
  });

  const hasMore = posts.length > limit;
  const slice = hasMore ? posts.slice(0, limit) : posts;
  const formatted = slice.map((p) => formatPost(p, user?.id, blockedIds));
  const payload = { posts: formatted, nextCursor: hasMore ? slice[slice.length - 1].id : null };

  if (isPublicAnonymous) {
    await cacheSet('public_feed_v2', payload, 15);
  }

  const cacheHeaders = user
    ? { 'Cache-Control': 'no-store, no-cache, must-revalidate' }
    : { 'Cache-Control': 'public, max-age=15, s-maxage=15' };

  return NextResponse.json(payload, { headers: cacheHeaders });
}

export async function POST(req: NextRequest) {
  const originErr = assertSameOrigin(req);
  if (originErr) return originErr;

  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const rl = rateLimit(`post-create:${user.id}:${getClientIp(req)}`, 30, 10 * 60_000);
  if (!rl.ok) return rateLimitResponse(rl.resetAt);

  try {
    const body = await req.json().catch(() => null);
    const content = sanitizePostContent(body?.content);
    const mediaUrl = typeof body?.mediaUrl === 'string' && body.mediaUrl.startsWith('/api/uploads/') ? body.mediaUrl : null;
    const quotePostId = typeof body?.quotePostId === 'string' ? body.quotePostId : null;
    if (!content && !mediaUrl && !quotePostId) {
      return NextResponse.json({ error: 'Content, image, or quoted post is required' }, { status: 400 });
    }
    if (quotePostId) {
      const quoted = await prisma.post.findUnique({ where: { id: quotePostId }, select: { id: true, parentPostId: true } });
      if (!quoted || quoted.parentPostId) return NextResponse.json({ error: 'Invalid quoted post' }, { status: 400 });
    }

    const post = await prisma.post.create({
      data: { content, mediaUrl, authorId: user.id, quotePostId: quotePostId || undefined },
      include: {
        author: { select: { id: true, username: true, displayName: true, avatar: true } },
        quotePost: { include: { author: { select: { id: true, username: true, displayName: true, avatar: true } } } },
        _count: { select: { likes: true, replies: true, reposts: true } },
      },
    });

    await cacheDel('public_feed_v2');
    await cacheDel('public_feed'); // legacy key

    // Notify @mentions (dedup, excludes self/reply-parent author overlap handled by type)
    const mentioned = Array.from(
      new Set((content.match(/@[a-zA-Z0-9_]{3,30}/g) || []).map(m => m.slice(1).toLowerCase()))
    ).filter(u => u !== user.username);
    if (mentioned.length) {
      const users = await prisma.user.findMany({
        where: { username: { in: mentioned }, isSuspended: false },
        select: { id: true },
      });
      if (users.length) {
        await prisma.notification.createMany({
          data: users.map(u => ({ userId: u.id, actorId: user.id, type: 'MENTION', postId: post.id })),
        }).catch(() => {});
      }
    }

    return NextResponse.json({ post: formatPost(post, user.id, []) }, { headers: { 'Cache-Control': 'no-store' } });
  } catch (err: unknown) {
    return NextResponse.json({ error: safeErrorMessage(err, 'Error creating post') }, { status: 500 });
  }
}

function formatPost(p: any, currentUserId?: string, blockedIds: string[] = []) {
  if (!p) return null;
  const quotePost = p.quotePost && !p.quotePost.author?.isSuspended && !blockedIds.includes(p.quotePost.authorId)
    ? { ...p.quotePost, author: p.quotePost.author ? { id: p.quotePost.author.id, username: p.quotePost.author.username, displayName: p.quotePost.author.displayName, avatar: p.quotePost.author.avatar } : p.quotePost.author }
    : null;
  return {
    ...p,
    quotePost,
    isLiked: currentUserId ? (p.likes?.length ?? 0) > 0 : false,
    isReposted: currentUserId ? (p.reposts?.length ?? 0) > 0 : false,
    isBookmarked: currentUserId ? (p.bookmarks?.length ?? 0) > 0 : false,
  };
}

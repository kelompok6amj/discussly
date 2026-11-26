import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';
import { safeErrorMessage } from '@/lib/security';
import { getBlockedUserIds } from '@/lib/visibility';

export async function GET(req: NextRequest, { params }: { params: Promise<{ username: string }> }) {
  try {
    const { username } = await params;
    const { searchParams } = new URL(req.url);
    const tab = (searchParams.get('tab') || 'posts').toLowerCase();
    const cursor = searchParams.get('cursor') || undefined;
    const limit = Math.min(30, Math.max(1, Number(searchParams.get('limit') || 20)));
    const currentUser = await getCurrentUser();
    const uname = username.toLowerCase();

    const user = await prisma.user.findUnique({
      where: { username: uname },
      select: {
        id: true, username: true, displayName: true, bio: true, avatar: true, banner: true, website: true, createdAt: true, isSuspended: true,
        _count: { select: { followers: true, following: true, posts: true } },
      },
    });

    if (!user || user.isSuspended) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }

    let isFollowing = false;
    let isBlocked = false;
    const blockedIds = await getBlockedUserIds(currentUser?.id);
    if (currentUser && currentUser.id !== user.id) {
      const [f, b] = await Promise.all([
        prisma.follow.findUnique({ where: { followerId_followingId: { followerId: currentUser.id, followingId: user.id } }, select: { id: true } }),
        prisma.block.findFirst({ where: { OR: [{ blockerId: currentUser.id, blockedId: user.id }, { blockerId: user.id, blockedId: currentUser.id }] }, select: { id: true, blockerId: true } }),
      ]);
      isFollowing = !!f;
      isBlocked = !!b;
    }
    if (isBlocked) return NextResponse.json({ error: 'User not found' }, { status: 404 });

    const where: any = { authorId: user.id, author: { isSuspended: false } };
    if (tab === 'replies') where.parentPostId = { not: null };
    else if (tab === 'media') { where.parentPostId = null; where.mediaUrl = { not: null }; }
    else if (tab === 'likes') {
      // handled separately
    } else { where.parentPostId = null; }

    let posts: any[] = [];
    let nextCursor: string | null = null;
    if (tab === 'likes') {
      const likes = await prisma.like.findMany({
        where: { userId: user.id, post: { author: { isSuspended: false, ...(blockedIds.length ? { id: { notIn: blockedIds } } : {}) } } },
        orderBy: { createdAt: 'desc' },
        take: limit + 1,
        ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
        include: {
          post: {
            include: {
              author: { select: { id: true, username: true, displayName: true, avatar: true, isSuspended: true } },
              quotePost: { include: { author: { select: { id: true, username: true, displayName: true, avatar: true, isSuspended: true } } } },
              _count: { select: { likes: true, replies: true, reposts: true } },
              ...(currentUser ? { likes: { where: { userId: currentUser.id }, select: { id: true } }, reposts: { where: { userId: currentUser.id }, select: { id: true } }, bookmarks: { where: { userId: currentUser.id }, select: { id: true } } } : {}),
            },
          },
        },
      });
      const hasMore = likes.length > limit;
      const slice = hasMore ? likes.slice(0, limit) : likes;
      posts = slice.map(l => formatPost(l.post, currentUser?.id, blockedIds));
      nextCursor = hasMore ? slice[slice.length - 1].id : null;
    } else if (tab === 'reposts') {
      const reposts = await prisma.repost.findMany({
        where: { userId: user.id, post: { author: { isSuspended: false, ...(blockedIds.length ? { id: { notIn: blockedIds } } : {}) } } },
        orderBy: { createdAt: 'desc' },
        take: limit + 1,
        ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
        include: {
          post: {
            include: {
              author: { select: { id: true, username: true, displayName: true, avatar: true, isSuspended: true } },
              quotePost: { include: { author: { select: { id: true, username: true, displayName: true, avatar: true, isSuspended: true } } } },
              _count: { select: { likes: true, replies: true, reposts: true } },
              ...(currentUser ? { likes: { where: { userId: currentUser.id }, select: { id: true } }, reposts: { where: { userId: currentUser.id }, select: { id: true } }, bookmarks: { where: { userId: currentUser.id }, select: { id: true } } } : {}),
            },
          },
        },
      });
      const hasMore = reposts.length > limit;
      const slice = hasMore ? reposts.slice(0, limit) : reposts;
      posts = slice.map(r => formatPost(r.post, currentUser?.id, blockedIds));
      nextCursor = hasMore ? slice[slice.length - 1].id : null;
    } else {
      const rows = await prisma.post.findMany({
        where,
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
        take: limit + 1,
        ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
        include: {
          author: { select: { id: true, username: true, displayName: true, avatar: true, isSuspended: true } },
          quotePost: { include: { author: { select: { id: true, username: true, displayName: true, avatar: true, isSuspended: true } } } },
          _count: { select: { likes: true, replies: true, reposts: true } },
          ...(currentUser ? { likes: { where: { userId: currentUser.id }, select: { id: true } }, reposts: { where: { userId: currentUser.id }, select: { id: true } }, bookmarks: { where: { userId: currentUser.id }, select: { id: true } } } : {}),
        },
      });
      const hasMore = rows.length > limit;
      const slice = hasMore ? rows.slice(0, limit) : rows;
      posts = slice.map(p => formatPost(p, currentUser?.id, blockedIds));
      nextCursor = hasMore ? slice[slice.length - 1].id : null;
    }

    const { isSuspended: _s, ...safeUser } = user;
    const cacheHeader = currentUser ? { 'Cache-Control': 'no-store, no-cache, must-revalidate' } : { 'Cache-Control': 'public, max-age=30, s-maxage=30' };
    return NextResponse.json({ user: { ...safeUser, posts }, isFollowing, isBlocked, nextCursor }, { headers: cacheHeader });
  } catch (err: unknown) {
    return NextResponse.json({ error: safeErrorMessage(err) }, { status: 500 });
  }
}

function formatPost(p: any, currentUserId?: string, blockedIds: string[] = []) {
  if (!p) return null;
  const quotePost = p.quotePost && !p.quotePost.author?.isSuspended && !blockedIds.includes(p.quotePost.authorId)
    ? { ...p.quotePost, author: p.quotePost.author ? { id: p.quotePost.author.id, username: p.quotePost.author.username, displayName: p.quotePost.author.displayName, avatar: p.quotePost.author.avatar } : p.quotePost.author }
    : null;
  return { ...p, quotePost, isLiked: currentUserId ? (p.likes?.length ?? 0) > 0 : false, isReposted: currentUserId ? (p.reposts?.length ?? 0) > 0 : false, isBookmarked: currentUserId ? (p.bookmarks?.length ?? 0) > 0 : false };
}
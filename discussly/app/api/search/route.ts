import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';
import { getClientIp, rateLimit, rateLimitResponse, safeErrorMessage } from '@/lib/security';
import { getBlockedUserIds } from '@/lib/visibility';

export async function GET(req: NextRequest) {
  const ip = getClientIp(req);
  const rl = rateLimit(`search:${ip}`, 60, 60_000);
  if (!rl.ok) return rateLimitResponse(rl.resetAt);

  try {
    const { searchParams } = new URL(req.url);
    const q = (searchParams.get('q') || '').trim().slice(0, 100);
    const type = (searchParams.get('type') || 'all').toLowerCase();
    const cursor = searchParams.get('cursor') || undefined;
    const limit = Math.min(30, Math.max(1, Number(searchParams.get('limit') || 20)));
    const currentUser = await getCurrentUser();
    const blockedIds = await getBlockedUserIds(currentUser?.id);
    const blockedAuthorFilter = blockedIds.length ? { id: { notIn: blockedIds } } : {};

    if (!q) {
      // trending / suggestions when empty query
      const [trending, recentUsers] = await Promise.all([
        prisma.post.findMany({
          where: { parentPostId: null, author: { isSuspended: false, ...blockedAuthorFilter } },
          orderBy: [{ createdAt: 'desc' }, { likes: { _count: 'desc' } }, { replies: { _count: 'desc' } }],
          take: 10,
          include: {
            author: { select: { id: true, username: true, displayName: true, avatar: true, isSuspended: true } },
            quotePost: { include: { author: { select: { id: true, username: true, displayName: true, avatar: true, isSuspended: true } } } },
            _count: { select: { likes: true, replies: true, reposts: true } },
            ...(currentUser ? { likes: { where: { userId: currentUser.id }, select: { id: true } }, reposts: { where: { userId: currentUser.id }, select: { id: true } }, bookmarks: { where: { userId: currentUser.id }, select: { id: true } } } : {}),
          },
        }),
        prisma.user.findMany({ where: { isSuspended: false, ...blockedAuthorFilter }, orderBy: { createdAt: 'desc' }, take: 5, select: { id: true, username: true, displayName: true, avatar: true, bio: true } }),
      ]);
      const hashtags = extractHashtags(trending.map(p => p.content).join(' ')).slice(0, 10);
      return NextResponse.json({
        users: recentUsers, posts: trending.map(p => formatPost(p, currentUser?.id, blockedIds)), hashtags, nextCursor: null, mode: 'discover'
      }, { headers: { 'Cache-Control': 'no-store' } });
    }

    const isHashtag = q.startsWith('#');
    const tag = isHashtag ? q.toLowerCase() : `#${q.toLowerCase()}`;
    const wantsUsers = type === 'all' || type === 'users' || type === 'people';
    const wantsPosts = type === 'all' || type === 'posts';
    const wantsHashtags = type === 'all' || type === 'hashtags' || isHashtag;

    const [users, posts] = await Promise.all([
      wantsUsers && !isHashtag ? prisma.user.findMany({
        where: { OR: [{ username: { contains: q, mode: 'insensitive' } }, { displayName: { contains: q, mode: 'insensitive' } }], isSuspended: false, ...blockedAuthorFilter },
        take: type === 'all' ? 8 : limit + 1,
        ...(cursor && type === 'users' ? { cursor: { id: cursor }, skip: 1 } : {}),
        select: { id: true, username: true, displayName: true, avatar: true, bio: true },
      }) : Promise.resolve([]),
      (wantsPosts || wantsHashtags) ? prisma.post.findMany({
        where: {
          author: { isSuspended: false, ...blockedAuthorFilter },
          ...(isHashtag || type === 'hashtags' ? { content: { contains: tag, mode: 'insensitive' } } : { content: { contains: q, mode: 'insensitive' } }),
        },
        take: (type === 'posts' || type === 'hashtags') ? limit + 1 : 20,
        ...(cursor && (type === 'posts' || type === 'hashtags') ? { cursor: { id: cursor }, skip: 1 } : {}),
        orderBy: { createdAt: 'desc' },
        include: {
          author: { select: { id: true, username: true, displayName: true, avatar: true, isSuspended: true } },
          quotePost: { include: { author: { select: { id: true, username: true, displayName: true, avatar: true, isSuspended: true } } } },
          _count: { select: { likes: true, replies: true, reposts: true } },
          ...(currentUser ? { likes: { where: { userId: currentUser.id }, select: { id: true } }, reposts: { where: { userId: currentUser.id }, select: { id: true } }, bookmarks: { where: { userId: currentUser.id }, select: { id: true } } } : {}),
        },
      }) : Promise.resolve([]),
    ]);

    const postSlice = (type === 'posts' || type === 'hashtags') && posts.length > limit ? posts.slice(0, limit) : posts;
    const userSlice = type === 'users' && users.length > limit ? users.slice(0, limit) : users;
    const nextCursor = (type === 'posts' || type === 'hashtags') ? (posts.length > limit ? postSlice[postSlice.length - 1]?.id : null)
      : type === 'users' ? (users.length > limit ? userSlice[userSlice.length - 1]?.id : null) : null;

    const hashtags = extractHashtags(postSlice.map((p: any) => p.content).join(' ')).filter(h => h.toLowerCase().includes(q.replace('#','').toLowerCase())).slice(0, 10);

    return NextResponse.json({
      users: userSlice,
      posts: postSlice.map((p: any) => formatPost(p, currentUser?.id, blockedIds)),
      hashtags,
      nextCursor,
      mode: 'search',
    }, { headers: { 'Cache-Control': 'no-store' } });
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

function extractHashtags(text: string): string[] {
  const matches = text.match(/#[\p{L}\p{N}_]{2,40}/gu) || [];
  const counts = new Map<string, number>();
  for (const m of matches) counts.set(m.toLowerCase(), (counts.get(m.toLowerCase()) || 0) + 1);
  return Array.from(counts.entries()).sort((a,b) => b[1]-a[1]).map(([t]) => t);
}
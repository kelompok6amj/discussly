import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';
import { safeErrorMessage } from '@/lib/security';

// Public sidebar metadata: trending hashtags, suggested VIPs, live stats.
// Rate-limited by upstream; no auth required; only safe, public aggregates.

export async function GET() {
  try {
    const currentUser = await getCurrentUser();

    const [recentPosts, topUsers, totalUsers, totalPosts, followingIds] = await Promise.all([
      prisma.post.findMany({
        where: { parentPostId: null, author: { isSuspended: false } },
        orderBy: [{ createdAt: 'desc' }],
        take: 50,
        select: { content: true },
      }),
      prisma.user.findMany({
        where: { isSuspended: false },
        orderBy: { createdAt: 'desc' },
        take: 40,
        select: { id: true, username: true, displayName: true, avatar: true },
      }),
      prisma.user.count(),
      prisma.post.count(),
      currentUser
        ? prisma.follow.findMany({ where: { followerId: currentUser.id }, select: { followingId: true } }).then(rows => rows.map(r => r.followingId))
        : Promise.resolve([] as string[]),
    ]);

    // Trending hashtags (same extraction as search route)
    const matches = recentPosts.map(p => p.content).join(' ').match(/#[\p{L}\p{N}_]{2,40}/gu) || [];
    const counts = new Map<string, number>();
    for (const m of matches) counts.set(m.toLowerCase(), (counts.get(m.toLowerCase()) || 0) + 1);
    const trending = Array.from(counts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([tag, count]) => ({ tag, count }));

    // Suggested: VIP-ish accounts (high follower count) not followed by current user
    const vipCandidates = await prisma.user.findMany({
      where: {
        isSuspended: false,
        id: { notIn: followingIds.length ? followingIds : ['00000000-0000-0000-0000-000000000000'] },
        ...(currentUser ? { id: { not: currentUser.id, notIn: followingIds } } : {}),
      },
      orderBy: { createdAt: 'desc' },
      take: 60,
      select: { id: true, username: true, displayName: true, avatar: true, _count: { select: { followers: true } } },
    });
    const suggested = vipCandidates
      .sort((a, b) => b._count.followers - a._count.followers)
      .slice(0, 3)
      .map(u => ({ id: u.id, username: u.username, displayName: u.displayName, avatar: u.avatar, followers: u._count.followers }));

    return NextResponse.json(
      { trending, suggested, stats: { totalUsers, totalPosts } },
      { headers: { 'Cache-Control': 'no-store' } }
    );
  } catch (err: unknown) {
    return NextResponse.json({ error: safeErrorMessage(err) }, { status: 500, headers: { 'Cache-Control': 'no-store' } });
  }
}

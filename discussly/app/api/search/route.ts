import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { getClientIp, rateLimit, rateLimitResponse, safeErrorMessage } from '@/lib/security';

export async function GET(req: NextRequest) {
  const ip = getClientIp(req);
  const rl = rateLimit(`search:${ip}`, 60, 60_000);
  if (!rl.ok) return rateLimitResponse(rl.resetAt);

  try {
    const { searchParams } = new URL(req.url);
    const q = (searchParams.get('q') || '').trim().slice(0, 100);
    if (!q) return NextResponse.json({ users: [], posts: [] }, { headers: { 'Cache-Control': 'no-store' } });

    const [users, posts] = await Promise.all([
      prisma.user.findMany({
        where: {
          OR: [
            { username: { contains: q, mode: 'insensitive' } },
            { displayName: { contains: q, mode: 'insensitive' } },
          ],
          isSuspended: false,
        },
        take: 10,
        select: { id: true, username: true, displayName: true, avatar: true },
      }),
      prisma.post.findMany({
        where: {
          content: { contains: q, mode: 'insensitive' },
          author: { isSuspended: false },
        },
        take: 20,
        orderBy: { createdAt: 'desc' },
        include: {
          author: { select: { id: true, username: true, displayName: true, avatar: true } },
          _count: { select: { likes: true, replies: true, reposts: true } },
        },
      }),
    ]);

    return NextResponse.json({ users, posts }, { headers: { 'Cache-Control': 'no-store' } });
  } catch (err: unknown) {
    return NextResponse.json({ error: safeErrorMessage(err) }, { status: 500 });
  }
}

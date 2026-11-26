import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';
import { assertSameOrigin, getClientIp, rateLimit, rateLimitResponse, safeErrorMessage } from '@/lib/security';

export async function POST(req: NextRequest, { params }: { params: Promise<{ username: string }> }) {
  const { username } = await params;
  const originErr = assertSameOrigin(req);
  if (originErr) return originErr;
  const currentUser = await getCurrentUser();
  if (!currentUser) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const rl = rateLimit(`follow:${currentUser.id}:${getClientIp(req)}`, 60, 10 * 60_000);
  if (!rl.ok) return rateLimitResponse(rl.resetAt);

  try {
    const target = await prisma.user.findUnique({ where: { username: username.toLowerCase() }, select: { id: true, isSuspended: true } });
    if (!target || target.isSuspended) return NextResponse.json({ error: 'User not found' }, { status: 404 });
    if (target.id === currentUser.id) return NextResponse.json({ error: 'Cannot follow yourself' }, { status: 400 });
    const blocked = await prisma.block.findFirst({ where: { OR: [{ blockerId: currentUser.id, blockedId: target.id }, { blockerId: target.id, blockedId: currentUser.id }] }, select: { id: true } });
    if (blocked) return NextResponse.json({ error: 'Cannot follow this user' }, { status: 403 });

    const existing = await prisma.follow.findUnique({
      where: { followerId_followingId: { followerId: currentUser.id, followingId: target.id } },
    });

    if (existing) {
      await prisma.follow.delete({ where: { id: existing.id } });
      return NextResponse.json({ following: false }, { headers: { 'Cache-Control': 'no-store' } });
    }

    await prisma.follow.create({ data: { followerId: currentUser.id, followingId: target.id } });
    await prisma.notification.create({ data: { userId: target.id, actorId: currentUser.id, type: 'FOLLOW' } }).catch(() => {});
    return NextResponse.json({ following: true }, { headers: { 'Cache-Control': 'no-store' } });
  } catch (err: unknown) {
    return NextResponse.json({ error: safeErrorMessage(err) }, { status: 500 });
  }
}

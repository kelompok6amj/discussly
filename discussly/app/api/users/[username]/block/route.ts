import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';
import { assertSameOrigin, getClientIp, rateLimit, rateLimitResponse, safeErrorMessage } from '@/lib/security';

export async function POST(req: NextRequest, { params }: { params: Promise<{ username: string }> }) {
  const { username } = await params;
  const originErr = assertSameOrigin(req);
  if (originErr) return originErr;
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const rl = rateLimit(`block:${user.id}:${getClientIp(req)}`, 30, 10 * 60_000);
  if (!rl.ok) return rateLimitResponse(rl.resetAt);

  try {
    const target = await prisma.user.findUnique({ where: { username: username.toLowerCase() }, select: { id: true, isSuspended: true } });
    if (!target || target.isSuspended) return NextResponse.json({ error: 'User not found' }, { status: 404 });
    if (target.id === user.id) return NextResponse.json({ error: 'Cannot block yourself' }, { status: 400 });

    const existing = await prisma.block.findUnique({ where: { blockerId_blockedId: { blockerId: user.id, blockedId: target.id } } }).catch(() => null);
    if (existing) {
      await prisma.block.delete({ where: { id: existing.id } });
      return NextResponse.json({ blocked: false }, { headers: { 'Cache-Control': 'no-store' } });
    }

    await prisma.$transaction([
      prisma.block.create({ data: { blockerId: user.id, blockedId: target.id } }),
      prisma.follow.deleteMany({ where: { OR: [{ followerId: user.id, followingId: target.id }, { followerId: target.id, followingId: user.id }] } }),
    ]);
    return NextResponse.json({ blocked: true }, { headers: { 'Cache-Control': 'no-store' } });
  } catch (err: unknown) {
    return NextResponse.json({ error: safeErrorMessage(err) }, { status: 500 });
  }
}
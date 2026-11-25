import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';
import { assertSameOrigin, safeErrorMessage } from '@/lib/security';

export async function GET() {
  const user = await getCurrentUser();
  if (!user || user.role !== 'admin') {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403, headers: { 'Cache-Control': 'no-store' } });
  }

  const users = await prisma.user.findMany({
    orderBy: { createdAt: 'desc' },
    select: {
      id: true,
      username: true,
      displayName: true,
      email: true,
      role: true,
      isSuspended: true,
      createdAt: true,
    },
  });

  return NextResponse.json({ users }, { headers: { 'Cache-Control': 'no-store' } });
}

export async function PATCH(req: NextRequest) {
  const originErr = assertSameOrigin(req);
  if (originErr) return originErr;

  const user = await getCurrentUser();
  if (!user || user.role !== 'admin') {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403, headers: { 'Cache-Control': 'no-store' } });
  }

  try {
    const body = await req.json().catch(() => null);
    const userId = typeof body?.userId === 'string' ? body.userId : '';
    const isSuspended = body?.isSuspended;
    if (!userId || typeof isSuspended !== 'boolean') {
      return NextResponse.json({ error: 'Invalid request' }, { status: 400 });
    }
    if (userId === user.id) {
      return NextResponse.json({ error: 'Cannot suspend your own account' }, { status: 400 });
    }

    const target = await prisma.user.findUnique({ where: { id: userId }, select: { id: true, role: true } });
    if (!target) return NextResponse.json({ error: 'User not found' }, { status: 404 });
    if (target.role === 'admin' && isSuspended) {
      return NextResponse.json({ error: 'Cannot suspend an admin account' }, { status: 400 });
    }

    const updated = await prisma.$transaction(async (tx) => {
      const u = await tx.user.update({
        where: { id: userId },
        data: { isSuspended },
        select: { id: true, username: true, displayName: true, email: true, role: true, isSuspended: true, createdAt: true },
      });
      await tx.moderationAction.create({
        data: {
          actorId: user.id,
          action: isSuspended ? 'USER_SUSPEND' : 'USER_UNSUSPEND',
          targetType: 'USER',
          targetId: userId,
          details: JSON.stringify({ username: u.username }),
        },
      });
      return u;
    });

    return NextResponse.json({ user: updated }, { headers: { 'Cache-Control': 'no-store' } });
  } catch (err: unknown) {
    return NextResponse.json({ error: safeErrorMessage(err) }, { status: 500 });
  }
}

import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';
import { assertSameOrigin, safeErrorMessage } from '@/lib/security';
import { getBlockedUserIds } from '@/lib/visibility';

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ notifications: [], unreadCount: 0 }, { headers: { 'Cache-Control': 'no-store' } });
  const blockedIds = await getBlockedUserIds(user.id);

  const [notifications, unreadCount] = await Promise.all([
    prisma.notification.findMany({
      where: { userId: user.id, ...(blockedIds.length ? { actorId: { notIn: blockedIds } } : {}) },
      orderBy: { createdAt: 'desc' },
      take: 50,
    }),
    prisma.notification.count({ where: { userId: user.id, read: false, ...(blockedIds.length ? { actorId: { notIn: blockedIds } } : {}) } }),
  ]);

  const actorIds = Array.from(new Set(notifications.map((n) => n.actorId)));
  const actors = actorIds.length ? await prisma.user.findMany({
    where: { id: { in: actorIds }, isSuspended: false },
    select: { id: true, username: true, displayName: true, avatar: true },
  }) : [];
  const actorMap: Record<string, any> = Object.fromEntries(actors.map((a) => [a.id, a]));

  const formatted = notifications.map((n) => ({ ...n, actor: actorMap[n.actorId] || null })).filter(n => n.actor);
  return NextResponse.json({ notifications: formatted, unreadCount: formatted.filter(n => !n.read).length }, { headers: { 'Cache-Control': 'no-store' } });
}

export async function PATCH(req: NextRequest) {
  const originErr = assertSameOrigin(req);
  if (originErr) return originErr;
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  try {
    const body = await req.json().catch(() => ({}));
    const all = body?.all === true;
    const id = typeof body?.id === 'string' ? body.id : null;
    if (all) {
      await prisma.notification.updateMany({ where: { userId: user.id, read: false }, data: { read: true } });
    } else if (id) {
      await prisma.notification.updateMany({ where: { id, userId: user.id }, data: { read: true } });
    } else {
      return NextResponse.json({ error: 'Invalid request' }, { status: 400 });
    }
    return NextResponse.json({ success: true }, { headers: { 'Cache-Control': 'no-store' } });
  } catch (err: unknown) {
    return NextResponse.json({ error: safeErrorMessage(err) }, { status: 500 });
  }
}

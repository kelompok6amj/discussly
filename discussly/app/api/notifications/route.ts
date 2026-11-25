import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ notifications: [] });

  const notifications = await prisma.notification.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: 'desc' },
    take: 30,
  });

  const actorIds = Array.from(new Set(notifications.map(n => n.actorId)));
  const actors = await prisma.user.findMany({
    where: { id: { in: actorIds } },
    select: { id: true, username: true, displayName: true, avatar: true },
  });
  const actorMap: Record<string, any> = Object.fromEntries(actors.map(a => [a.id, a]));

  const formatted = notifications.map(n => ({
    ...n,
    actor: actorMap[n.actorId] || null,
  }));

  return NextResponse.json({ notifications: formatted });
}

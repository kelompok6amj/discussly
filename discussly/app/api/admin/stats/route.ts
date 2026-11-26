import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';

export async function GET() {
  const user = await getCurrentUser();
  if (!user || user.role !== 'admin') return NextResponse.json({ error: 'Forbidden' }, { status: 403, headers: { 'Cache-Control': 'no-store' } });

  const [users, posts, replies, reportsPending, reportsTotal, messages, sessions, suspended] = await Promise.all([
    prisma.user.count(),
    prisma.post.count({ where: { parentPostId: null } }),
    prisma.post.count({ where: { parentPostId: { not: null } } }),
    prisma.report.count({ where: { status: 'PENDING' } }),
    prisma.report.count(),
    prisma.directMessage.count().catch(() => 0),
    prisma.session.count({ where: { expiresAt: { gt: new Date() } } }),
    prisma.user.count({ where: { isSuspended: true } }),
  ]);

  return NextResponse.json({ stats: { users, posts, replies, reportsPending, reportsTotal, messages, activeSessions: sessions, suspendedUsers: suspended } }, { headers: { 'Cache-Control': 'no-store' } });
}
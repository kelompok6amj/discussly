import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';

export async function GET() {
  const user = await getCurrentUser();
  if (!user || user.role !== 'admin') return NextResponse.json({ error: 'Forbidden' }, { status: 403, headers: { 'Cache-Control': 'no-store' } });

  const actions = await prisma.moderationAction.findMany({
    orderBy: { createdAt: 'desc' },
    take: 50,
    include: { actor: { select: { id: true, username: true, displayName: true } } },
  });

  return NextResponse.json({ actions }, { headers: { 'Cache-Control': 'no-store' } });
}
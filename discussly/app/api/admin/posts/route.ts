import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';

export async function GET() {
  const user = await getCurrentUser();
  if (!user || user.role !== 'admin') return NextResponse.json({ error: 'Forbidden' }, { status: 403, headers: { 'Cache-Control': 'no-store' } });

  const posts = await prisma.post.findMany({
    orderBy: { createdAt: 'desc' },
    take: 30,
    include: {
      author: { select: { id: true, username: true, displayName: true } },
      _count: { select: { likes: true, replies: true, reposts: true, reports: true } },
    },
  });
  return NextResponse.json({ posts }, { headers: { 'Cache-Control': 'no-store' } });
}
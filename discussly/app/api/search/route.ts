import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const q = searchParams.get('q') || '';
  if (!q.trim()) return NextResponse.json({ users: [], posts: [] });

  const query = q.trim();

  const [users, posts] = await Promise.all([
    prisma.user.findMany({
      where: {
        OR: [
          { username: { contains: query, mode: 'insensitive' } },
          { displayName: { contains: query, mode: 'insensitive' } },
        ],
        isSuspended: false,
      },
      take: 10,
      select: { id: true, username: true, displayName: true, avatar: true },
    }),
    prisma.post.findMany({
      where: {
        content: { contains: query, mode: 'insensitive' },
      },
      take: 20,
      orderBy: { createdAt: 'desc' },
      include: {
        author: { select: { id: true, username: true, displayName: true, avatar: true } },
        _count: { select: { likes: true, replies: true, reposts: true } },
      },
    }),
  ]);

  return NextResponse.json({ users, posts });
}

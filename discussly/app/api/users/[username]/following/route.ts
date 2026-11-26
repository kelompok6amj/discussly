import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { safeErrorMessage } from '@/lib/security';

export async function GET(_req: NextRequest, { params }: { params: Promise<{ username: string }> }) {
  try {
    const { username } = await params;
    const user = await prisma.user.findUnique({ where: { username: username.toLowerCase() }, select: { id: true, isSuspended: true } });
    if (!user || user.isSuspended) return NextResponse.json({ error: 'User not found' }, { status: 404 });
    const rows = await prisma.follow.findMany({
      where: { followerId: user.id },
      orderBy: { createdAt: 'desc' },
      take: 50,
      include: { following: { select: { id: true, username: true, displayName: true, avatar: true, bio: true } } },
    });
    return NextResponse.json({ users: rows.map(r => r.following) }, { headers: { 'Cache-Control': 'no-store' } });
  } catch (err: unknown) {
    return NextResponse.json({ error: safeErrorMessage(err) }, { status: 500 });
  }
}
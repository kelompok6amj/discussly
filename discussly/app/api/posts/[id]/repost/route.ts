import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';
import { cacheDel } from '@/lib/cache';
import { assertSameOrigin, safeErrorMessage } from '@/lib/security';

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const originErr = assertSameOrigin(req);
  if (originErr) return originErr;
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  try {
    const post = await prisma.post.findUnique({ where: { id }, select: { id: true, authorId: true } });
    if (!post) return NextResponse.json({ error: 'Post not found' }, { status: 404 });
    const blocked = await prisma.block.findFirst({ where: { OR: [{ blockerId: user.id, blockedId: post.authorId }, { blockerId: post.authorId, blockedId: user.id }] }, select: { id: true } });
    if (blocked) return NextResponse.json({ error: 'Not found' }, { status: 404 });

    const existing = await prisma.repost.findUnique({
      where: { userId_postId: { userId: user.id, postId: id } },
    });

    if (existing) {
      await prisma.repost.delete({ where: { id: existing.id } });
      await cacheDel('public_feed_v2'); await cacheDel('public_feed');
      return NextResponse.json({ reposted: false }, { headers: { 'Cache-Control': 'no-store' } });
    }

    await prisma.repost.create({ data: { userId: user.id, postId: id } });
    if (post.authorId !== user.id) {
      await prisma.notification.create({ data: { userId: post.authorId, actorId: user.id, type: 'REPOST', postId: post.id } }).catch(() => {});
    }
    await cacheDel('public_feed_v2'); await cacheDel('public_feed');
    return NextResponse.json({ reposted: true }, { headers: { 'Cache-Control': 'no-store' } });
  } catch (err: unknown) {
    return NextResponse.json({ error: safeErrorMessage(err) }, { status: 500 });
  }
}

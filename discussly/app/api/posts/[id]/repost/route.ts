import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';
import { cacheDel } from '@/lib/cache';

export async function POST(req: Request, { params }: { params: { id: string } }) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const existing = await prisma.repost.findUnique({
    where: {
      userId_postId: { userId: user.id, postId: params.id },
    },
  });

  if (existing) {
    await prisma.repost.delete({ where: { id: existing.id } });
    await cacheDel('public_feed');
    return NextResponse.json({ reposted: false });
  } else {
    await prisma.repost.create({
      data: { userId: user.id, postId: params.id },
    });

    const post = await prisma.post.findUnique({ where: { id: params.id } });
    if (post && post.authorId !== user.id) {
      await prisma.notification.create({
        data: {
          userId: post.authorId,
          actorId: user.id,
          type: 'REPOST',
          postId: post.id,
        },
      });
    }

    await cacheDel('public_feed');
    return NextResponse.json({ reposted: true });
  }
}

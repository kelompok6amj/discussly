import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';
import { cacheDel } from '@/lib/cache';

export async function POST(req: Request, { params }: { params: { id: string } }) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  try {
    const { content } = await req.json();
    if (!content?.trim()) {
      return NextResponse.json({ error: 'Reply content is required' }, { status: 400 });
    }

    const reply = await prisma.post.create({
      data: {
        content: content.trim(),
        authorId: user.id,
        parentPostId: params.id,
      },
    });

    const parent = await prisma.post.findUnique({ where: { id: params.id } });
    if (parent && parent.authorId !== user.id) {
      await prisma.notification.create({
        data: {
          userId: parent.authorId,
          actorId: user.id,
          type: 'REPLY',
          postId: params.id,
        },
      });
    }

    await cacheDel('public_feed');
    return NextResponse.json({ reply });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Error replying' }, { status: 500 });
  }
}

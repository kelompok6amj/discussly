import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';
import { cacheDel } from '@/lib/cache';

export async function GET(req: Request, { params }: { params: { id: string } }) {
  const user = await getCurrentUser();
  const post = await prisma.post.findUnique({
    where: { id: params.id },
    include: {
      author: { select: { id: true, username: true, displayName: true, avatar: true } },
      _count: { select: { likes: true, replies: true, reposts: true } },
      replies: {
        orderBy: { createdAt: 'asc' },
        include: {
          author: { select: { id: true, username: true, displayName: true, avatar: true } },
          _count: { select: { likes: true, replies: true, reposts: true } },
          ...(user ? {
            likes: { where: { userId: user.id }, select: { id: true } },
            reposts: { where: { userId: user.id }, select: { id: true } },
          } : {}),
        },
      },
      ...(user ? {
        likes: { where: { userId: user.id }, select: { id: true } },
        reposts: { where: { userId: user.id }, select: { id: true } },
      } : {}),
    },
  });

  if (!post) {
    return NextResponse.json({ error: 'Post not found' }, { status: 404 });
  }

  const formatted = {
    ...post,
    isLiked: user ? (post as any).likes?.length > 0 : false,
    isReposted: user ? (post as any).reposts?.length > 0 : false,
    replies: post.replies.map(r => ({
      ...r,
      isLiked: user ? (r as any).likes?.length > 0 : false,
      isReposted: user ? (r as any).reposts?.length > 0 : false,
    })),
  };

  return NextResponse.json({ post: formatted }, {
    headers: { 'Cache-Control': user ? 'no-store' : 'public, max-age=15' }
  });
}

export async function DELETE(req: Request, { params }: { params: { id: string } }) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const post = await prisma.post.findUnique({ where: { id: params.id } });
  if (!post) return NextResponse.json({ error: 'Post not found' }, { status: 404 });

  if (post.authorId !== user.id && user.role !== 'admin') {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  await prisma.post.delete({ where: { id: params.id } });
  await cacheDel('public_feed');

  return NextResponse.json({ success: true });
}

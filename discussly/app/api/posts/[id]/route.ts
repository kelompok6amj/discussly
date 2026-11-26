import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';
import { cacheDel } from '@/lib/cache';
import { assertSameOrigin, safeErrorMessage } from '@/lib/security';

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await getCurrentUser();
  const post = await prisma.post.findUnique({
    where: { id: id },
    include: {
      author: { select: { id: true, username: true, displayName: true, avatar: true } },
      quotePost: { include: { author: { select: { id: true, username: true, displayName: true, avatar: true } } } },
      _count: { select: { likes: true, replies: true, reposts: true } },
      replies: {
        orderBy: { createdAt: 'asc' },
        include: {
          author: { select: { id: true, username: true, displayName: true, avatar: true } },
          quotePost: { include: { author: { select: { id: true, username: true, displayName: true, avatar: true } } } },
          _count: { select: { likes: true, replies: true, reposts: true } },
          ...(user ? {
            likes: { where: { userId: user.id }, select: { id: true } },
            reposts: { where: { userId: user.id }, select: { id: true } },
            bookmarks: { where: { userId: user.id }, select: { id: true } },
          } : {}),
        },
      },
      ...(user ? {
        likes: { where: { userId: user.id }, select: { id: true } },
        reposts: { where: { userId: user.id }, select: { id: true } },
        bookmarks: { where: { userId: user.id }, select: { id: true } },
      } : {}),
    },
  });

  if (!post) return NextResponse.json({ error: 'Post not found' }, { status: 404 });

  const formatted = {
    ...post,
    isLiked: user ? (post as any).likes?.length > 0 : false,
    isReposted: user ? (post as any).reposts?.length > 0 : false,
    isBookmarked: user ? (post as any).bookmarks?.length > 0 : false,
    replies: post.replies.map((r: any) => ({
      ...r,
      isLiked: user ? r.likes?.length > 0 : false,
      isReposted: user ? r.reposts?.length > 0 : false,
      isBookmarked: user ? r.bookmarks?.length > 0 : false,
    })),
  };

  return NextResponse.json({ post: formatted }, {
    headers: { 'Cache-Control': user ? 'no-store' : 'public, max-age=15, s-maxage=15' },
  });
}

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const originErr = assertSameOrigin(req);
  if (originErr) return originErr;

  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  try {
    const post = await prisma.post.findUnique({ where: { id }, select: { id: true, authorId: true } });
    if (!post) return NextResponse.json({ error: 'Post not found' }, { status: 404 });
    if (post.authorId !== user.id && user.role !== 'admin') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    await prisma.$transaction(async (tx) => {
      await tx.post.delete({ where: { id } });
      if (user.role === 'admin' && post.authorId !== user.id) {
        await tx.moderationAction.create({
          data: { actorId: user.id, action: 'POST_DELETE', targetType: 'POST', targetId: id, details: JSON.stringify({ authorId: post.authorId }) },
        });
      }
    });
    await cacheDel('public_feed_v2');
    await cacheDel('public_feed');
    return NextResponse.json({ success: true }, { headers: { 'Cache-Control': 'no-store' } });
  } catch (err: unknown) {
    return NextResponse.json({ error: safeErrorMessage(err) }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const originErr = assertSameOrigin(req);
  if (originErr) return originErr;
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  try {
    const body = await req.json().catch(() => null);
    const content = typeof body?.content === 'string' ? body.content.replace(/\r\n/g, '\n').trim().slice(0, 500) : undefined;
    const mediaUrl = body?.mediaUrl === null ? null : (typeof body?.mediaUrl === 'string' && body.mediaUrl.startsWith('/api/uploads/') ? body.mediaUrl : undefined);

    const post = await prisma.post.findUnique({ where: { id: id }, select: { id: true, authorId: true, parentPostId: true } });
    if (!post) return NextResponse.json({ error: 'Post not found' }, { status: 404 });
    if (post.authorId !== user.id) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    if (post.parentPostId) return NextResponse.json({ error: 'Replies cannot be edited via this endpoint' }, { status: 400 });

    if (content === undefined && mediaUrl === undefined) {
      return NextResponse.json({ error: 'Nothing to update' }, { status: 400 });
    }
    const existing = await prisma.post.findUnique({ where: { id }, select: { content: true, mediaUrl: true } });
    if (!existing) return NextResponse.json({ error: 'Post not found' }, { status: 404 });
    const nextContent = content !== undefined ? content : (existing.content || '');
    const nextMedia = mediaUrl !== undefined ? mediaUrl : (existing.mediaUrl || null);
    if (!nextContent && !nextMedia) return NextResponse.json({ error: 'Content or image is required' }, { status: 400 });

    const data: Record<string, unknown> = { editedAt: new Date() };
    if (content !== undefined) data.content = content;
    if (mediaUrl !== undefined) data.mediaUrl = mediaUrl;

    const updated = await prisma.post.update({
      where: { id },
      data,
      include: {
        author: { select: { id: true, username: true, displayName: true, avatar: true } },
        _count: { select: { likes: true, replies: true, reposts: true } },
      },
    });
    await cacheDel('public_feed_v2');
    await cacheDel('public_feed');
    return NextResponse.json({ post: updated }, { headers: { 'Cache-Control': 'no-store' } });
  } catch (err: unknown) {
    return NextResponse.json({ error: safeErrorMessage(err) }, { status: 500 });
  }
}

import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';
import { cacheDel } from '@/lib/cache';
import { assertSameOrigin, getClientIp, rateLimit, rateLimitResponse, safeErrorMessage } from '@/lib/security';
import { sanitizePostContent } from '@/lib/validate';

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const originErr = assertSameOrigin(req);
  if (originErr) return originErr;

  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const rl = rateLimit(`reply:${user.id}:${getClientIp(req)}`, 40, 10 * 60_000);
  if (!rl.ok) return rateLimitResponse(rl.resetAt);

  try {
    const body = await req.json().catch(() => null);
    const content = sanitizePostContent(body?.content);
    if (!content) {
      return NextResponse.json({ error: 'Reply content is required' }, { status: 400 });
    }

    const parent = await prisma.post.findUnique({ where: { id: id }, select: { id: true, authorId: true } });
    if (!parent) return NextResponse.json({ error: 'Post not found' }, { status: 404 });
    const blocked = await prisma.block.findFirst({ where: { OR: [{ blockerId: user.id, blockedId: parent.authorId }, { blockerId: parent.authorId, blockedId: user.id }] }, select: { id: true } });
    if (blocked) return NextResponse.json({ error: 'Not found' }, { status: 404 });

    const reply = await prisma.post.create({
      data: { content, authorId: user.id, parentPostId: id },
      include: {
        author: { select: { id: true, username: true, displayName: true, avatar: true } },
        _count: { select: { likes: true, replies: true, reposts: true } },
      },
    });

    if (parent.authorId !== user.id) {
      await prisma.notification.create({
        data: { userId: parent.authorId, actorId: user.id, type: 'REPLY', postId: id },
      }).catch(() => {});
    }

    await cacheDel('public_feed_v2');
    await cacheDel('public_feed');
    return NextResponse.json({ reply: { ...reply, isLiked: false, isReposted: false, isBookmarked: false } }, { headers: { 'Cache-Control': 'no-store' } });
  } catch (err: unknown) {
    return NextResponse.json({ error: safeErrorMessage(err, 'Error replying') }, { status: 500 });
  }
}

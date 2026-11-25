import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';
import { assertSameOrigin, getClientIp, rateLimit, rateLimitResponse, safeErrorMessage } from '@/lib/security';

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const originErr = assertSameOrigin(req);
  if (originErr) return originErr;

  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401, headers: { 'Cache-Control': 'no-store' } });

  const rl = rateLimit(`dm-send:${user.id}:${getClientIp(req)}`, 60, 10 * 60_000);
  if (!rl.ok) return rateLimitResponse(rl.resetAt);

  try {
    const body = await req.json().catch(() => null);
    const content = typeof body?.content === 'string' ? body.content.replace(/\r\n/g, '\n').trim().slice(0, 1000) : '';
    if (!content) return NextResponse.json({ error: 'Message content is required' }, { status: 400 });

    const participant = await prisma.conversationParticipant.findUnique({
      where: { conversationId_userId: { conversationId: id, userId: user.id } },
      select: { id: true },
    });
    if (!participant) return NextResponse.json({ error: 'Not found' }, { status: 404 });

    const conv = await prisma.conversation.findUnique({
      where: { id },
      include: { participants: { select: { userId: true } } },
    });
    if (!conv) return NextResponse.json({ error: 'Not found' }, { status: 404 });
    const otherId = conv.participants.find((p) => p.userId !== user.id)?.userId;
    if (!otherId) return NextResponse.json({ error: 'Not found' }, { status: 404 });

    const blocked = await prisma.block.findFirst({
      where: { OR: [{ blockerId: user.id, blockedId: otherId }, { blockerId: otherId, blockedId: user.id }] },
      select: { id: true },
    });
    if (blocked) return NextResponse.json({ error: 'Cannot send message' }, { status: 403 });

    const msg = await prisma.directMessage.create({
      data: { conversationId: id, senderId: user.id, content },
      include: { sender: { select: { id: true, username: true, displayName: true, avatar: true } } },
    });
    await prisma.conversation.update({ where: { id }, data: { updatedAt: new Date() } }).catch(() => {});
    await prisma.notification.create({ data: { userId: otherId, actorId: user.id, type: 'MESSAGE' } }).catch(() => {});

    return NextResponse.json({ message: msg }, { headers: { 'Cache-Control': 'no-store' } });
  } catch (err: unknown) {
    return NextResponse.json({ error: safeErrorMessage(err) }, { status: 500, headers: { 'Cache-Control': 'no-store' } });
  }
}

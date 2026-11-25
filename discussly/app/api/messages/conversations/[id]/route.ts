import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';
import { safeErrorMessage } from '@/lib/security';

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401, headers: { 'Cache-Control': 'no-store' } });

  try {
    const participant = await prisma.conversationParticipant.findUnique({
      where: { conversationId_userId: { conversationId: id, userId: user.id } },
      select: { id: true },
    });
    if (!participant) return NextResponse.json({ error: 'Not found' }, { status: 404, headers: { 'Cache-Control': 'no-store' } });

    const conv = await prisma.conversation.findUnique({
      where: { id },
      include: {
        participants: { include: { user: { select: { id: true, username: true, displayName: true, avatar: true, isSuspended: true } } } },
        messages: { orderBy: { createdAt: 'asc' }, take: 100, include: { sender: { select: { id: true, username: true, displayName: true, avatar: true } } } },
      },
    });
    if (!conv) return NextResponse.json({ error: 'Not found' }, { status: 404 });

    const other = conv.participants.find((p) => p.userId !== user.id)?.user || null;
    if (!other || other.isSuspended) return NextResponse.json({ error: 'Not found' }, { status: 404 });

    const blocked = await prisma.block.findFirst({
      where: { OR: [{ blockerId: user.id, blockedId: other.id }, { blockerId: other.id, blockedId: user.id }] },
      select: { id: true },
    });
    if (blocked) return NextResponse.json({ error: 'Not found' }, { status: 404 });

    await prisma.conversationParticipant.updateMany({ where: { conversationId: id, userId: user.id }, data: { lastReadAt: new Date() } }).catch(() => {});

    return NextResponse.json({
      conversation: {
        id: conv.id,
        otherUser: { id: other.id, username: other.username, displayName: other.displayName, avatar: other.avatar },
        messages: conv.messages.map((m) => ({ id: m.id, content: m.content, createdAt: m.createdAt, senderId: m.senderId, sender: m.sender })),
      },
    }, { headers: { 'Cache-Control': 'no-store' } });
  } catch (err: unknown) {
    return NextResponse.json({ error: safeErrorMessage(err) }, { status: 500, headers: { 'Cache-Control': 'no-store' } });
  }
}

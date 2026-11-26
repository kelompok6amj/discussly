import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';
import { assertSameOrigin, getClientIp, rateLimit, rateLimitResponse, safeErrorMessage } from '@/lib/security';

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ conversations: [] }, { status: 401, headers: { 'Cache-Control': 'no-store' } });

  try {
    const parts = await prisma.conversationParticipant.findMany({
      where: { userId: user.id },
      include: {
        conversation: {
          include: {
            participants: { include: { user: { select: { id: true, username: true, displayName: true, avatar: true, isSuspended: true } } } },
            messages: { orderBy: { createdAt: 'desc' }, take: 1 },
          },
        },
      },
      orderBy: { conversation: { updatedAt: 'desc' } },
      take: 30,
    });

    const conversationsRaw = parts.map((p) => {
      const c = p.conversation;
      const other = c.participants.find((x) => x.userId !== user.id)?.user || null;
      const last = c.messages[0] || null;
      return {
        id: c.id,
        updatedAt: c.updatedAt,
        myLastReadAt: p.lastReadAt,
        otherUser: other && !other.isSuspended ? { id: other.id, username: other.username, displayName: other.displayName, avatar: other.avatar } : null,
        lastMessage: last ? { id: last.id, content: last.content, senderId: last.senderId, createdAt: last.createdAt } : null,
      };
    }).filter((c) => c.otherUser);

    // compute unread counts per conversation (lightweight: check last message vs lastReadAt)
    const unreadCounts = await Promise.all(conversationsRaw.map(async (c) => {
      const where: any = { conversationId: c.id, senderId: { not: user.id } };
      if (c.myLastReadAt) where.createdAt = { gt: c.myLastReadAt };
      return prisma.directMessage.count({ where });
    }));
    const conversations = conversationsRaw.map((c, i) => ({ ...c, unreadCount: unreadCounts[i] }));
    const unreadCount = conversations.reduce((s, c) => s + (c.unreadCount || 0), 0);

    return NextResponse.json({ conversations, unreadCount }, { headers: { 'Cache-Control': 'no-store' } });
  } catch (err: unknown) {
    return NextResponse.json({ error: safeErrorMessage(err) }, { status: 500, headers: { 'Cache-Control': 'no-store' } });
  }
}

export async function POST(req: NextRequest) {
  const originErr = assertSameOrigin(req);
  if (originErr) return originErr;
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401, headers: { 'Cache-Control': 'no-store' } });

  const rl = rateLimit(`dm-create:${user.id}:${getClientIp(req)}`, 30, 10 * 60_000);
  if (!rl.ok) return rateLimitResponse(rl.resetAt);

  try {
    const body = await req.json().catch(() => null);
    const username = typeof body?.username === 'string' ? body.username.toLowerCase().trim() : '';
    if (!username) return NextResponse.json({ error: 'Username is required' }, { status: 400 });

    const target = await prisma.user.findUnique({ where: { username }, select: { id: true, username: true, displayName: true, avatar: true, isSuspended: true } });
    if (!target || target.isSuspended) return NextResponse.json({ error: 'User not found' }, { status: 404 });
    if (target.id === user.id) return NextResponse.json({ error: 'Cannot message yourself' }, { status: 400 });

    const blocked = await prisma.block.findFirst({
      where: { OR: [{ blockerId: user.id, blockedId: target.id }, { blockerId: target.id, blockedId: user.id }] },
      select: { id: true },
    });
    if (blocked) return NextResponse.json({ error: 'Cannot start conversation' }, { status: 403 });

    const existing = await prisma.conversation.findFirst({
      where: { AND: [{ participants: { some: { userId: user.id } } }, { participants: { some: { userId: target.id } } }] },
      select: { id: true },
    });
    if (existing) return NextResponse.json({ conversation: { id: existing.id, otherUser: { id: target.id, username: target.username, displayName: target.displayName, avatar: target.avatar } } }, { headers: { 'Cache-Control': 'no-store' } });

    const conv = await prisma.conversation.create({
      data: { participants: { create: [{ userId: user.id }, { userId: target.id }] } },
      select: { id: true },
    });

    return NextResponse.json({ conversation: { id: conv.id, otherUser: { id: target.id, username: target.username, displayName: target.displayName, avatar: target.avatar } } }, { headers: { 'Cache-Control': 'no-store' } });
  } catch (err: unknown) {
    return NextResponse.json({ error: safeErrorMessage(err) }, { status: 500, headers: { 'Cache-Control': 'no-store' } });
  }
}

import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { getCurrentUser, SESSION_COOKIE_NAME } from '@/lib/auth';
import { assertSameOrigin, safeErrorMessage } from '@/lib/security';
import { cookies } from 'next/headers';

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401, headers: { 'Cache-Control': 'no-store' } });
  const cookieStore = await cookies();
  const currentToken = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  const sessions = await prisma.session.findMany({
    where: { userId: user.id, expiresAt: { gt: new Date() } },
    orderBy: { createdAt: 'desc' },
    select: { id: true, createdAt: true, expiresAt: true, token: true },
  });
  return NextResponse.json({
    sessions: sessions.map(s => ({ id: s.id, createdAt: s.createdAt, expiresAt: s.expiresAt, current: s.token === currentToken })),
  }, { headers: { 'Cache-Control': 'no-store' } });
}

export async function DELETE(req: NextRequest) {
  const originErr = assertSameOrigin(req);
  if (originErr) return originErr;
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401, headers: { 'Cache-Control': 'no-store' } });
  try {
    const body = await req.json().catch(() => ({}));
    const sessionId = typeof body?.sessionId === 'string' ? body.sessionId : null;
    const allExceptCurrent = body?.allExceptCurrent === true;
    const cookieStore = await cookies();
    const currentToken = cookieStore.get(SESSION_COOKIE_NAME)?.value;
    if (allExceptCurrent) {
      await prisma.session.deleteMany({ where: { userId: user.id, ...(currentToken ? { token: { not: currentToken } } : {}) } });
      return NextResponse.json({ success: true }, { headers: { 'Cache-Control': 'no-store' } });
    }
    if (!sessionId) return NextResponse.json({ error: 'sessionId required' }, { status: 400 });
    const s = await prisma.session.findUnique({ where: { id: sessionId }, select: { userId: true, token: true } });
    if (!s || s.userId !== user.id) return NextResponse.json({ error: 'Not found' }, { status: 404 });
    await prisma.session.delete({ where: { id: sessionId } });
    if (currentToken && s.token === currentToken) cookieStore.delete(SESSION_COOKIE_NAME);
    return NextResponse.json({ success: true }, { headers: { 'Cache-Control': 'no-store' } });
  } catch (err: unknown) {
    return NextResponse.json({ error: safeErrorMessage(err) }, { status: 500 });
  }
}
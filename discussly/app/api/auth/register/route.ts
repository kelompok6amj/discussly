import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { hashPassword, createSession } from '@/lib/auth';
import { assertSameOrigin, getClientIp, rateLimit, rateLimitResponse, safeErrorMessage } from '@/lib/security';
import { isValidEmail, isValidPassword, isValidUsername, sanitizeDisplayName, trimString } from '@/lib/validate';

export async function POST(req: NextRequest) {
  const originErr = assertSameOrigin(req);
  if (originErr) return originErr;

  const ip = getClientIp(req);
  const rl = rateLimit(`register:${ip}`, 10, 10 * 60_000);
  if (!rl.ok) return rateLimitResponse(rl.resetAt);

  try {
    const body = await req.json().catch(() => null);
    const username = trimString(body?.username, 30).toLowerCase();
    const email = trimString(body?.email, 254).toLowerCase();
    const displayName = sanitizeDisplayName(trimString(body?.displayName, 50));
    const password = typeof body?.password === 'string' ? body.password : '';

    if (!username || !email || !displayName || !password) {
      return NextResponse.json({ error: 'All fields are required' }, { status: 400 });
    }
    if (!isValidUsername(username)) {
      return NextResponse.json({ error: 'Username must be 3-30 characters using letters, numbers, or underscores' }, { status: 400 });
    }
    if (!isValidEmail(email)) {
      return NextResponse.json({ error: 'Invalid email address' }, { status: 400 });
    }
    if (!isValidPassword(password)) {
      return NextResponse.json({ error: 'Password must be 8-128 characters' }, { status: 400 });
    }

    const existing = await prisma.user.findFirst({
      where: { OR: [{ username }, { email }] },
      select: { id: true },
    });
    if (existing) {
      return NextResponse.json({ error: 'Unable to create account with provided details' }, { status: 400 });
    }

    const passwordHash = await hashPassword(password);
    const user = await prisma.user.create({
      data: { username, email, displayName, passwordHash },
      select: { id: true, username: true, displayName: true },
    });

    await createSession(user.id);
    return NextResponse.json({ success: true, user });
  } catch (err: unknown) {
    return NextResponse.json({ error: safeErrorMessage(err) }, { status: 500 });
  }
}

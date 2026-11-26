import { NextRequest, NextResponse } from 'next/server';
import { destroySession } from '@/lib/auth';
import { assertSameOrigin, safeErrorMessage } from '@/lib/security';

export async function POST(req: NextRequest) {
  const originErr = assertSameOrigin(req);
  if (originErr) return originErr;
  try {
    await destroySession();
    return NextResponse.json({ success: true }, { headers: { 'Cache-Control': 'no-store' } });
  } catch (err: unknown) {
    return NextResponse.json({ error: safeErrorMessage(err) }, { status: 500 });
  }
}

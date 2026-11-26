import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';
import { assertSameOrigin, safeErrorMessage } from '@/lib/security';
import { isValidUrl, sanitizeBio, sanitizeDisplayName, trimString } from '@/lib/validate';

function safeAsset(v: unknown): string | null | undefined {
  if (v === null) return null;
  if (typeof v !== 'string') return undefined;
  const s = v.trim();
  if (!s) return null;
  if (s.startsWith('/api/uploads/')) return s;
  if (isValidUrl(s)) return s;
  return undefined;
}

export async function POST(req: NextRequest, { params }: { params: Promise<{ username: string }> }) {
  const { username } = await params;
  const originErr = assertSameOrigin(req);
  if (originErr) return originErr;

  const currentUser = await getCurrentUser();
  if (!currentUser || currentUser.username !== username.toLowerCase()) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = await req.json().catch(() => null);
    const displayName = sanitizeDisplayName(trimString(body?.displayName, 50));
    const bioRaw = trimString(body?.bio, 160);
    const websiteRaw = trimString(body?.website, 200);
    const avatar = safeAsset(body?.avatar);
    const banner = safeAsset(body?.banner);

    if (websiteRaw && !isValidUrl(websiteRaw)) {
      return NextResponse.json({ error: 'Website must be a valid http/https URL' }, { status: 400 });
    }
    if (body?.avatar !== undefined && avatar === undefined) return NextResponse.json({ error: 'Invalid avatar URL' }, { status: 400 });
    if (body?.banner !== undefined && banner === undefined) return NextResponse.json({ error: 'Invalid banner URL' }, { status: 400 });

    const data: any = {
      displayName: displayName || currentUser.displayName,
      bio: bioRaw ? sanitizeBio(bioRaw) : null,
      website: websiteRaw || null,
    };
    if (avatar !== undefined) data.avatar = avatar;
    if (banner !== undefined) data.banner = banner;

    const updated = await prisma.user.update({
      where: { id: currentUser.id },
      data,
      select: { id: true, username: true, displayName: true, bio: true, website: true, avatar: true, banner: true, role: true, createdAt: true },
    });

    return NextResponse.json({ success: true, user: updated }, { headers: { 'Cache-Control': 'no-store' } });
  } catch (err: unknown) {
    return NextResponse.json({ error: safeErrorMessage(err) }, { status: 500 });
  }
}
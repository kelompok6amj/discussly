import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';
import { assertSameOrigin, safeErrorMessage } from '@/lib/security';
import { isValidUrl, sanitizeBio, sanitizeDisplayName, trimString } from '@/lib/validate';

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

    if (websiteRaw && !isValidUrl(websiteRaw)) {
      return NextResponse.json({ error: 'Website must be a valid http/https URL' }, { status: 400 });
    }

    const updated = await prisma.user.update({
      where: { id: currentUser.id },
      data: {
        displayName: displayName || currentUser.displayName,
        bio: bioRaw ? sanitizeBio(bioRaw) : null,
        website: websiteRaw || null,
      },
      select: { id: true, username: true, displayName: true, bio: true, website: true, avatar: true, role: true, createdAt: true },
    });

    return NextResponse.json({ success: true, user: updated }, { headers: { 'Cache-Control': 'no-store' } });
  } catch (err: unknown) {
    return NextResponse.json({ error: safeErrorMessage(err) }, { status: 500 });
  }
}

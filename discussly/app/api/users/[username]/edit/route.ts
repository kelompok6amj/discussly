import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';

export async function POST(req: Request, { params }: { params: { username: string } }) {
  const currentUser = await getCurrentUser();
  if (!currentUser || currentUser.username !== params.username.toLowerCase()) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { displayName, bio, website } = await req.json();

  const updated = await prisma.user.update({
    where: { id: currentUser.id },
    data: {
      displayName: displayName?.trim() || currentUser.displayName,
      bio: bio?.trim() || null,
      website: website?.trim() || null,
    },
  });

  return NextResponse.json({ success: true, user: updated });
}

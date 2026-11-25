import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { postId, reportedUserId, reason } = await req.json();
  if (!reason?.trim()) return NextResponse.json({ error: 'Reason required' }, { status: 400 });

  const report = await prisma.report.create({
    data: {
      reporterId: user.id,
      postId: postId || null,
      reportedUserId: reportedUserId || null,
      reason: reason.trim(),
    },
  });

  return NextResponse.json({ report });
}

export async function GET() {
  const user = await getCurrentUser();
  if (!user || user.role !== 'admin') {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const reports = await prisma.report.findMany({
    orderBy: { createdAt: 'desc' },
    take: 50,
  });

  return NextResponse.json({ reports });
}

export async function PATCH(req: Request) {
  const user = await getCurrentUser();
  if (!user || user.role !== 'admin') {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const { reportId, status } = await req.json();
  const updated = await prisma.report.update({
    where: { id: reportId },
    data: { status },
  });

  return NextResponse.json({ report: updated });
}

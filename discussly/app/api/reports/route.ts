import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';
import { assertSameOrigin, getClientIp, rateLimit, rateLimitResponse, safeErrorMessage } from '@/lib/security';
import { sanitizeReason } from '@/lib/validate';

const REPORT_STATUSES = new Set(['PENDING', 'RESOLVED', 'DISMISSED']);

export async function POST(req: NextRequest) {
  const originErr = assertSameOrigin(req);
  if (originErr) return originErr;

  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const rl = rateLimit(`report:${user.id}:${getClientIp(req)}`, 20, 10 * 60_000);
  if (!rl.ok) return rateLimitResponse(rl.resetAt);

  try {
    const body = await req.json().catch(() => null);
    const postId = typeof body?.postId === 'string' ? body.postId : null;
    const reportedUserId = typeof body?.reportedUserId === 'string' ? body.reportedUserId : null;
    const reason = sanitizeReason(body?.reason);
    if (!reason) return NextResponse.json({ error: 'Reason required' }, { status: 400 });
    if (!postId && !reportedUserId) return NextResponse.json({ error: 'Report target required' }, { status: 400 });

    const report = await prisma.report.create({
      data: { reporterId: user.id, postId, reportedUserId, reason },
    });

    return NextResponse.json({ report }, { headers: { 'Cache-Control': 'no-store' } });
  } catch (err: unknown) {
    return NextResponse.json({ error: safeErrorMessage(err) }, { status: 500 });
  }
}

export async function GET() {
  const user = await getCurrentUser();
  if (!user || user.role !== 'admin') {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403, headers: { 'Cache-Control': 'no-store' } });
  }

  const reports = await prisma.report.findMany({
    orderBy: { createdAt: 'desc' },
    take: 100,
  });

  return NextResponse.json({ reports }, { headers: { 'Cache-Control': 'no-store' } });
}

export async function PATCH(req: NextRequest) {
  const originErr = assertSameOrigin(req);
  if (originErr) return originErr;

  const user = await getCurrentUser();
  if (!user || user.role !== 'admin') {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403, headers: { 'Cache-Control': 'no-store' } });
  }

  try {
    const body = await req.json().catch(() => null);
    const reportId = typeof body?.reportId === 'string' ? body.reportId : '';
    const status = typeof body?.status === 'string' ? body.status.toUpperCase() : '';
    if (!reportId || !REPORT_STATUSES.has(status)) {
      return NextResponse.json({ error: 'Invalid request' }, { status: 400 });
    }

    const updated = await prisma.$transaction(async (tx) => {
      const report = await tx.report.update({
        where: { id: reportId },
        data: { status },
      });
      await tx.moderationAction.create({
        data: {
          actorId: user.id,
          action: `REPORT_${status}`,
          targetType: report.postId ? 'POST_REPORT' : 'USER_REPORT',
          targetId: reportId,
          details: JSON.stringify({ reportId, status, postId: report.postId, reportedUserId: report.reportedUserId }),
        },
      });
      return report;
    });

    return NextResponse.json({ report: updated }, { headers: { 'Cache-Control': 'no-store' } });
  } catch (err: unknown) {
    return NextResponse.json({ error: safeErrorMessage(err) }, { status: 500 });
  }
}

import { prisma } from './db';

export async function getBlockedUserIds(userId?: string | null): Promise<string[]> {
  if (!userId) return [];
  const rows = await prisma.block.findMany({
    where: { OR: [{ blockerId: userId }, { blockedId: userId }] },
    select: { blockerId: true, blockedId: true },
  });
  const ids = new Set<string>();
  for (const r of rows) {
    ids.add(r.blockerId === userId ? r.blockedId : r.blockerId);
  }
  return Array.from(ids);
}

export async function isBlockedEitherWay(a?: string | null, b?: string | null): Promise<boolean> {
  if (!a || !b) return false;
  if (a === b) return false;
  const row = await prisma.block.findFirst({
    where: { OR: [{ blockerId: a, blockedId: b }, { blockerId: b, blockedId: a }] },
    select: { id: true },
  });
  return !!row;
}

export function excludeBlockedAuthorWhere(blockedIds: string[]) {
  if (!blockedIds.length) return {};
  return { authorId: { notIn: blockedIds } };
}

#!/bin/bash
# Rollback: delete all synth2_* filler accounts + extra VIP data.
# Never touches synth_* (first seed), 12 original VIPs, or real users.
const { PrismaClient } = require('@prisma/client');
const { VIP_EXTRA } = require('./seed_more_data.js');

const p = new PrismaClient({ log: ['error'] });

async function main() {
  const vipUsernames = VIP_EXTRA.map(v => v.username);
  const users = await p.user.findMany({
    where: { OR: [{ username: { startsWith: 'synth2_' } }, { username: { in: vipUsernames } }] },
    select: { id: true },
  });
  const ids = users.map(u => u.id);
  console.log(`TARGET_USERS=${ids.length}`);
  if (!ids.length) { console.log('NOTHING_TO_DELETE'); return; }

  const seededPosts = await p.post.findMany({ where: { authorId: { in: ids } }, select: { id: true } });
  const postIds = seededPosts.map(r => r.id);
  let d = await p.like.deleteMany({ where: { OR: [{ userId: { in: ids } }, { postId: { in: postIds } }] } });
  console.log(`DELETED_LIKES=${d.count}`);
  d = await p.repost.deleteMany({ where: { OR: [{ userId: { in: ids } }, { postId: { in: postIds } }] } });
  console.log(`DELETED_REPOSTS=${d.count}`);
  d = await p.post.deleteMany({ where: { parentId: { in: postIds } } }).catch(() => ({ count: 0 }));
  console.log(`DELETED_REPLIES=${d.count}`);
  d = await p.follow.deleteMany({ where: { OR: [{ followerId: { in: ids } }, { followingId: { in: ids } }] } });
  console.log(`DELETED_FOLLOWS=${d.count}`);
  d = await p.post.deleteMany({ where: { authorId: { in: ids } } });
  console.log(`DELETED_POSTS=${d.count}`);
  d = await p.user.deleteMany({ where: { id: { in: ids } } });
  console.log(`DELETED_USERS=${d.count}`);
  console.log('ROLLBACK_OK');
}

main()
  .catch(e => { console.error('ROLLBACK_ERR', e.message); process.exit(1); })
  .finally(async () => { await p.$disconnect(); });

// Rollback: delete all synthetic seed data (followers, posts, likes, users).
// Only touches synth_* users and the 12 VIP usernames — never real users.
const { PrismaClient } = require('@prisma/client');
const { VIPS } = require('./seed_data.js');

const p = new PrismaClient({ log: ['error'] });

async function main() {
  const vipUsernames = VIPS.map(v => v.username);
  // IDs of everything seeded
  const users = await p.user.findMany({
    where: { OR: [{ username: { startsWith: 'synth_' } }, { username: { in: vipUsernames } }] },
    select: { id: true },
  });
  const ids = users.map(u => u.id);
  console.log(`TARGET_USERS=${ids.length}`);
  if (!ids.length) { console.log('NOTHING_TO_DELETE'); return; }

  // Likes by or on seeded users' posts
  const seededPosts = await p.post.findMany({ where: { authorId: { in: ids } }, select: { id: true } });
  const postIds = seededPosts.map(r => r.id);
  let d = await p.like.deleteMany({ where: { OR: [{ userId: { in: ids } }, { postId: { in: postIds } }] } });
  console.log(`DELETED_LIKES=${d.count}`);
  d = await p.bookmark.deleteMany({ where: { userId: { in: ids } } }).catch(() => ({ count: 0 }));
  console.log(`DELETED_BOOKMARKS=${d.count}`);
  d = await p.repost.deleteMany({ where: { OR: [{ userId: { in: ids } }, { postId: { in: postIds } }] } });
  console.log(`DELETED_REPOSTS=${d.count}`);
  // Replies pointing at seeded posts (not authored by seeded users)
  d = await p.post.deleteMany({ where: { parentId: { in: postIds }, authorId: { notIn: ids } } });
  console.log(`DELETED_FOREIGN_REPLIES=${d.count}`);
  d = await p.follow.deleteMany({ where: { OR: [{ followerId: { in: ids } }, { followingId: { in: ids } }] } });
  console.log(`DELETED_FOLLOWS=${d.count}`);
  d = await p.post.deleteMany({ where: { authorId: { in: ids } } });
  console.log(`DELETED_POSTS=${d.count}`);
  // Notifications referencing seeded actors are dropped with cascade if any
  d = await p.notification.deleteMany({ where: { OR: [{ userId: { in: ids } }, { actorId: { in: ids } }] } }).catch(() => ({ count: 0 }));
  console.log(`DELETED_NOTIFICATIONS=${d.count}`);
  d = await p.user.deleteMany({ where: { id: { in: ids } } });
  console.log(`DELETED_USERS=${d.count}`);
  console.log('ROLLBACK_OK');
}

main()
  .catch(e => { console.error('ROLLBACK_ERR', e.message); process.exit(1); })
  .finally(async () => { await p.$disconnect(); });

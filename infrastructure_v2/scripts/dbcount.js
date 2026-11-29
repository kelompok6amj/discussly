const { PrismaClient } = require('@prisma/client');
const p = new PrismaClient();
(async () => {
  console.log('User count:', await p.user.count());
  console.log('Post count:', await p.post.count());
  console.log('Session count:', await p.session.count());
  await p.$disconnect();
})().catch(e => { console.error('DBERR', e.message); process.exit(1); });

// Create or promote an admin user.
// Usage on VPS:  ADMIN_PASSWORD='...' ADMIN_USERNAME='...' node create_admin.js
// Password is REQUIRED via env — never hardcoded. Hash uses bcrypt cost 10.
const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const username = (process.env.ADMIN_USERNAME || 'admin').toLowerCase();
const password = process.env.ADMIN_PASSWORD;

if (!password || password.length < 8) {
  console.error('ERR: set ADMIN_PASSWORD env (min 8 chars). Example: ADMIN_PASSWORD=\'s3cret\' node create_admin.js');
  process.exit(1);
}

const p = new PrismaClient();
(async () => {
  const hash = await bcrypt.hash(password, 10);
  const data = {
    username,
    email: process.env.ADMIN_EMAIL || `${username}@discussly.test`,
    passwordHash: hash,
    displayName: process.env.ADMIN_DISPLAY || 'Administrator',
    role: 'admin',
  };
  const existing = await p.user.findUnique({ where: { username } });
  if (existing) {
    await p.user.update({ where: { username }, data: { passwordHash: hash, role: 'admin' } });
    console.log(`UPDATED existing user "${username}" (role=admin, password reset)`);
  } else {
    const u = await p.user.create({ data });
    console.log(`CREATED admin user id=${u.id} username=${u.username} role=${u.role}`);
  }
  const check = await p.user.findUnique({ where: { username }, select: { username: true, role: true, isSuspended: true } });
  console.log('VERIFY:', JSON.stringify(check));
  await p.$disconnect();
})().catch(e => { console.error('ERR', e.message); process.exit(1); });

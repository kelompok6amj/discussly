const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding Discussly database...');

  const passHash = await bcrypt.hash('Discussly_Admin_2026!', 10);
  const userPassHash = await bcrypt.hash('Demo_Password_2026!', 10);

  // 1. Create Admin
  const admin = await prisma.user.upsert({
    where: { username: 'admin' },
    update: {},
    create: {
      username: 'admin',
      email: 'admin@discussly.test',
      displayName: 'Discussly Admin',
      bio: 'Official Discussly Platform Administrator & System Operator.',
      passwordHash: passHash,
      role: 'admin',
      website: 'https://discussly.test',
    },
  });

  // 2. Create Demo Users
  const alex = await prisma.user.upsert({
    where: { username: 'alex' },
    update: {},
    create: {
      username: 'alex',
      email: 'alex@discussly.test',
      displayName: 'Alex Rivers',
      bio: 'Systems architect & distributed caching enthusiast. Building resilient web infrastructure.',
      passwordHash: userPassHash,
      role: 'user',
    },
  });

  const sarah = await prisma.user.upsert({
    where: { username: 'sarah' },
    update: {},
    create: {
      username: 'sarah',
      email: 'sarah@discussly.test',
      displayName: 'Sarah Chen',
      bio: 'Full-stack engineer. Exploring Next.js, Varnish HTTP caching, and HAProxy.',
      passwordHash: userPassHash,
      role: 'user',
    },
  });

  // 3. Follow relations
  await prisma.follow.upsert({
    where: { followerId_followingId: { followerId: sarah.id, followingId: alex.id } },
    update: {},
    create: { followerId: sarah.id, followingId: alex.id },
  }).catch(() => {});

  await prisma.follow.upsert({
    where: { followerId_followingId: { followerId: admin.id, followingId: sarah.id } },
    update: {},
    create: { followerId: admin.id, followingId: sarah.id },
  }).catch(() => {});

  // 4. Create sample threads
  const post1 = await prisma.post.create({
    data: {
      content: 'Welcome to Discussly! A modern, minimalist web discussion forum engineered with multi-layer caching, HAProxy load balancing, and Varnish HTTP accelerator.',
      authorId: admin.id,
    },
  });

  const post2 = await prisma.post.create({
    data: {
      content: 'Testing out the multi-layer caching on Discussly: Browser Cache -> Varnish Reverse Proxy -> Memcached App Cache. The response latency is ultra low!',
      authorId: alex.id,
    },
  });

  // 5. Create a reply
  await prisma.post.create({
    data: {
      content: 'Impressive setup! How does the load balancing between Apache instances perform under concurrency?',
      authorId: sarah.id,
      parentPostId: post2.id,
    },
  });

  // 6. Likes
  await prisma.like.create({
    data: { userId: sarah.id, postId: post1.id },
  }).catch(() => {});

  await prisma.like.create({
    data: { userId: admin.id, postId: post2.id },
  }).catch(() => {});

  console.log('Database seeded successfully!');
}

main()
  .catch(e => { console.error(e); process.exit(1); })
  .finally(async () => { await prisma.$disconnect(); });

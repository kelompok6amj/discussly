// Synthetic profile seeder — run on VPS inside /opt/discussly/app as the
// `discussly` user with DATABASE_URL set. Idempotent (skipDuplicates).
// Usage: node seed_profiles.js
const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');
const { buildFollowPlan, VIP_TARGETS } = require('./seed-plan.js');
const { VIPS, VIP_POSTS, FILLER_POSTS } = require('./seed_data.js');

const p = new PrismaClient({ log: ['error'] });

// Shared password hash for all filler accounts (random 24-char, never printed).
const FILLER_HASH = bcrypt.hashSync(require('crypto').randomBytes(18).toString('hex'), 10);
const VIP_HASH = bcrypt.hashSync(require('crypto').randomBytes(18).toString('hex'), 10);

// Deterministic filler names (seeded mulberry32, same as planner).
function mulberry32(seed) {
  return function () {
    let t = (seed += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rand = mulberry32(7);
const FIRST = ['Adi', 'Budi', 'Citra', 'Dewi', 'Eka', 'Fajar', 'Gita', 'Hana', 'Iqbal', 'Joko', 'Kiki', 'Lina', 'Maya', 'Nanda', 'Oki', 'Putri', 'Rizky', 'Sari', 'Tono', 'Umi', 'Vina', 'Wahyu', 'Yani', 'Zaki'];
const LAST = ['Pratama', 'Wijaya', 'Saputra', 'Nugroho', 'Ramadhan', 'Kusuma', 'Santoso', 'Hidayat', 'Maulana', 'Firmansyah', 'Anggraini', 'Permata', 'Utami', 'Wulandari', 'Setiawan'];
const randInt = (min, max) => min + Math.floor(rand() * (max - min + 1));

function fillerName(i) {
  const fn = FIRST[Math.floor(rand() * FIRST.length)];
  const ln = LAST[Math.floor(rand() * LAST.length)];
  return `${fn} ${ln}`;
}

async function main() {
  // ---- Phase 1: upsert 12 VIPs (existing users with same username keep their id)
  const vipIds = {};
  for (const v of VIPS) {
    const data = {
      username: v.username,
      email: `${v.username}@example.id`,
      passwordHash: VIP_HASH,
      displayName: v.displayName,
      bio: v.bio,
      role: 'user',
    };
    const u = await p.user.upsert({
      where: { username: v.username },
      update: { displayName: v.displayName, bio: v.bio }, // never touch passwordHash of existing
      create: data,
    });
    vipIds[v.username] = u.id;
  }
  console.log(`PHASE1_VIPS=${Object.keys(vipIds).length}`);

  // ---- Phase 2: create filler accounts in batches of 5000
  // Usernames MUST match plan names exactly (synth_000000..synth_NNNNNN),
  // otherwise Phase 3 lookups miss and follower targets fall short.
  const plan = buildFollowPlan(VIP_TARGETS);
  const planNames = Object.keys(plan.perFiller);
  const fillerCount = planNames.length;
  const BATCH = 5000;
  for (let start = 0; start < fillerCount; start += BATCH) {
    const end = Math.min(start + BATCH, fillerCount);
    const rows = [];
    for (let i = start; i < end; i++) {
      const uname = planNames[i];
      rows.push({
        username: uname,
        email: `${uname}@example.id`,
        passwordHash: FILLER_HASH,
        displayName: fillerName(i),
        bio: null,
        role: 'user',
      });
    }
    const res = await p.user.createMany({ data: rows, skipDuplicates: true });
    console.log(`PHASE2_USERS_BATCH start=${start} created=${res.count}`);
  }
  // Fetch back filler ids (all synth_* users, exact plan names)
  const fillers = await p.user.findMany({
    where: { username: { startsWith: 'synth_' } },
    select: { id: true, username: true },
  });
  console.log(`PHASE2_TOTAL_FILLERS=${fillers.length}`);

  // ---- Phase 3: Follows per plan (batches of 5000)
  const followRows = [];
  const fillerByName = new Map(fillers.map(f => [f.username, f.id]));
  for (const [fname, vips] of Object.entries(plan.perFiller)) {
    const fid = fillerByName.get(fname);
    if (!fid) continue;
    for (const v of vips) {
      const vid = vipIds[v];
      if (vid) followRows.push({ followerId: fid, followingId: vid });
    }
  }
  const fillerIds = fillers.map(f => f.id);
  console.log(`PHASE3_FOLLOW_ROWS_PLANNED=${followRows.length}`);
  for (let i = 0; i < followRows.length; i += BATCH) {
    const chunk = followRows.slice(i, i + BATCH);
    const res = await p.follow.createMany({ data: chunk, skipDuplicates: true });
    process.stdout.write(`follow_batch_${i}=${res.count} `);
  }
  console.log('\nPHASE3_DONE');

  // ---- Phase 4: VIP posts (staggered createdAt over past 30 days)
  let postCount = 0;
  for (const [uname, posts] of Object.entries(VIP_POSTS)) {
    const uid = vipIds[uname];
    if (!uid) continue;
    for (let i = 0; i < posts.length; i++) {
      const spec = posts[i];
      const createdAt = new Date(Date.now() - (i * 3 + randInt(0, 2)) * 86400000 - randInt(0, 82800) * 1000);
      const existing = await p.post.findFirst({
        where: { authorId: uid, content: spec.content },
        select: { id: true },
      });
      if (existing) { postCount++; continue; }
      await p.post.create({
        data: {
          content: spec.content,
          mediaUrl: spec.mediaUrl || null,
          authorId: uid,
          createdAt,
        },
      });
      postCount++;
    }
  }
  console.log(`PHASE4_VIP_POSTS=${postCount}`);

  // ---- Phase 5: filler posts (a handful, staggered)
  const fillerPostTarget = Math.min(FILLER_POSTS.length, 18);
  let fillerPostCount = 0;
  for (let i = 0; i < fillerPostTarget && i < fillerIds.length; i++) {
    const uid = fillerIds[i * 7 % fillerIds.length];
    const content = FILLER_POSTS[i % FILLER_POSTS.length];
    const existing = await p.post.findFirst({ where: { authorId: uid, content }, select: { id: true } });
    if (existing) { fillerPostCount++; continue; }
    await p.post.create({
      data: { content, authorId: uid, createdAt: new Date(Date.now() - randInt(1, 20) * 86400000) },
    });
    fillerPostCount++;
  }
  console.log(`PHASE5_FILLER_POSTS=${fillerPostCount}`);

  // ---- Phase 6: likes on VIP posts (a few hundred, deterministic subset)
  const vipPostIds = (await p.post.findMany({
    where: { authorId: { in: Object.values(vipIds) } },
    select: { id: true },
  })).map(r => r.id);
  let likeCount = 0;
  const LIKE_TARGET = 400;
  for (let i = 0; i < LIKE_TARGET && i < fillerIds.length; i++) {
    const uid = fillerIds[(i * 13) % fillerIds.length];
    const pid = vipPostIds[(i * 7) % vipPostIds.length];
    const existing = await p.like.findUnique({ where: { userId_postId: { userId: uid, postId: pid } } });
    if (!existing) {
      await p.like.create({ data: { userId: uid, postId: pid } });
      likeCount++;
    }
  }
  console.log(`PHASE6_LIKES=${likeCount}`);

  // ---- Phase 7: a few replies between VIPs (thread lines in detail page)
  const jokowiPost = await p.post.findFirst({ where: { authorId: vipIds['jokowi'], content: { contains: 'IKN tahap dua' } }, select: { id: true } });
  const rkPost = await p.post.findFirst({ where: { authorId: vipIds['ridwankamil'], content: { contains: 'Desain kota' } }, select: { id: true } });
  const prabowoPost = await p.post.findFirst({ where: { authorId: vipIds['prabowo'], content: { contains: 'Kemandirian pangan' } }, select: { id: true } });
  const replies = [
    { parent: jokowiPost?.id, authorId: vipIds['gibran'], content: 'Semangat Pak! Kami dukung penuh dari kementerian.' },
    { parent: jokowiPost?.id, authorId: vipIds['puan'], content: 'DPR siap mendukung anggaran lanjutan.' },
    { parent: rkPost?.id, authorId: vipIds['gibran'], content: 'Setuju banget, pejalan kaki sering terlupakan.' },
    { parent: prabowoPost?.id, authorId: vipIds['ganjar'], content: 'Jateng ikut gerakan swasembada.' },
    { parent: prabowoPost?.id, authorId: vipIds['anies'], content: 'Ide yang bagus, perlu kolaborasi lintas daerah.' },
  ];
  let replyCount = 0;
  for (const r of replies) {
    if (!r.parent) continue;
    const existing = await p.post.findFirst({ where: { authorId: r.authorId, content: r.content }, select: { id: true } });
    if (existing) { replyCount++; continue; }
    await p.post.create({ data: { content: r.content, authorId: r.authorId, parentPostId: r.parent } });
    replyCount++;
  }
  console.log(`PHASE7_REPLIES=${replyCount}`);

  // ---- Final: report follower counts per VIP
  for (const v of VIPS) {
    const c = await p.follow.count({ where: { followingId: vipIds[v.username] } });
    const target = VIP_TARGETS[v.username];
    const ok = c === target ? 'OK' : `MISMATCH(target=${target})`;
    console.log(`FOLLOWERS ${v.username}=${c} ${ok}`);
  }
  console.log('SEED_OK');
}

main()
  .catch(e => { console.error('SEED_ERR', e.message); process.exit(1); })
  .finally(async () => { await p.$disconnect(); });

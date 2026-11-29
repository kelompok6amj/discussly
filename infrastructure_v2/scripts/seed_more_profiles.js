// Seed additional VIP profiles + followers, reusing buildFollowPlan.
// Idempotent: skips existing posts/follows/likes, upserts users by username.
// Usage on VPS: node seed_more_profiles.js (with seed_more_data.js + seed-plan.js)
const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');
const crypto = require('crypto');
const { buildFollowPlan } = require('./seed-plan.js');
const { VIP_EXTRA, VIP_EXTRA_TARGETS } = require('./seed_more_data.js');

const p = new PrismaClient({ log: ['error'] });
const VIP_HASH = bcrypt.hashSync(crypto.randomBytes(18).toString('hex'), 10);
const FILLER_HASH = bcrypt.hashSync(crypto.randomBytes(18).toString('hex'), 10);

function mulberry32(seed) {
  return function () {
    let t = (seed += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rand = mulberry32(99);
const FIRST = ['Andi', 'Bagas', 'Cindy', 'Damar', 'Elsa', 'Fikri', 'Gilang', 'Hesti', 'Ilham', 'Jasmine', 'Kevin', 'Laras', 'Miko', 'Nadia', 'Oscar', 'Pandu', 'Rani', 'Salsa', 'Tegar', 'Ulfa', 'Vira', 'Wikan', 'Yoga', 'Zahra'];
const LAST = ['Pratama', 'Wijaya', 'Saputra', 'Nugroho', 'Ramadhan', 'Kusuma', 'Santoso', 'Hidayat', 'Maulana', 'Firmansyah', 'Anggraini', 'Permata', 'Utami', 'Wulandari', 'Setiawan'];
const randInt = (min, max) => min + Math.floor(rand() * (max - min + 1));
function fillerName(i) {
  const fn = FIRST[Math.floor(rand() * FIRST.length)];
  const ln = LAST[Math.floor(rand() * LAST.length)];
  return `${fn} ${ln}`;
}

// 2-3 realistic posts per extra VIP
const POSTS = {
  rvmawar: ['Track baru rilis Jumat. Sabar ya.', 'Terima kasih yang sudah datang kemarin, Surabaya luar biasa.'],
  nadin: ['Tur 10 kota selesai. Terima kasih semua.', 'Kucing di studio lagi ngejoint mixing.'],
  hindia: ['Album ketiga sedang disiapkan. Doakan.', 'Lagu lama masih lebih banyak didengar daripada yang baru, menarik.'],
  pamungkas: ['Sesi rekaman dini hari. Mood terbaik.', 'Gitar sudah disetel, panggung menanti.'],
  tulus: ['Terima kasih, semoga sehat selalu.', 'Lagu baru, next week.'],
  dewa19: ['Retrovestival nanti kami datang.', 'Terima kasih 30 tahun bersama.'],
  sheilaon7: ['Jogja, sampai jumpa Sabtu.', 'Sepatu yang lama masih layak dipakai.'],
  wanaseq: ['Cover dance baru upload, cek bio.', 'Kangennya stage.'],
  pssi: ['Laga kualifikasi berikutnya di Jakarta. Dukung terus.', 'Skadron Garuda diumumkan Jumat.'],
  timnas_id: ['MENANG! Garuda di langit Jakarta.', 'Tiket laga berikutnya sudah sold out.'],
  jonathan_christie: ['Semifinal nanti jam 19.00. Doakan.', 'Latihan pagi, fisik prima.'],
  greedy: ['Generasi baru bulu tangkis semakin tajam.', 'Anak-anak muda, terus berlatih.'],
  kompas: ['BREAKING: Inflasi Q3 tercatat 2,8%. Detail di situs.', 'Analisis pilihan umum serentak, baca selengkapnya.'],
  detikcom: ['Update terkini cuaca ekstrem di Jateng.', 'Harga BBM di cek, cek selengkapnya.'],
  cnbc_id: ['IHSG dibuka menguat 0,6%.', 'Rupiah stabil di kisaran 15.700.'],
  kemenkeu: ['Realisasi APBN semester ini sesuai target.', 'Insentif pajak UMKM diperpanjang.'],
  kemendikbud: ['Beasiswa pendidikan 2026 dibuka minggu depan.', 'Kurikulum merdeka terus dievaluasi.'],
  bpjs_kesehatan: ['Layanan peserta 24 jam. Cek aplikasi Mobile JKN.', 'Refurbishment layanan selesai di 12 cabang.'],
  gojek: ['Promo GoFood weekend, cek aplikasi.', 'Fitur baru: GoPay Later naik limit.'],
  tokopedia: ['Kamis Ada Diskon, jangan lewatkan.', 'Fitur Tanya Seller resmi rilis.'],
  shopee_id: ['Flash Sale jam 12 malam!', 'Gratis ongkir xtra, cek voucher.'],
  traveloka: ['Promo tiket domestic mulai 350 ribu.', 'Xperience baru: nikmati liburan hemat.'],
  bukalapak: ['Buka Lapak 2026, siapkan tokomu.', 'Dana analit tentang jualan online.'],
  rektor_ugm: ['Wisuda periode ini dihadiri 3.200 lulusan.', 'Kampus siap mendukung penelitian mahasiswa.'],
  rektor_ui: ['Selamat kepada 120 penerima cum laude.', 'Seminar nasional pendaftaran dibuka.'],
  rektor_itb: ['Open house fakultas teknologi Sabtu ini.', 'Kolaborasi industri terus kami perkuat.'],
  hmj_ti: ['TechFest 2026 panitia dibuka!', 'Workshop Docker gratis buat member.'],
  lab_r209: ['Server baru up, SSH port diubah.', 'Demo cluster jumat, siapa saja boleh datang.'],
  dosen_rektor: ['Paper mahasiswa bimbingan diterima di konferensi internasional.', 'Kelas PPL jam 10 pindah ruang 305.'],
  chef_juna: ['Menu degustation baru, 7 course.', 'Bumbu yang tepat itu sabar.'],
  rasyah: ['Vlog keluarga sudah upload.', 'Resep dapur sederhana, cek IG.'],
  attna: ['Merch baru drop Jumat.', 'Keluarga besar pengusaha muda.'],
  pratama_arif: ['Esai baru tentang platform economy.', 'Buku sedang ditulis, doakan.'],
};

const LIKES_TARGET = 600;

async function main() {
  // ---- Phase 1: upsert extra VIPs (12 exist? no, all new except any clashes)
  const vipIds = {};
  for (const v of VIP_EXTRA) {
    const u = await p.user.upsert({
      where: { username: v.username },
      update: { displayName: v.displayName, bio: v.bio },
      create: {
        username: v.username,
        email: `${v.username}@example.id`,
        passwordHash: VIP_HASH,
        displayName: v.displayName,
        bio: v.bio,
        role: 'user',
      },
    });
    vipIds[v.username] = u.id;
  }
  console.log(`PHASE1_VIP_EXTRA=${Object.keys(vipIds).length}`);

  // ---- Phase 2: plan new filler accounts (names must not clash with synth_*)
  const plan = buildFollowPlan(VIP_EXTRA_TARGETS);
  const planNames = Object.keys(plan.perFiller);
  // Rename plan fillers with prefix "synth2_" to avoid clashing with synth_*
  const renamedPlan = {};
  for (const [k, vips] of Object.entries(plan.perFiller)) {
    renamedPlan[k.replace('synth_', 'synth2_')] = vips;
  }
  const fillerNames = Object.keys(renamedPlan);
  const BATCH = 5000;
  for (let start = 0; start < fillerNames.length; start += BATCH) {
    const rows = [];
    for (let i = start; i < Math.min(start + BATCH, fillerNames.length); i++) {
      const uname = fillerNames[i];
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
    console.log(`PHASE2_BATCH start=${start} created=${res.count}`);
  }
  const fillers = await p.user.findMany({
    where: { username: { startsWith: 'synth2_' } },
    select: { id: true, username: true },
  });
  console.log(`PHASE2_TOTAL_FILLERS=${fillers.length}`);

  // ---- Phase 3: follows per renamed plan
  const fillerByName = new Map(fillers.map(f => [f.username, f.id]));
  const followRows = [];
  for (const [fname, vips] of Object.entries(renamedPlan)) {
    const fid = fillerByName.get(fname);
    if (!fid) continue;
    for (const v of vips) {
      const vid = vipIds[v];
      if (vid) followRows.push({ followerId: fid, followingId: vid });
    }
  }
  console.log(`PHASE3_ROWS_PLANNED=${followRows.length}`);
  for (let i = 0; i < followRows.length; i += BATCH) {
    const chunk = followRows.slice(i, i + BATCH);
    const res = await p.follow.createMany({ data: chunk, skipDuplicates: true });
    process.stdout.write(`fb${i}=${res.count} `);
  }
  console.log('\nPHASE3_DONE');

  // ---- Phase 4: VIP posts
  let postCount = 0;
  for (const [uname, posts] of Object.entries(POSTS)) {
    const uid = vipIds[uname];
    if (!uid) continue;
    for (let i = 0; i < posts.length; i++) {
      const content = posts[i];
      const existing = await p.post.findFirst({ where: { authorId: uid, content }, select: { id: true } });
      if (existing) { postCount++; continue; }
      await p.post.create({
        data: { content, authorId: uid, createdAt: new Date(Date.now() - (i * 2 + randInt(0, 2)) * 86400000 - randInt(0, 82800) * 1000) },
      });
      postCount++;
    }
  }
  console.log(`PHASE4_VIP_POSTS=${postCount}`);

  // ---- Phase 5: filler posts (18, unique to synth2)
  const FILLER_POSTS2 = [
    'hari ini panas banget',
    'rapat panitia selesai jam 9 malem',
    'nasi uduk depan kampus juara',
    'hujan galak di konko',
    'sidang skripsi lancar, alhamdulillah',
    'skripsi bab 3 akhirnya lolos',
    'bu dosen kasih tugas lagi',
    'laporan praktikum tinggal print',
    'kendaraan mengeluarkan asap hitam',
    'beli kopi sachet 3 dus, hemat',
    'nongkrong di taman kampus',
    'kuliah online sampai jam 11',
    'lottery hadiah speaker, semoga',
    'deadline tugas besok pagi',
    'project kelompok 4 orang, 1 yang kerja',
    'server lab mati lagi',
    'angkutan umum macet total',
    'kampus bagus banget hari ini',
  ];
  let fillerPostCount = 0;
  for (let i = 0; i < FILLER_POSTS2.length && i < fillers.length; i++) {
    const uid = fillers[(i * 11) % fillers.length].id;
    const content = FILLER_POSTS2[i];
    const existing = await p.post.findFirst({ where: { authorId: uid, content }, select: { id: true } });
    if (existing) { fillerPostCount++; continue; }
    await p.post.create({
      data: { content, authorId: uid, createdAt: new Date(Date.now() - randInt(1, 15) * 86400000) },
    });
    fillerPostCount++;
  }
  console.log(`PHASE5_FILLER_POSTS=${fillerPostCount}`);

  // ---- Phase 6: likes on the new VIP posts
  const vipPostIds = (await p.post.findMany({
    where: { authorId: { in: Object.values(vipIds) } },
    select: { id: true },
  })).map(r => r.id);
  let likeCount = 0;
  for (let i = 0; i < LIKES_TARGET && i < fillers.length; i++) {
    const uid = fillers[(i * 17) % fillers.length].id;
    const pid = vipPostIds[(i * 5) % vipPostIds.length];
    const existing = await p.like.findUnique({ where: { userId_postId: { userId: uid, postId: pid } } });
    if (!existing) {
      await p.like.create({ data: { userId: uid, postId: pid } });
      likeCount++;
    }
  }
  console.log(`PHASE6_LIKES=${likeCount}`);

  // ---- Final: follower counts
  for (const v of VIP_EXTRA) {
    const c = await p.follow.count({ where: { followingId: vipIds[v.username] } });
    const target = VIP_EXTRA_TARGETS[v.username];
    const ok = c === target ? 'OK' : `MISMATCH(target=${target})`;
    console.log(`FOLLOWERS ${v.username}=${c} ${ok}`);
  }
  console.log('SEED_MORE_OK');
}

main()
  .catch(e => { console.error('SEED_MORE_ERR', e.message); process.exit(1); })
  .finally(async () => { await p.$disconnect(); });

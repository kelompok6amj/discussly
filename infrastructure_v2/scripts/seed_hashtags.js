// Append hashtags to existing synthetic posts so Trending has real data.
// Idempotent: only appends when the post has no hashtag yet.
// Matching: content match + author synth_*/synth2_* or VIP username.
// Run: node seed_hashtags.js   |   Rollback: node seed_hashtags.js --rollback
const { PrismaClient } = require('@prisma/client');
const { VIPS } = require('./seed_data.js');

const p = new PrismaClient({ log: ['error'] });

// Hashtag pools per username (Indonesian, realistic)
const TAGS = {
  jokowi: ['#IKN', '#Infrastructure'],
  prabowo: ['#Pertanian', '#Swasembada'],
  gibran: ['#Pemuda', '#Surakarta'],
  puan: ['#DPR', '#Legislasi'],
  ahok: ['#Jakarta', '#Birokrasi'],
  ridwankamil: ['#Bandung', '#KotaKreatif'],
  ganjar: ['#Jateng', '#Inovasi'],
  anies: ['#Jakarta', '#Kebijakan'],
  baswedan: ['#Transparansi', '#Pendidikan'],
  erickthohir: ['#Ekonomi', '#Olahraga'],
  tulus: ['#MusikIndonesia', '#LaguBaru'],
  nadin: ['#MusikIndonesia', '#Tur'],
  hindia: ['#MusikIndonesia', '#AlbumBaru'],
  pamungkas: ['#MusikIndonesia', '#LiveMusic'],
  rvmawar: ['#Indie', '#Folk'],
  dewa19: ['#RockLegendaris'],
  pssi: ['#Timnas', '#Kualifikasi'],
  timnas_id: ['#TimnasDay', '#GarudaDiLangit'],
  jonathan_christie: ['#BuluTangkis', '#Semifinal'],
  greedy: ['#BuluTangkis'],
  kompas: ['#Berita', '#Inflasi'],
  detikcom: ['#BreakingNews', '#Cuaca'],
  cnbc_id: ['#IHSG', '#Ekonomi'],
  kemenkeu: ['#APBN', '#UMKM'],
  kemendikbud: ['#Beasiswa', '#KurikulumMerdeka'],
  bpjs_kesehatan: ['#BPJS', '#LayananPublik'],
  gojek: ['#GoFood', '#Promo'],
  tokopedia: ['#KamisAdaDiskon', '#ECommerce'],
  shopee_id: ['#FlashSale', '#GratisOngkir'],
  traveloka: ['#PromoTicket', '#Liburan'],
  bukalapak: ['#BukaLapak'],
  rektor_ugm: ['#WisudaUGM', '#Pendidikan'],
  rektor_ui: ['#CumLaude', '#Pendidikan'],
  rektor_itb: ['#TechFest', '#OpenHouse'],
  hmj_ti: ['#TechFest2026', '#WorkshopDocker', '#KuliahTIF'],
  dosen_rektor: ['#Konferensi', '#KuliahTIF'],
  chef_juna: ['#Kuliner', '#Degustation'],
  rasyah: ['#Vlog', '#Resep'],
  attna: ['#Merch', '#UshaMuda'],
  pratama_arif: ['#PlatformEconomy', '#Esai'],
};

// Additional generic campus tags appended to filler posts
const FILLER_TAGS = ['#KuliahTIF', '#AnakKampus', '#TechFest2026'];

const VIP_USERNAMES = new Set([...VIPS.map(v => v.username), ...Object.keys(TAGS)]);

async function main() {
  const rollback = process.argv.includes('--rollback');

  const authors = await p.user.findMany({
    where: { OR: [{ username: { startsWith: 'synth_' } }, { username: { startsWith: 'synth2_' } }, { username: { in: Object.keys(TAGS) } }] },
    select: { id: true, username: true },
  });
  const authorMap = new Map(authors.map(a => [a.id, a.username]));
  if (!authors.length) { console.log('NO_SEED_USERS'); return; }

  const posts = await p.post.findMany({
    where: { authorId: { in: authors.map(a => a.id) } },
    select: { id: true, content: true, authorId: true },
  });
  console.log(`CANDIDATE_POSTS=${posts.length}`);

  if (rollback) {
    // Strip any tag we would have appended (safe: only known tags removed)
    const allTags = new Set([
      ...Object.values(TAGS).flat(),
      ...FILLER_TAGS,
    ]);
    let stripped = 0;
    for (const post of posts) {
      const has = allTags.has((post.content.match(/#[\p{L}\p{N}_]{2,40}/gu) || [])[0]);
      if (!has) continue;
      let content = post.content;
      for (const tag of allTags) {
        const name = tag.replace('#', '');
        content = content
          .replace(new RegExp(`\\s?#${name}(?=\\s|$)`, 'gu'), '')
          .replace(/\s+$/, '')
          .replace(/\n{2,}$/, '');
      }
      content = content.trim();
      if (content !== post.content) {
        await p.post.update({ where: { id: post.id }, data: { content } });
        stripped++;
      }
    }
    console.log(`ROLLBACK_STRIPPED=${stripped}`);
    return;
  }

  let updated = 0, skipped = 0;
  for (const post of posts) {
    if (/#[\p{L}\p{N}_]{2,40}/u.test(post.content)) { skipped++; continue; }
    const uname = authorMap.get(post.authorId);
    const pool = TAGS[uname] || FILLER_TAGS;
    const isFiller = uname && (uname.startsWith('synth_') || uname.startsWith('synth2_'));
    const tags = isFiller
      ? [pool[Math.floor(Math.random() * pool.length)]]
      : pool.slice(0, 2).join(' ');
    const content = `${post.content}\n\n${tags}`;
    await p.post.update({ where: { id: post.id }, data: { content } });
    updated++;
  }
  console.log(`TAGGED=${updated} SKIPPED=${skipped}`);
}

main()
  .catch(e => { console.error(e); process.exit(1); })
  .finally(() => p.$disconnect());

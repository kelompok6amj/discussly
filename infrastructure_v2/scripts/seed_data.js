// Synthetic profile seeder — run on VPS inside /opt/discussly/app as the
// `discussly` user with DATABASE_URL set. Idempotent (skipDuplicates).
// Usage: node seed_profiles.js
const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');
const { buildFollowPlan, VIP_TARGETS } = require('./seed-plan.js');

const p = new PrismaClient({ log: ['error'] });

const VIPS = [
  { username: 'jokowi', displayName: 'Joko Widodo', bio: 'Presiden RI ke-7. Anak musik, anak kereta.' },
  { username: 'prabowo', displayName: 'Prabowo Subianto', bio: 'Petani, peternak, pecinta kucing.' },
  { username: 'gibran', displayName: 'Gibran Rakabuming', bio: 'Pengusaha, warga Surakarta.' },
  { username: 'puan', displayName: 'Puan Maharani', bio: 'Ketua DPR RI. Ibu dari tiga anak.' },
  { username: 'ahok', displayName: 'Basuki Tjahaja Purnama', bio: 'Blak-blakan itu penting.' },
  { username: 'ridwankamil', displayName: 'Ridwan Kamil', bio: 'Arsitek, desainer, ayah 3.' },
  { username: 'ganjar', displayName: 'Ganjar Pranowo', bio: 'Gubernur Jateng 2013-2023.' },
  { username: 'anies', displayName: 'Anies Baswedan', bio: 'Pengajar, mantan rektor.' },
  { username: 'bu_sari_dosen', displayName: 'Dr. Sari Wulandari', bio: 'Dosen Teknik Informatika. Riset: distributed systems.' },
  { username: 'bem_km_ft', displayName: 'BEM KM FT', bio: 'Badan Eksekutif Mahasiswa Fakultas Teknik.' },
  { username: 'raka_mahasiswa', displayName: 'Raka Pratama', bio: 'Mahasiswa TI semester 5. Suka ngop bareng.' },
  { username: 'alumni_2019', displayName: 'Alumni Teknik 2019', bio: 'Wisuda 2019. Rindu lab R-209.' },
];

const VIP_POSTS = {
  jokowi: [
    { content: 'Alhamdulillah, pembangunan IKN tahap dua berjalan sesuai target. Terima kasih kepada seluruh pekerja yang telah berjuang siang malam.', mediaUrl: '/api/uploads/seed_jokowi_1.jpg' },
    { content: 'Tadi pagi sepedahan di Istana. Sehat itu mahal, rawat sejak muda.' },
    { content: 'Semoga para pencari kerja hari ini mendapatkan yang terbaik. Jangan berhenti mengembangkan skill.', mediaUrl: '/api/uploads/seed_jokowi_2.jpg' },
    { content: 'Musik itu penyatu. Djangan lupa dengarkan lagu-lagu lokal.' },
    { content: 'Terima kasih atas doa dan dukungan seluruh rakyat Indonesia.' },
  ],
  prabowo: [
    { content: 'Petani dan peternak adalah tulang punggung bangsa. Kesejahteraan mereka prioritas kami.', mediaUrl: '/api/uploads/seed_prabowo_1.jpg' },
    { content: 'Kucing-kucing di rumah sudah makan. Sekarang giliran kita yang kerja.' },
    { content: 'Kemandirian pangan bukan wacana. Gerakan swasembada terus jalan.' },
    { content: 'Semangat untuk para pelajar yang baru saja menyelesaikan ujian.' },
  ],
  gibran: [
    { content: 'UMKM adalah tulang punggung ekonomi. Terus dukung produk lokal.', mediaUrl: null },
    { content: 'Surakarta selalu punya tempat spesial di hati saya.' },
    { content: 'Generasi muda, jangan takut memulai dari kecil.' },
    { content: 'Rapat koordinasi soal program stunting. Kita percepat.' },
  ],
  puan: [
    { content: 'DPR akan fokus pada RUU yang berdampak langsung pada rakyat.' },
    { content: 'Selamat Hari Sumpah Pemuda. Semangat persatuan terus menyala.' },
    { content: 'Ibu-ibu adalah pahlawan keluarga. Hormat untuk semua ibu.' },
  ],
  ahok: [
    { content: 'Kalau sistemnya benar, tidak ada ruang untuk mark-up.', mediaUrl: '/api/uploads/seed_ahok_1.jpg' },
    { content: 'Belitung Timur mulai panen. Alhamdulillah.' },
    { content: 'Buka-bukaan itu lebih cepat menyelesaikan masalah.' },
  ],
  ridwankamil: [
    { content: 'Desain kota yang baik itu yang merangkul pejalan kaki.', mediaUrl: '/api/uploads/seed_rk_1.jpg' },
    { content: 'Sketching malam ini. Arsitektur itu musik yang beku.' },
    { content: 'Ayah tiga anak juga butuh waktu quality. Kapan-kapan sharing lagi.' },
  ],
  ganjar: [
    { content: 'Jateng terus tumbuh. Terima kasih kepada seluruh warga.' },
    { content: 'Belajar dari desa. Banyak solusi datang dari bawah.' },
    { content: 'Semangat para pengabdi yang bertugas di pelosok.' },
  ],
  anies: [
    { content: 'Kota yang humanis dimulai dari transportasi yang layak.' },
    { content: 'Pendidikan adalah pintu. Buka selebar-lebarnya.' },
    { content: 'Diskusi hari ini dengan para mahasiswa. Semangat berpikir kritis.' },
  ],
  bu_sari_dosen: [
    { content: 'Mahasiswa yang tanya soal tugas besok: konsultasi jam 10, jangan semalam-malaman.' },
    { content: 'Paper baru terima notifikasi minor revision. Alhamdulillah.' },
    { content: 'Tips skripsi: commit kecil-kecil, jangan tunggu mood.' },
  ],
  bem_km_ft: [
    { content: 'Pendaftaran panitia techfest dibuka! Link di bio.' },
    { content: 'Rapat lanjutan persiapan lomba robotik. Semangat tim!' },
    { content: 'Jangan lupa isi survey kepuasan fasilitas kampus.' },
  ],
  raka_mahasiswa: [
    { content: 'Akhirnya deploy jalan juga. Ngopi dulu.' },
    { content: 'Dosen kasih tugas parsing XML padahal era JSON. Tetap gas.' },
  ],
  alumni_2019: [
    { content: 'Kangen jajan di kantin laut. Rasanya beda.' },
    { content: 'Buat adik kelas: jangan cuma fokus IP, bangun portofolio juga.' },
  ],
};

const FILLER_POSTS = [
  'cuacanya enak banget hari ini',
  'deadline numpuk, kopi juga',
  'parkiran penuh lagi seperti biasa',
  'wifi kampus lagi kenceng, nikmat',
  'baru sadar besok senin',
  'semangat buat yang lagi UAS',
  'nasi padang penyelamat pagi',
  'ojol datang telat 20 menit',
  'buka kelas online, tidur lagi',
  'hari ini demam, istirahat dulu',
  'beli kendang bekas, alhamdulillah',
  'slideshow presentasi 40 slide, semangat',
  'meja lab penuh recv, rapiin dulu',
  'sore-sore gitu, mampir perpus',
  'modul praktikum belum dibaca, yakin bisa',
  'kaki sakit habis naik tangga lt 4',
  'asisten praktikum baik banget hari ini',
  'thermometer 36.5, sehat walafiat',
];

module.exports = { VIPS, VIP_POSTS, FILLER_POSTS };

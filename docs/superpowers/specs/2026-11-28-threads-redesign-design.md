# Design Doc — Discussly Threads-Style Full Redesign

Tanggal: 2026-11-28
Status: Menunggu approval
Branch kerja: `feat/threads-redesign` (di atas `feat/discussly-v2-engineering-overhaul`)

## Intent & Why

Mengubah seluruh UI Discussly dari gaya Twitter/X saat ini menjadi gaya Threads (Meta): feed konten-dominan, monokrom hitam-putih dengan aksen biru, navigasi rail ikon, post card dengan thread lines. Tujuan: identitas visual yang lebih modern dan clean untuk demo AMJ, tanpa mengubah fungsionalitas apa pun.

## Goals

- Seluruh app terasa "Threads": dark monokrom default, aksen biru terbatas (like aktif, badge, tombol Post/compose)
- Post card: layout avatar kiri + nama di atas konten + garis vertikal thread ke balasan (thread lines), action row minimal tanpa count yang berisik
- Navigasi desktop: rail ikon ramping ala Threads web (tanpa label teks)
- Navigasi mobile: bottom nav dengan tombol compose biru menonjol di tengah
- Composer: gaya Threads ("Ada apa hari ini?" + avatar, tombol Post pill biru)
- Dark/light toggle tetap berfungsi; dark = default baru
- Semua halaman otomatis konsisten lewat token bersama

## Non-Goals

- Tidak ada fitur baru (tidak ada polling, tidak ada GIF, tidak ada edit history UI)
- Tidak ada perubahan API/DB/logika bisnis
- Halaman `/admin/infrastructure` tidak dirombak (fungsional apa adanya, hanya ikut token global)
- Tidak mengganti framework/CSS library

## Anti-Goals (gagal meski jalan)

- UI terasa campuran (sebagian X, sebagian Threads)
- Kontras buruk di light mode
- Thread lines menembus area post terakhir secara aneh
- Breakpoint mobile rusak karena rail/nav baru

## Constraints

- Next.js 15.5.29 + React 18 + Tailwind 3 (sudah ada)
- Semua warna lewat CSS variables di `globals.css` + `tailwind.config.js` (sudah ada, dipertahankan)
- Feature freeze P0/P1 sudah selesai; ini fase baru yang di-approve owner
- PR #1 tetap terbuka; branch baru ditumpuk di atasnya
- Tidak ada dependency baru

## Approaches (dipertimbangkan)

1. **Token + komponen inti (DIPILIH)** — ubah palet/typografi di `globals.css`, rombak 4 komponen bersama (`PostCard`, `PostComposer`, `Sidebar`→rail, `BottomNav`). Semua halaman ikut karena konsumsi token sama. Effort sedang, hasil konsisten penuh.
2. Rebuild per halaman (12 page.tsx) — duplikasi kerja besar, risiko inkonsisten. Ditolak.
3. Inti dulu, sisanya menyusul — app terasa campuran beberapa minggu. Ditolak.

Keputusan owner dalam percakapan:
- Skala: **redesign penuh** (bukan restyle post card saja)
- Warna: **hitam-putih-biru** (monokrom + aksen biru)
- Default tema: **dark**, toggle dark/light tetap ada
- Navigasi: **Opsi A** — rail ikon ramping di desktop, bottom nav dengan compose biru menonjol di tengah di mobile

## Keputusan desain "how" (call saya, bisa dikoreksi)

- **Palet dark**: background `#000000`, surface `#0A0A0A`, border `rgba(255,255,255,0.10)`, teks primary `#F5F5F5`, muted `#8A8F99`, aksen biru `#3B82F6` (light: `#2563EB`).
- **Palet light (baru, gaya Threads near-white)**: background `#FAFAFA`, surface `#FFFFFF`, surface-muted `#F5F5F5`, border `rgba(0,0,0,0.10)`, teks primary `#000000`, muted `#8A8F99`, aksen `#2563EB`. Semua nilai light ini call builder-level: dipilih agar kontras aman (anti-goal terpenuhi) dan konsisten dengan token yang ada.
- **Kolom kanan 300px di layout dihapus** (keputusan owner). Feed jadi satu kolom ~620px di tengah, container `layout.tsx` disederhanakan. `layout.tsx` masuk lingkup perubahan.
- **Composer modal (keputusan owner)**: tombol compose biru (rail desktop + bottom nav mobile) membuka modal popup berisi PostComposer. State `open` ditangani di `layout.tsx` / context kecil; tidak ada API baru.
- **Thread lines hanya di `/post/[id]`** (feed thread). Feed home tidak menampilkan balasan (API tidak berubah), jadi klausa "preview balasan di home" dibuang dari desain.
- **Avatar tidak berubah**: foto upload atau inisial flat di `bg-surface-muted`. (Kalimat "gradient per-user" sebelumnya salah ketik; tidak ada gradient baru agar sistem tetap monokrom.)
- **Bookmark tetap ada** — dipindah ke menu ••• di PostCard (satu-satunya jalan ke `/saved`, fungsi tidak hilang).
- **Aksen biru hanya untuk**: like aktif (fill biru), badge notif unread, tombol Post/compose, link aktif. Sisanya monokrom — repost/bookmark tidak berubah warna saat aktif (cukup fill ikon), seperti Threads.
- **Thread lines**: garis vertikal 2px dari bawah avatar post parent ke post balasan berikutnya, hanya di `/post/[id]`.
- **PostCard layout baru**: avatar 40px kiri; baris atas = nama (bold) + waktu (muted) + menu ••• di kanan; konten di bawah nama; action row: like, reply, repost, share — ikon 17px, count kecil di sebelah kanan ikon hanya jika > 0. Menu ••• berisi: Edit (jika penulis), Quote, Bookmark, Report, Delete (jika berhak).
- **Rail desktop**: lebar 76px, ikon 22px, logo "D" di atas, 5 ikon nav (Home, Search, Notifications, Messages, Profile), tombol compose biru bulat di bawahnya, avatar user paling bawah dengan menu ••• kecil di sebelahnya berisi: Settings, Saved, Admin (hanya role admin), Toggle tema, Logout.
- **BottomNav mobile**: 5 slot — Home, Search, **Compose (tombol biru bulat menonjol, margin-top negatif)**, Notifications (badge), Profile. Saved/Settings/Messages dijangkau lewat halaman Profile di mobile (link internal yang sudah ada).
- **Composer**: dalam modal — header "Post baru" + textarea besar + image upload + tombol Post pill biru. Placeholder feed tetap "Ada apa hari ini?".
- **Tipografi**: konten post 15px, judul halaman 20px bold, waktu/menu 15px muted.
- **Border**: post dipisah border 1px halus, hover sangat subtle 4%.
- **Radius**: pill untuk tombol, 12px untuk panel/modal, avatar bulat.

## Yang diserahkan ke builder (plan implementasi)

- Urutan file yang diubah dan pemecahan commit
- Tab underline styling, badge shape, mekanika collapse composer, set ikon final (dari lucide-react yang sudah ada)
- Perilaku halaman sekunder (settings, saved, u/[username], messages, notifications) — restyle ringan via token, tanpa restrukturasi
- Lebar persis modal composer & responsivitasnya
- Strategi verifikasi: `tsc`, `next build`, smoke manual halaman utama

## Verifikasi

- `npm run typecheck` PASS
- `npm run build` PASS
- Smoke manual: home, login, post detail, profile, settings di dark + light, desktop + mobile viewport
- Tidak ada perubahan API schema/DB

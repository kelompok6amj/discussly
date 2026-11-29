# Threads Redesign Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Mengubah seluruh UI Discussly menjadi gaya Threads (dark monokrom default + aksen biru, rail ikon desktop, bottom nav mobile dengan compose menonjol, composer modal, post card dengan thread lines di halaman detail).

**Architecture:** Semua halaman konsumsi design token bersama (`globals.css` + `tailwind.config.js`) dan 4 komponen inti (`PostCard`, `PostComposer`, `Sidebar`, `BottomNav`). Redesign dilakukan di dua lapis: (1) token palet & tipografi, (2) rombak komponen inti + `layout.tsx` (kolom kanan dihapus, modal composer). Halaman lain ikut otomatis via token; penyesuaian ringan hanya bila perlu.

**Tech Stack:** Next.js 15.5.29, React 18, Tailwind 3, lucide-react. Tidak ada dependency baru.

**Spec:** `docs/superpowers/specs/2026-11-28-threads-redesign-design.md`

## Global Constraints

- Tidak ada dependency baru (package.json tidak berubah)
- Tidak ada perubahan API route / Prisma schema / DB
- Semua warna lewat CSS variables (token), tidak ada hex literal di komponen
- Dark = default; toggle dark/light tetap berfungsi (class `dark` di `html`, key `localStorage.theme`)
- Aksen biru hanya: like aktif, badge unread, tombol Post/compose, link aktif
- Feature scope freeze: tidak ada fitur baru selain modal composer (agrement owner)
- Branch kerja: `feat/threads-redesign` dari `feat/discussly-v2-engineering-overhaul`

## Review Focus

- Light mode kontras: teks muted di bg `#FAFAFA` harus tetap terbaca (anti-goal "kontras buruk di light mode"). Test: Task 1 smoke visual, kedua tema.
- Thread lines tidak boleh menembus post terakhir atau muncul di feed home. Test: Task 3 (PostCard prop `showThreadLine`), Task 5 (post detail).
- Modal composer harus bisa ditutup (klik backdrop / tombol X / Esc) dan tidak mengunci scroll body setelah ditutup. Test: Task 4 manual check.
- Bookmark tidak boleh hilang dari UI (satu-satunya jalan ke `/saved`). Test: Task 3, PostCard menu ••• memuat item Bookmark.
- Admin tetap terjangkau untuk role admin (menu avatar rail), tidak muncul untuk user biasa. Test: Task 2 render conditional.

---

### Task 1: Palet & token Threads (globals.css + tailwind)

**Files:**
- Modify: `discussly/app/globals.css`
- Modify: `discussly/tailwind.config.js` (hanya bila ada token baru yang wajib didaftarkan; target: tidak perlu)

**Interfaces:**
- Consumes: token lama yang sudah ada (nama variabel tidak berubah)
- Produces: nilai token baru: dark `--background:#000000`, `--surface:#0A0A0A`, `--surface-muted:#16181C`, `--hover:rgba(255,255,255,0.06)`, `--active:rgba(255,255,255,0.10)`, `--border:rgba(255,255,255,0.10)`, `--border-strong:rgba(255,255,255,0.18)`, `--text-primary:#F5F5F5`, `--text-secondary:#C9CDD4`, `--text-muted:#8A8F99`, `--text-faint:#63676F`, `--btn-primary:#3B82F6`, `--btn-primary-text:#FFFFFF`, `--accent:#3B82F6`, `--accent-soft:rgba(59,130,246,0.15)`, `--accent-text:#93C5FD`. Light: `--background:#FAFAFA`, `--surface:#FFFFFF`, `--surface-muted:#F5F5F5`, `--hover:rgba(0,0,0,0.04)`, `--active:rgba(0,0,0,0.08)`, `--border:rgba(0,0,0,0.10)`, `--border-strong:rgba(0,0,0,0.18)`, `--text-primary:#000000`, `--text-secondary:#3F434A`, `--text-muted:#8A8F99`, `--text-faint:#A9AEB6`, `--btn-primary:#2563EB`, `--btn-primary-text:#FFFFFF`, `--accent:#2563EB`, `--accent-soft:rgba(37,99,235,0.12)`, `--accent-text:#1D4ED8`. Danger/success/warning tetap nilai lama. `--shadow-md` jadi lebih halus. Radius base tetap. Kelas `.card`, `.btn*`, `.input`, `.skeleton` tidak dihapus.

- [ ] **Step 1: Edit nilai token `:root` (light) dan `.dark` di `globals.css` sesuai nilai di atas.** Jangan menghapus kelas komponen yang sudah ada.
- [ ] **Step 2: Verifikasi visual cepat:** `npm run dev`, buka `/`, `/login`, `/settings` — dark default hitam pekat, light putih near-white, tidak ada teks tak terbaca.
- [ ] **Step 3: Run `npm run typecheck` — PASS (tidak ada perubahan TS, tapi pastikan).**
- [ ] **Step 4: Commit** `git commit -m "feat(ui): threads monochrome palette tokens (dark default + light near-white)"`

### Task 2: Sidebar → rail ikon + menu avatar + modal compose trigger

**Files:**
- Modify: `discussly/components/Sidebar.tsx` (rombak total)
- Create: `discussly/components/ComposerModal.tsx`
- Modify: `discussly/app/layout.tsx` (hapus kolom kanan 300px, container feed ~620px, state modal)

**Interfaces:**
- Consumes: `PostComposer` (Task 3 merestyle isinya, props sama: `onPostCreated`)
- Produces:
  - `ComposerModal({ open, onClose, onPostCreated }: { open: boolean; onClose: () => void; onPostCreated?: () => void })` — render null saat `open=false`.
  - Sidebar membaca/memicu modal via custom event `window.dispatchEvent(new Event('open-composer'))`; `layout.tsx` memasang listener dan merender `ComposerModal` sekali di pohon layout. (Tidak pakai context agar perubahan minimal.)
  - `layout.tsx`: container `max-w-[640px]` terpusat, tanpa aside kanan; `<div className="md:pl-[76px]">`.

- [ ] **Step 1: Buat `ComposerModal.tsx`** — overlay fixed inset-0 `bg-black/60` (di light: `bg-black/40` via token `--overlay` baru di globals atau pakai `bg-black/40` langsung; pilih token `--overlay`), panel terpusat lebar `max-w-[560px]` rounded-2xl bg-surface, header "Post baru" + tombol X (onClose), isi `<PostComposer onPostCreated={...}>` (variant compact) + auto-close setelah post sukses. Tutup juga saat Esc dan klik backdrop. Kunci scroll body saat terbuka (`document.body.style.overflow='hidden'`), kembalikan saat tutup.
- [ ] **Step 2: Rombak `Sidebar.tsx`** — rail 76px: logo "D", ikon nav (Home, Search, Notifications w/ badge, Messages w/ badge, Profile), tombol compose biru bulat (dispatch `open-composer`), di bawahnya avatar user + tombol ••• kecil membuka popover kecil ke kanan: Settings, Saved, Admin (hanya `role==='admin'`), toggle tema (ikon sun/moon), Logout. Item aktif: ikon terisi penuh (lucide `fill-current` untuk Home/User) + bg-hover; inactive outline. Wajib `aria-label` per ikon.
- [ ] **Step 3: Sederhanakan `layout.tsx`** — hapus aside 300px; `md:pl-[76px]`; container feed `max-w-[640px] mx-auto`; render `<ComposerModal>` di level layout dengan listener `open-composer`.
- [ ] **Step 4: Verifikasi manual** desktop ≥768px: rail muncul, compose membuka modal, Esc/backdrop menutup, tidak ada scroll yatim; light & dark.
- [ ] **Step 5: Run `npm run typecheck` + `npm run build` — PASS.**
- [ ] **Step 6: Commit** `git commit -m "feat(ui): threads icon rail sidebar + composer modal, drop right column"`

### Task 3: PostCard gaya Threads + menu ••• lengkap

**Files:**
- Modify: `discussly/components/PostCard.tsx`

**Interfaces:**
- Consumes: token Task 1.
- Produces: prop baru `showThreadLine?: boolean` (default false). Saat true: garis vertikal 2px warna `var(--border)` absolute di kolom avatar, dari bawah avatar sampai bawah card (dipotong `rounded-b` tak perlu; cukup bottom:-16px menyatu ke card berikutnya). PostCard lama dipakai di home & detail & saved & profil — hanya `/post/[id]` yang mengirim `showThreadLine` (Task 5).

- [ ] **Step 1: Restrukturasi JSX PostCard:** avatar 40px kiri; baris 1 = nama bold + waktu muted + (edited) + spacer + tombol •••; konten di bawahnya; action row: Like, Reply (link ke `/post/[id]`), Repost, Share — ikon 17px, count hanya jika > 0. Like aktif: `text-[var(--accent)] fill-current`; repost aktif & bookmark: fill-current warna teks primary (monokrom).
- [ ] **Step 2: Pindahkan Bookmark & Quote ke menu •••** (item: Edit [jika penulis & bukan reply], Quote, Bookmark [toggle label Add/Remove], Report, Delete [jika berhak]). Handler yang ada jangan diubah logikanya.
- [ ] **Step 3: Tambah prop `showThreadLine`** dan render garis saat true (posisi absolute kolom avatar).
- [ ] **Step 4: Verifikasi manual** home (tanpa garis) dan `/post/[id]` (dengan garis, tidak menembus card terakhir karena card terakhir tak diberi prop — lihat Task 5), light & dark, status login/logout.
- [ ] **Step 5: Run `npm run typecheck` + `npm run build` — PASS.**
- [ ] **Step 6: Commit** `git commit -m "feat(ui): threads-style post card with ••• menu and thread line prop"`

### Task 4: BottomNav mobile + composer menonjol

**Files:**
- Modify: `discussly/components/BottomNav.tsx`

**Interfaces:**
- Consumes: event `open-composer` (Task 2), badge counts yang sudah ada.
- Produces: pola nav final mobile. 5 slot: Home, Search, **Compose** (tombol biru bulat 44px, `margin-top:-18px`, border 3px warna `var(--background)`, dispatch `open-composer`), Notifications (badge), Profile.

- [ ] **Step 1: Susun ulang item** sesuai slot di atas; ikon aktif = fill-current Home/User, warna `text-primary`; inactive `text-muted`.
- [ ] **Step 2: Verifikasi manual** viewport 375px & 414px: compose menonjol, tidak menutupi konten (main sudah punya `pb-20`), badge terbaca.
- [ ] **Step 3: Run `npm run typecheck` — PASS.**
- [ ] **Step 4: Commit** `git commit -m "feat(ui): mobile bottom nav with prominent compose button"`

### Task 5: Halaman inti ikut gaya (home, post detail, composer inline dipangkas)

**Files:**
- Modify: `discussly/app/page.tsx` (hapus inline PostComposer — posting lewat modal; header diringkas jadi judul + tab gaya Threads)
- Modify: `discussly/app/post/[id]/page.tsx` (PostCard utama + balasan pertama pakai `showThreadLine`, reply form direstyle pill, PostCard balasan terakhir tanpa garis)
- Modify: `discussly/components/PostComposer.tsx` (restyle: textarea lebih besar, tombol Post pill biru; tetap dipakai di modal — props tidak berubah)

**Interfaces:**
- Consumes: semua token & komponen dari Task 1–4.
- Produces: pola halaman final; halaman sekunder (settings/saved/messages/notifications/profile/search/admin) hanya restyle ringan via token, tidak masuk task ini.

- [ ] **Step 1: `app/page.tsx`** — buang `PostComposer` inline (kini modal), header: judul "Home" 20px bold + tab For you/Following dengan underline halus gaya Threads (bukan border tebal).
- [ ] **Step 2: `PostComposer.tsx`** — restyle saja: placeholder "Ada apa hari ini?", textarea 16px, baris bawah: ikon image + counter + tombol Post pill (`rounded-full` btn-primary). Hapus `compact` prop bila tak lagi dipakai (cek dulu pemakaian).
- [ ] **Step 3: `post/[id]/page.tsx`** — PostCard utama & semua balasan kecuali terakhir diberi `showThreadLine`; reply form: avatar + textarea transparan + tombol Reply pill biru.
- [ ] **Step 4: Verifikasi manual** — home tanpa composer inline tapi modal tetap bisa dari nav; detail post: garis thread benar di antara balasan, card terakhir bersih.
- [ ] **Step 5: Run `npm run typecheck` + `npm run build` + `npm test` — PASS.**
- [ ] **Step 6: Commit** `git commit -m "feat(ui): threads-style home, post detail thread lines, composer restyle"`

### Task 6: Sanity pass halaman sekunder + verifikasi akhir

**Files:**
- Modify (restyle ringan bila perlu): `discussly/app/settings/page.tsx`, `discussly/app/saved/page.tsx`, `discussly/app/messages/page.tsx`, `discussly/app/notifications/page.tsx`, `discussly/app/u/[username]/page.tsx`, `discussly/app/search/page.tsx`, `discussly/app/(auth)/login/page.tsx`, `discussly/app/(auth)/register/page.tsx`
- Tidak diubah: `discussly/app/admin/infrastructure/page.tsx`

**Interfaces:**
- Consumes: token Task 1.
- Produces: app konsisten penuh; tidak ada halaman yang terasa campuran.

- [ ] **Step 1: Buka setiap halaman di kedua tema, viewport desktop & 375px.** Perbaiki hanya apa yang tampak rusak/berisik (hardcoded warna non-token, kontras jelek). Jangan restrukturasi.
- [ ] **Step 2: Full check:** `npm run typecheck` && `npm run build` && `npm test` — semua PASS.
- [ ] **Step 3: Commit** `git commit -m "feat(ui): secondary pages sanity pass under threads tokens"` (bila ada perubahan).
- [ ] **Step 4: Update `docs/v2/EXECUTION_LEDGER.md`** — tambah entri fase redesign (ringkas, 3-5 baris, tanpa secret).
- [ ] **Step 5: Commit** `git commit -m "docs(v2): ledger entry for threads redesign"`

## Catatan eksekusi

- Kerjakan di branch `feat/threads-redesign` (buat dari `feat/discussly-v2-engineering-overhaul` sebelum Task 1).
- Worktree lokal: `C:\Users\user\AppData\Local\Temp\opencode\discussly-v2\discussly` — sudah terpakai sejak awal, tidak perlu worktree baru.
- Verifikasi visual manual adalah bagian dari setiap task (tabel di atas); tidak ada browser E2E otomatis — sesuai kondisi sekarang.
- Jika ada halaman yang tampak sudah oke tanpa perubahan, lewati editnya (Step 1 Task 6 boleh menghasilkan diff kosong).

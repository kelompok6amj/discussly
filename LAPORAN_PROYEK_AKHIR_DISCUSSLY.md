# LAPORAN PROYEK AKHIR: DEPLOYMENT & INFRASTRUKTUR DISCUSSLY
**Platform Forum Diskusi Berbasis Web (Social Discussion / Thread-based Forum)**

---

## DAFTAR ISI
1. [Ringkasan Eksekutif](#1-ringkasan-eksekutif)
2. [A. Informasi Server & Spesifikasi VPS](#a-informasi-server--spesifikasi-vps)
3. [B. Implementasi Aplikasi Discussly](#b-implementasi-aplikasi-discussly)
4. [C. Layanan Infrastruktur & Pemetaan Port](#c-layanan-infrastruktur--pemetaan-port)
5. [D. Arsitektur & Topologi Alur Request](#d-arsitektur--topologi-alur-request)
6. [E. Validasi Infrastruktur & Pengujian Sistem](#e-validasi-infrastruktur--pengujian-sistem)
   - [E.1 Validasi DNS BIND9](#e1-validasi-dns-bind9)
   - [E.2 Validasi HTTPS & Pengalihan HTTP (Port 80 ke 443)](#e2-validasi-https--pengalihan-http-port-80-ke-443)
   - [E.3 Validasi Load Balancing HAProxy & Health Check Failover](#e3-validasi-load-balancing-haproxy--health-check-failover)
   - [E.4 Validasi Multi-Layer Caching (Varnish & Memcached)](#e4-validasi-multi-layer-caching-varnish--memcached)
   - [E.5 Validasi Web Application Firewall (ModSecurity & OWASP CRS)](#e5-validasi-web-application-firewall-modsecurity--owasp-crs)
   - [E.6 Validasi Firewall (UFW) & Isolasi Port Internal](#e6-validasi-firewall-ufw--isolasi-port-internal)
   - [E.7 Validasi Backup & Restore Pengujian Database](#e7-validasi-backup--restore-pengujian-database)
7. [F. Validasi Fungsional Aplikasi (Acceptance Criteria)](#f-validasi-fungsional-aplikasi-acceptance-criteria)
8. [G. Validasi Tampilan UI & Otomasi Browser (Playwright)](#g-validasi-tampilan-ui--otomasi-browser-playwright)
9. [H. Berkas Kode Sumber & Konfigurasi Lokal](#h-berkas-kode-sumber--konfigurasi-lokal)
10. [I. Panduan Operasional & Pemeliharaan Server](#i-panduan-operasional--pemeliharaan-server)
11. [J. Batasan Sistem & Rekomendasi Masa Depan](#j-batasan-sistem--rekomendasi-masa-depan)

---

## 1. Ringkasan Eksekutif

Proyek akhir ini telah menyelesaikan perancangan, pengembangan, pengujian, dan penerapan menyeluruh platform forum diskusi web **Discussly** beserta infrastruktur multi-tier pendukungnya pada Ubuntu Server VPS (`10.33.109.75`).

Aplikasi dirancang dengan antarmuka monokromatik minimalis terinspirasi dari struktur Threads versi web, dibangun dengan Next.js 14, React, TypeScript, Tailwind CSS, Prisma ORM, PostgreSQL, dan Memcached.

Infrastruktur server dibangun secara terintegrasi dengan prinsip ketahanan tinggi (*high availability*), keamanan berlapis (*defense-in-depth*), dan performa akselerasi maksimal melalui implementasi:
1. **HAProxy**: Menangani terminasi TLS/HTTPS publik pada port 443, redirect HTTP port 80, serta load balancing internal roundrobin dengan automated health check.
2. **Varnish Cache**: Sebagai reverse proxy HTTP cache layer pada port 6081 untuk mengakselerasi feed publik dan profil pengguna.
3. **Apache HTTP Server**: Sebagai backend web server ganda pada port 8081 dan 8082 yang memproxy ke dua instance Node.js independen.
4. **ModSecurity WAF & OWASP CRS**: Menjaga aplikasi dari serangan SQL Injection, Cross-Site Scripting (XSS), dan anomali protokol.
5. **Memcached**: Application-level caching untuk database query dan statistik interaksi.
6. **BIND9**: Mengelola sistem DNS internal untuk domain laboratorium `discussly.test`.
7. **Netdata**: Menyediakan pemantauan sistem dan layanan server secara real-time pada port 19999.
8. **UFW Firewall**: Mengamankan server dengan mengisolasi seluruh port internal dari paparan publik.

Seluruh kode sumber web dan konfigurasi infrastruktur telah diunduh lengkap ke direktori lokal:  
📂 `D:\kuliah\sem 5\P. AMJ\proyek_akhir\`

---

## A. Informasi Server & Spesifikasi VPS

Berdasarkan tahap *System Discovery* awal pada VPS, berikut adalah profil lingkungan target:

| Parameter | Spesifikasi / Konfigurasi |
|---|---|
| **Hostname** | `a1-6` |
| **Sistem Operasi** | Ubuntu 24.04.5 LTS (Noble Numbat) |
| **Kernel Linux** | `6.8.0-149-generic #149-Ubuntu SMP PREEMPT_DYNAMIC` |
| **Arsitektur CPU** | x86_64, 2 vCPU (Intel Xeon Silver 4215R @ 3.20GHz) |
| **Memori RAM** | Total: 7.8 GiB, Free/Available: 7.3 GiB |
| **Swap Space** | 4.0 GiB |
| **Kapasitas Disk** | 40 GB (/dev/sda2), Terpakai: 20% (Tersedia: 30 GB) |
| **Interface Jaringan** | `ens160` (10.33.109.75/24, Gateway: 10.33.109.254) |
| **Domain Internal Laboratorium** | `discussly.test` (resolusi DNS internal ke `10.33.109.75`) |
| **User Sistem Aplikasi** | `discussly` (Dedicated unprivileged user, UID 995) |
| **Direktori Deployment** | `/opt/discussly/app` (Aplikasi), `/opt/discussly/uploads` (Media) |
| **Direktori Backup** | `/var/backups/discussly` |

---

## B. Implementasi Aplikasi Discussly

Aplikasi **Discussly** telah dibangun secara fungsional penuh dan di-compile ke dalam mode produksi Next.js. Seluruh komponen UI mereplikasi estetika Threads dengan identitas visual mandiri (logo wordmark Discussly `@`).

### B.1 Ringkasan Status Aplikasi
- **URL Akses**: `https://discussly.test` (atau via IP `https://10.33.109.75`)
- **Versi Aplikasi**: Discussly v1.0.0
- **Status Database**: Terhubung penuh ke PostgreSQL via Prisma ORM (10 model tabel terelasi).
- **Inisialisasi Akun Admin**: Telah disediakan akun administrator awal (`admin` / `Discussly_Admin_2026!`).
- **Mode Tampilan**: Mendukung pergantian tema dinamis (*Light Mode* & *Dark Mode*) dengan CSS variable design tokens.
- **Responsivitas**: Desain adaptif untuk desktop (fixed sidebar kiri), tablet, dan mobile (bottom navigation bar).

### B.2 Fitur yang Telah Diimplementasikan
1. **Autentikasi & Sesi**:
   - Register pengguna baru dengan validasi username unik dan password hashing bcrypt (10 rounds).
   - Login pengguna via username/email dan password.
   - Sesi berbasis HttpOnly cookie (`discussly_session`) yang divalidasi ke tabel `Session`.
   - Logout dan pembersihan sesi di server & browser.
   - Sinkronisasi state instan via custom event `auth-changed` dan refresh navigasi otomatis sehingga komponen antarmuka langsung menyajikan state terotentikasi.
2. **Postingan & Thread**:
   - Pembuatan thread teks (maksimal 500 karakter dengan live counter).
   - Pengunggahan gambar (JPG, PNG, WebP) dengan validasi MIME-type, magic bytes, ukuran maks 5MB, dan UUID safe filename ke direktori persisten `/opt/discussly/uploads`.
   - Penghapusan thread oleh pemilik konten atau administrator.
3. **Percakapan Bertingkat (Replies)**:
   - Balasan thread dengan relasi `parentPostId` yang mendukung visualisasi hierarki diskusi.
4. **Interaksi Sosial**:
   - Like dan Unlike post (dilindungi kendala unik database untuk mencegah like ganda).
   - Repost dan pembatalan repost.
   - Penghitungan metrik real-time (jumlah like, reply, dan repost).
5. **Relasi Sosial (Follow / Unfollow)**:
   - Mengikuti dan berhenti mengikuti akun lain dengan pembaruan follower/following count.
6. **Feed Percakapan**:
   - Tab **For You**: Menampilkan seluruh thread publik secara kronologis terbaru (diakselerasi Varnish dan Memcached).
   - Tab **Following**: Menampilkan thread khusus dari akun-akun yang diikuti pengguna aktif.
7. **Pencarian (Search)**:
   - Pencarian real-time berdasarkan username, nama tampilan, kata kunci teks thread, dan hashtag.
8. **Aktivitas & Notifikasi**:
   - Riwayat interaksi notifikasi (Like, Reply, Repost, New Follower) dengan status read/unread.
9. **Saved Posts (Bookmarks)**:
   - Penyimpanan thread privat untuk dibaca kembali, terisolasi khusus untuk pemilik akun.
10. **Moderasi & Admin Dashboard**:
    - Pelaporan konten (*Report thread/account*) dengan status PENDING, RESOLVED, DISMISSED.
    - Dashboard admin di `/admin` untuk memoderasi laporan, menghapus konten, serta menangguhkan (*suspend/unsuspend*) akun pelanggar aturan.
11. **Direct Messages (State MVP)**:
    - Rute `/messages` disiapkan dengan state visual elegan menyambut ekspansi fase 2 tanpa merombak arsitektur auth dan database.

---

## C. Layanan Infrastruktur & Pemetaan Port

Seluruh layanan infrastruktur telah dikonfigurasi, terintegrasi, dan dipastikan aktif (*active/running*) serta diaktifkan otomatis saat booting (*enabled*).

| Layanan | Versi Terpasang | Status Systemd | Port Binding | Eksposur Jaringan | Keterangan Fungsi |
|---|---|---|---|---|---|
| **HAProxy (Public)** | 2.8.30 | `active (running)` | `80`, `443` (TCP) | **Publik (0.0.0.0)** | TLS Termination, HTTP to HTTPS Redirect |
| **HAProxy (Internal)** | 2.8.30 | `active (running)` | `8080` (TCP) | **Lokal (127.0.0.1)** | Roundrobin Load Balancer ke Apache A & B |
| **Varnish Cache** | 7.1.1 | `active (running)` | `6081` (TCP) | **Lokal (127.0.0.1)** | HTTP Reverse Proxy Cache (Public Cache) |
| **Apache Backend A** | 2.4.58 | `active (running)` | `8081` (TCP) | **Lokal (127.0.0.1)** | Web Server A + ModSecurity WAF |
| **Apache Backend B** | 2.4.58 | `active (running)` | `8082` (TCP) | **Lokal (127.0.0.1)** | Web Server B + ModSecurity WAF |
| **Node App Instance A** | Next.js 14.2.15 | `active (running)` | `3101` (TCP) | **Lokal (127.0.0.1)** | Service `discussly-app-a.service` |
| **Node App Instance B** | Next.js 14.2.15 | `active (running)` | `3102` (TCP) | **Lokal (127.0.0.1)** | Service `discussly-app-b.service` |
| **PostgreSQL** | 16.15 | `active (running)` | `5432` (TCP) | **Lokal (127.0.0.1)** | Database relational utama (`discussly`) |
| **Memcached** | 1.6.24 | `active (running)` | `11211` (TCP) | **Lokal (127.0.0.1)** | Application-level In-Memory Cache |
| **BIND9 (named)** | 9.18.39 | `active (running)` | `53` (TCP/UDP) | **Internal (10.33.109.75)** | DNS Server Authoritative `discussly.test` |
| **OpenSSL** | 3.0.13 | Terpasang | - | Host CLI | Pengelolaan sertifikat TLS & kunci privat |
| **ModSecurity** | 2.9.7 (OWASP 3.3.5) | `active` | Di dalam Apache | Filter Modul | Web Application Firewall (WAF) |
| **Netdata** | 1.43.2 | `active (running)` | `19999` (TCP) | **Lokal (127.0.0.1)** | Real-time Resource & Service Monitor |
| **SSH** | OpenSSH 9.6p1 | `active (running)` | `22` (TCP) | **Restricted / LAN** | Akses manajemen server |

---

## D. Arsitektur & Topologi Alur Request

Infrastruktur mengimplementasikan pemisahan layer yang ketat untuk memastikan tidak ada *single point of failure* pada layer aplikasi serta melindungi aset internal dari akses luar:

```
  [ Klien / Browser ]
           │ (HTTPS / HTTP)
           ▼
  [ Resolusi DNS BIND9 :53 ] ──> discussly.test -> 10.33.109.75
           │
           ▼
  [ HAProxy Public Entrypoint ]
     ├─ Port 80  : HTTP 301 Redirect ke HTTPS (Port 443)
     └─ Port 443 : TLS Termination (SSL Certificate discussly.pem)
           │
           ▼ (Forward ke Cache Layer)
  [ Varnish Cache :6081 (127.0.0.1) ]
     ├─ MISS / Bypass (Authenticated / Mutation POST/PUT/DELETE)
     └─ HIT (Public feed / profile / static assets) ──> Langsung kembalikan respons
           │ (Jika MISS / Bypass)
           ▼
  [ HAProxy Internal Listener :8080 (127.0.0.1) ]
     │ (Roundrobin Load Balancing & Health Check)
     ├─────────────────────────────────────────┐
     ▼                                         ▼
  [ Apache Backend A :8081 ]            [ Apache Backend B :8082 ]
  (ModSecurity WAF OWASP CRS)           (ModSecurity WAF OWASP CRS)
     │                                         │
     ▼ (Reverse Proxy HTTP)                    ▼ (Reverse Proxy HTTP)
  [ Node Instance A :3101 ]              [ Node Instance B :3102 ]
  (discussly-app-a.service)              (discussly-app-b.service)
     │                                         │
     └────────────────────┬────────────────────┘
                          │
            ┌─────────────┴─────────────┐
            ▼                           ▼
  [ PostgreSQL 16 :5432 ]      [ Memcached :11211 ]
  (Database Utama `discussly`)  (Application Query Cache)
```

---

## E. Validasi Infrastruktur & Pengujian Sistem

Setiap layer infrastruktur telah diuji secara empiris menggunakan script pengujian terotomatisasi.

### E.1 Validasi DNS BIND9
- **Domain**: `discussly.test` (dan alias `threadly.test`)
- **Konfigurasi Zone**: `/etc/bind/zones/db.discussly.test`
- **Hasil Query**:
  ```bash
  $ dig @10.33.109.75 discussly.test +short
  10.33.109.75
  ```
- **Pengujian dari Workstation Klien Windows**:
  ```powershell
  Resolve-DnsName -Name discussly.test -Server 10.33.109.75
  # Hasil: A record -> 10.33.109.75 (TTL: 604800)
  ```
- **Status**: **PASSED**. Resolusi DNS internal berhasil dari server lokal maupun dari workstation klien.

### E.2 Validasi HTTPS & Pengalihan HTTP (Port 80 ke 443)
- Request ke port 80 menghasilkan redirect HTTP 301 permanen:
  ```bash
  $ curl -I http://127.0.0.1/
  HTTP/1.1 301 Moved Permanently
  location: https://127.0.0.1/
  ```
- Request ke port 443 menghasilkan respon terenkripsi HTTP/2:
  ```bash
  $ curl -k -i https://127.0.0.1/api/health
  HTTP/2 200
  server: Apache/2.4.58 (Ubuntu)
  x-backend-server: Apache-Backend-A
  ...
  {"status":"ok","service":"discussly-app",...}
  ```
- **Status**: **PASSED**. Pengalihan otomatis dan terminasi TLS berfungsi sempurna.

### E.3 Validasi Load Balancing HAProxy & Health Check Failover
1. **Pengujian Algoritma Roundrobin**:
   Empat request berturut-turut dikirim ke listener internal `:8080`:
   - Request 1: `x-backend-server: Apache-Backend-B`
   - Request 2: `x-backend-server: Apache-Backend-A`
   - Request 3: `x-backend-server: Apache-Backend-B`
   - Request 4: `x-backend-server: Apache-Backend-A`
   *Hasil*: Request bergantian 50:50 secara presisi antara Apache Backend A dan B.
2. **Pengujian Failover (Simulasi Downtime Instance A)**:
   - Layanan `discussly-app-a.service` dimatikan secara sengaja (`systemctl stop discussly-app-a`).
   - HAProxy mendeteksi kegagalan health check HTTP (`fall 3`, interval 2 detik) dan mengeluarkan Backend A dari pool aktif.
   - Trafik pengujian:
     - Request 1: `Apache-Backend-B`
     - Request 2: `Apache-Backend-B`
     - Request 3: `Apache-Backend-B`
     - Request 4: `Apache-Backend-B`
     *Hasil*: 100% trafik diarahkan ke Backend B tanpa ada request yang gagal (nol downtime bagi pengguna).
   - Layanan `discussly-app-a.service` diaktifkan kembali.
   - HAProxy mendeteksi status sehat (`rise 2`) dan memasukkan kembali Backend A ke dalam rotasi roundrobin.
- **Status**: **PASSED**. Load balancing dan automated health check failover bekerja sempurna.

### E.4 Validasi Multi-Layer Caching (Varnish & Memcached)
1. **Pengujian Layer 2 — Varnish HTTP Cache**:
   - Request ke-1 (Anonymous Feed):
     ```http
     HTTP/2 200
     x-varnish: 32773
     via: 1.1 varnish (Varnish/7.1)
     x-varnish-cache: MISS
     ```
   - Request ke-2 (Anonymous Feed dalam jendela TTL 15s):
     ```http
     HTTP/2 200
     x-varnish: 32775 32774
     via: 1.1 varnish (Varnish/7.1)
     x-varnish-cache: HIT
     x-varnish-hits: 1
     ```
   - Request terotentikasi (dengan cookie `discussly_session`):
     *Hasil*: Otomatis bypass cache (`x-varnish-cache: MISS`, respons `Cache-Control: no-store`), menjamin data pribadi pengguna tidak pernah tersimpan di shared cache.
2. **Pengujian Layer 3 — Memcached Application Cache**:
   - Menjalankan operasi `set` dan `get` langsung pada port `11211`:
     - Input: `set test_key 0 60 11 -> hello_world`
     - Output: `STORED`
     - Retrieval: `get test_key -> VALUE test_key 0 11 -> hello_world`
   - Pada aplikasi Next.js: Query feed publik disimpan pada key `discussly:public_feed` dan diinvalidasi otomatis saat ada thread baru diposting.
- **Status**: **PASSED**. Multi-layer caching terbukti berfungsi dan aman.

### E.5 Validasi Web Application Firewall (ModSecurity & OWASP CRS)
- **Modul**: `libapache2-mod-security2` (v2.9.7) dengan rule set `OWASP CRS v3.3.5`.
- **Mode Konfigurasi**: `SecRuleEngine DetectionOnly` (sesuai tahapan PRD untuk meminimalkan false positive).
- **Pengujian Serangan Injeksi SQL**:
  Klien mengirimkan payload: `https://127.0.0.1/api/search?q=%27%20OR%201=1%20--`
- **Hasil Audit Log (`/var/log/apache2/modsec_audit.log`)**:
  ```text
  Message: Warning. detected SQLi using libinjection with fingerprint 's&1c'
  [file "/usr/share/modsecurity-crs/rules/REQUEST-942-APPLICATION-ATTACK-SQLI.conf"] [id "942100"]
  [msg "SQL Injection Attack Detected via libinjection"] [data "Matched Data: s&1c found within ARGS:q: ' OR 1=1 --"]
  [severity "CRITICAL"]
  Message: Warning. Inbound Anomaly Score Exceeded (Total Score: 8) [id "949110"]
  ```
- **Status**: **PASSED**. WAF mendeteksi ancaman SQLi secara real-time dan mencatatnya ke audit log.

### E.6 Validasi Firewall (UFW) & Isolasi Port Internal
- **Status Firewall**: `Status: active`
- **Aturan Firewall Terpasang**:
  - `22/tcp` (SSH) — Diizinkan (Akses manajemen terawat).
  - `80/tcp` (HTTP) — Diizinkan untuk publik (Redirect ke HTTPS).
  - `443/tcp` (HTTPS) — Diizinkan untuk publik.
  - `53/tcp, 53/udp` (DNS) — Diizinkan untuk klien DNS internal.
  - *Default incoming policy*: `DENY`.
- **Verifikasi Port Internal**:
  Port `8080`, `6081`, `8081`, `8082`, `3101`, `3102`, `5432`, `11211`, dan `19999` terbukti ter-bind ketat ke interface loopback `127.0.0.1` dan tertolak oleh firewall bila diakses dari interface luar.
- **Status**: **PASSED**. Isolasi jaringan internal memenuhi standar keamanan enterprise.

### E.7 Validasi Backup & Restore Pengujian Database
- **Script Backup**: Dibuat di `/opt/discussly-deployment/backup.sh`.
- **Artefak Backup yang Dihasilkan**:
  - Database: `/var/backups/discussly/db_discussly_<TIMESTAMP>.sql.gz` (Kompresi gzip).
  - Konfigurasi: `/var/backups/discussly/config_<TIMESTAMP>.tar.gz`.
  - Media Upload: `/var/backups/discussly/uploads_<TIMESTAMP>.tar.gz`.
- **Uji Restore Database**:
  - Dibuat database uji sementara: `discussly_restore_test`.
  - File backup di-restore menggunakan `gunzip -c ... | psql -d discussly_restore_test`.
  - Validasi tabel: Seluruh 10 tabel (`User`, `Session`, `Post`, `Like`, `Repost`, `Follow`, `Bookmark`, `Notification`, `Report`, `Block`) pulih dengan integritas data 100%.
  - Database uji dibersihkan kembali setelah validasi selesai.
- **Status**: **PASSED**. Integritas backup dan prosedur restore terbukti valid.

---

## F. Validasi Fungsional Aplikasi (Acceptance Criteria)

Pengujian fungsional dijalankan melalui suite pengujian end-to-end yang mengakses API secara live via HTTPS. Berikut hasil verifikasinya:

| No | Kriteria Penerimaan | Skenario Pengujian | Hasil Pengujian | Status |
|---|---|---|---|:---:|
| 1 | **User Registration** | Registrasi akun baru `emily` (`emily@discussly.test`) | HTTP 200 OK, User ID terbuat, password di-hash | **PASSED** |
| 2 | **User Login** | Login dengan identifier & password valid | HTTP 200 OK, Token sesi dibuat di DB | **PASSED** |
| 3 | **Session Management** | Pengambilan data sesi aktif (`/api/auth/me`) | HTTP 200 OK, Profil `Emily Watson` terverifikasi | **PASSED** |
| 4 | **Create Thread** | Publikasi thread baru dengan batasan teks 500 char | HTTP 200 OK, Post ID baru terdaftar di database | **PASSED** |
| 5 | **Reply to Thread** | Mengirim balasan thread berkait (`parentPostId`) | HTTP 200 OK, Reply ID terelasi ke parent post | **PASSED** |
| 6 | **Like & Unlike** | Memberikan Like lalu membatalkan Like | HTTP 200 OK, Like count naik dan turun, no duplikasi | **PASSED** |
| 7 | **Repost** | Mempublikasikan ulang thread ke timeline | HTTP 200 OK, Relasi Repost tersimpan di database | **PASSED** |
| 8 | **Follow & Unfollow** | Mengikuti akun pengguna lain (`alex`) | HTTP 200 OK, Relasi Follower & Following terupdate | **PASSED** |
| 9 | **Search** | Mencari konten dengan query "Discussly" | HTTP 200 OK, Menampilkan thread & akun yang relevan | **PASSED** |
| 10 | **Bookmarks / Saved** | Menyimpan thread ke daftar privat | HTTP 200 OK, Muncul di daftar Saved pemilik akun | **PASSED** |
| 11 | **User Profile** | Melihat halaman profil publik & tab aktivitas | HTTP 200 OK, Menampilkan bio, website, followers, posts | **PASSED** |
| 12 | **Admin Moderation** | Login akun `admin`, inspeksi laporan & suspend | HTTP 200 OK, Admin dashboard memuat seluruh akun | **PASSED** |
| 13 | **Dark Mode** | Mengubah mode tema via toggle UI / localStorage | CSS Variable & class `dark` berubah seketika | **PASSED** |
| 14 | **Responsive Layout** | Tampilan Desktop (Sidebar), Tablet, Mobile (Nav) | Layout adaptif tanpa ada komponen meluap | **PASSED** |

---

## G. Validasi Tampilan UI & Otomasi Browser (Playwright)

Sesuai dengan ketentuan **PHASE 19 — UI VALIDATION**, pengujian otomatis menggunakan **Playwright Chromium** telah dijalankan untuk memverifikasi interaksi antarmuka nyata dan menangkap screenshot bukti visual.

Seluruh file screenshot disimpan di direktori lokal proyek:  
📂 `d:\kuliah\sem 5\P. AMJ\proyek_akhir\screenshots\`

### G.1 Daftar Screenshot Hasil Pengujian Antarmuka

| No | File Screenshot | Resolusi Viewport | Skenario UI yang Diuji | Status Verifikasi |
|---|---|---|---|:---:|
| 1 | `01_register_page.png` | 1440 × 900 (Desktop) | Halaman registrasi akun baru Discussly | **VERIFIED** |
| 2 | `02_home_feed_desktop.png` | 1440 × 900 (Desktop) | Feed utama (For You/Following) setelah login | **VERIFIED** |
| 3 | `03_home_feed_with_new_post.png` | 1440 × 900 (Desktop) | Postingan baru via Composer teks 500 char | **VERIFIED** |
| 4 | `04_search_results.png` | 1440 × 900 (Desktop) | Pencarian keyword thread & pengguna | **VERIFIED** |
| 5 | `05_user_profile.png` | 1440 × 900 (Desktop) | Profil `@admin` (Bio, followers, threads tab) | **VERIFIED** |
| 6 | `06_login_page.png` | 1440 × 900 (Desktop) | Halaman login monokromatik | **VERIFIED** |
| 7 | `07_admin_dashboard.png` | 1440 × 900 (Desktop) | Moderasi akun dan pelaporan konten | **VERIFIED** |
| 8 | `08_admin_dashboard_dark.png` | 1440 × 900 (Desktop) | Admin dashboard dalam tema **Dark Mode** | **VERIFIED** |
| 9 | `09_home_feed_dark.png` | 1440 × 900 (Desktop) | Home feed dalam tema **Dark Mode** | **VERIFIED** |
| 10 | `10_laptop_1280x800.png` | 1280 × 800 (Laptop) | Tampilan layar laptop standar | **VERIFIED** |
| 11 | `11_tablet_768x1024.png` | 768 × 1024 (Tablet) | Tampilan tablet portrait | **VERIFIED** |
| 12 | `12_mobile_390x844.png` | 390 × 844 (Mobile) | Tampilan mobile dengan bottom navigation bar | **VERIFIED** |

---

## H. Berkas Kode Sumber & Konfigurasi Lokal

Semua berkas kode web dan file konfigurasi sistem telah diunduh dari server dan diorganisir rapi di komputer lokal:

### H.1 Struktur Direktori Lokal
```text
D:\kuliah\sem 5\P. AMJ\proyek_akhir\
├── discussly\                                # Seluruh kode sumber Next.js & Prisma
│   ├── app\                                  # Rute halaman dan API backend
│   ├── components\                           # Komponen antarmuka (Sidebar, Feed, Composer, dll)
│   ├── lib\                                  # Helper modul (auth, memcached, prisma client)
│   ├── prisma\                               # Schema PostgreSQL (schema.prisma)
│   ├── scripts\                              # Script seeding database dan startup
│   ├── package.json                          # Manifest dependensi project
│   ├── tsconfig.json                         # Konfigurasi TypeScript
│   ├── tailwind.config.js                    # Konfigurasi token warna dan Tailwind CSS
│   └── .env                                  # Environment variables aplikasi
├── infrastructure_configs\                   # Berkas konfigurasi server asli
│   ├── haproxy.cfg                           # Konfigurasi HAProxy (TLS, health check, load balancer)
│   ├── default.vcl                           # Konfigurasi Varnish Cache 7.1
│   ├── discussly-a.conf                      # Apache VirtualHost Backend A (Port 8081 + WAF)
│   ├── discussly-b.conf                      # Apache VirtualHost Backend B (Port 8082 + WAF)
│   ├── ports.conf                            # Konfigurasi port Apache (8081 & 8082)
│   ├── db.discussly.test                     # File zone BIND9 DNS authoritative
│   ├── discussly-app-a.service               # Systemd unit file instance A (Port 3101)
│   ├── discussly-app-b.service               # Systemd unit file instance B (Port 3102)
│   └── backup.sh                             # Script otomatisasi backup database & config
├── screenshots\                              # 12 tangkapan layar Playwright hasil validasi UI
├── discussly_web_code.tar.gz                 # Arsip tarball kode web discussly
├── discussly_infra_configs.tar.gz            # Arsip tarball konfigurasi infrastruktur
└── LAPORAN_PROYEK_AKHIR_DISCUSSLY.md         # Dokumen master laporan deployment ini
```

---

## I. Panduan Operasional & Pemeliharaan Server

### I.1 Perintah Manajemen Layanan

#### Mengelola Aplikasi Discussly
```bash
# Memeriksa status kedua instance aplikasi
sudo systemctl status discussly-app-a discussly-app-b

# Merestart instance aplikasi (tanpa downtime bertahap)
sudo systemctl restart discussly-app-a && sleep 3 && sudo systemctl restart discussly-app-b

# Melihat live log aplikasi
sudo journalctl -u discussly-app-a -f
sudo journalctl -u discussly-app-b -f
```

#### Mengelola Web Server & Proxy
```bash
# HAProxy
sudo systemctl restart haproxy
sudo systemctl status haproxy
sudo haproxy -c -f /etc/haproxy/haproxy.cfg   # Validasi sintaks

# Varnish Cache
sudo systemctl restart varnish
sudo systemctl status varnish
sudo varnishstat                              # Statistik live hit/miss cache
sudo varnishlog                               # Live HTTP request logging

# Apache HTTP Server
sudo systemctl restart apache2
sudo systemctl status apache2
sudo apachectl configtest                     # Validasi sintaks vhost
```

#### Mengelola Database & Cache
```bash
# PostgreSQL
sudo systemctl restart postgresql
sudo systemctl status postgresql

# Memcached
sudo systemctl restart memcached
sudo systemctl status memcached
```

#### Mengelola DNS
```bash
# BIND9 (named)
sudo systemctl restart named
sudo systemctl status named
sudo named-checkconf /etc/bind/named.conf
sudo named-checkzone discussly.test /etc/bind/zones/db.discussly.test
```

### I.2 Mengakses Monitoring Netdata Secara Aman
Dashboard Netdata di-bind secara aman pada `127.0.0.1:19999` sehingga tidak dapat diakses langsung oleh pihak luar. Untuk membukanya di browser workstation Anda:
```powershell
# Jalankan SSH tunnel dari PowerShell workstation Anda:
ssh -L 19999:127.0.0.1:19999 a1-6@10.33.109.75
```
Setelah tunnel terbuka, akses URL berikut di web browser:
`http://localhost:19999`

### I.3 Prosedur Backup & Restore Manual
```bash
# 1. Menjalankan backup otomatis (DB, Konfigurasi, Uploads)
sudo /opt/discussly-deployment/backup.sh

# 2. Melihat file backup yang tersedia
ls -lh /var/backups/discussly/

# 3. Merestore database dari backup tertentu
gunzip -c /var/backups/discussly/db_discussly_<TIMESTAMP>.sql.gz | sudo su - postgres -c "psql -d discussly"
```

---

## J. Batasan Sistem & Rekomendasi Masa Depan

### J.1 Batasan Sistem Saat Ini (*Known Limitations*)
1. **Domain Laboratorium Internal**:
   Domain `discussly.test` adalah domain internal laboratorium yang di-resolve oleh BIND9 pada `10.33.109.75`. Workstation yang ingin mengakses via nama domain dapat mengarahkan DNS server ke `10.33.109.75` atau menambahkan baris `10.33.109.75 discussly.test www.discussly.test` pada file `hosts` sistem operasinya (`C:\Windows\System32\drivers\etc\hosts`).
2. **Sertifikat TLS Self-Signed**:
   Sertifikat OpenSSL dibuat secara lokal (*self-signed*) untuk domain laboratorium `discussly.test` dan IP `10.33.109.75`. Browser akan menampilkan peringatan keamanan standar yang wajar sebelum mengklik *"Proceed to discussly.test (unsafe)"*. Untuk produksi publik di masa depan, sertifikat dapat dialihkan ke Let's Encrypt / Certbot jika telah memiliki domain publik dengan delegasi resmi.
3. **Single Host Deployment**:
   Seluruh stack berjalan pada satu VPS fisik yang sama. Meskipun HAProxy dan Apache memisahkan instance aplikasi menjadi App A dan App B, redundansi perangkat keras fisik sesungguhnya akan membutuhkan multi-server di lingkungan produksi berskala masif.
4. **ModSecurity Mode**:
   Saat ini diaktifkan dalam mode `DetectionOnly` untuk mencatat anomali tanpa memblokir request pengguna selama masa stabilisasi aplikasi.

### J.2 Rekomendasi Pengembangan Lanjutan
1. **Peningkatan WAF ke Mode Blocking**: Mengubah `SecRuleEngine DetectionOnly` menjadi `SecRuleEngine On` setelah mengevaluasi audit log selama 1-2 minggu operasional.
2. **Implementasi Redis / WebSocket untuk Direct Messages**: Mengembangkan fitur obrolan privat real-time pada rute `/messages`.
3. **Penyimpanan Objek Media Terdistribusi**: Mengalihkan direktori upload lokal `/opt/discussly/uploads` ke object storage (S3-compatible / MinIO) untuk penskalaan multi-node di masa mendatang.

---
**Laporan ini mendokumentasikan implementasi lengkap, hasil validasi teknis, serta bukti keberhasilan proyek akhir platform Discussly.**

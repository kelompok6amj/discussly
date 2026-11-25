# Discussly — Web Forum Discussion Platform

Platform forum diskusi berbasis web (*social discussion / thread-based forum*) dengan desain minimalis monokromatik terinspirasi dari struktur antarmuka Threads web, didukung oleh arsitektur infrastruktur web server *high availability* (Load Balancing, Multi-Layer Caching, WAF, TLS, DNS, dan Monitoring).

---

## 📌 Daftar Dokumen & Laporan Proyek
- **Dokumentasi Lengkap Deployment & Pengujian**: [LAPORAN_PROYEK_AKHIR_DISCUSSLY.md](./LAPORAN_PROYEK_AKHIR_DISCUSSLY.md)
- **Tangkapan Layar Pengujian UI**: Direktori [screenshots/](./screenshots/)

---

## 🏛️ Arsitektur & Topologi Alur Request

```text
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

## 💻 Tech Stack

### Web Application
- **Framework**: Next.js 14 (App Router), React 18, TypeScript
- **Styling**: Tailwind CSS (Monochromatic tokens, Dark/Light mode support)
- **Database & ORM**: PostgreSQL 16 & Prisma ORM
- **Cache Client**: Memcached (`memcached` client)
- **Security & Password**: Argon2 / bcrypt hashing, HttpOnly Session Cookie (`discussly_session`)

### Core Server & Infrastructure (Ubuntu Server 24.04 LTS)
- **Reverse Proxy & Load Balancer**: HAProxy 2.8.30 (Public 80/443, Internal 8080 roundrobin)
- **HTTP Cache**: Varnish Cache 7.1.1 (Port 6081)
- **Web Server**: Apache HTTP Server 2.4.58 (Dual backend 8081 & 8082)
- **WAF**: ModSecurity 2.9.7 with OWASP Core Rule Set (CRS) v3.3.5
- **DNS Server**: BIND9 (named 9.18.39, Port 53)
- **Application Cache**: Memcached 1.6.24 (Port 11211)
- **Database Server**: PostgreSQL 16.15 (Port 5432)
- **TLS/SSL**: OpenSSL 3.0.13 (`discussly.pem` with SAN `discussly.test`)
- **Monitoring**: Netdata 1.43.2 (Port 19999)
- **Security Firewall**: UFW (Uncomplicated Firewall)

---

## 📂 Struktur Direktori Repositori

```text
.
├── discussly/                                # Seluruh kode sumber Next.js & Prisma
│   ├── app/                                  # Rute frontend (Page) & backend API
│   ├── components/                           # UI Components (Sidebar, Composer, Feed, dll)
│   ├── lib/                                  # Modul autentikasi, memcached, & prisma
│   ├── prisma/                               # Schema PostgreSQL (schema.prisma)
│   ├── scripts/                              # Script database seeding & runner
│   ├── package.json                          # Dependensi project
│   ├── tailwind.config.js                    # Konfigurasi token monokromatik
│   └── tsconfig.json                         # TypeScript configuration
├── infrastructure_configs/                   # Berkas konfigurasi asli server VPS
│   ├── haproxy.cfg                           # Konfigurasi HAProxy (TLS, LB, health check)
│   ├── default.vcl                           # Konfigurasi Varnish Cache 7.1
│   ├── discussly-a.conf                      # Apache VirtualHost Backend A + WAF
│   ├── discussly-b.conf                      # Apache VirtualHost Backend B + WAF
│   ├── ports.conf                            # Binding port Apache (8081, 8082)
│   ├── db.discussly.test                     # Zone file DNS BIND9
│   ├── discussly-app-a.service               # Systemd unit Node instance A
│   ├── discussly-app-b.service               # Systemd unit Node instance B
│   └── backup.sh                             # Automated database & config backup script
├── screenshots/                              # 12 tangkapan layar pengujian antarmuka Playwright
├── LAPORAN_PROYEK_AKHIR_DISCUSSLY.md         # Master laporan lengkap proyek akhir
└── README.md                                 # Petunjuk repositori
```

---

## 🚀 Panduan Akses & Domain Lokal

Untuk mengakses aplikasi yang dideploy di VPS (`10.33.109.75`):

### 1. Domain
Domain internal yang digunakan adalah:
```text
https://discussly.test
```

### 2. Konfigurasi Pada Komputer Klien (Windows / Mac / Linux)
Pilih salah satu metode berikut:

**Opsi A: Mengubah File `hosts` (Disarankan & Paling Cepat)**
Tambahkan baris berikut ke file `hosts` komputer Anda:
- **Windows**: `C:\Windows\System32\drivers\etc\hosts` (Buka Notepad dengan *Run as Administrator*)
- **Linux/Mac**: `/etc/hosts` (`sudo nano /etc/hosts`)

```text
10.33.109.75 discussly.test www.discussly.test
```

**Opsi B: Mengarahkan DNS Server ke VPS**
Ubah Preferred DNS Server pada adapter jaringan komputer Anda ke:
```text
10.33.109.75
```
*(Server BIND9 aktif pada port 53 dan melayani query `discussly.test`).*

### 3. Akun Administrator Bawaan
- **Username**: `admin`
- **Password**: `Discussly_Admin_2026!`
- **URL Dashboard Admin**: `https://discussly.test/admin`

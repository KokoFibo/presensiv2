# Yifang Presensi PWA

Portal presensi karyawan berbasis **Vue 3 + PrimeVue + Vite** tanpa Laravel dan tanpa PHP.

API autentikasi dan data disediakan oleh `presensidbv2` melalui `/api/v1`. PWA ini dapat dipasang ke home screen pada Android, iOS, tablet, dan desktop Chromium.

## Fitur

- Beranda dengan status hari ini dan ringkasan bulanan.
- Presensi contoh 10 hari dengan lima card per halaman.
- Ringkasan jam kerja, lembur, kerja libur, lembur libur, dan shift malam.
- Detail jam masuk, istirahat, keluar, dan overtime melalui dialog card.
- Slip gaji contoh dengan rincian pendapatan, potongan, dan take-home pay.
- Scan QR demo dengan kamera belakang, preview, frame scanner, dan senter jika didukung.
- QR test lokal di `resources/views/demo-presensi-qr.svg`.
- Pengajuan cuti, sakit, dan izin.
- Profil serta perubahan kata sandi.
- Lazy-loaded pages, cache app shell, manifest, service worker, dan tombol install PWA.
- Navigasi bawah pada mobile dan rail ringkas pada tablet.
- Tipografi Plus Jakarta Sans dengan bobot lebih ringan setelah login.

## Login

- Database perusahaan, email, dan kata sandi dikirim ke `POST /api/v1/auth/login`.
- Daftar database aktif diterima dari `GET /api/v1/payroll-databases`.
- `PAYROLL_COMPANY_CODE` disimpan bersama token dan dikirim melalui header `X-Payroll-Company-Code`.
- Server mengembalikan bearer token berumur 30 hari dan hanya menyimpan hash token di database.
- Opsi **Ingat perangkat ini** menyimpan token di `localStorage`. Jika tidak dipilih, token disimpan di `sessionStorage` dan berakhir saat tab ditutup.
- Logout menghapus token aktif dari perangkat dan database.
- Error login tidak membocorkan apakah email terdaftar.
- Login dibatasi lima percobaan per menit per email dan IP.
- Akun dengan password sementara wajib mengganti password sebelum membuka data presensi.

## Lupa dan reset password

1. Pengguna mengirim email melalui `POST /api/v1/auth/forgot-password`.
2. `presensidbv2` membuat token Laravel Password Broker dan mengirim email branded.
3. Tautan email menuju `${PRESENSI_RESET_PASSWORD_URL}?token=...&email=...`.
4. PWA mengirim token dan kata sandi baru ke `POST /api/v1/auth/reset-password`.
5. Setelah berhasil, semua API token pengguna dicabut dan pengguna masuk kembali.

Permintaan lupa dan reset password juga menyertakan `PAYROLL_COMPANY_CODE` agar akun diproses pada company yang benar.

Hasil permintaan lupa password selalu generik agar tidak dapat dipakai untuk menebak email terdaftar.

## Demo scan QR

- Tombol tersedia pada Beranda dan halaman Presensi.
- Kamera hanya aktif setelah pengguna menekan tombol.
- QR demo berisi `YIFANG-DEMO-PRESENSI-2026`.
- `BarcodeDetector` dipakai jika tersedia. Browser desktop yang belum mendukung API tersebut memakai fallback `jsQR` dari jsDelivr.
- Hasil scan saat ini hanya simulasi UI dan tidak menyimpan presensi.
- Kamera memerlukan HTTPS saat diakses melalui domain atau IP jaringan.

## Environment frontend

Gunakan `.env.pwa.example` sebagai acuan:

```env
VITE_API_URL=https://presensidb.example.com/api/v1
```

`VITE_API_URL` dibaca saat build, jadi build ulang setelah nilainya berubah.

## Development

```bash
npm install
copy .env.pwa.example .env
npm run dev
```

Default API lokal: `http://127.0.0.1:8000/api/v1`.

## Build

```bash
npm run build
```

Output berada di `dist/`. Jalankan preview dengan `npm run preview`.

## Deploy statis

- Upload isi `dist/` ke `/var/www/presensi/current`.
- Nginx tidak memerlukan PHP-FPM untuk aplikasi ini.
- Gunakan `try_files $uri $uri/ /index.html;` untuk mendukung refresh route SPA.
- Aktifkan HTTPS; service worker dan install PWA memerlukan secure context.
- Konfigurasi contoh: `deploy/nginx/presensi.conf.example`.

## Konfigurasi backend yang diperlukan

Di `presensidbv2/.env`:

```env
PRESENSI_LOGIN_URL=https://presensiv2.yifang.co.id/login
PRESENSI_RESET_PASSWORD_URL=https://presensiv2.yifang.co.id/reset-password
CORS_ALLOWED_ORIGINS=https://presensiv2.yifang.co.id
```

Jalankan migration `presensi_api_tokens` sebelum PWA dipakai.

npm run dev -- --port 5174

# BES MANAGEMENT SYSTEM

Sistem administrasi Badan Eksekutif Santri berbasis JavaScript.

## Arsitektur

- Frontend: HTML, CSS, JavaScript pada GitHub Pages.
- Backend API: Cloudflare Workers.
- Database: Google Sheets (tersimpan di Google Drive).
- Kode sumber: GitHub.

Aplikasi ini menyediakan enam modul: Data Santri, Kegiatan Santri, Anggaran Kegiatan Santri Pertahun, Anggaran Kegiatan Santri Perbulan, Kelalaian Santri, dan Absen Santri.

## Pengaturan awal

### 1. Buat Google Sheets

1. Buat satu spreadsheet baru di Google Drive.
2. Buka Google Cloud Console, buat project, lalu aktifkan Google Sheets API.
3. Buat Service Account dan unduh file JSON key.
4. Buka spreadsheet dan bagikan kepada alamat client_email milik Service Account dengan akses Editor.
5. Salin ID spreadsheet dari alamat URL. ID adalah bagian di antara /d/ dan /edit.

Jangan mengunggah file JSON Service Account ke GitHub atau menaruhnya dalam folder site.

### 2. Siapkan Cloudflare Worker

Pasang Node.js LTS, lalu jalankan perintah berikut pada terminal:

    cd worker
    npm install --global wrangler
    npx wrangler login

Setel rahasia satu per satu. Setiap perintah akan meminta nilai secara interaktif:

    npx wrangler secret put GOOGLE_SERVICE_ACCOUNT_JSON
    npx wrangler secret put GOOGLE_SHEET_ID
    npx wrangler secret put ADMIN_USERNAME
    npx wrangler secret put ADMIN_PASSWORD
    npx wrangler secret put SESSION_SECRET

Untuk GOOGLE_SERVICE_ACCOUNT_JSON, tempel seluruh isi file JSON key Service Account. Untuk SESSION_SECRET, gunakan string acak panjang. Jangan mengirimkan rahasia tersebut melalui chat atau menyimpannya di GitHub.

Deploy Worker:

    npx wrangler deploy

Catat alamat Worker yang diberikan Cloudflare, misalnya https://bes-management-api.nama-akun.workers.dev.

PENTING: rahasia runtime disimpan sebagai Cloudflare Worker Secrets. GitHub Secrets hanya tersedia bagi proses GitHub Actions dan tidak dapat dibaca langsung oleh JavaScript yang berjalan di browser. Karena itu, jangan menaruh kunci Google di frontend atau file konfigurasi publik.

### 3. Hubungkan frontend ke Worker

Edit file site/assets/js/config.js. Ganti API_BASE_URL dengan alamat Worker milikmu. Contoh:

    window.BES_CONFIG = {
      API_BASE_URL: "https://bes-management-api.nama-akun.workers.dev"
    };

Simpan perubahan dan push ke branch main. GitHub Actions akan menerbitkan frontend melalui GitHub Pages.

### 4. Buat tab database

Setelah Worker dan frontend terhubung:

1. Buka website GitHub Pages.
2. Masuk menggunakan ADMIN_USERNAME dan ADMIN_PASSWORD yang sudah disetel.
3. Buka endpoint setup database dengan metode POST menggunakan sesi admin, atau gunakan instruksi setup dari administrator teknis.
4. Worker akan membuat enam tab dan header kolom secara otomatis.

Tab yang dibuat:
- DATA SANTRI
- KEGIATAN SANTRI
- ANGGARAN KEGIATAN SANTRI PERTAHUN
- ANGGARAN KEGIATAN SANTRI PERBULAN
- KELALAIAN SANTRI
- ABSEN SANTRI

### 5. GitHub Pages

Repositori menggunakan workflow GitHub Actions pada .github/workflows/pages.yml. Pastikan Pages disetel menggunakan GitHub Actions pada Settings → Pages.

## Keamanan

- Jangan commit file Service Account JSON, token, password, atau file .env.
- Login dan seluruh operasi data diproses oleh Worker.
- Token sesi disimpan sementara di sessionStorage browser dan berlaku 12 jam.
- Batasi akses edit repositori kepada pengurus teknis yang dipercaya.
- Buat cadangan spreadsheet secara berkala melalui Google Drive.

## Batas tahap pertama

Kode frontend, API, autentikasi administrator, dan struktur enam modul sudah disiapkan. Integrasi data baru aktif setelah pemilik akun mengatur Service Account, spreadsheet ID, rahasia Worker, lalu deploy Worker. Belum ada data santri yang dimasukkan.

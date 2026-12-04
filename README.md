# BES MANAGEMENT SYSTEM

Sistem administrasi Badan Eksekutif Santri.

## Demo GitHub Pages

GitHub Pages hanya menjalankan file statis (HTML, CSS, dan JavaScript). Karena itu, halaman yang diterbitkan adalah pratinjau dashboard dari `index.html`. Statistik database dan fitur simpan/edit belum aktif pada GitHub Pages.

## Menjalankan versi penuh secara lokal

Versi PHP + MySQL tetap tersedia untuk XAMPP:

1. Letakkan proyek di dalam folder `htdocs` XAMPP.
2. Jalankan Apache dan MySQL.
3. Buat database bernama `bes_management` melalui phpMyAdmin.
4. Jalankan isi `database/schema.sql` melalui menu SQL.
5. Periksa pengaturan di `config/database.php`.
6. Buka `http://localhost/BES-MANAGEMENT/`.

## Mengaktifkan GitHub Pages

1. Buka repository **Settings → Pages**.
2. Pada bagian **Build and deployment → Source**, pilih **GitHub Actions**.
3. Simpan pengaturan jika diminta.
4. Buka tab **Actions**, lalu tunggu workflow **Deploy BES Management to GitHub Pages** selesai.
5. Setelah berhasil, alamat situs akan tampil di **Settings → Pages**.

Workflow menerbitkan hanya `index.html` dan `assets/css/style.css`. File PHP dan skema database tidak disalin ke situs publik.

## Struktur penting

- `index.html` — dashboard statis untuk GitHub Pages.
- `index.php` — dashboard PHP untuk server lokal/hosting PHP.
- `config/database.php` — koneksi MySQL.
- `database/schema.sql` — struktur database.
- `assets/css/style.css` — desain Navy Blue + Gold.
- `.github/workflows/pages.yml` — proses penerbitan otomatis.

## Catatan

Untuk fitur database yang bisa menyimpan dan mengelola data bersama, gunakan hosting yang mendukung PHP dan MySQL atau siapkan backend/API terpisah. Jangan mengunggah kata sandi database atau data pribadi santri ke repository publik.


## Modul Data Santri

Halaman `pages/santri.php` menyediakan fitur tambah, lihat, cari, filter kelas, urutkan, ubah, dan hapus data santri. Modul ini dijalankan pada PHP + MySQL (XAMPP atau hosting PHP), bukan pada GitHub Pages.

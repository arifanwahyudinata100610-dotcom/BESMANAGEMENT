# BES MANAGEMENT SYSTEM

Sistem informasi administrasi Badan Eksekutif Santri berbasis PHP dan MySQL.

## Teknologi
- PHP 8+
- MySQL / MariaDB
- HTML, CSS, JavaScript
- XAMPP

## Menjalankan secara lokal
1. Letakkan folder proyek ini di dalam folder `htdocs` milik XAMPP.
2. Jalankan Apache dan MySQL dari XAMPP Control Panel.
3. Buka phpMyAdmin melalui `http://localhost/phpmyadmin`.
4. Buat database bernama `bes_management`.
5. Jalankan isi file `database/schema.sql` melalui menu SQL.
6. Periksa pengaturan koneksi di `config/database.php`.
7. Buka `http://localhost/BES-MANAGEMENT/` (sesuaikan nama folder jika berbeda).

## Struktur
- `index.php` — dashboard utama
- `config/database.php` — koneksi MySQL
- `test-koneksi.php` — pemeriksaan koneksi
- `assets/css/style.css` — tampilan Navy Blue + Gold
- `database/schema.sql` — struktur enam tabel awal

## Catatan keamanan
Konfigurasi bawaan ditujukan untuk XAMPP lokal. Sebelum dipasang di hosting, gunakan akun database khusus dengan kata sandi kuat, nonaktifkan tampilan error kepada pengunjung, dan hapus/nonaktifkan `test-koneksi.php`.

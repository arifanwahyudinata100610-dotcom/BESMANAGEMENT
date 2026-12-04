<?php
// Konfigurasi untuk XAMPP lokal.
// Sesuaikan jika username, password, atau nama database berbeda.
$host = 'localhost';
$username = 'root';
$password = '';
$database = 'bes_management';

$conn = new mysqli($host, $username, $password, $database);

if ($conn->connect_error) {
    http_response_code(500);
    die('Koneksi database gagal. Periksa MySQL dan pengaturan config/database.php.');
}

$conn->set_charset('utf8mb4');

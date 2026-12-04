<?php
require_once __DIR__ . '/config/database.php';
?>
<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Tes Koneksi Database BES</title>
    <style>
        body{font-family:Arial,sans-serif;background:#f3f5f9;display:grid;place-items:center;min-height:100vh;margin:0}
        .box{background:white;padding:32px;border-radius:16px;max-width:460px;text-align:center;box-shadow:0 10px 35px #10213a18}
        h1{color:#137a55}p{color:#526078}
        a{display:inline-block;margin-top:12px;color:#a47b2c}
    </style>
</head>
<body>
    <main class="box">
        <h1>KONEKSI BERHASIL!</h1>
        <p>Database BES berhasil terhubung ke aplikasi.</p>
        <a href="index.php">Kembali ke Dashboard</a>
    </main>
</body>
</html>

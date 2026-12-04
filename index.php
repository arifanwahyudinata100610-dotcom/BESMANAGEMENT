<?php
require_once __DIR__ . '/config/database.php';

$totalSantri = 0;
$totalKegiatan = 0;
$totalAbsensi = 0;
$totalAnggaran = 0;

if ($conn) {
    $result = $conn->query("SELECT COUNT(*) AS total FROM santri WHERE status = 'Aktif'");
    if ($result) { $totalSantri = (int) $result->fetch_assoc()['total']; }

    $result = $conn->query("SELECT COUNT(*) AS total FROM kegiatan");
    if ($result) { $totalKegiatan = (int) $result->fetch_assoc()['total']; }

    $result = $conn->query("SELECT COUNT(*) AS total FROM absensi WHERE tanggal = CURDATE()");
    if ($result) { $totalAbsensi = (int) $result->fetch_assoc()['total']; }

    $result = $conn->query("SELECT COALESCE(SUM(CASE WHEN jenis = 'Pemasukan' THEN jumlah ELSE -jumlah END), 0) AS saldo FROM transaksi_anggaran");
    if ($result) { $totalAnggaran = (float) $result->fetch_assoc()['saldo']; }
}
?>
<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>BES Management System</title>
    <link rel="stylesheet" href="assets/css/style.css">
</head>
<body>
<div class="app-shell">
    <aside class="sidebar">
        <a class="brand" href="index.php">
            <span class="brand-mark">BES</span>
            <span><strong>BES MANAGEMENT</strong><small>ORGANIZATION SYSTEM</small></span>
        </a>

        <p class="menu-label">MENU UTAMA</p>
        <a class="nav-link active" href="index.php"><span>▦</span> Dashboard</a>
        <a class="nav-link" href="pages/santri.php"><span>♙</span> Data Santri</a>
        <a class="nav-link" href="pages/kegiatan.php"><span>▣</span> Kegiatan Santri</a>

        <p class="menu-label">KEUANGAN</p>
        <a class="nav-link" href="pages/anggaran.php"><span>▤</span> Anggaran Tahunan</a>
        <a class="nav-link" href="pages/transaksi.php"><span>⇄</span> Anggaran Bulanan</a>

        <p class="menu-label">ADMINISTRASI</p>
        <a class="nav-link" href="pages/kelalaian.php"><span>!</span> Kelalaian Santri</a>
        <a class="nav-link" href="pages/absensi.php"><span>✓</span> Absensi Santri</a>
        <a class="nav-link" href="pages/laporan.php"><span>▧</span> Laporan</a>

        <div class="sidebar-bottom">
            <small>PERIODE ORGANISASI</small>
            <strong>2026 / 2027</strong>
        </div>
    </aside>

    <main class="main-content">
        <header class="topbar">
            <div>
                <p class="eyebrow">BADAN EKSEKUTIF SANTRI</p>
                <h1>Dashboard</h1>
                <p class="muted">Ringkasan administrasi organisasi</p>
            </div>
            <div class="admin-chip"><span class="admin-avatar">A</span><span><strong>Administrator</strong><small>Pengelola BES</small></span></div>
        </header>

        <section class="welcome-card">
            <div>
                <p class="welcome-kicker">BES MANAGEMENT SYSTEM</p>
                <h2>Selamat datang, Admin BES!</h2>
                <p>Kelola data santri, kegiatan, keuangan, dan administrasi organisasi dalam satu tempat.</p>
            </div>
            <div class="welcome-seal">BES</div>
        </section>

        <section class="section-heading">
            <div><p class="eyebrow">INFORMASI ORGANISASI</p><h2>Ringkasan data</h2></div>
            <span class="date-pill"><?= date('d M Y') ?></span>
        </section>

        <section class="stats-grid">
            <article class="stat-card"><span class="stat-icon">♙</span><p>Santri Aktif</p><strong><?= number_format($totalSantri, 0, ',', '.') ?></strong><small>Anggota terdaftar</small></article>
            <article class="stat-card"><span class="stat-icon">▣</span><p>Total Kegiatan</p><strong><?= number_format($totalKegiatan, 0, ',', '.') ?></strong><small>Program organisasi</small></article>
            <article class="stat-card"><span class="stat-icon">✓</span><p>Absensi Hari Ini</p><strong><?= number_format($totalAbsensi, 0, ',', '.') ?></strong><small>Catatan kehadiran</small></article>
            <article class="stat-card"><span class="stat-icon">Rp</span><p>Saldo Kas</p><strong class="money">Rp <?= number_format($totalAnggaran, 0, ',', '.') ?></strong><small>Akumulasi transaksi</small></article>
        </section>

        <section class="content-panel">
            <div class="panel-heading"><div><p class="eyebrow">PUSAT ADMINISTRASI</p><h2>Modul pengelolaan</h2></div></div>
            <div class="module-grid">
                <a href="pages/santri.php" class="module-item"><span>♙</span><strong>Data Santri</strong><small>Kelola identitas dan kelas</small></a>
                <a href="pages/kegiatan.php" class="module-item"><span>▣</span><strong>Kegiatan</strong><small>Catat agenda organisasi</small></a>
                <a href="pages/anggaran.php" class="module-item"><span>▤</span><strong>Anggaran</strong><small>Rencana anggaran tahunan</small></a>
                <a href="pages/absensi.php" class="module-item"><span>✓</span><strong>Absensi</strong><small>Catat kehadiran santri</small></a>
                <a href="pages/kelalaian.php" class="module-item"><span>!</span><strong>Kelalaian</strong><small>Catat dan tindak lanjuti</small></a>
                <a href="pages/laporan.php" class="module-item"><span>▧</span><strong>Laporan</strong><small>Rekap administrasi</small></a>
            </div>
        </section>

        <footer class="footer">BES MANAGEMENT SYSTEM <span>•</span> Administrasi Organisasi Santri</footer>
    </main>
</div>
</body>
</html>

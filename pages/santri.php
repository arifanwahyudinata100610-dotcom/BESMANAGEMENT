<?php
session_start();
require_once __DIR__ . '/../config/database.php';

function e($value): string {
    return htmlspecialchars((string) $value, ENT_QUOTES, 'UTF-8');
}

$kelasPilihan = ['X', 'XI', 'XII'];
$genderPilihan = ['Laki-laki', 'Perempuan'];
$statusPilihan = ['Aktif', 'Tidak Aktif'];

if (empty($_SESSION['csrf_santri'])) {
    $_SESSION['csrf_santri'] = bin2hex(random_bytes(32));
}

function redirectSantri(): void {
    header('Location: santri.php');
    exit;
}

$pesan = '';
$jenisPesan = 'success';

// Proses tambah, ubah, dan hapus data.
if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $token = $_POST['csrf_token'] ?? '';

    if (!is_string($token) || !hash_equals($_SESSION['csrf_santri'], $token)) {
        http_response_code(403);
        exit('Permintaan tidak valid. Muat ulang halaman lalu coba lagi.');
    }

    $aksi = $_POST['aksi'] ?? '';

    if ($aksi === 'hapus') {
        $id = filter_input(INPUT_POST, 'id', FILTER_VALIDATE_INT);

        if (!$id || $id < 1) {
            $_SESSION['flash_santri'] = ['danger', 'Data santri tidak ditemukan.'];
            redirectSantri();
        }

        try {
            $stmt = $conn->prepare('DELETE FROM santri WHERE id = ?');
            $stmt->bind_param('i', $id);
            $stmt->execute();

            $_SESSION['flash_santri'] = $stmt->affected_rows
                ? ['success', 'Data santri berhasil dihapus.']
                : ['warning', 'Data santri tidak ditemukan.'];
            $stmt->close();
        } catch (mysqli_sql_exception $ex) {
            $_SESSION['flash_santri'] = ['danger', 'Data tidak dapat dihapus. Periksa apakah data ini masih digunakan oleh catatan lain.'];
        }

        redirectSantri();
    }

    if ($aksi === 'simpan' || $aksi === 'ubah') {
        $id = isset($_POST['id']) ? (int) $_POST['id'] : 0;
        $nis = trim($_POST['nis'] ?? '');
        $nama = trim($_POST['nama'] ?? '');
        $kelas = trim($_POST['kelas'] ?? '');
        $gender = trim($_POST['jenis_kelamin'] ?? '');
        $status = trim($_POST['status'] ?? 'Aktif');

        $nis = ($nis === '') ? null : $nis;
        $gender = ($gender === '') ? null : $gender;

        $errors = [];

        if ($nama === '') {
            $errors[] = 'Nama santri wajib diisi.';
        } elseif (mb_strlen($nama) > 150) {
            $errors[] = 'Nama maksimal 150 karakter.';
        }

        if ($nis !== null && mb_strlen($nis) > 30) {
            $errors[] = 'Nomor induk maksimal 30 karakter.';
        }

        if (!in_array($kelas, $kelasPilihan, true)) {
            $errors[] = 'Pilih kelas X, XI, atau XII.';
        }

        if ($gender !== null && !in_array($gender, $genderPilihan, true)) {
            $errors[] = 'Pilihan jenis kelamin tidak valid.';
        }

        if (!in_array($status, $statusPilihan, true)) {
            $errors[] = 'Pilihan status tidak valid.';
        }

        if ($errors) {
            $_SESSION['flash_santri'] = ['danger', implode(' ', $errors)];
            $_SESSION['old_santri'] = [
                'id' => $id,
                'nis' => $nis ?? '',
                'nama' => $nama,
                'kelas' => $kelas,
                'jenis_kelamin' => $gender ?? '',
                'status' => $status
            ];
            redirectSantri();
        }

        try {
            if ($aksi === 'simpan') {
                $stmt = $conn->prepare(
                    'INSERT INTO santri (nis, nama, kelas, jenis_kelamin, status) VALUES (?, ?, ?, ?, ?)'
                );
                $stmt->bind_param('sssss', $nis, $nama, $kelas, $gender, $status);
                $stmt->execute();
                $stmt->close();

                $_SESSION['flash_santri'] = ['success', 'Data santri berhasil ditambahkan.'];
            } else {
                if ($id < 1) {
                    throw new RuntimeException('ID santri tidak valid.');
                }

                $stmt = $conn->prepare(
                    'UPDATE santri SET nis = ?, nama = ?, kelas = ?, jenis_kelamin = ?, status = ? WHERE id = ?'
                );
                $stmt->bind_param('sssssi', $nis, $nama, $kelas, $gender, $status, $id);
                $stmt->execute();
                $stmt->close();

                $_SESSION['flash_santri'] = ['success', 'Data santri berhasil diperbarui.'];
            }
        } catch (mysqli_sql_exception $ex) {
            if ((int) $ex->getCode() === 1062) {
                $_SESSION['flash_santri'] = ['danger', 'Nomor induk tersebut sudah digunakan. Masukkan nomor induk yang berbeda.'];
            } else {
                $_SESSION['flash_santri'] = ['danger', 'Data gagal disimpan. Periksa kembali database dan isian formulir.'];
            }
            $_SESSION['old_santri'] = [
                'id' => $id,
                'nis' => $nis ?? '',
                'nama' => $nama,
                'kelas' => $kelas,
                'jenis_kelamin' => $gender ?? '',
                'status' => $status
            ];
        } catch (RuntimeException $ex) {
            $_SESSION['flash_santri'] = ['danger', $ex->getMessage()];
        }

        redirectSantri();
    }
}

if (isset($_SESSION['flash_santri'])) {
    [$jenisPesan, $pesan] = $_SESSION['flash_santri'];
    unset($_SESSION['flash_santri']);
}

$formData = [
    'id' => '',
    'nis' => '',
    'nama' => '',
    'kelas' => '',
    'jenis_kelamin' => '',
    'status' => 'Aktif'
];

$modeEdit = false;

if (isset($_SESSION['old_santri'])) {
    $formData = array_merge($formData, $_SESSION['old_santri']);
    unset($_SESSION['old_santri']);
    $modeEdit = !empty($formData['id']);
} elseif (isset($_GET['edit'])) {
    $editId = filter_input(INPUT_GET, 'edit', FILTER_VALIDATE_INT);

    if ($editId && $editId > 0) {
        $stmt = $conn->prepare('SELECT id, nis, nama, kelas, jenis_kelamin, status FROM santri WHERE id = ?');
        $stmt->bind_param('i', $editId);
        $stmt->execute();
        $resultEdit = $stmt->get_result();
        $dataEdit = $resultEdit->fetch_assoc();
        $stmt->close();

        if ($dataEdit) {
            $formData = $dataEdit;
            $modeEdit = true;
        } else {
            $pesan = 'Data santri yang akan diedit tidak ditemukan.';
            $jenisPesan = 'warning';
        }
    }
}

$search = trim($_GET['cari'] ?? '');
$filterKelas = trim($_GET['kelas'] ?? '');
$urutan = $_GET['urutan'] ?? 'nama';

$orderBy = [
    'nama' => 'nama ASC',
    'kelas' => 'kelas ASC, nama ASC',
    'terbaru' => 'created_at DESC, id DESC'
];
$orderSql = $orderBy[$urutan] ?? $orderBy['nama'];

if (!in_array($filterKelas, $kelasPilihan, true)) {
    $filterKelas = '';
}

$stmt = $conn->prepare(
    "SELECT id, nis, nama, kelas, jenis_kelamin, status, created_at
     FROM santri
     WHERE (nama LIKE CONCAT('%', ?, '%') OR COALESCE(nis, '') LIKE CONCAT('%', ?, '%'))
       AND (? = '' OR kelas = ?)
     ORDER BY {$orderSql}"
);
$stmt->bind_param('ssss', $search, $search, $filterKelas, $filterKelas);
$stmt->execute();
$daftarSantri = $stmt->get_result();

$countResult = $conn->query("SELECT COUNT(*) AS total FROM santri");
$totalSantri = (int) $countResult->fetch_assoc()['total'];
$aktifResult = $conn->query("SELECT COUNT(*) AS total FROM santri WHERE status = 'Aktif'");
$totalAktif = (int) $aktifResult->fetch_assoc()['total'];
$stmt->close();
?>
<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Data Santri - BES Management System</title>
    <link rel="stylesheet" href="../assets/css/style.css">
</head>
<body>
<div class="app-shell">
    <aside class="sidebar">
        <a class="brand" href="../index.php">
            <span class="brand-mark">BES</span>
            <span><strong>BES MANAGEMENT</strong><small>ORGANIZATION SYSTEM</small></span>
        </a>

        <p class="menu-label">MENU UTAMA</p>
        <a class="nav-link" href="../index.php"><span>▦</span> Dashboard</a>
        <a class="nav-link active" href="santri.php"><span>♙</span> Data Santri</a>
        <a class="nav-link" href="kegiatan.php"><span>▣</span> Kegiatan Santri</a>

        <p class="menu-label">KEUANGAN</p>
        <a class="nav-link" href="anggaran.php"><span>▤</span> Anggaran Tahunan</a>
        <a class="nav-link" href="transaksi.php"><span>⇄</span> Anggaran Bulanan</a>

        <p class="menu-label">ADMINISTRASI</p>
        <a class="nav-link" href="kelalaian.php"><span>!</span> Kelalaian Santri</a>
        <a class="nav-link" href="absensi.php"><span>✓</span> Absensi Santri</a>
        <a class="nav-link" href="laporan.php"><span>▧</span> Laporan</a>

        <div class="sidebar-bottom">
            <small>PERIODE ORGANISASI</small>
            <strong>2026 / 2027</strong>
        </div>
    </aside>

    <main class="main-content">
        <header class="topbar">
            <div>
                <p class="eyebrow">BADAN EKSEKUTIF SANTRI</p>
                <h1>Data Santri</h1>
                <p class="muted">Kelola identitas dan status anggota BES</p>
            </div>
            <div class="admin-chip"><span class="admin-avatar">A</span><span><strong>Administrator</strong><small>Pengelola BES</small></span></div>
        </header>

        <section class="santri-summary">
            <article class="stat-card">
                <span class="stat-icon">♙</span>
                <p>Total seluruh santri</p>
                <strong><?= number_format($totalSantri, 0, ',', '.') ?></strong>
            </article>
            <article class="stat-card">
                <span class="stat-icon">✓</span>
                <p>Santri aktif</p>
                <strong><?= number_format($totalAktif, 0, ',', '.') ?></strong>
            </article>
        </section>

        <?php if ($pesan !== ''): ?>
            <div class="alert alert-<?= e($jenisPesan) ?>" role="status"><?= e($pesan) ?></div>
        <?php endif; ?>

        <section class="content-panel santri-form-panel">
            <div class="panel-heading">
                <div>
                    <p class="eyebrow">FORMULIR ANGGOTA</p>
                    <h2><?= $modeEdit ? 'Ubah Data Santri' : 'Tambah Santri Baru' ?></h2>
                </div>
                <?php if ($modeEdit): ?>
                    <a class="button button-light" href="santri.php">Batal mengubah</a>
                <?php endif; ?>
            </div>

            <form method="POST" action="santri.php" class="santri-form">
                <input type="hidden" name="csrf_token" value="<?= e($_SESSION['csrf_santri']) ?>">
                <input type="hidden" name="aksi" value="<?= $modeEdit ? 'ubah' : 'simpan' ?>">
                <?php if ($modeEdit): ?>
                    <input type="hidden" name="id" value="<?= e($formData['id']) ?>">
                <?php endif; ?>

                <div class="field">
                    <label for="nis">Nomor Induk Santri (NIS)</label>
                    <input type="text" id="nis" name="nis" maxlength="30" value="<?= e($formData['nis']) ?>" placeholder="Contoh: 2026001">
                    <small>Opsional, tetapi tidak boleh sama dengan NIS santri lain.</small>
                </div>

                <div class="field">
                    <label for="nama">Nama lengkap <span>*</span></label>
                    <input type="text" id="nama" name="nama" maxlength="150" required value="<?= e($formData['nama']) ?>" placeholder="Masukkan nama lengkap">
                </div>

                <div class="field">
                    <label for="kelas">Kelas <span>*</span></label>
                    <select id="kelas" name="kelas" required>
                        <option value="">Pilih kelas</option>
                        <?php foreach ($kelasPilihan as $kelas): ?>
                            <option value="<?= e($kelas) ?>" <?= $formData['kelas'] === $kelas ? 'selected' : '' ?>><?= e($kelas) ?></option>
                        <?php endforeach; ?>
                    </select>
                </div>

                <div class="field">
                    <label for="jenis_kelamin">Jenis kelamin</label>
                    <select id="jenis_kelamin" name="jenis_kelamin">
                        <option value="">Belum dipilih</option>
                        <?php foreach ($genderPilihan as $gender): ?>
                            <option value="<?= e($gender) ?>" <?= $formData['jenis_kelamin'] === $gender ? 'selected' : '' ?>><?= e($gender) ?></option>
                        <?php endforeach; ?>
                    </select>
                </div>

                <div class="field">
                    <label for="status">Status keanggotaan</label>
                    <select id="status" name="status">
                        <?php foreach ($statusPilihan as $status): ?>
                            <option value="<?= e($status) ?>" <?= $formData['status'] === $status ? 'selected' : '' ?>><?= e($status) ?></option>
                        <?php endforeach; ?>
                    </select>
                </div>

                <div class="form-actions">
                    <button class="button button-primary" type="submit"><?= $modeEdit ? 'Simpan Perubahan' : 'Tambah Data Santri' ?></button>
                    <?php if ($modeEdit): ?>
                        <a class="button button-light" href="santri.php">Batal</a>
                    <?php endif; ?>
                </div>
            </form>
        </section>

        <section class="content-panel santri-list-panel">
            <div class="panel-heading">
                <div>
                    <p class="eyebrow">DATABASE ANGGOTA</p>
                    <h2>Daftar Santri</h2>
                </div>
                <span class="date-pill"><?= number_format($daftarSantri->num_rows, 0, ',', '.') ?> data ditampilkan</span>
            </div>

            <form method="GET" action="santri.php" class="filter-form">
                <div class="field search-field">
                    <label for="cari">Cari nama atau NIS</label>
                    <input type="search" id="cari" name="cari" value="<?= e($search) ?>" placeholder="Ketik nama atau nomor induk...">
                </div>
                <div class="field">
                    <label for="filter-kelas">Filter kelas</label>
                    <select id="filter-kelas" name="kelas">
                        <option value="">Semua kelas</option>
                        <?php foreach ($kelasPilihan as $kelas): ?>
                            <option value="<?= e($kelas) ?>" <?= $filterKelas === $kelas ? 'selected' : '' ?>>Kelas <?= e($kelas) ?></option>
                        <?php endforeach; ?>
                    </select>
                </div>
                <div class="field">
                    <label for="urutan">Urutkan</label>
                    <select id="urutan" name="urutan">
                        <option value="nama" <?= $urutan === 'nama' ? 'selected' : '' ?>>Nama A–Z</option>
                        <option value="kelas" <?= $urutan === 'kelas' ? 'selected' : '' ?>>Kelas</option>
                        <option value="terbaru" <?= $urutan === 'terbaru' ? 'selected' : '' ?>>Terbaru ditambahkan</option>
                    </select>
                </div>
                <div class="filter-actions">
                    <button type="submit" class="button button-primary">Terapkan</button>
                    <a href="santri.php" class="button button-light">Reset</a>
                </div>
            </form>

            <div class="table-wrap">
                <table class="santri-table">
                    <thead>
                        <tr>
                            <th>No.</th>
                            <th>NIS</th>
                            <th>Nama Santri</th>
                            <th>Kelas</th>
                            <th>Jenis Kelamin</th>
                            <th>Status</th>
                            <th>Aksi</th>
                        </tr>
                    </thead>
                    <tbody>
                    <?php if ($daftarSantri->num_rows === 0): ?>
                        <tr><td colspan="7" class="empty-state">Belum ada data yang cocok. Tambahkan santri melalui formulir di atas.</td></tr>
                    <?php else: ?>
                        <?php $nomor = 1; ?>
                        <?php while ($santri = $daftarSantri->fetch_assoc()): ?>
                            <tr>
                                <td><?= $nomor++ ?></td>
                                <td><?= e($santri['nis'] ?: '-') ?></td>
                                <td><strong><?= e($santri['nama']) ?></strong></td>
                                <td><span class="class-badge"><?= e($santri['kelas']) ?></span></td>
                                <td><?= e($santri['jenis_kelamin'] ?: '-') ?></td>
                                <td><span class="status-badge <?= $santri['status'] === 'Aktif' ? 'status-active' : 'status-inactive' ?>"><?= e($santri['status']) ?></span></td>
                                <td>
                                    <div class="row-actions">
                                        <a class="button button-small button-edit" href="santri.php?edit=<?= (int) $santri['id'] ?>">Edit</a>
                                        <form method="POST" action="santri.php" onsubmit="return confirm('Hapus data <?= e($santri['nama']) ?>? Catatan absensi dan kelalaian yang terhubung juga dapat terhapus.');">
                                            <input type="hidden" name="csrf_token" value="<?= e($_SESSION['csrf_santri']) ?>">
                                            <input type="hidden" name="aksi" value="hapus">
                                            <input type="hidden" name="id" value="<?= (int) $santri['id'] ?>">
                                            <button class="button button-small button-delete" type="submit">Hapus</button>
                                        </form>
                                    </div>
                                </td>
                            </tr>
                        <?php endwhile; ?>
                    <?php endif; ?>
                    </tbody>
                </table>
            </div>
            <p class="table-note">Pengurutan dan pencarian hanya mengubah tampilan, tidak mengubah urutan atau isi data di database.</p>
        </section>

        <footer class="footer">BES MANAGEMENT SYSTEM <span>•</span> Administrasi Organisasi Santri</footer>
    </main>
</div>
</body>
</html>

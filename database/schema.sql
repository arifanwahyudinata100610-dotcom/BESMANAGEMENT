CREATE DATABASE IF NOT EXISTS bes_management
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE bes_management;

CREATE TABLE IF NOT EXISTS santri (
    id INT AUTO_INCREMENT PRIMARY KEY,
    nis VARCHAR(30) UNIQUE,
    nama VARCHAR(150) NOT NULL,
    kelas VARCHAR(30) NOT NULL,
    jenis_kelamin ENUM('Laki-laki','Perempuan'),
    status ENUM('Aktif','Tidak Aktif') DEFAULT 'Aktif',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS kegiatan (
    id INT AUTO_INCREMENT PRIMARY KEY,
    nama_kegiatan VARCHAR(150) NOT NULL,
    tanggal DATE,
    lokasi VARCHAR(150),
    keterangan TEXT,
    anggaran_rencana DECIMAL(15,2) DEFAULT 0,
    status VARCHAR(30) DEFAULT 'Direncanakan'
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS anggaran_tahunan (
    id INT AUTO_INCREMENT PRIMARY KEY,
    tahun YEAR NOT NULL UNIQUE,
    total_anggaran DECIMAL(15,2) DEFAULT 0,
    keterangan TEXT
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS transaksi_anggaran (
    id INT AUTO_INCREMENT PRIMARY KEY,
    tanggal DATE NOT NULL,
    jenis ENUM('Pemasukan','Pengeluaran') NOT NULL,
    kategori VARCHAR(100),
    keterangan TEXT,
    jumlah DECIMAL(15,2) NOT NULL,
    anggaran_id INT NULL,
    kegiatan_id INT NULL,
    CONSTRAINT fk_transaksi_anggaran_tahunan
      FOREIGN KEY (anggaran_id) REFERENCES anggaran_tahunan(id)
      ON DELETE SET NULL,
    CONSTRAINT fk_transaksi_kegiatan
      FOREIGN KEY (kegiatan_id) REFERENCES kegiatan(id)
      ON DELETE SET NULL
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS absensi (
    id INT AUTO_INCREMENT PRIMARY KEY,
    santri_id INT NOT NULL,
    tanggal DATE NOT NULL,
    status ENUM('Hadir','Izin','Sakit','Alpa') NOT NULL,
    keterangan TEXT,
    CONSTRAINT fk_absensi_santri
      FOREIGN KEY (santri_id) REFERENCES santri(id)
      ON DELETE CASCADE,
    UNIQUE KEY unique_absensi_santri_tanggal (santri_id, tanggal)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS kelalaian (
    id INT AUTO_INCREMENT PRIMARY KEY,
    santri_id INT NOT NULL,
    tanggal DATE NOT NULL,
    jenis_kelalaian VARCHAR(150),
    keterangan TEXT,
    tindak_lanjut TEXT,
    CONSTRAINT fk_kelalaian_santri
      FOREIGN KEY (santri_id) REFERENCES santri(id)
      ON DELETE CASCADE
) ENGINE=InnoDB;

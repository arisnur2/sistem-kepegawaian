-- Skema Database Cloudflare D1 untuk SIMPEG UPTD Puskesmas Kebonagung, Pacitan
-- Catatan: Worker juga otomatis membuat tabel ini pada akses pertama jika belum ada.

CREATE TABLE IF NOT EXISTS pegawai (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  role_akun TEXT NOT NULL CHECK (role_akun IN ('admin', 'karyawan')),
  nip TEXT NOT NULL,
  nik TEXT NOT NULL DEFAULT '',
  no_kk TEXT DEFAULT '',
  nama TEXT NOT NULL,
  tempat_lahir TEXT NOT NULL DEFAULT 'Pacitan',
  tanggal_lahir TEXT NOT NULL DEFAULT '1990-01-01',
  jenis_kelamin TEXT NOT NULL DEFAULT 'Perempuan',
  pendidikan_terakhir TEXT NOT NULL DEFAULT '-',
  status_kepegawaian TEXT NOT NULL DEFAULT 'PPPK',
  pangkat_golongan TEXT NOT NULL DEFAULT 'Non-Golongan',
  jabatan TEXT NOT NULL,
  rumpun_profesi TEXT NOT NULL DEFAULT 'Tata Usaha & Penunjang',
  unit_kerja TEXT NOT NULL DEFAULT 'Poli Umum',
  tmt_masuk TEXT NOT NULL,
  tmt_pangkat_terakhir TEXT,
  nomor_sk_pangkat_terakhir TEXT,
  tmt_kenaikan_pangkat_berikutnya TEXT,
  tmt_kgb_terakhir TEXT,
  tmt_kgb_berikutnya TEXT,
  status_aktif TEXT NOT NULL DEFAULT 'Aktif',
  no_telepon TEXT NOT NULL DEFAULT '',
  email TEXT NOT NULL DEFAULT '',
  alamat TEXT NOT NULL DEFAULT '',
  wajib_str_sip INTEGER NOT NULL DEFAULT 0,
  str_nomor TEXT,
  str_berlaku TEXT,
  str_seumur_hidup INTEGER NOT NULL DEFAULT 0,
  sip_nomor TEXT,
  sip_berlaku TEXT,
  jatah_cuti_tahunan INTEGER NOT NULL DEFAULT 12,
  riwayat_diklat_json TEXT NOT NULL DEFAULT '[]',
  catatan TEXT,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS cuti (
  id TEXT PRIMARY KEY,
  pegawai_id TEXT NOT NULL,
  kategori TEXT NOT NULL CHECK (kategori IN ('Cuti', 'Ijin')),
  jenis_cuti TEXT NOT NULL,
  tanggal_mulai TEXT NOT NULL,
  tanggal_selesai TEXT NOT NULL,
  jumlah_hari INTEGER NOT NULL,
  jam_ijin TEXT,
  keterangan TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('Menunggu', 'Disetujui', 'Selesai', 'Ditolak')),
  created_at TEXT NOT NULL,
  FOREIGN KEY (pegawai_id) REFERENCES pegawai(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS dokumen (
  id TEXT PRIMARY KEY,
  pegawai_id TEXT NOT NULL,
  kategori TEXT NOT NULL,
  nama_dokumen TEXT NOT NULL,
  nomor_dokumen TEXT,
  file_name TEXT NOT NULL,
  mime_type TEXT NOT NULL,
  file_size INTEGER NOT NULL,
  uploaded_at TEXT NOT NULL,
  uploaded_by TEXT NOT NULL,
  FOREIGN KEY (pegawai_id) REFERENCES pegawai(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS dokumen_chunks (
  dokumen_id TEXT NOT NULL,
  chunk_index INTEGER NOT NULL,
  data_base64 TEXT NOT NULL,
  PRIMARY KEY (dokumen_id, chunk_index),
  FOREIGN KEY (dokumen_id) REFERENCES dokumen(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS sessions (
  token_hash TEXT PRIMARY KEY,
  pegawai_id TEXT NOT NULL,
  expires_at TEXT NOT NULL,
  created_at TEXT NOT NULL,
  FOREIGN KEY (pegawai_id) REFERENCES pegawai(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_pegawai_nip ON pegawai(nip);
CREATE INDEX IF NOT EXISTS idx_pegawai_email ON pegawai(email);
CREATE INDEX IF NOT EXISTS idx_cuti_pegawai ON cuti(pegawai_id);
CREATE INDEX IF NOT EXISTS idx_dokumen_pegawai ON dokumen(pegawai_id);

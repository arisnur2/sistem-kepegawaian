export type StatusKepegawaian =
  | 'PNS'
  | 'PPPK'
  | 'PPPK PW'
  | 'BLUD'
  | 'Kontrak Daerah'
  | 'Ponkesdes';

export type JenisKelamin = 'Laki-laki' | 'Perempuan';

export type RumpunProfesi =
  | 'Dokter Umum'
  | 'Dokter Gigi'
  | 'Perawat'
  | 'Bidan'
  | 'Apoteker & Farmasi'
  | 'Ahli Gizi & Kesling'
  | 'ATLM / Laboratorium'
  | 'Promkes & Kesmas'
  | 'Tata Usaha & Penunjang';

export type UnitKerja =
  | 'Manajemen & Tata Usaha'
  | 'Poli Umum'
  | 'Poli Gigi & Mulut'
  | 'Poli KIA, KB & Imunisasi'
  | 'UGD / Ruang Tindakan'
  | 'Ruang Bersalin (PONED)'
  | 'Ruang Farmasi & Gudang Obat'
  | 'Laboratorium'
  | 'Gizi, Kesling & Promkes'
  | 'Pustu & Polindes Wilayah';

export type StatusAktif = 'Aktif' | 'Cuti' | 'Tugas Belajar' | 'Pensiun / Mutasi';

export type RoleAkun = 'admin' | 'karyawan';

export type KategoriDokumen =
  | 'Ijazah'
  | 'KTP'
  | 'KK'
  | 'SK Pengangkatan / Kontrak'
  | 'STR'
  | 'SIP'
  | 'NPWP / BPJS'
  | 'Sertifikat / Lainnya';

export interface DokumenPegawai {
  id: string;
  pegawaiId: string;
  kategori: KategoriDokumen;
  namaDokumen: string; // Misal: "Ijazah S1 Profesi Dokter"
  nomorDokumen?: string;
  fileName: string;
  mimeType: string;
  fileSize: number; // bytes
  uploadedAt: string;
  uploadedBy: string;
}

export interface DiklatRecord {
  id: string;
  namaPelatihan: string;
  penyelenggara: string;
  tahun: number;
  jamPelajaran: number;
  nomorSertifikat: string;
}

export interface Pegawai {
  id: string;
  userId: string;
  password: string;
  roleAkun: RoleAkun;
  nip: string; // NIP 18 digit untuk PNS/PPPK atau NRPTT/NRPK untuk BLUD
  nik: string;
  noKK?: string;
  nama: string; // Lengkap dengan gelar
  tempatLahir: string;
  tanggalLahir: string; // YYYY-MM-DD
  jenisKelamin: JenisKelamin;
  pendidikanTerakhir: string; // Misal: S1 Profesi Kedokteran, D3 Kebidanan, S1 Keperawatan Ners
  statusKepegawaian: StatusKepegawaian;
  pangkatGolongan: string; // Misal: Penata Tk. I (III/d), Golongan IX, Non-Golongan
  jabatan: string;
  rumpunProfesi: RumpunProfesi;
  unitKerja: UnitKerja;
  tmtMasuk: string; // YYYY-MM-DD
  tmtPangkatTerakhir?: string; // YYYY-MM-DD
  nomorSkPangkatTerakhir?: string;
  tmtKenaikanPangkatBerikutnya?: string; // YYYY-MM-DD
  tmtKgbTerakhir?: string; // YYYY-MM-DD
  tmtKgbBerikutnya?: string; // YYYY-MM-DD
  statusAktif: StatusAktif;
  noTelepon: string;
  email: string;
  alamat: string;
  wajibStrSip: boolean;
  strNomor?: string;
  strBerlaku?: string; // YYYY-MM-DD
  strSeumurHidup?: boolean;
  sipNomor?: string;
  sipBerlaku?: string; // YYYY-MM-DD
  jatahCutiTahunan: number;
  riwayatDiklat: DiklatRecord[];
  catatan?: string;
  updatedAt: string;
}

export type JenisCutiIjin =
  | 'Cuti Tahunan'
  | 'Cuti Sakit'
  | 'Cuti Melahirkan'
  | 'Cuti Alasan Penting'
  | 'Tugas Belajar / Diklat'
  | 'Ijin Keperluan Pribadi'
  | 'Ijin Sakit (1 Hari)'
  | 'Ijin Terlambat / Pulang Cepat'
  | 'Ijin Dinas Luar';

export type KategoriPengajuan = 'Cuti' | 'Ijin';

export type StatusCuti = 'Menunggu' | 'Disetujui' | 'Selesai' | 'Ditolak';

export interface PengajuanCuti {
  id: string;
  pegawaiId: string;
  kategori: KategoriPengajuan;
  jenisCuti: JenisCutiIjin;
  tanggalMulai: string; // YYYY-MM-DD
  tanggalSelesai: string; // YYYY-MM-DD
  jumlahHari: number;
  jamIjin?: string; // Opsional untuk ijin jam tertentu misal 08:00 - 11:00
  keterangan: string;
  status: StatusCuti;
  createdAt: string;
}

export interface KepegawaianDataStore {
  pegawai: Pegawai[];
  cuti: PengajuanCuti[];
  dokumen: DokumenPegawai[];
  lastUpdated: string;
}

export type LegalitasStatus =
  | 'berlaku'
  | 'segera_berakhir'
  | 'kedaluwarsa'
  | 'seumur_hidup'
  | 'belum_tercatat'
  | 'tidak_wajib';

export type KenaikanStatus =
  | 'jatuh_tempo'
  | 'segera'
  | 'terjadwal'
  | 'belum_tercatat'
  | 'non_asn';

export type NavTab =
  | 'ringkasan'
  | 'data-pegawai'
  | 'arsip-pegawai'
  | 'pegawai'
  | 'str-sip'
  | 'kenaikan-pangkat'
  | 'cuti'
  | 'laporan';

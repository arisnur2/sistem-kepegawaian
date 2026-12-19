import {
  JenisCutiIjin,
  KategoriDokumen,
  KenaikanStatus,
  LegalitasStatus,
  Pegawai,
  PengajuanCuti,
  RumpunProfesi,
  StatusKepegawaian,
  UnitKerja,
} from '../types/kepegawaian';

export const STATUS_KEPEGAWAIAN_OPTIONS: StatusKepegawaian[] = [
  'PNS',
  'PPPK',
  'PPPK PW',
  'BLUD',
  'Kontrak Daerah',
  'Ponkesdes',
];

export const RUMPUN_PROFESI_OPTIONS: RumpunProfesi[] = [
  'Dokter Umum',
  'Dokter Gigi',
  'Perawat',
  'Bidan',
  'Apoteker & Farmasi',
  'Ahli Gizi & Kesling',
  'ATLM / Laboratorium',
  'Promkes & Kesmas',
  'Tata Usaha & Penunjang',
];

export const UNIT_KERJA_OPTIONS: UnitKerja[] = [
  'Manajemen & Tata Usaha',
  'Poli Umum',
  'Poli Gigi & Mulut',
  'Poli KIA, KB & Imunisasi',
  'UGD / Ruang Tindakan',
  'Ruang Bersalin (PONED)',
  'Ruang Farmasi & Gudang Obat',
  'Laboratorium',
  'Gizi, Kesling & Promkes',
  'Pustu & Polindes Wilayah',
];

export const KATEGORI_DOKUMEN_OPTIONS: KategoriDokumen[] = [
  'Ijazah',
  'KTP',
  'KK',
  'SK Pengangkatan / Kontrak',
  'STR',
  'SIP',
  'NPWP / BPJS',
  'Sertifikat / Lainnya',
];

export const CUTI_OPTIONS: JenisCutiIjin[] = [
  'Cuti Tahunan',
  'Cuti Sakit',
  'Cuti Melahirkan',
  'Cuti Alasan Penting',
  'Tugas Belajar / Diklat',
];

export const IJIN_OPTIONS: JenisCutiIjin[] = [
  'Ijin Keperluan Pribadi',
  'Ijin Sakit (1 Hari)',
  'Ijin Terlambat / Pulang Cepat',
  'Ijin Dinas Luar',
];

export const GOLONGAN_OPTIONS: string[] = [
  'Pembina Utama Muda (IV/c)',
  'Pembina Tk. I (IV/b)',
  'Pembina (IV/a)',
  'Penata Tk. I (III/d)',
  'Penata (III/c)',
  'Penata Muda Tk. I (III/b)',
  'Penata Muda (III/a)',
  'Pengatur Tk. I (II/d)',
  'Pengatur (II/c)',
  'Golongan X',
  'Golongan IX',
  'Golongan VII',
  'Non-Golongan',
];

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function formatTanggalID(isoDate?: string): string {
  if (!isoDate) return '—';
  const date = new Date(isoDate + (isoDate.length === 10 ? 'T00:00:00' : ''));
  if (Number.isNaN(date.getTime())) return isoDate;
  return new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(date);
}

export function hitungSelisihHari(targetIsoDate?: string): number | null {
  if (!targetIsoDate) return null;
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const target = new Date(targetIsoDate + 'T00:00:00');
  if (Number.isNaN(target.getTime())) return null;
  return Math.round((target.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
}

export function hitungMasaKerja(tmtMasuk?: string): string {
  if (!tmtMasuk) return '—';
  const start = new Date(tmtMasuk + 'T00:00:00');
  if (Number.isNaN(start.getTime())) return '—';
  const now = new Date();
  let years = now.getFullYear() - start.getFullYear();
  let months = now.getMonth() - start.getMonth();
  if (months < 0) {
    years -= 1;
    months += 12;
  }
  if (years <= 0) return `${Math.max(0, months)} bln`;
  return `${years} thn ${months} bln`;
}

export function evaluateStrStatus(p: Pegawai): {
  status: LegalitasStatus;
  daysLeft: number | null;
  label: string;
} {
  if (!p.wajibStrSip) {
    return { status: 'tidak_wajib', daysLeft: null, label: 'Tidak Wajib' };
  }
  if (p.strSeumurHidup) {
    return { status: 'seumur_hidup', daysLeft: null, label: 'Seumur Hidup' };
  }
  if (!p.strBerlaku) {
    return { status: 'belum_tercatat', daysLeft: null, label: 'Belum Tercatat' };
  }
  const days = hitungSelisihHari(p.strBerlaku);
  if (days === null) {
    return { status: 'belum_tercatat', daysLeft: null, label: 'Belum Tercatat' };
  }
  if (days <= 0) {
    return { status: 'kedaluwarsa', daysLeft: days, label: `Kedaluwarsa (${Math.abs(days)} hr)` };
  }
  if (days <= 90) {
    return { status: 'segera_berakhir', daysLeft: days, label: `Sisa ${days} hari` };
  }
  return { status: 'berlaku', daysLeft: days, label: `Berlaku (${formatTanggalID(p.strBerlaku)})` };
}

export function evaluateSipStatus(p: Pegawai): {
  status: LegalitasStatus;
  daysLeft: number | null;
  label: string;
} {
  if (!p.wajibStrSip) {
    return { status: 'tidak_wajib', daysLeft: null, label: 'Tidak Wajib' };
  }
  if (!p.sipBerlaku) {
    return { status: 'belum_tercatat', daysLeft: null, label: 'Belum Tercatat' };
  }
  const days = hitungSelisihHari(p.sipBerlaku);
  if (days === null) {
    return { status: 'belum_tercatat', daysLeft: null, label: 'Belum Tercatat' };
  }
  if (days <= 0) {
    return { status: 'kedaluwarsa', daysLeft: days, label: `Kedaluwarsa (${Math.abs(days)} hr)` };
  }
  if (days <= 90) {
    return { status: 'segera_berakhir', daysLeft: days, label: `Sisa ${days} hari` };
  }
  return { status: 'berlaku', daysLeft: days, label: `Berlaku (${formatTanggalID(p.sipBerlaku)})` };
}

export function getOverallLegalitasStatus(p: Pegawai): LegalitasStatus {
  if (!p.wajibStrSip) return 'tidak_wajib';
  const str = evaluateStrStatus(p);
  const sip = evaluateSipStatus(p);
  const priority: Record<LegalitasStatus, number> = {
    kedaluwarsa: 5,
    belum_tercatat: 4,
    segera_berakhir: 3,
    berlaku: 2,
    seumur_hidup: 1,
    tidak_wajib: 0,
  };
  return priority[str.status] >= priority[sip.status] ? str.status : sip.status;
}

export function getGolonganRank(golongan: string): number {
  const index = GOLONGAN_OPTIONS.indexOf(golongan);
  return index === -1 ? 999 : index;
}

const PNS_PROMOTION_PATH: Record<string, string> = {
  'Pengatur (II/c)': 'Pengatur Tk. I (II/d)',
  'Pengatur Tk. I (II/d)': 'Penata Muda (III/a)',
  'Penata Muda (III/a)': 'Penata Muda Tk. I (III/b)',
  'Penata Muda Tk. I (III/b)': 'Penata (III/c)',
  'Penata (III/c)': 'Penata Tk. I (III/d)',
  'Penata Tk. I (III/d)': 'Pembina (IV/a)',
  'Pembina (IV/a)': 'Pembina Tk. I (IV/b)',
  'Pembina Tk. I (IV/b)': 'Pembina Utama Muda (IV/c)',
};

export function getNextGolonganSuggestion(golongan: string): string | null {
  return PNS_PROMOTION_PATH[golongan] ?? null;
}

export function addYearsToIsoDate(isoDate: string | undefined, years: number): string {
  if (!isoDate || !/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) return '';
  const [y, m, d] = isoDate.split('-').map(Number);
  const dt = new Date(Date.UTC(y + years, m - 1, d));
  if (Number.isNaN(dt.getTime())) return '';
  const yyyy = dt.getUTCFullYear();
  const mm = String(dt.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(dt.getUTCDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

export function isPegawaiAsn(p: Pegawai): boolean {
  return p.statusKepegawaian === 'PNS' || p.statusKepegawaian === 'PPPK';
}

export function evaluateKenaikanStatus(
  targetIsoDate: string | undefined,
  eligible: boolean
): {
  status: KenaikanStatus;
  daysLeft: number | null;
  label: string;
} {
  if (!eligible) {
    return { status: 'non_asn', daysLeft: null, label: 'Non-Golongan' };
  }
  if (!targetIsoDate) {
    return { status: 'belum_tercatat', daysLeft: null, label: 'Belum Diisi' };
  }
  const days = hitungSelisihHari(targetIsoDate);
  if (days === null) {
    return { status: 'belum_tercatat', daysLeft: null, label: 'Belum Diisi' };
  }
  if (days <= 0) {
    return {
      status: 'jatuh_tempo',
      daysLeft: days,
      label: days === 0 ? 'Jatuh Tempo Hari Ini' : `Lewat ${Math.abs(days)} hr`,
    };
  }
  if (days <= 90) {
    return { status: 'segera', daysLeft: days, label: `Sisa ${days} hari` };
  }
  return { status: 'terjadwal', daysLeft: days, label: formatTanggalID(targetIsoDate) };
}

export function getOverallKenaikanStatus(p: Pegawai): KenaikanStatus {
  if (!isPegawaiAsn(p)) return 'non_asn';
  const kp = evaluateKenaikanStatus(
    p.tmtKenaikanPangkatBerikutnya,
    p.statusKepegawaian === 'PNS'
  );
  const kgb = evaluateKenaikanStatus(p.tmtKgbBerikutnya, true);
  const priority: Record<KenaikanStatus, number> = {
    jatuh_tempo: 4,
    segera: 3,
    belum_tercatat: 2,
    terjadwal: 1,
    non_asn: 0,
  };
  return priority[kp.status] >= priority[kgb.status] ? kp.status : kgb.status;
}

export function hitungSisaCutiTahunan(pegawai: Pegawai, cutiList: PengajuanCuti[]): number {
  const year = new Date().getFullYear().toString();
  const terpakai = cutiList
    .filter(
      (c) =>
        c.pegawaiId === pegawai.id &&
        c.jenisCuti === 'Cuti Tahunan' &&
        (c.status === 'Disetujui' || c.status === 'Selesai') &&
        c.tanggalMulai.startsWith(year)
    )
    .reduce((acc, item) => acc + item.jumlahHari, 0);
  return Math.max(0, pegawai.jatahCutiTahunan - terpakai);
}

export function getInisial(nama: string): string {
  const cleaned = nama
    .replace(/^(dr\.|drg\.|apt\.)\s+/i, '')
    .split(',')[0]
    .trim();
  const parts = cleaned.split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'PG';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export function exportPegawaiToCsv(pegawaiList: Pegawai[], filename = 'data-pegawai-puskesmas-kebonagung.csv') {
  const headers = [
    'No',
    'User ID',
    'NIP / NRPTT',
    'NIK',
    'No KK',
    'Nama Lengkap',
    'Jenis Kelamin',
    'Tempat Lahir',
    'Tanggal Lahir',
    'Pendidikan',
    'Status Kepegawaian',
    'Pangkat / Golongan',
    'Jabatan',
    'Rumpun Profesi',
    'Unit Kerja',
    'TMT Masuk',
    'TMT Pangkat Terakhir',
    'No. SK Pangkat Terakhir',
    'Jadwal Kenaikan Pangkat',
    'TMT Berkala Terakhir',
    'Jadwal KGB Berikutnya',
    'Status Aktif',
    'No STR',
    'Berlaku STR',
    'No SIP',
    'Berlaku SIP',
    'No Telepon',
    'Email',
    'Alamat',
  ];

  const escapeCsv = (val: string | undefined) => {
    let str = val ?? '';
    if (str.length > 0 && (/^[=+\t\r@]/.test(str) || (str.startsWith('-') && str.length > 1))) {
      str = `'${str}`;
    }
    return `"${str.replace(/"/g, '""')}"`;
  };

  const rows = pegawaiList.map((p, idx) => [
    String(idx + 1),
    p.userId,
    p.nip,
    p.nik,
    p.noKK ?? '-',
    p.nama,
    p.jenisKelamin,
    p.tempatLahir,
    p.tanggalLahir,
    p.pendidikanTerakhir,
    p.statusKepegawaian,
    p.pangkatGolongan,
    p.jabatan,
    p.rumpunProfesi,
    p.unitKerja,
    p.tmtMasuk,
    p.tmtPangkatTerakhir ?? '-',
    p.nomorSkPangkatTerakhir ?? '-',
    p.tmtKenaikanPangkatBerikutnya ?? '-',
    p.tmtKgbTerakhir ?? '-',
    p.tmtKgbBerikutnya ?? '-',
    p.statusAktif,
    p.wajibStrSip ? p.strNomor ?? '-' : 'Tidak Wajib',
    p.wajibStrSip ? (p.strSeumurHidup ? 'Seumur Hidup' : p.strBerlaku ?? '-') : '-',
    p.wajibStrSip ? p.sipNomor ?? '-' : 'Tidak Wajib',
    p.wajibStrSip ? p.sipBerlaku ?? '-' : '-',
    p.noTelepon,
    p.email,
    p.alamat,
  ]);

  const csvContent =
    '\uFEFF' +
    [headers.map(escapeCsv).join(','), ...rows.map((r) => r.map(escapeCsv).join(','))].join('\n');

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

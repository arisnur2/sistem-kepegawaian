import { readSheet, type CellValue } from 'read-excel-file/browser';
import writeXlsxFile, { type Row, type Sheet } from 'write-excel-file/browser';
import {
  JenisKelamin,
  Pegawai,
  RumpunProfesi,
  StatusAktif,
  StatusKepegawaian,
  UnitKerja,
} from '../types/kepegawaian';
import {
  GOLONGAN_OPTIONS,
  RUMPUN_PROFESI_OPTIONS,
  STATUS_KEPEGAWAIAN_OPTIONS,
  UNIT_KERJA_OPTIONS,
} from './kepegawaianUtils';

export const MAX_IMPORT_FILE_BYTES = 5 * 1024 * 1024; // 5 MB
export const MAX_IMPORT_ROWS = 500;

export interface ParsedPegawaiImportRow {
  rowNumber: number;
  data: Omit<Pegawai, 'id' | 'updatedAt'>;
  autoUserId: boolean;
  warnings: string[];
}

export interface ParseImportResult {
  rows: ParsedPegawaiImportRow[];
  errors: string[];
  totalRead: number;
}

export interface BulkImportSummary {
  ok: boolean;
  added: number;
  updated: number;
  skipped: number;
  errors: string[];
}

const EXPORT_COLUMNS: { header: string; width: number }[] = [
  { header: 'No', width: 6 },
  { header: 'User ID', width: 22 },
  { header: 'Nama Lengkap', width: 32 },
  { header: 'NIP / NRPTT', width: 24 },
  { header: 'NIK', width: 20 },
  { header: 'No KK', width: 20 },
  { header: 'Jenis Kelamin', width: 14 },
  { header: 'Tempat Lahir', width: 16 },
  { header: 'Tanggal Lahir', width: 15 },
  { header: 'Pendidikan Terakhir', width: 24 },
  { header: 'Status Kepegawaian', width: 18 },
  { header: 'Pangkat / Golongan', width: 26 },
  { header: 'Jabatan', width: 28 },
  { header: 'Rumpun Profesi', width: 24 },
  { header: 'Unit Kerja', width: 26 },
  { header: 'TMT Masuk', width: 14 },
  { header: 'TMT Pangkat Terakhir', width: 18 },
  { header: 'No SK Pangkat Terakhir', width: 24 },
  { header: 'Jadwal Kenaikan Pangkat', width: 20 },
  { header: 'TMT Berkala Terakhir', width: 18 },
  { header: 'Jadwal KGB Berikutnya', width: 20 },
  { header: 'Status Aktif', width: 16 },
  { header: 'Wajib STR/SIP', width: 14 },
  { header: 'No STR', width: 24 },
  { header: 'STR Seumur Hidup', width: 16 },
  { header: 'Berlaku STR', width: 15 },
  { header: 'No SIP', width: 26 },
  { header: 'Berlaku SIP', width: 15 },
  { header: 'Jatah Cuti Tahunan', width: 16 },
  { header: 'No Telepon', width: 16 },
  { header: 'Email', width: 28 },
  { header: 'Alamat', width: 38 },
  { header: 'Catatan', width: 30 },
];

const TEMPLATE_COLUMNS: { header: string; width: number }[] = [
  { header: 'User ID', width: 22 },
  { header: 'Password Awal', width: 16 },
  { header: 'Nama Lengkap', width: 30 },
  { header: 'NIP / NRPTT', width: 24 },
  { header: 'NIK', width: 20 },
  { header: 'No KK', width: 20 },
  { header: 'Jenis Kelamin', width: 14 },
  { header: 'Tempat Lahir', width: 16 },
  { header: 'Tanggal Lahir', width: 15 },
  { header: 'Pendidikan Terakhir', width: 24 },
  { header: 'Status Kepegawaian', width: 18 },
  { header: 'Pangkat / Golongan', width: 26 },
  { header: 'Jabatan', width: 28 },
  { header: 'Rumpun Profesi', width: 24 },
  { header: 'Unit Kerja', width: 26 },
  { header: 'TMT Masuk', width: 14 },
  { header: 'TMT Pangkat Terakhir', width: 18 },
  { header: 'No SK Pangkat Terakhir', width: 24 },
  { header: 'Jadwal Kenaikan Pangkat', width: 20 },
  { header: 'TMT Berkala Terakhir', width: 18 },
  { header: 'Jadwal KGB Berikutnya', width: 20 },
  { header: 'Status Aktif', width: 15 },
  { header: 'Wajib STR/SIP', width: 14 },
  { header: 'No STR', width: 24 },
  { header: 'STR Seumur Hidup', width: 16 },
  { header: 'Berlaku STR', width: 15 },
  { header: 'No SIP', width: 26 },
  { header: 'Berlaku SIP', width: 15 },
  { header: 'Jatah Cuti Tahunan', width: 16 },
  { header: 'No Telepon', width: 16 },
  { header: 'Email', width: 28 },
  { header: 'Alamat', width: 38 },
  { header: 'Catatan', width: 30 },
];

const HEADER_STYLE = {
  fontWeight: 'bold' as const,
  backgroundColor: '#0F766E',
  textColor: '#FFFFFF',
  align: 'left' as const,
  alignVertical: 'center' as const,
  height: 28,
};

function makeStringCell(val: string | undefined | null) {
  return {
    type: String,
    value: val ?? '',
  };
}

export async function exportPegawaiToExcel(
  pegawaiList: Pegawai[],
  filename = `data-pegawai-puskesmas-kebonagung-${new Date().toISOString().slice(0, 10)}.xlsx`
): Promise<void> {
  const headerRow: Row = EXPORT_COLUMNS.map((col) => ({
    ...HEADER_STYLE,
    type: String,
    value: col.header,
  }));

  const dataRows: Row[] = pegawaiList.map((p, idx) => [
    { type: Number, value: idx + 1 },
    makeStringCell(p.userId),
    makeStringCell(p.nama),
    makeStringCell(p.nip),
    makeStringCell(p.nik),
    makeStringCell(p.noKK),
    makeStringCell(p.jenisKelamin),
    makeStringCell(p.tempatLahir),
    makeStringCell(p.tanggalLahir),
    makeStringCell(p.pendidikanTerakhir),
    makeStringCell(p.statusKepegawaian),
    makeStringCell(p.pangkatGolongan),
    makeStringCell(p.jabatan),
    makeStringCell(p.rumpunProfesi),
    makeStringCell(p.unitKerja),
    makeStringCell(p.tmtMasuk),
    makeStringCell(p.tmtPangkatTerakhir),
    makeStringCell(p.nomorSkPangkatTerakhir),
    makeStringCell(p.tmtKenaikanPangkatBerikutnya),
    makeStringCell(p.tmtKgbTerakhir),
    makeStringCell(p.tmtKgbBerikutnya),
    makeStringCell(p.statusAktif),
    makeStringCell(p.wajibStrSip ? 'Ya' : 'Tidak'),
    makeStringCell(p.wajibStrSip ? p.strNomor : ''),
    makeStringCell(p.wajibStrSip ? (p.strSeumurHidup ? 'Ya' : 'Tidak') : 'Tidak'),
    makeStringCell(p.wajibStrSip && !p.strSeumurHidup ? p.strBerlaku : ''),
    makeStringCell(p.wajibStrSip ? p.sipNomor : ''),
    makeStringCell(p.wajibStrSip ? p.sipBerlaku : ''),
    { type: Number, value: p.jatahCutiTahunan ?? 12 },
    makeStringCell(p.noTelepon),
    makeStringCell(p.email),
    makeStringCell(p.alamat),
    makeStringCell(p.catatan),
  ]);

  await writeXlsxFile([headerRow, ...dataRows], {
    sheet: 'Data Pegawai',
    columns: EXPORT_COLUMNS.map((c) => ({ width: c.width })),
    stickyRowsCount: 1,
  }).toFile(filename);
}

export async function downloadPegawaiTemplateExcel(
  filename = 'template-upload-pegawai-kebonagung.xlsx'
): Promise<void> {
  const headerRow: Row = TEMPLATE_COLUMNS.map((col) => ({
    ...HEADER_STYLE,
    type: String,
    value: col.header,
  }));

  const sampleRows: Row[] = [
    [
      makeStringCell('siti.rahmawati'),
      makeStringCell('pegawai123'),
      makeStringCell('Siti Rahmawati, A.Md.Keb.'),
      makeStringCell('19940312 202421 2 015'),
      makeStringCell('3501065203940001'),
      makeStringCell('3501060101220001'),
      makeStringCell('Perempuan'),
      makeStringCell('Pacitan'),
      makeStringCell('1994-03-12'),
      makeStringCell('D3 Kebidanan'),
      makeStringCell('PPPK'),
      makeStringCell('Golongan VII'),
      makeStringCell('Bidan Terampil'),
      makeStringCell('Bidan'),
      makeStringCell('Poli KIA, KB & Imunisasi'),
      makeStringCell('2024-03-01'),
      makeStringCell('2024-03-01'),
      makeStringCell('813/0210/BKPSDM/2024'),
      makeStringCell(''),
      makeStringCell(''),
      makeStringCell('2026-03-01'),
      makeStringCell('Aktif'),
      makeStringCell('Ya'),
      makeStringCell('1602521244001234'),
      makeStringCell('Ya'),
      makeStringCell(''),
      makeStringCell('503/0301/SIPB/408.36/2024'),
      makeStringCell('2029-03-12'),
      { type: Number, value: 12 },
      makeStringCell('081234567890'),
      makeStringCell('siti.rahmawati@pacitankab.go.id'),
      makeStringCell('Desa Kebonagung RT 01 RW 01, Kab. Pacitan'),
      makeStringCell('Contoh baris PPPK (boleh dihapus)'),
    ],
    [
      makeStringCell('budi.santoso'),
      makeStringCell('pegawai123'),
      makeStringCell('Budi Santoso, S.Kep., Ns.'),
      makeStringCell('19881105 201903 1 008'),
      makeStringCell('3501060511880002'),
      makeStringCell('3501061205150003'),
      makeStringCell('Laki-laki'),
      makeStringCell('Pacitan'),
      makeStringCell('1988-11-05'),
      makeStringCell('S1 Keperawatan Profesi Ners'),
      makeStringCell('PNS'),
      makeStringCell('Penata Muda Tk. I (III/b)'),
      makeStringCell('Perawat Ahli Pertama'),
      makeStringCell('Perawat'),
      makeStringCell('UGD / Ruang Tindakan'),
      makeStringCell('2019-03-01'),
      makeStringCell('2023-04-01'),
      makeStringCell('823.3/0711/BKD/2023'),
      makeStringCell('2027-04-01'),
      makeStringCell('2025-03-01'),
      makeStringCell('2027-03-01'),
      makeStringCell('Aktif'),
      makeStringCell('Ya'),
      makeStringCell('1601711223908881'),
      makeStringCell('Ya'),
      makeStringCell(''),
      makeStringCell('503/0221/SIPP/408.36/2023'),
      makeStringCell('2028-11-05'),
      { type: Number, value: 12 },
      makeStringCell('085234567891'),
      makeStringCell('budi.santoso@pacitankab.go.id'),
      makeStringCell('Desa Purwoasri RT 02 RW 01, Kec. Kebonagung'),
      makeStringCell('Contoh baris PNS (boleh dihapus)'),
    ],
  ];

  const guideRows: Row[] = [
    [
      { ...HEADER_STYLE, type: String, value: 'Kolom' },
      { ...HEADER_STYLE, type: String, value: 'Keterangan & Format yang Valid' },
    ],
    [makeStringCell('User ID'), makeStringCell('Digunakan karyawan untuk login. Jika dikosongkan, dibuat otomatis dari Email atau NIP/Nama.')],
    [makeStringCell('Password Awal'), makeStringCell('Opsional (minimal 6 karakter). Jika dikosongkan, default: pegawai123.')],
    [makeStringCell('Nama Lengkap & NIP / NRPTT'), makeStringCell('Wajib diisi agar baris dapat diimpor.')],
    [makeStringCell('Format Tanggal'), makeStringCell('Gunakan YYYY-MM-DD (contoh: 2024-03-01) atau DD/MM/YYYY.')],
    [makeStringCell('Jenis Kelamin'), makeStringCell('Laki-laki atau Perempuan.')],
    [makeStringCell('Status Kepegawaian'), makeStringCell(STATUS_KEPEGAWAIAN_OPTIONS.join(', '))],
    [makeStringCell('Pangkat / Golongan'), makeStringCell(GOLONGAN_OPTIONS.join(', '))],
    [makeStringCell('Rumpun Profesi'), makeStringCell(RUMPUN_PROFESI_OPTIONS.join(', '))],
    [makeStringCell('Unit Kerja'), makeStringCell(UNIT_KERJA_OPTIONS.join(', '))],
    [makeStringCell('Status Aktif'), makeStringCell('Aktif, Cuti, Tugas Belajar, Pensiun / Mutasi')],
    [makeStringCell('Wajib STR/SIP & STR Seumur Hidup'), makeStringCell('Isi dengan "Ya" atau "Tidak".')],
    [makeStringCell('Keamanan Akun'), makeStringCell('Semua pegawai hasil unggah Excel otomatis diberi peran Karyawan (bukan Admin).')],
  ];

  const sheets: Sheet<Blob>[] = [
    {
      sheet: 'Data Pegawai',
      data: [headerRow, ...sampleRows],
      columns: TEMPLATE_COLUMNS.map((c) => ({ width: c.width })),
      stickyRowsCount: 1,
    },
    {
      sheet: 'Petunjuk',
      data: guideRows,
      columns: [{ width: 32 }, { width: 78 }],
      stickyRowsCount: 1,
    },
  ];

  await writeXlsxFile(sheets).toFile(filename);
}

function normalizeHeaderKey(raw: unknown): string {
  return String(raw ?? '')
    .replace(/^\uFEFF/, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

function cellToString(val: CellValue | null | undefined): string {
  if (val === null || val === undefined) return '';
  if (val instanceof Date) {
    if (Number.isNaN(val.getTime())) return '';
    return val.toISOString().slice(0, 10);
  }
  if (typeof val === 'boolean') return val ? 'Ya' : 'Tidak';
  return String(val).trim();
}

function parseIsoDate(val: CellValue | null | undefined): string {
  if (val === null || val === undefined) return '';
  if (val instanceof Date) {
    if (Number.isNaN(val.getTime())) return '';
    const y = val.getUTCFullYear();
    const m = String(val.getUTCMonth() + 1).padStart(2, '0');
    const d = String(val.getUTCDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }
  const s = String(val).trim();
  if (!s || s === '-' || s === '—') return '';
  if (/^\d{4}-\d{2}-\d{2}/.test(s)) return s.slice(0, 10);
  const dmy = s.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/);
  if (dmy) {
    const [, dd, mm, yyyy] = dmy;
    return `${yyyy}-${mm.padStart(2, '0')}-${dd.padStart(2, '0')}`;
  }
  const parsed = new Date(s);
  if (!Number.isNaN(parsed.getTime())) {
    return parsed.toISOString().slice(0, 10);
  }
  return '';
}

function parseBooleanID(val: string, defaultValue = false): boolean {
  const norm = val.trim().toLowerCase();
  if (!norm) return defaultValue;
  if (['ya', 'y', 'yes', 'true', '1', 'wajib', 'seumur hidup'].includes(norm)) return true;
  if (['tidak', 'tdk', 'no', 'false', '0', 'bukan', 'tidak wajib'].includes(norm)) return false;
  return defaultValue;
}

function matchEnum<T extends string>(
  raw: string,
  options: readonly T[],
  fallback: T
): T {
  const norm = raw.trim().toLowerCase();
  if (!norm) return fallback;
  const exact = options.find((opt) => opt.toLowerCase() === norm);
  if (exact) return exact;
  const partial = options.find(
    (opt) => opt.toLowerCase().includes(norm) || norm.includes(opt.toLowerCase())
  );
  return partial ?? fallback;
}

function parseJenisKelamin(raw: string): JenisKelamin {
  const norm = raw.trim().toLowerCase();
  if (norm === 'l' || norm.startsWith('laki') || norm === 'pria' || norm === 'male') {
    return 'Laki-laki';
  }
  return 'Perempuan';
}

function parseStatusKepegawaian(raw: string): StatusKepegawaian {
  const norm = raw.trim().toLowerCase();
  if (norm.includes('pns') || norm.includes('asn tetap')) return 'PNS';
  if (norm.includes('pppk pw') || norm.includes('pppk-pw') || norm.includes('paruh waktu') || norm === 'pw') {
    return 'PPPK PW';
  }
  if (norm.includes('pppk') || norm.includes('p3k')) return 'PPPK';
  if (norm.includes('blud')) return 'BLUD';
  if (norm.includes('ponkesdes')) return 'Ponkesdes';
  if (norm.includes('kontrak')) return 'Kontrak Daerah';
  return 'PPPK';
}

function parseStatusAktif(raw: string): StatusAktif {
  const norm = raw.trim().toLowerCase();
  if (norm.includes('cuti')) return 'Cuti';
  if (norm.includes('belajar') || norm.includes('diklat')) return 'Tugas Belajar';
  if (norm.includes('pensiun') || norm.includes('mutasi')) return 'Pensiun / Mutasi';
  return 'Aktif';
}

function generateAutoUserId(nama: string, nip: string, email: string): string {
  if (email && email.includes('@')) {
    return email.trim().toLowerCase();
  }
  const cleanNip = nip.replace(/[^a-zA-Z0-9]/g, '');
  if (cleanNip.length >= 6) {
    return cleanNip;
  }
  const cleanName = nama
    .replace(/^(dr\.|drg\.|apt\.)\s*/i, '')
    .split(',')[0]
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '.')
    .replace(/^\.+|\.+$/g, '');
  return cleanName || `pegawai.${Date.now().toString(36)}`;
}

const FIELD_ALIASES: Record<string, string[]> = {
  userId: ['user id', 'userid', 'username', 'id login', 'akun login'],
  password: ['password', 'password awal', 'kata sandi', 'sandi'],
  nama: ['nama', 'nama lengkap', 'nama lengkap gelar', 'nama pegawai'],
  nip: ['nip', 'nip nrptt', 'nipppk', 'nrptt', 'nip nrptt nik'],
  nik: ['nik', 'no ktp', 'nomor ktp', 'nik ktp'],
  noKK: ['no kk', 'nomor kk', 'kk', 'kartu keluarga'],
  jenisKelamin: ['jenis kelamin', 'jk', 'kelamin', 'gender'],
  tempatLahir: ['tempat lahir', 'tmp lahir'],
  tanggalLahir: ['tanggal lahir', 'tgl lahir'],
  pendidikanTerakhir: ['pendidikan', 'pendidikan terakhir', 'ijazah terakhir'],
  statusKepegawaian: ['status kepegawaian', 'status pegawai', 'status'],
  pangkatGolongan: ['pangkat golongan', 'pangkat', 'golongan', 'gol'],
  jabatan: ['jabatan', 'nama jabatan'],
  rumpunProfesi: ['rumpun profesi', 'profesi', 'rumpun'],
  unitKerja: ['unit kerja', 'unit', 'ruangan', 'penempatan'],
  tmtMasuk: ['tmt masuk', 'tmt cpns', 'tmt'],
  tmtPangkatTerakhir: ['tmt pangkat terakhir', 'tmt kenaikan pangkat terakhir'],
  nomorSkPangkatTerakhir: [
    'no sk pangkat terakhir',
    'nomor sk pangkat terakhir',
    'no sk pangkat',
    'sk pangkat',
  ],
  tmtKenaikanPangkatBerikutnya: [
    'jadwal kenaikan pangkat',
    'jadwal kenaikan pangkat berikutnya',
    'tmt kenaikan pangkat berikutnya',
    'jadwal kp',
  ],
  tmtKgbTerakhir: ['tmt berkala terakhir', 'tmt kgb terakhir'],
  tmtKgbBerikutnya: ['jadwal kgb berikutnya', 'tmt kgb berikutnya', 'jadwal berkala berikutnya'],
  statusAktif: ['status aktif', 'status kedinasan'],
  wajibStrSip: ['wajib str sip', 'wajib str', 'wajib sip'],
  strNomor: ['no str', 'nomor str', 'str nomor'],
  strSeumurHidup: ['str seumur hidup', 'seumur hidup'],
  strBerlaku: ['berlaku str', 'masa berlaku str', 'str berlaku'],
  sipNomor: ['no sip', 'nomor sip', 'sip nomor', 'no sik'],
  sipBerlaku: ['berlaku sip', 'masa berlaku sip', 'sip berlaku'],
  jatahCutiTahunan: ['jatah cuti tahunan', 'jatah cuti', 'kuota cuti'],
  noTelepon: ['no telepon', 'telepon', 'no hp', 'hp', 'wa', 'whatsapp'],
  email: ['email', 'surel'],
  alamat: ['alamat', 'alamat domisili', 'domisili'],
  catatan: ['catatan', 'keterangan'],
};

function parseCsvText(text: string): (CellValue | null)[][] {
  const clean = text.replace(/^\uFEFF/, '');
  const firstLine = clean.split(/\r?\n/, 1)[0] ?? '';
  const commaCount = (firstLine.match(/,/g) ?? []).length;
  const semiCount = (firstLine.match(/;/g) ?? []).length;
  const delimiter = semiCount > commaCount ? ';' : ',';

  const rows: string[][] = [];
  let currentRow: string[] = [];
  let currentCell = '';
  let inQuotes = false;

  for (let i = 0; i < clean.length; i++) {
    const ch = clean[i];
    const next = clean[i + 1];
    if (inQuotes) {
      if (ch === '"' && next === '"') {
        currentCell += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        currentCell += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === delimiter) {
      currentRow.push(currentCell);
      currentCell = '';
    } else if (ch === '\r' && next === '\n') {
      currentRow.push(currentCell);
      rows.push(currentRow);
      currentRow = [];
      currentCell = '';
      i++;
    } else if (ch === '\n' || ch === '\r') {
      currentRow.push(currentCell);
      rows.push(currentRow);
      currentRow = [];
      currentCell = '';
    } else {
      currentCell += ch;
    }
  }
  currentRow.push(currentCell);
  if (currentRow.some((c) => c.trim() !== '')) {
    rows.push(currentRow);
  }
  return rows;
}

export async function parsePegawaiSpreadsheet(file: File): Promise<ParseImportResult> {
  if (file.size > MAX_IMPORT_FILE_BYTES) {
    return {
      rows: [],
      errors: ['Ukuran file melebihi batas maksimal 5 MB.'],
      totalRead: 0,
    };
  }

  const lowerName = file.name.toLowerCase();
  const isCsv = lowerName.endsWith('.csv');
  const isXlsx = lowerName.endsWith('.xlsx');

  if (!isCsv && !isXlsx) {
    return {
      rows: [],
      errors: ['Format file harus Excel (.xlsx) atau CSV (.csv).'],
      totalRead: 0,
    };
  }

  let sheetRows: (CellValue | null)[][];
  try {
    if (isCsv) {
      const text = await file.text();
      sheetRows = parseCsvText(text);
    } else {
      sheetRows = await readSheet(file);
    }
  } catch {
    return {
      rows: [],
      errors: ['File tidak dapat dibaca. Pastikan file berupa Excel (.xlsx) yang valid atau gunakan Template Excel kami.'],
      totalRead: 0,
    };
  }

  if (sheetRows.length < 2) {
    return {
      rows: [],
      errors: ['File kosong atau tidak memiliki baris data di bawah header.'],
      totalRead: 0,
    };
  }

  const headerRow = sheetRows[0].map(normalizeHeaderKey);
  const colIndexByField = new Map<string, number>();

  Object.entries(FIELD_ALIASES).forEach(([field, aliases]) => {
    const idx = headerRow.findIndex((h) => aliases.includes(h));
    if (idx !== -1) {
      colIndexByField.set(field, idx);
    }
  });

  if (!colIndexByField.has('nama')) {
    return {
      rows: [],
      errors: [
        'Kolom "Nama Lengkap" tidak ditemukan pada baris pertama file. Gunakan tombol "Unduh Template Excel" agar format kolom sesuai.',
      ],
      totalRead: 0,
    };
  }

  const rows: ParsedPegawaiImportRow[] = [];
  const errors: string[] = [];
  const seenUserIds = new Set<string>();
  let totalRead = 0;

  const getCell = (row: (CellValue | null)[], field: string): CellValue | null => {
    const idx = colIndexByField.get(field);
    if (idx === undefined) return null;
    return row[idx] ?? null;
  };

  for (let r = 1; r < sheetRows.length; r++) {
    const rawRow = sheetRows[r];
    if (!rawRow || rawRow.every((c) => cellToString(c) === '')) continue;

    totalRead++;
    const rowNumber = r + 1;

    if (totalRead > MAX_IMPORT_ROWS) {
      errors.push(`Maksimal ${MAX_IMPORT_ROWS} baris pegawai per sekali unggah. Baris selebihnya dilewati.`);
      break;
    }

    const nama = cellToString(getCell(rawRow, 'nama')).slice(0, 140);
    if (!nama) {
      errors.push(`Baris ${rowNumber}: Nama Lengkap kosong, dilewati.`);
      continue;
    }

    const nip = cellToString(getCell(rawRow, 'nip')).slice(0, 60);
    if (!nip) {
      errors.push(`Baris ${rowNumber} (${nama}): NIP / NRPTT kosong, dilewati.`);
      continue;
    }

    const warnings: string[] = [];
    const rawEmail = cellToString(getCell(rawRow, 'email')).slice(0, 120);
    const rawUserId = cellToString(getCell(rawRow, 'userId')).slice(0, 100);
    let userId = rawUserId;
    let autoUserId = false;

    if (!userId) {
      userId = generateAutoUserId(nama, nip, rawEmail);
      autoUserId = true;
      warnings.push(`User ID otomatis: ${userId}`);
    }

    const normUid = userId.toLowerCase();
    if (seenUserIds.has(normUid)) {
      errors.push(`Baris ${rowNumber} (${nama}): User ID "${userId}" duplikat di dalam file, dilewati.`);
      continue;
    }
    seenUserIds.add(normUid);

    const rawPassword = cellToString(getCell(rawRow, 'password')).slice(0, 100);
    const password = rawPassword.length >= 6 ? rawPassword : 'pegawai123';
    if (rawPassword && rawPassword.length < 6) {
      warnings.push('Password < 6 karakter diganti default "pegawai123"');
    }

    const statusKepegawaian = parseStatusKepegawaian(
      cellToString(getCell(rawRow, 'statusKepegawaian'))
    );
    const rawGolongan = cellToString(getCell(rawRow, 'pangkatGolongan'));
    const defaultGol =
      statusKepegawaian === 'PPPK PW' ||
      statusKepegawaian === 'BLUD' ||
      statusKepegawaian === 'Kontrak Daerah' ||
      statusKepegawaian === 'Ponkesdes'
        ? 'Non-Golongan'
        : statusKepegawaian === 'PPPK'
          ? 'Golongan VII'
          : 'Penata Muda (III/a)';
    const pangkatGolongan = matchEnum(rawGolongan, GOLONGAN_OPTIONS, defaultGol);

    const rumpunProfesi = matchEnum<RumpunProfesi>(
      cellToString(getCell(rawRow, 'rumpunProfesi')),
      RUMPUN_PROFESI_OPTIONS,
      'Tata Usaha & Penunjang'
    );
    const unitKerja = matchEnum<UnitKerja>(
      cellToString(getCell(rawRow, 'unitKerja')),
      UNIT_KERJA_OPTIONS,
      'Poli Umum'
    );
    const statusAktif = parseStatusAktif(cellToString(getCell(rawRow, 'statusAktif')));
    const strNomor = cellToString(getCell(rawRow, 'strNomor')).slice(0, 80);
    const sipNomor = cellToString(getCell(rawRow, 'sipNomor')).slice(0, 80);
    const wajibRaw = cellToString(getCell(rawRow, 'wajibStrSip'));
    const wajibStrSip = wajibRaw
      ? parseBooleanID(wajibRaw, false)
      : Boolean(strNomor || sipNomor);

    const strSeumurHidup = parseBooleanID(
      cellToString(getCell(rawRow, 'strSeumurHidup')),
      true
    );

    const rawCuti = Number(cellToString(getCell(rawRow, 'jatahCutiTahunan')));
    const jatahCutiTahunan =
      Number.isFinite(rawCuti) && rawCuti >= 0 && rawCuti <= 60 ? Math.round(rawCuti) : 12;

    const tmtMasuk =
      parseIsoDate(getCell(rawRow, 'tmtMasuk')) || new Date().toISOString().slice(0, 10);

    rows.push({
      rowNumber,
      autoUserId,
      warnings,
      data: {
        userId,
        password,
        roleAkun: 'karyawan',
        nip,
        nik: cellToString(getCell(rawRow, 'nik')).replace(/\s+/g, '').slice(0, 30),
        noKK: cellToString(getCell(rawRow, 'noKK')).replace(/\s+/g, '').slice(0, 30) || undefined,
        nama,
        tempatLahir: cellToString(getCell(rawRow, 'tempatLahir')).slice(0, 80) || 'Pacitan',
        tanggalLahir: parseIsoDate(getCell(rawRow, 'tanggalLahir')) || '1992-01-01',
        jenisKelamin: parseJenisKelamin(cellToString(getCell(rawRow, 'jenisKelamin'))),
        pendidikanTerakhir:
          cellToString(getCell(rawRow, 'pendidikanTerakhir')).slice(0, 100) || '-',
        statusKepegawaian,
        pangkatGolongan,
        jabatan: cellToString(getCell(rawRow, 'jabatan')).slice(0, 120) || 'Staf Pelaksana',
        rumpunProfesi,
        unitKerja,
        tmtMasuk,
        tmtPangkatTerakhir: parseIsoDate(getCell(rawRow, 'tmtPangkatTerakhir')) || undefined,
        nomorSkPangkatTerakhir:
          cellToString(getCell(rawRow, 'nomorSkPangkatTerakhir')).slice(0, 100) || undefined,
        tmtKenaikanPangkatBerikutnya:
          parseIsoDate(getCell(rawRow, 'tmtKenaikanPangkatBerikutnya')) || undefined,
        tmtKgbTerakhir: parseIsoDate(getCell(rawRow, 'tmtKgbTerakhir')) || undefined,
        tmtKgbBerikutnya: parseIsoDate(getCell(rawRow, 'tmtKgbBerikutnya')) || undefined,
        statusAktif,
        noTelepon: cellToString(getCell(rawRow, 'noTelepon')).slice(0, 40),
        email: rawEmail,
        alamat:
          cellToString(getCell(rawRow, 'alamat')).slice(0, 240) ||
          'Kec. Kebonagung, Kab. Pacitan',
        wajibStrSip,
        strNomor: wajibStrSip ? strNomor || undefined : undefined,
        strSeumurHidup: wajibStrSip ? strSeumurHidup : false,
        strBerlaku:
          wajibStrSip && !strSeumurHidup
            ? parseIsoDate(getCell(rawRow, 'strBerlaku')) || undefined
            : undefined,
        sipNomor: wajibStrSip ? sipNomor || undefined : undefined,
        sipBerlaku: wajibStrSip ? parseIsoDate(getCell(rawRow, 'sipBerlaku')) || undefined : undefined,
        jatahCutiTahunan,
        riwayatDiklat: [],
        catatan: cellToString(getCell(rawRow, 'catatan')).slice(0, 300) || undefined,
      },
    });
  }

  return { rows, errors, totalRead };
}

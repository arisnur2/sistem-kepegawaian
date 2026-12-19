import { SEED_CUTI, SEED_PEGAWAI } from '../src/data/seedData';
import type {
  DiklatRecord,
  DokumenPegawai,
  KategoriDokumen,
  KategoriPengajuan,
  Pegawai,
  PengajuanCuti,
  RoleAkun,
  StatusAktif,
  StatusCuti,
  StatusKepegawaian,
  UnitKerja,
} from '../src/types/kepegawaian';

interface D1Result<T = Record<string, unknown>> {
  results: T[];
  success: boolean;
}

interface D1PreparedStatement {
  bind(...values: unknown[]): D1PreparedStatement;
  first<T = Record<string, unknown>>(colName?: string): Promise<T | null>;
  all<T = Record<string, unknown>>(): Promise<D1Result<T>>;
  run(): Promise<D1Result>;
}

interface D1Database {
  prepare(query: string): D1PreparedStatement;
  batch<T = unknown>(statements: D1PreparedStatement[]): Promise<D1Result<T>[]>;
  exec(query: string): Promise<unknown>;
}

interface Fetcher {
  fetch(input: Request | string, init?: RequestInit): Promise<Response>;
}

interface Env {
  DB?: D1Database;
  ASSETS: Fetcher;
}

interface PegawaiRow {
  id: string;
  user_id: string;
  password_hash: string;
  role_akun: RoleAkun;
  nip: string;
  nik: string;
  no_kk: string | null;
  nama: string;
  tempat_lahir: string;
  tanggal_lahir: string;
  jenis_kelamin: 'Laki-laki' | 'Perempuan';
  pendidikan_terakhir: string;
  status_kepegawaian: StatusKepegawaian;
  pangkat_golongan: string;
  jabatan: string;
  rumpun_profesi: Pegawai['rumpunProfesi'];
  unit_kerja: UnitKerja;
  tmt_masuk: string;
  tmt_pangkat_terakhir: string | null;
  nomor_sk_pangkat_terakhir: string | null;
  tmt_kenaikan_pangkat_berikutnya: string | null;
  tmt_kgb_terakhir: string | null;
  tmt_kgb_berikutnya: string | null;
  status_aktif: StatusAktif;
  no_telepon: string;
  email: string;
  alamat: string;
  wajib_str_sip: number;
  str_nomor: string | null;
  str_berlaku: string | null;
  str_seumur_hidup: number;
  sip_nomor: string | null;
  sip_berlaku: string | null;
  jatah_cuti_tahunan: number;
  riwayat_diklat_json: string;
  catatan: string | null;
  updated_at: string;
}

interface CutiRow {
  id: string;
  pegawai_id: string;
  kategori: KategoriPengajuan;
  jenis_cuti: PengajuanCuti['jenisCuti'];
  tanggal_mulai: string;
  tanggal_selesai: string;
  jumlah_hari: number;
  jam_ijin: string | null;
  keterangan: string;
  status: StatusCuti;
  created_at: string;
}

interface DokumenRow {
  id: string;
  pegawai_id: string;
  kategori: KategoriDokumen;
  nama_dokumen: string;
  nomor_dokumen: string | null;
  file_name: string;
  mime_type: string;
  file_size: number;
  uploaded_at: string;
  uploaded_by: string;
}

interface AuthSession {
  pegawaiId: string;
  roleAkun: RoleAkun;
  nama: string;
}

const ALLOWED_MIME_TYPES = new Set([
  'application/pdf',
  'image/jpeg',
  'image/png',
  'image/webp',
]);

const MAX_FILE_BYTES = 4.5 * 1024 * 1024;
const CHUNK_CHAR_SIZE = 400_000;
const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000;

let schemaReadyPromise: Promise<void> | null = null;

function jsonResponse(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
    },
  });
}

function toHex(bytes: Uint8Array): string {
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function fromHex(hex: string): Uint8Array {
  const out = new Uint8Array(hex.length / 2);
  for (let i = 0; i < out.length; i++) {
    out[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  }
  return out;
}

function timingSafeEqual(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a[i] ^ b[i];
  }
  return diff === 0;
}

async function hashPassword(password: string, iterations = 10000): Promise<string> {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(password),
    'PBKDF2',
    false,
    ['deriveBits']
  );
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', salt, iterations, hash: 'SHA-256' },
    keyMaterial,
    256
  );
  return `pbkdf2$${iterations}$${toHex(salt)}$${toHex(new Uint8Array(bits))}`;
}

async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const parts = stored.split('$');
  if (parts.length !== 4 || parts[0] !== 'pbkdf2') return false;
  const iterations = Number(parts[1]);
  if (!Number.isFinite(iterations) || iterations < 1000 || iterations > 200000) return false;
  const salt = fromHex(parts[2]);
  const expected = fromHex(parts[3]);

  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(password),
    'PBKDF2',
    false,
    ['deriveBits']
  );
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', salt: salt as unknown as BufferSource, iterations, hash: 'SHA-256' },
    keyMaterial,
    256
  );
  return timingSafeEqual(new Uint8Array(bits), expected);
}

async function sha256Hex(input: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(input));
  return toHex(new Uint8Array(digest));
}

function generateSessionToken(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  return toHex(bytes);
}

function mapPegawaiRow(row: PegawaiRow, sanitizeSensitive = false): Pegawai {
  let riwayatDiklat: DiklatRecord[] = [];
  try {
    const parsed = JSON.parse(row.riwayat_diklat_json);
    if (Array.isArray(parsed)) riwayatDiklat = parsed;
  } catch {
    riwayatDiklat = [];
  }

  if (sanitizeSensitive) {
    return {
      id: row.id,
      userId: '',
      password: '',
      roleAkun: row.role_akun,
      nip: '',
      nik: '',
      noKK: '',
      nama: row.nama,
      tempatLahir: row.tempat_lahir,
      tanggalLahir: '',
      jenisKelamin: row.jenis_kelamin,
      pendidikanTerakhir: row.pendidikan_terakhir,
      statusKepegawaian: row.status_kepegawaian,
      pangkatGolongan: row.pangkat_golongan,
      jabatan: row.jabatan,
      rumpunProfesi: row.rumpun_profesi,
      unitKerja: row.unit_kerja,
      tmtMasuk: row.tmt_masuk,
      statusAktif: row.status_aktif,
      noTelepon: '',
      email: '',
      alamat: '',
      wajibStrSip: Boolean(row.wajib_str_sip),
      strSeumurHidup: Boolean(row.str_seumur_hidup),
      jatahCutiTahunan: row.jatah_cuti_tahunan,
      riwayatDiklat: [],
      updatedAt: row.updated_at,
    };
  }

  return {
    id: row.id,
    userId: row.user_id,
    password: '',
    roleAkun: row.role_akun,
    nip: row.nip,
    nik: row.nik,
    noKK: row.no_kk ?? '',
    nama: row.nama,
    tempatLahir: row.tempat_lahir,
    tanggalLahir: row.tanggal_lahir,
    jenisKelamin: row.jenis_kelamin,
    pendidikanTerakhir: row.pendidikan_terakhir,
    statusKepegawaian: row.status_kepegawaian,
    pangkatGolongan: row.pangkat_golongan,
    jabatan: row.jabatan,
    rumpunProfesi: row.rumpun_profesi,
    unitKerja: row.unit_kerja,
    tmtMasuk: row.tmt_masuk,
    tmtPangkatTerakhir: row.tmt_pangkat_terakhir ?? undefined,
    nomorSkPangkatTerakhir: row.nomor_sk_pangkat_terakhir ?? undefined,
    tmtKenaikanPangkatBerikutnya: row.tmt_kenaikan_pangkat_berikutnya ?? undefined,
    tmtKgbTerakhir: row.tmt_kgb_terakhir ?? undefined,
    tmtKgbBerikutnya: row.tmt_kgb_berikutnya ?? undefined,
    statusAktif: row.status_aktif,
    noTelepon: row.no_telepon,
    email: row.email,
    alamat: row.alamat,
    wajibStrSip: Boolean(row.wajib_str_sip),
    strNomor: row.str_nomor ?? undefined,
    strBerlaku: row.str_berlaku ?? undefined,
    strSeumurHidup: Boolean(row.str_seumur_hidup),
    sipNomor: row.sip_nomor ?? undefined,
    sipBerlaku: row.sip_berlaku ?? undefined,
    jatahCutiTahunan: row.jatah_cuti_tahunan,
    riwayatDiklat,
    catatan: row.catatan ?? undefined,
    updatedAt: row.updated_at,
  };
}

function mapCutiRow(row: CutiRow): PengajuanCuti {
  return {
    id: row.id,
    pegawaiId: row.pegawai_id,
    kategori: row.kategori,
    jenisCuti: row.jenis_cuti,
    tanggalMulai: row.tanggal_mulai,
    tanggalSelesai: row.tanggal_selesai,
    jumlahHari: row.jumlah_hari,
    jamIjin: row.jam_ijin ?? undefined,
    keterangan: row.keterangan,
    status: row.status,
    createdAt: row.created_at,
  };
}

function mapDokumenRow(row: DokumenRow): DokumenPegawai {
  return {
    id: row.id,
    pegawaiId: row.pegawai_id,
    kategori: row.kategori,
    namaDokumen: row.nama_dokumen,
    nomorDokumen: row.nomor_dokumen ?? undefined,
    fileName: row.file_name,
    mimeType: row.mime_type,
    fileSize: row.file_size,
    uploadedAt: row.uploaded_at,
    uploadedBy: row.uploaded_by,
  };
}

async function seedInitialData(db: D1Database): Promise<void> {
  const statements: D1PreparedStatement[] = [];

  for (const p of SEED_PEGAWAI) {
    const pwHash = await hashPassword(p.password, 2000);
    statements.push(
      db
        .prepare(
          `INSERT OR IGNORE INTO pegawai (
            id, user_id, password_hash, role_akun, nip, nik, no_kk, nama,
            tempat_lahir, tanggal_lahir, jenis_kelamin, pendidikan_terakhir,
            status_kepegawaian, pangkat_golongan, jabatan, rumpun_profesi, unit_kerja,
            tmt_masuk, tmt_pangkat_terakhir, nomor_sk_pangkat_terakhir, tmt_kenaikan_pangkat_berikutnya,
            tmt_kgb_terakhir, tmt_kgb_berikutnya, status_aktif, no_telepon, email, alamat,
            wajib_str_sip, str_nomor, str_berlaku, str_seumur_hidup, sip_nomor, sip_berlaku,
            jatah_cuti_tahunan, riwayat_diklat_json, catatan, updated_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
        )
        .bind(
          p.id,
          p.userId,
          pwHash,
          p.roleAkun,
          p.nip,
          p.nik,
          p.noKK ?? '',
          p.nama,
          p.tempatLahir,
          p.tanggalLahir,
          p.jenisKelamin,
          p.pendidikanTerakhir,
          p.statusKepegawaian,
          p.pangkatGolongan,
          p.jabatan,
          p.rumpunProfesi,
          p.unitKerja,
          p.tmtMasuk,
          p.tmtPangkatTerakhir ?? null,
          p.nomorSkPangkatTerakhir ?? null,
          p.tmtKenaikanPangkatBerikutnya ?? null,
          p.tmtKgbTerakhir ?? null,
          p.tmtKgbBerikutnya ?? null,
          p.statusAktif,
          p.noTelepon,
          p.email,
          p.alamat,
          p.wajibStrSip ? 1 : 0,
          p.strNomor ?? null,
          p.strBerlaku ?? null,
          p.strSeumurHidup ? 1 : 0,
          p.sipNomor ?? null,
          p.sipBerlaku ?? null,
          p.jatahCutiTahunan,
          JSON.stringify(p.riwayatDiklat ?? []),
          p.catatan ?? null,
          p.updatedAt
        )
    );
  }

  for (const c of SEED_CUTI) {
    statements.push(
      db
        .prepare(
          `INSERT OR IGNORE INTO cuti (
            id, pegawai_id, kategori, jenis_cuti, tanggal_mulai, tanggal_selesai,
            jumlah_hari, jam_ijin, keterangan, status, created_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
        )
        .bind(
          c.id,
          c.pegawaiId,
          c.kategori,
          c.jenisCuti,
          c.tanggalMulai,
          c.tanggalSelesai,
          c.jumlahHari,
          c.jamIjin ?? null,
          c.keterangan,
          c.status,
          c.createdAt
        )
    );
  }

  if (statements.length > 0) {
    await db.batch(statements);
  }
}

async function ensureSchemaAndSeed(db: D1Database): Promise<void> {
  if (!schemaReadyPromise) {
    schemaReadyPromise = (async () => {
      await db.batch([
        db.prepare(`CREATE TABLE IF NOT EXISTS pegawai (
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
        )`),
        db.prepare(`CREATE TABLE IF NOT EXISTS cuti (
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
        )`),
        db.prepare(`CREATE TABLE IF NOT EXISTS dokumen (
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
        )`),
        db.prepare(`CREATE TABLE IF NOT EXISTS dokumen_chunks (
          dokumen_id TEXT NOT NULL,
          chunk_index INTEGER NOT NULL,
          data_base64 TEXT NOT NULL,
          PRIMARY KEY (dokumen_id, chunk_index),
          FOREIGN KEY (dokumen_id) REFERENCES dokumen(id) ON DELETE CASCADE
        )`),
        db.prepare(`CREATE TABLE IF NOT EXISTS sessions (
          token_hash TEXT PRIMARY KEY,
          pegawai_id TEXT NOT NULL,
          expires_at TEXT NOT NULL,
          created_at TEXT NOT NULL,
          FOREIGN KEY (pegawai_id) REFERENCES pegawai(id) ON DELETE CASCADE
        )`),
      ]);

      // Migrasi otomatis kolom baru jika tabel pegawai sudah dibuat sebelumnya di D1
      const tableInfo = await db.prepare('PRAGMA table_info(pegawai)').all<{ name: string }>();
      const existingCols = new Set(tableInfo.results.map((c) => c.name));
      const requiredExtraCols: [string, string][] = [
        ['tmt_pangkat_terakhir', 'TEXT'],
        ['nomor_sk_pangkat_terakhir', 'TEXT'],
        ['tmt_kenaikan_pangkat_berikutnya', 'TEXT'],
        ['tmt_kgb_terakhir', 'TEXT'],
      ];
      for (const [colName, colType] of requiredExtraCols) {
        if (!existingCols.has(colName)) {
          await db.prepare(`ALTER TABLE pegawai ADD COLUMN ${colName} ${colType}`).run();
        }
      }

      const countRow = await db.prepare('SELECT COUNT(*) AS cnt FROM pegawai').first<{ cnt: number }>();
      if (!countRow || countRow.cnt === 0) {
        await seedInitialData(db);
      } else {
        // Pastikan akun admin & karyawan default selalu ada
        const defaults = SEED_PEGAWAI.filter(
          (p) => p.id === 'peg-admin-tu' || p.id === 'peg-karyawan-default'
        );
        for (const def of defaults) {
          const exists = await db
            .prepare('SELECT id FROM pegawai WHERE id = ? OR LOWER(TRIM(user_id)) = ? LIMIT 1')
            .bind(def.id, def.userId.toLowerCase())
            .first();
          if (!exists) {
            const pwHash = await hashPassword(def.password, 2000);
            await db
              .prepare(
                `INSERT OR IGNORE INTO pegawai (
                  id, user_id, password_hash, role_akun, nip, nik, no_kk, nama,
                  tempat_lahir, tanggal_lahir, jenis_kelamin, pendidikan_terakhir,
                  status_kepegawaian, pangkat_golongan, jabatan, rumpun_profesi, unit_kerja,
                  tmt_masuk, tmt_pangkat_terakhir, nomor_sk_pangkat_terakhir, tmt_kenaikan_pangkat_berikutnya,
                  tmt_kgb_terakhir, tmt_kgb_berikutnya, status_aktif, no_telepon, email, alamat,
                  wajib_str_sip, str_nomor, str_berlaku, str_seumur_hidup, sip_nomor, sip_berlaku,
                  jatah_cuti_tahunan, riwayat_diklat_json, catatan, updated_at
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
              )
              .bind(
                def.id,
                def.userId,
                pwHash,
                def.roleAkun,
                def.nip,
                def.nik,
                def.noKK ?? '',
                def.nama,
                def.tempatLahir,
                def.tanggalLahir,
                def.jenisKelamin,
                def.pendidikanTerakhir,
                def.statusKepegawaian,
                def.pangkatGolongan,
                def.jabatan,
                def.rumpunProfesi,
                def.unitKerja,
                def.tmtMasuk,
                def.tmtPangkatTerakhir ?? null,
                def.nomorSkPangkatTerakhir ?? null,
                def.tmtKenaikanPangkatBerikutnya ?? null,
                def.tmtKgbTerakhir ?? null,
                def.tmtKgbBerikutnya ?? null,
                def.statusAktif,
                def.noTelepon,
                def.email,
                def.alamat,
                def.wajibStrSip ? 1 : 0,
                def.strNomor ?? null,
                def.strBerlaku ?? null,
                def.strSeumurHidup ? 1 : 0,
                def.sipNomor ?? null,
                def.sipBerlaku ?? null,
                def.jatahCutiTahunan,
                JSON.stringify(def.riwayatDiklat ?? []),
                def.catatan ?? null,
                def.updatedAt
              )
              .run();
          }
        }
      }
    })().catch((err) => {
      schemaReadyPromise = null;
      throw err;
    });
  }
  await schemaReadyPromise;
}

async function authenticateRequest(request: Request, db: D1Database): Promise<AuthSession | null> {
  const authHeader = request.headers.get('Authorization');
  if (!authHeader || !authHeader.startsWith('Bearer ')) return null;
  const token = authHeader.slice('Bearer '.length).trim();
  if (!token) return null;

  const tokenHash = await sha256Hex(token);
  const row = await db
    .prepare(
      `SELECT s.pegawai_id, s.expires_at, p.role_akun, p.nama
       FROM sessions s
       INNER JOIN pegawai p ON p.id = s.pegawai_id
       WHERE s.token_hash = ?
       LIMIT 1`
    )
    .bind(tokenHash)
    .first<{ pegawai_id: string; expires_at: string; role_akun: RoleAkun; nama: string }>();

  if (!row) return null;
  if (new Date(row.expires_at).getTime() <= Date.now()) {
    await db.prepare('DELETE FROM sessions WHERE token_hash = ?').bind(tokenHash).run();
    return null;
  }

  return {
    pegawaiId: row.pegawai_id,
    roleAkun: row.role_akun,
    nama: row.nama,
  };
}

async function createSession(db: D1Database, pegawaiId: string): Promise<string> {
  const rawToken = generateSessionToken();
  const tokenHash = await sha256Hex(rawToken);
  const now = new Date().toISOString();
  const expiresAt = new Date(Date.now() + SESSION_TTL_MS).toISOString();

  await db
    .prepare('INSERT INTO sessions (token_hash, pegawai_id, expires_at, created_at) VALUES (?, ?, ?, ?)')
    .bind(tokenHash, pegawaiId, expiresAt, now)
    .run();

  return rawToken;
}

async function buildBootstrapPayload(db: D1Database, auth: AuthSession) {
  const pegawaiRes = await db
    .prepare('SELECT * FROM pegawai ORDER BY updated_at DESC')
    .all<PegawaiRow>();

  const isAdmin = auth.roleAkun === 'admin';
  const pegawai = pegawaiRes.results.map((row) =>
    mapPegawaiRow(row, !isAdmin && row.id !== auth.pegawaiId)
  );

  const cutiRes = isAdmin
    ? await db.prepare('SELECT * FROM cuti ORDER BY created_at DESC').all<CutiRow>()
    : await db
        .prepare('SELECT * FROM cuti WHERE pegawai_id = ? ORDER BY created_at DESC')
        .bind(auth.pegawaiId)
        .all<CutiRow>();

  const dokRes = isAdmin
    ? await db.prepare('SELECT * FROM dokumen ORDER BY uploaded_at DESC').all<DokumenRow>()
    : await db
        .prepare('SELECT * FROM dokumen WHERE pegawai_id = ? ORDER BY uploaded_at DESC')
        .bind(auth.pegawaiId)
        .all<DokumenRow>();

  const currentUser = pegawai.find((p) => p.id === auth.pegawaiId) ?? null;

  return {
    currentUser,
    pegawai,
    cuti: cutiRes.results.map(mapCutiRow),
    dokumen: dokRes.results.map(mapDokumenRow),
    lastUpdated: new Date().toISOString(),
  };
}

function base64ToUint8Array(base64: string): Uint8Array {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

async function handleApiRequest(request: Request, env: Env): Promise<Response> {
  const url = new URL(request.url);
  const path = url.pathname;
  const method = request.method.toUpperCase();

  if (!env.DB) {
    return jsonResponse(
      { ok: false, mode: 'local', error: 'Binding database Cloudflare D1 (DB) belum dikonfigurasi.' },
      503
    );
  }

  const db = env.DB;

  try {
    await ensureSchemaAndSeed(db);
  } catch (err) {
    console.error('D1 init error:', err);
    return jsonResponse({ error: 'Gagal menginisialisasi database Cloudflare D1.' }, 500);
  }

  // Healthcheck
  if (path === '/api/health' && method === 'GET') {
    const countRow = await db.prepare('SELECT COUNT(*) AS cnt FROM pegawai').first<{ cnt: number }>();
    return jsonResponse({
      ok: true,
      mode: 'd1',
      totalPegawai: countRow?.cnt ?? 0,
    });
  }

  // Public Login
  if (path === '/api/auth/login' && method === 'POST') {
    const body = (await request.json().catch(() => null)) as {
      identifier?: string;
      password?: string;
    } | null;
    const identifier = (body?.identifier ?? '').trim();
    const password = (body?.password ?? '').trim();
    if (!identifier || !password) {
      return jsonResponse({ error: 'User ID dan Password wajib diisi.' }, 400);
    }

    const norm = identifier.toLowerCase();

    const candidates = await db
      .prepare('SELECT * FROM pegawai WHERE LOWER(TRIM(user_id)) = ?')
      .bind(norm)
      .all<PegawaiRow>();

    if (candidates.results.length === 0) {
      return jsonResponse(
        { error: `User ID "${identifier}" tidak ditemukan di database Puskesmas.` },
        401
      );
    }

    let matchedRow: PegawaiRow | null = null;
    for (const row of candidates.results) {
      if (await verifyPassword(password, row.password_hash)) {
        matchedRow = row;
        break;
      }
    }

    if (!matchedRow) {
      return jsonResponse(
        { error: `Password untuk akun ${candidates.results[0].nama} tidak sesuai.` },
        401
      );
    }

    const token = await createSession(db, matchedRow.id);
    const auth: AuthSession = {
      pegawaiId: matchedRow.id,
      roleAkun: matchedRow.role_akun,
      nama: matchedRow.nama,
    };
    const bootstrap = await buildBootstrapPayload(db, auth);
    return jsonResponse({ ok: true, token, ...bootstrap });
  }

  // Public Karyawan Self-Registration using separate User ID, NIP, NIK & Password
  if (path === '/api/auth/register' && method === 'POST') {
    const body = (await request.json().catch(() => null)) as {
      nama?: string;
      userId?: string;
      nip?: string;
      nik?: string;
      nipAtauNik?: string;
      password?: string;
      unitKerja?: UnitKerja;
      statusKepegawaian?: StatusKepegawaian;
    } | null;

    const cleanNama = (body?.nama ?? '').trim().slice(0, 140);
    const cleanUserId = (body?.userId ?? '').trim().slice(0, 100);
    const cleanNip = (body?.nip ?? body?.nipAtauNik ?? '').trim().slice(0, 60);
    const cleanNik = (body?.nik ?? '').trim().slice(0, 30);
    const compactNip = cleanNip.replace(/\s+/g, '').toLowerCase();
    const compactNik = cleanNik.replace(/\s+/g, '').toLowerCase();
    const cleanPassword = (body?.password ?? '').trim();

    if (!cleanNama || !cleanUserId || !cleanNip) {
      return jsonResponse({ error: 'Nama lengkap, User ID, dan NIP / NRPTT wajib diisi.' }, 400);
    }
    if (cleanUserId.length < 3) {
      return jsonResponse({ error: 'User ID minimal 3 karakter.' }, 400);
    }
    if (cleanPassword.length < 6) {
      return jsonResponse({ error: 'Password minimal 6 karakter.' }, 400);
    }

    const existing = await db
      .prepare(
        `SELECT nama, user_id, nip, nik FROM pegawai
         WHERE LOWER(TRIM(user_id)) = ?
            OR (TRIM(nip) != '' AND REPLACE(LOWER(TRIM(nip)), ' ', '') = ?)
            OR (? != '' AND TRIM(nik) != '' AND REPLACE(LOWER(TRIM(nik)), ' ', '') = ?)
         LIMIT 1`
      )
      .bind(cleanUserId.toLowerCase(), compactNip, compactNik, compactNik)
      .first<{ nama: string; user_id: string; nip: string; nik: string }>();

    if (existing) {
      const sameUid = existing.user_id.trim().toLowerCase() === cleanUserId.toLowerCase();
      const sameNip = existing.nip.trim().replace(/\s+/g, '').toLowerCase() === compactNip;
      return jsonResponse(
        {
          error: sameUid
            ? `User ID "${cleanUserId}" sudah digunakan. Silakan pilih User ID lain.`
            : sameNip
              ? `NIP "${cleanNip}" sudah terdaftar atas nama ${existing.nama}.`
              : `NIK "${cleanNik}" sudah terdaftar atas nama ${existing.nama}.`,
        },
        409
      );
    }

    const allowedStatus = new Set<StatusKepegawaian>([
      'PNS',
      'PPPK',
      'PPPK PW',
      'BLUD',
      'Kontrak Daerah',
      'Ponkesdes',
    ]);
    const allowedUnits = new Set<UnitKerja>([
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
    ]);

    const id = `peg-${Date.now().toString(36)}-${crypto.getRandomValues(new Uint8Array(2))[0].toString(16)}`;
    const pwHash = await hashPassword(cleanPassword, 10000);
    const statusKepegawaian: StatusKepegawaian = allowedStatus.has(
      body?.statusKepegawaian as StatusKepegawaian
    )
      ? (body?.statusKepegawaian as StatusKepegawaian)
      : 'PPPK';
    const unitKerja: UnitKerja = allowedUnits.has(body?.unitKerja as UnitKerja)
      ? (body?.unitKerja as UnitKerja)
      : 'Poli Umum';
    const pangkatGolongan =
      statusKepegawaian === 'PPPK PW' ||
      statusKepegawaian === 'BLUD' ||
      statusKepegawaian === 'Kontrak Daerah' ||
      statusKepegawaian === 'Ponkesdes'
        ? 'Non-Golongan'
        : 'Golongan VII';
    const now = new Date().toISOString();

    await db
      .prepare(
        `INSERT INTO pegawai (
          id, user_id, password_hash, role_akun, nip, nik, no_kk, nama,
          tempat_lahir, tanggal_lahir, jenis_kelamin, pendidikan_terakhir,
          status_kepegawaian, pangkat_golongan, jabatan, rumpun_profesi, unit_kerja,
          tmt_masuk, status_aktif, no_telepon, email, alamat,
          wajib_str_sip, str_seumur_hidup, jatah_cuti_tahunan, riwayat_diklat_json, updated_at
        ) VALUES (?, ?, ?, 'karyawan', ?, ?, '', ?, 'Pacitan', '1992-01-01', 'Perempuan', '-', ?, ?, 'Staf Pelaksana', 'Tata Usaha & Penunjang', ?, ?, 'Aktif', '', '', 'Kec. Kebonagung, Kab. Pacitan', 0, 0, 12, '[]', ?)`
      )
      .bind(
        id,
        cleanUserId,
        pwHash,
        cleanNip,
        cleanNik,
        cleanNama,
        statusKepegawaian,
        pangkatGolongan,
        unitKerja,
        now.slice(0, 10),
        now
      )
      .run();

    const token = await createSession(db, id);
    const auth: AuthSession = { pegawaiId: id, roleAkun: 'karyawan', nama: cleanNama };
    const bootstrap = await buildBootstrapPayload(db, auth);
    return jsonResponse({ ok: true, token, ...bootstrap }, 201);
  }

  // Logout
  if (path === '/api/auth/logout' && method === 'POST') {
    const authHeader = request.headers.get('Authorization');
    if (authHeader?.startsWith('Bearer ')) {
      const tokenHash = await sha256Hex(authHeader.slice('Bearer '.length).trim());
      await db.prepare('DELETE FROM sessions WHERE token_hash = ?').bind(tokenHash).run();
    }
    return jsonResponse({ ok: true });
  }

  // All routes below require authenticated Bearer session
  const auth = await authenticateRequest(request, db);
  if (!auth) {
    return jsonResponse({ error: 'Sesi login tidak valid atau telah berakhir.' }, 401);
  }

  // Bootstrap synced store
  if (path === '/api/bootstrap' && method === 'GET') {
    const payload = await buildBootstrapPayload(db, auth);
    return jsonResponse({ ok: true, ...payload });
  }

  // Admin: Add Pegawai
  if (path === '/api/pegawai' && method === 'POST') {
    if (auth.roleAkun !== 'admin') {
      return jsonResponse({ error: 'Hanya Admin Tata Usaha yang dapat menambah pegawai.' }, 403);
    }
    const data = (await request.json().catch(() => null)) as Omit<Pegawai, 'id' | 'updatedAt'> | null;
    if (!data?.nama?.trim() || !data?.nip?.trim() || !data?.userId?.trim() || !data?.password?.trim()) {
      return jsonResponse({ error: 'Nama, NIP, User ID, dan Password wajib diisi.' }, 400);
    }

    const dup = await db
      .prepare('SELECT id FROM pegawai WHERE LOWER(TRIM(user_id)) = ? LIMIT 1')
      .bind(data.userId.trim().toLowerCase())
      .first();
    if (dup) {
      return jsonResponse({ error: `User ID "${data.userId.trim()}" sudah digunakan.` }, 409);
    }

    const id = `peg-${Date.now().toString(36)}-${crypto.getRandomValues(new Uint8Array(2))[0].toString(16)}`;
    const pwHash = await hashPassword(data.password.trim(), 10000);
    const now = new Date().toISOString();

    await db
      .prepare(
        `INSERT INTO pegawai (
          id, user_id, password_hash, role_akun, nip, nik, no_kk, nama,
          tempat_lahir, tanggal_lahir, jenis_kelamin, pendidikan_terakhir,
          status_kepegawaian, pangkat_golongan, jabatan, rumpun_profesi, unit_kerja,
          tmt_masuk, tmt_pangkat_terakhir, nomor_sk_pangkat_terakhir, tmt_kenaikan_pangkat_berikutnya,
          tmt_kgb_terakhir, tmt_kgb_berikutnya, status_aktif, no_telepon, email, alamat,
          wajib_str_sip, str_nomor, str_berlaku, str_seumur_hidup, sip_nomor, sip_berlaku,
          jatah_cuti_tahunan, riwayat_diklat_json, catatan, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .bind(
        id,
        data.userId.trim(),
        pwHash,
        data.roleAkun === 'admin' ? 'admin' : 'karyawan',
        data.nip.trim(),
        (data.nik ?? '').trim(),
        (data.noKK ?? '').trim(),
        data.nama.trim(),
        (data.tempatLahir ?? 'Pacitan').trim(),
        data.tanggalLahir,
        data.jenisKelamin,
        data.pendidikanTerakhir.trim(),
        data.statusKepegawaian,
        data.pangkatGolongan,
        data.jabatan.trim(),
        data.rumpunProfesi,
        data.unitKerja,
        data.tmtMasuk,
        data.tmtPangkatTerakhir ?? null,
        data.nomorSkPangkatTerakhir ?? null,
        data.tmtKenaikanPangkatBerikutnya ?? null,
        data.tmtKgbTerakhir ?? null,
        data.tmtKgbBerikutnya ?? null,
        data.statusAktif,
        (data.noTelepon ?? '').trim(),
        (data.email ?? '').trim(),
        (data.alamat ?? '').trim(),
        data.wajibStrSip ? 1 : 0,
        data.strNomor ?? null,
        data.strBerlaku ?? null,
        data.strSeumurHidup ? 1 : 0,
        data.sipNomor ?? null,
        data.sipBerlaku ?? null,
        Number(data.jatahCutiTahunan) || 12,
        JSON.stringify(data.riwayatDiklat ?? []),
        data.catatan ?? null,
        now
      )
      .run();

    const createdRow = await db.prepare('SELECT * FROM pegawai WHERE id = ?').bind(id).first<PegawaiRow>();
    return jsonResponse({ ok: true, pegawai: createdRow ? mapPegawaiRow(createdRow) : null }, 201);
  }

  // Admin: Bulk Import Pegawai from Excel / CSV
  if (path === '/api/pegawai/import-bulk' && method === 'POST') {
    if (auth.roleAkun !== 'admin') {
      return jsonResponse({ error: 'Hanya Admin Tata Usaha yang dapat mengimpor data pegawai.' }, 403);
    }

    const body = (await request.json().catch(() => null)) as {
      rows?: Partial<Omit<Pegawai, 'id' | 'updatedAt'>>[];
      mode?: 'skip' | 'update';
    } | null;

    if (!Array.isArray(body?.rows) || body.rows.length === 0) {
      return jsonResponse({ error: 'Data pegawai untuk diimpor kosong atau tidak valid.' }, 400);
    }
    if (body.rows.length > 100) {
      return jsonResponse({ error: 'Maksimal 100 baris per permintaan unggah.' }, 400);
    }

    const mode: 'skip' | 'update' = body.mode === 'update' ? 'update' : 'skip';
    const allowedStatus = new Set<StatusKepegawaian>([
      'PNS',
      'PPPK',
      'PPPK PW',
      'BLUD',
      'Kontrak Daerah',
      'Ponkesdes',
    ]);
    const allowedGender = new Set(['Laki-laki', 'Perempuan']);
    const allowedAktif = new Set<StatusAktif>(['Aktif', 'Cuti', 'Tugas Belajar', 'Pensiun / Mutasi']);
    const allowedRumpun = new Set<Pegawai['rumpunProfesi']>([
      'Dokter Umum',
      'Dokter Gigi',
      'Perawat',
      'Bidan',
      'Apoteker & Farmasi',
      'Ahli Gizi & Kesling',
      'ATLM / Laboratorium',
      'Promkes & Kesmas',
      'Tata Usaha & Penunjang',
    ]);
    const allowedUnits = new Set<UnitKerja>([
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
    ]);

    const existingRes = await db
      .prepare('SELECT id, user_id, nip, role_akun FROM pegawai')
      .all<{ id: string; user_id: string; nip: string; role_akun: RoleAkun }>();

    const byUid = new Map<string, { id: string; role_akun: RoleAkun }>();
    const byNip = new Map<string, { id: string; role_akun: RoleAkun }>();
    for (const r of existingRes.results) {
      byUid.set(r.user_id.trim().toLowerCase(), { id: r.id, role_akun: r.role_akun });
      const cNip = r.nip.replace(/\s+/g, '').toLowerCase();
      if (cNip) byNip.set(cNip, { id: r.id, role_akun: r.role_akun });
    }

    const now = new Date().toISOString();
    const statements: D1PreparedStatement[] = [];
    const errors: string[] = [];
    let added = 0;
    let updated = 0;
    let skipped = 0;

    for (let i = 0; i < body.rows.length; i++) {
      const row = body.rows[i];
      const nama = String(row?.nama ?? '').trim().slice(0, 140);
      const nip = String(row?.nip ?? '').trim().slice(0, 60);
      const userId = String(row?.userId ?? '').trim().slice(0, 100);

      if (!nama || !nip || !userId) {
        skipped++;
        errors.push(`Data ke-${i + 1}: Nama, NIP, atau User ID kosong.`);
        continue;
      }

      const normUid = userId.toLowerCase();
      const compactNip = nip.replace(/\s+/g, '').toLowerCase();
      const matched = byUid.get(normUid) ?? byNip.get(compactNip);

      const statusKepegawaian: StatusKepegawaian = allowedStatus.has(
        row.statusKepegawaian as StatusKepegawaian
      )
        ? (row.statusKepegawaian as StatusKepegawaian)
        : 'PPPK';
      const jenisKelamin = allowedGender.has(String(row.jenisKelamin))
        ? (row.jenisKelamin as 'Laki-laki' | 'Perempuan')
        : 'Perempuan';
      const statusAktif: StatusAktif = allowedAktif.has(row.statusAktif as StatusAktif)
        ? (row.statusAktif as StatusAktif)
        : 'Aktif';
      const rumpunProfesi: Pegawai['rumpunProfesi'] = allowedRumpun.has(
        row.rumpunProfesi as Pegawai['rumpunProfesi']
      )
        ? (row.rumpunProfesi as Pegawai['rumpunProfesi'])
        : 'Tata Usaha & Penunjang';
      const unitKerja: UnitKerja = allowedUnits.has(row.unitKerja as UnitKerja)
        ? (row.unitKerja as UnitKerja)
        : 'Poli Umum';
      const cutiNum = Number(row.jatahCutiTahunan);
      const jatahCuti = Number.isFinite(cutiNum) && cutiNum >= 0 && cutiNum <= 60 ? Math.round(cutiNum) : 12;
      const pangkatGolongan =
        String(row.pangkatGolongan ?? '').trim().slice(0, 60) ||
        (statusKepegawaian === 'PPPK PW' ||
        statusKepegawaian === 'BLUD' ||
        statusKepegawaian === 'Kontrak Daerah' ||
        statusKepegawaian === 'Ponkesdes'
          ? 'Non-Golongan'
          : 'Golongan VII');
      const wajibStrSip = Boolean(row.wajibStrSip);
      const strSeumurHidup = wajibStrSip && Boolean(row.strSeumurHidup);
      const cleanDate = (v: unknown) => {
        const s = String(v ?? '').trim();
        return /^\d{4}-\d{2}-\d{2}$/.test(s) ? s : null;
      };

      if (matched) {
        if (mode === 'skip') {
          skipped++;
          continue;
        }
        if (matched.role_akun === 'admin') {
          skipped++;
          errors.push(`"${nama}": Akun Admin tidak dapat ditimpa melalui unggah Excel.`);
          continue;
        }
        statements.push(
          db
            .prepare(
              `UPDATE pegawai SET
                nip = ?, nik = ?, no_kk = ?, nama = ?,
                tempat_lahir = ?, tanggal_lahir = ?, jenis_kelamin = ?, pendidikan_terakhir = ?,
                status_kepegawaian = ?, pangkat_golongan = ?, jabatan = ?, rumpun_profesi = ?, unit_kerja = ?,
                tmt_masuk = ?, tmt_pangkat_terakhir = ?, nomor_sk_pangkat_terakhir = ?,
                tmt_kenaikan_pangkat_berikutnya = ?, tmt_kgb_terakhir = ?, tmt_kgb_berikutnya = ?,
                status_aktif = ?, no_telepon = ?, email = ?, alamat = ?,
                wajib_str_sip = ?, str_nomor = ?, str_berlaku = ?, str_seumur_hidup = ?,
                sip_nomor = ?, sip_berlaku = ?, jatah_cuti_tahunan = ?, catatan = ?, updated_at = ?
              WHERE id = ? AND role_akun = 'karyawan'`
            )
            .bind(
              nip,
              String(row.nik ?? '').trim().slice(0, 30),
              String(row.noKK ?? '').trim().slice(0, 30),
              nama,
              String(row.tempatLahir ?? 'Pacitan').trim().slice(0, 80),
              cleanDate(row.tanggalLahir) ?? '1992-01-01',
              jenisKelamin,
              String(row.pendidikanTerakhir ?? '-').trim().slice(0, 100),
              statusKepegawaian,
              pangkatGolongan,
              String(row.jabatan ?? 'Staf Pelaksana').trim().slice(0, 120),
              rumpunProfesi,
              unitKerja,
              cleanDate(row.tmtMasuk) ?? now.slice(0, 10),
              cleanDate(row.tmtPangkatTerakhir),
              String(row.nomorSkPangkatTerakhir ?? '').trim().slice(0, 100) || null,
              cleanDate(row.tmtKenaikanPangkatBerikutnya),
              cleanDate(row.tmtKgbTerakhir),
              cleanDate(row.tmtKgbBerikutnya),
              statusAktif,
              String(row.noTelepon ?? '').trim().slice(0, 40),
              String(row.email ?? '').trim().slice(0, 120),
              String(row.alamat ?? 'Kec. Kebonagung, Kab. Pacitan').trim().slice(0, 240),
              wajibStrSip ? 1 : 0,
              wajibStrSip ? String(row.strNomor ?? '').trim().slice(0, 80) || null : null,
              wajibStrSip && !strSeumurHidup ? cleanDate(row.strBerlaku) : null,
              strSeumurHidup ? 1 : 0,
              wajibStrSip ? String(row.sipNomor ?? '').trim().slice(0, 80) || null : null,
              wajibStrSip ? cleanDate(row.sipBerlaku) : null,
              jatahCuti,
              String(row.catatan ?? '').trim().slice(0, 300) || null,
              now,
              matched.id
            )
        );
        updated++;
        continue;
      }

      const rawPw = String(row.password ?? '').trim();
      const safePw = rawPw.length >= 6 ? rawPw : 'pegawai123';
      const pwHash = await hashPassword(safePw, 2000);
      const id = `peg-${Date.now().toString(36)}-${i}-${crypto.getRandomValues(new Uint8Array(2))[0].toString(16)}`;

      statements.push(
        db
          .prepare(
            `INSERT INTO pegawai (
              id, user_id, password_hash, role_akun, nip, nik, no_kk, nama,
              tempat_lahir, tanggal_lahir, jenis_kelamin, pendidikan_terakhir,
              status_kepegawaian, pangkat_golongan, jabatan, rumpun_profesi, unit_kerja,
              tmt_masuk, tmt_pangkat_terakhir, nomor_sk_pangkat_terakhir, tmt_kenaikan_pangkat_berikutnya,
              tmt_kgb_terakhir, tmt_kgb_berikutnya, status_aktif, no_telepon, email, alamat,
              wajib_str_sip, str_nomor, str_berlaku, str_seumur_hidup, sip_nomor, sip_berlaku,
              jatah_cuti_tahunan, riwayat_diklat_json, catatan, updated_at
            ) VALUES (?, ?, ?, 'karyawan', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, '[]', ?, ?)`
          )
          .bind(
            id,
            userId,
            pwHash,
            nip,
            String(row.nik ?? '').trim().slice(0, 30),
            String(row.noKK ?? '').trim().slice(0, 30),
            nama,
            String(row.tempatLahir ?? 'Pacitan').trim().slice(0, 80),
            cleanDate(row.tanggalLahir) ?? '1992-01-01',
            jenisKelamin,
            String(row.pendidikanTerakhir ?? '-').trim().slice(0, 100),
            statusKepegawaian,
            pangkatGolongan,
            String(row.jabatan ?? 'Staf Pelaksana').trim().slice(0, 120),
            rumpunProfesi,
            unitKerja,
            cleanDate(row.tmtMasuk) ?? now.slice(0, 10),
            cleanDate(row.tmtPangkatTerakhir),
            String(row.nomorSkPangkatTerakhir ?? '').trim().slice(0, 100) || null,
            cleanDate(row.tmtKenaikanPangkatBerikutnya),
            cleanDate(row.tmtKgbTerakhir),
            cleanDate(row.tmtKgbBerikutnya),
            statusAktif,
            String(row.noTelepon ?? '').trim().slice(0, 40),
            String(row.email ?? '').trim().slice(0, 120),
            String(row.alamat ?? 'Kec. Kebonagung, Kab. Pacitan').trim().slice(0, 240),
            wajibStrSip ? 1 : 0,
            wajibStrSip ? String(row.strNomor ?? '').trim().slice(0, 80) || null : null,
            wajibStrSip && !strSeumurHidup ? cleanDate(row.strBerlaku) : null,
            strSeumurHidup ? 1 : 0,
            wajibStrSip ? String(row.sipNomor ?? '').trim().slice(0, 80) || null : null,
            wajibStrSip ? cleanDate(row.sipBerlaku) : null,
            jatahCuti,
            String(row.catatan ?? '').trim().slice(0, 300) || null,
            now
          )
      );
      byUid.set(normUid, { id, role_akun: 'karyawan' });
      byNip.set(compactNip, { id, role_akun: 'karyawan' });
      added++;
    }

    if (statements.length > 0) {
      await db.batch(statements);
    }

    const payload = await buildBootstrapPayload(db, auth);
    return jsonResponse({ ok: true, added, updated, skipped, errors, ...payload });
  }

  // Update Pegawai (Admin full edit OR owner STR/SIP update)
  const pegawaiMatch = path.match(/^\/api\/pegawai\/([^/]+)$/);
  if (pegawaiMatch && method === 'PUT') {
    const targetId = decodeURIComponent(pegawaiMatch[1]);
    const existing = await db.prepare('SELECT * FROM pegawai WHERE id = ?').bind(targetId).first<PegawaiRow>();
    if (!existing) return jsonResponse({ error: 'Pegawai tidak ditemukan.' }, 404);

    const updates = (await request.json().catch(() => null)) as Partial<Pegawai> | null;
    if (!updates) return jsonResponse({ error: 'Payload tidak valid.' }, 400);

    if (auth.roleAkun !== 'admin') {
      if (targetId !== auth.pegawaiId) {
        return jsonResponse({ error: 'Tidak memiliki izin mengubah data pegawai lain.' }, 403);
      }
      // Karyawan diizinkan memperbarui legalitas STR/SIP serta data kenaikan pangkat/berkala miliknya sendiri
      const now = new Date().toISOString();
      await db
        .prepare(
          `UPDATE pegawai
           SET pangkat_golongan = ?,
               tmt_pangkat_terakhir = ?,
               nomor_sk_pangkat_terakhir = ?,
               tmt_kenaikan_pangkat_berikutnya = ?,
               tmt_kgb_terakhir = ?,
               tmt_kgb_berikutnya = ?,
               str_nomor = ?,
               str_seumur_hidup = ?,
               str_berlaku = ?,
               sip_nomor = ?,
               sip_berlaku = ?,
               updated_at = ?
           WHERE id = ?`
        )
        .bind(
          updates.pangkatGolongan !== undefined ? updates.pangkatGolongan : existing.pangkat_golongan,
          updates.tmtPangkatTerakhir !== undefined
            ? updates.tmtPangkatTerakhir
            : existing.tmt_pangkat_terakhir,
          updates.nomorSkPangkatTerakhir !== undefined
            ? updates.nomorSkPangkatTerakhir
            : existing.nomor_sk_pangkat_terakhir,
          updates.tmtKenaikanPangkatBerikutnya !== undefined
            ? updates.tmtKenaikanPangkatBerikutnya
            : existing.tmt_kenaikan_pangkat_berikutnya,
          updates.tmtKgbTerakhir !== undefined ? updates.tmtKgbTerakhir : existing.tmt_kgb_terakhir,
          updates.tmtKgbBerikutnya !== undefined
            ? updates.tmtKgbBerikutnya
            : existing.tmt_kgb_berikutnya,
          updates.strNomor !== undefined ? updates.strNomor : existing.str_nomor,
          updates.strSeumurHidup !== undefined
            ? updates.strSeumurHidup
              ? 1
              : 0
            : existing.str_seumur_hidup,
          updates.strBerlaku !== undefined ? updates.strBerlaku : existing.str_berlaku,
          updates.sipNomor !== undefined ? updates.sipNomor : existing.sip_nomor,
          updates.sipBerlaku !== undefined ? updates.sipBerlaku : existing.sip_berlaku,
          now,
          targetId
        )
        .run();

      const updatedRow = await db.prepare('SELECT * FROM pegawai WHERE id = ?').bind(targetId).first<PegawaiRow>();
      return jsonResponse({ ok: true, pegawai: updatedRow ? mapPegawaiRow(updatedRow) : null });
    }

    const nextUserId = (updates.userId ?? existing.user_id).trim();
    if (nextUserId.toLowerCase() !== existing.user_id.trim().toLowerCase()) {
      const dup = await db
        .prepare('SELECT id FROM pegawai WHERE LOWER(TRIM(user_id)) = ? AND id != ? LIMIT 1')
        .bind(nextUserId.toLowerCase(), targetId)
        .first();
      if (dup) {
        return jsonResponse({ error: `User ID "${nextUserId}" sudah digunakan pegawai lain.` }, 409);
      }
    }

    const nextPwHash =
      updates.password && updates.password.trim().length > 0
        ? await hashPassword(updates.password.trim(), 10000)
        : existing.password_hash;

    const now = new Date().toISOString();
    await db
      .prepare(
        `UPDATE pegawai SET
          user_id = ?, password_hash = ?, role_akun = ?, nip = ?, nik = ?, no_kk = ?, nama = ?,
          tempat_lahir = ?, tanggal_lahir = ?, jenis_kelamin = ?, pendidikan_terakhir = ?,
          status_kepegawaian = ?, pangkat_golongan = ?, jabatan = ?, rumpun_profesi = ?, unit_kerja = ?,
          tmt_masuk = ?, tmt_pangkat_terakhir = ?, nomor_sk_pangkat_terakhir = ?,
          tmt_kenaikan_pangkat_berikutnya = ?, tmt_kgb_terakhir = ?, tmt_kgb_berikutnya = ?,
          status_aktif = ?, no_telepon = ?, email = ?, alamat = ?,
          wajib_str_sip = ?, str_nomor = ?, str_berlaku = ?, str_seumur_hidup = ?, sip_nomor = ?, sip_berlaku = ?,
          jatah_cuti_tahunan = ?, catatan = ?, updated_at = ?
        WHERE id = ?`
      )
      .bind(
        nextUserId,
        nextPwHash,
        updates.roleAkun ?? existing.role_akun,
        (updates.nip ?? existing.nip).trim(),
        (updates.nik ?? existing.nik).trim(),
        updates.noKK !== undefined ? updates.noKK : existing.no_kk ?? '',
        (updates.nama ?? existing.nama).trim(),
        (updates.tempatLahir ?? existing.tempat_lahir).trim(),
        updates.tanggalLahir ?? existing.tanggal_lahir,
        updates.jenisKelamin ?? existing.jenis_kelamin,
        (updates.pendidikanTerakhir ?? existing.pendidikan_terakhir).trim(),
        updates.statusKepegawaian ?? existing.status_kepegawaian,
        updates.pangkatGolongan ?? existing.pangkat_golongan,
        (updates.jabatan ?? existing.jabatan).trim(),
        updates.rumpunProfesi ?? existing.rumpun_profesi,
        updates.unitKerja ?? existing.unit_kerja,
        updates.tmtMasuk ?? existing.tmt_masuk,
        updates.tmtPangkatTerakhir !== undefined
          ? updates.tmtPangkatTerakhir
          : existing.tmt_pangkat_terakhir,
        updates.nomorSkPangkatTerakhir !== undefined
          ? updates.nomorSkPangkatTerakhir
          : existing.nomor_sk_pangkat_terakhir,
        updates.tmtKenaikanPangkatBerikutnya !== undefined
          ? updates.tmtKenaikanPangkatBerikutnya
          : existing.tmt_kenaikan_pangkat_berikutnya,
        updates.tmtKgbTerakhir !== undefined ? updates.tmtKgbTerakhir : existing.tmt_kgb_terakhir,
        updates.tmtKgbBerikutnya !== undefined ? updates.tmtKgbBerikutnya : existing.tmt_kgb_berikutnya,
        updates.statusAktif ?? existing.status_aktif,
        (updates.noTelepon ?? existing.no_telepon).trim(),
        (updates.email ?? existing.email).trim(),
        (updates.alamat ?? existing.alamat).trim(),
        updates.wajibStrSip !== undefined ? (updates.wajibStrSip ? 1 : 0) : existing.wajib_str_sip,
        updates.strNomor !== undefined ? updates.strNomor : existing.str_nomor,
        updates.strBerlaku !== undefined ? updates.strBerlaku : existing.str_berlaku,
        updates.strSeumurHidup !== undefined ? (updates.strSeumurHidup ? 1 : 0) : existing.str_seumur_hidup,
        updates.sipNomor !== undefined ? updates.sipNomor : existing.sip_nomor,
        updates.sipBerlaku !== undefined ? updates.sipBerlaku : existing.sip_berlaku,
        updates.jatahCutiTahunan !== undefined ? Number(updates.jatahCutiTahunan) : existing.jatah_cuti_tahunan,
        updates.catatan !== undefined ? updates.catatan : existing.catatan,
        now,
        targetId
      )
      .run();

    const updatedRow = await db.prepare('SELECT * FROM pegawai WHERE id = ?').bind(targetId).first<PegawaiRow>();
    return jsonResponse({ ok: true, pegawai: updatedRow ? mapPegawaiRow(updatedRow) : null });
  }

  // Delete Pegawai (Admin)
  if (pegawaiMatch && method === 'DELETE') {
    if (auth.roleAkun !== 'admin') {
      return jsonResponse({ error: 'Hanya Admin Tata Usaha yang dapat menghapus pegawai.' }, 403);
    }
    const targetId = decodeURIComponent(pegawaiMatch[1]);
    if (targetId === auth.pegawaiId) {
      return jsonResponse({ error: 'Tidak dapat menghapus akun yang sedang dipakai login.' }, 400);
    }
    await db.prepare('DELETE FROM pegawai WHERE id = ?').bind(targetId).run();
    return jsonResponse({ ok: true });
  }

  // Diklat Add / Delete (Admin)
  const diklatAddMatch = path.match(/^\/api\/pegawai\/([^/]+)\/diklat$/);
  if (diklatAddMatch && method === 'POST') {
    if (auth.roleAkun !== 'admin') {
      return jsonResponse({ error: 'Hanya Admin Tata Usaha yang dapat menambah riwayat diklat.' }, 403);
    }
    const targetId = decodeURIComponent(diklatAddMatch[1]);
    const existing = await db.prepare('SELECT riwayat_diklat_json FROM pegawai WHERE id = ?').bind(targetId).first<{ riwayat_diklat_json: string }>();
    if (!existing) return jsonResponse({ error: 'Pegawai tidak ditemukan.' }, 404);

    const body = (await request.json().catch(() => null)) as Omit<DiklatRecord, 'id'> | null;
    if (!body?.namaPelatihan?.trim() || !body?.penyelenggara?.trim()) {
      return jsonResponse({ error: 'Nama pelatihan dan penyelenggara wajib diisi.' }, 400);
    }
    let currentList: DiklatRecord[] = [];
    try {
      const parsed = JSON.parse(existing.riwayat_diklat_json);
      if (Array.isArray(parsed)) currentList = parsed;
    } catch {
      currentList = [];
    }
    const newDiklat: DiklatRecord = {
      id: `dik-${Date.now().toString(36)}`,
      namaPelatihan: body.namaPelatihan.trim(),
      penyelenggara: body.penyelenggara.trim(),
      tahun: Number(body.tahun) || new Date().getFullYear(),
      jamPelajaran: Number(body.jamPelajaran) || 0,
      nomorSertifikat: (body.nomorSertifikat ?? '-').trim() || '-',
    };
    const nextList = [newDiklat, ...currentList];
    await db
      .prepare('UPDATE pegawai SET riwayat_diklat_json = ?, updated_at = ? WHERE id = ?')
      .bind(JSON.stringify(nextList), new Date().toISOString(), targetId)
      .run();

    return jsonResponse({ ok: true, diklat: newDiklat }, 201);
  }

  const diklatDeleteMatch = path.match(/^\/api\/pegawai\/([^/]+)\/diklat\/([^/]+)$/);
  if (diklatDeleteMatch && method === 'DELETE') {
    if (auth.roleAkun !== 'admin') {
      return jsonResponse({ error: 'Hanya Admin Tata Usaha yang dapat menghapus riwayat diklat.' }, 403);
    }
    const targetId = decodeURIComponent(diklatDeleteMatch[1]);
    const diklatId = decodeURIComponent(diklatDeleteMatch[2]);
    const existing = await db.prepare('SELECT riwayat_diklat_json FROM pegawai WHERE id = ?').bind(targetId).first<{ riwayat_diklat_json: string }>();
    if (!existing) return jsonResponse({ error: 'Pegawai tidak ditemukan.' }, 404);

    let currentList: DiklatRecord[] = [];
    try {
      const parsed = JSON.parse(existing.riwayat_diklat_json);
      if (Array.isArray(parsed)) currentList = parsed;
    } catch {
      currentList = [];
    }
    const nextList = currentList.filter((d) => d.id !== diklatId);
    await db
      .prepare('UPDATE pegawai SET riwayat_diklat_json = ?, updated_at = ? WHERE id = ?')
      .bind(JSON.stringify(nextList), new Date().toISOString(), targetId)
      .run();

    return jsonResponse({ ok: true });
  }

  // Upload Dokumen (chunked into D1 without R2)
  if (path === '/api/dokumen' && method === 'POST') {
    const body = (await request.json().catch(() => null)) as {
      pegawaiId?: string;
      kategori?: KategoriDokumen;
      namaDokumen?: string;
      nomorDokumen?: string;
      fileName?: string;
      mimeType?: string;
      fileSize?: number;
      dataBase64?: string;
    } | null;

    if (!body?.pegawaiId || !body?.kategori || !body?.namaDokumen || !body?.fileName || !body?.dataBase64) {
      return jsonResponse({ error: 'Data dokumen tidak lengkap.' }, 400);
    }

    if (auth.roleAkun !== 'admin' && body.pegawaiId !== auth.pegawaiId) {
      return jsonResponse({ error: 'Tidak memiliki izin mengunggah dokumen untuk pegawai lain.' }, 403);
    }

    const mimeType = body.mimeType ?? 'application/octet-stream';
    if (!ALLOWED_MIME_TYPES.has(mimeType)) {
      return jsonResponse({ error: 'Format berkas harus PDF, JPG, PNG, atau WebP.' }, 400);
    }

    const cleanBase64 = body.dataBase64.replace(/\s+/g, '');
    const estimatedBytes = Math.floor((cleanBase64.length * 3) / 4);
    if (estimatedBytes > MAX_FILE_BYTES) {
      return jsonResponse(
        { error: 'Ukuran berkas melebihi batas maksimal 4,5 MB untuk penyimpanan D1.' },
        413
      );
    }

    const id = `dok-${Date.now().toString(36)}-${crypto.getRandomValues(new Uint8Array(2))[0].toString(16)}`;
    const now = new Date().toISOString();
    const statements: D1PreparedStatement[] = [
      db
        .prepare(
          `INSERT INTO dokumen (
            id, pegawai_id, kategori, nama_dokumen, nomor_dokumen,
            file_name, mime_type, file_size, uploaded_at, uploaded_by
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
        )
        .bind(
          id,
          body.pegawaiId,
          body.kategori,
          body.namaDokumen.trim(),
          body.nomorDokumen?.trim() || null,
          body.fileName,
          mimeType,
          Number(body.fileSize) || estimatedBytes,
          now,
          auth.nama
        ),
    ];

    let chunkIndex = 0;
    for (let offset = 0; offset < cleanBase64.length; offset += CHUNK_CHAR_SIZE) {
      const slice = cleanBase64.slice(offset, offset + CHUNK_CHAR_SIZE);
      statements.push(
        db
          .prepare('INSERT INTO dokumen_chunks (dokumen_id, chunk_index, data_base64) VALUES (?, ?, ?)')
          .bind(id, chunkIndex, slice)
      );
      chunkIndex++;
    }

    await db.batch(statements);

    const created: DokumenPegawai = {
      id,
      pegawaiId: body.pegawaiId,
      kategori: body.kategori,
      namaDokumen: body.namaDokumen.trim(),
      nomorDokumen: body.nomorDokumen?.trim() || undefined,
      fileName: body.fileName,
      mimeType,
      fileSize: Number(body.fileSize) || estimatedBytes,
      uploadedAt: now,
      uploadedBy: auth.nama,
    };
    return jsonResponse({ ok: true, dokumen: created }, 201);
  }

  // Get Dokumen Binary File
  const dokFileMatch = path.match(/^\/api\/dokumen\/([^/]+)\/file$/);
  if (dokFileMatch && method === 'GET') {
    const dokId = decodeURIComponent(dokFileMatch[1]);
    const meta = await db.prepare('SELECT * FROM dokumen WHERE id = ?').bind(dokId).first<DokumenRow>();
    if (!meta) {
      return jsonResponse({ error: 'Dokumen tidak ditemukan.' }, 404);
    }
    if (auth.roleAkun !== 'admin' && meta.pegawai_id !== auth.pegawaiId) {
      return jsonResponse({ error: 'Tidak memiliki izin mengakses berkas ini.' }, 403);
    }

    const chunksRes = await db
      .prepare('SELECT data_base64 FROM dokumen_chunks WHERE dokumen_id = ? ORDER BY chunk_index ASC')
      .bind(dokId)
      .all<{ data_base64: string }>();

    if (chunksRes.results.length === 0) {
      return jsonResponse({ error: 'Isi berkas tidak ditemukan di database.' }, 404);
    }

    const fullBase64 = chunksRes.results.map((c) => c.data_base64).join('');
    const bytes = base64ToUint8Array(fullBase64);
    const safeMime = ALLOWED_MIME_TYPES.has(meta.mime_type) ? meta.mime_type : 'application/octet-stream';

    return new Response(bytes.buffer as ArrayBuffer, {
      status: 200,
      headers: {
        'Content-Type': safeMime,
        'X-Content-Type-Options': 'nosniff',
        'Cache-Control': 'private, no-store',
      },
    });
  }

  // Delete Dokumen
  const dokDeleteMatch = path.match(/^\/api\/dokumen\/([^/]+)$/);
  if (dokDeleteMatch && method === 'DELETE') {
    const dokId = decodeURIComponent(dokDeleteMatch[1]);
    const meta = await db.prepare('SELECT pegawai_id FROM dokumen WHERE id = ?').bind(dokId).first<{ pegawai_id: string }>();
    if (!meta) return jsonResponse({ error: 'Dokumen tidak ditemukan.' }, 404);
    if (auth.roleAkun !== 'admin' && meta.pegawai_id !== auth.pegawaiId) {
      return jsonResponse({ error: 'Tidak memiliki izin menghapus berkas ini.' }, 403);
    }
    await db.prepare('DELETE FROM dokumen WHERE id = ?').bind(dokId).run();
    return jsonResponse({ ok: true });
  }

  // Add Cuti / Ijin
  if (path === '/api/cuti' && method === 'POST') {
    const body = (await request.json().catch(() => null)) as Omit<PengajuanCuti, 'id' | 'createdAt'> | null;
    if (!body?.pegawaiId || !body?.jenisCuti || !body?.tanggalMulai || !body?.tanggalSelesai) {
      return jsonResponse({ error: 'Data pengajuan cuti/ijin tidak lengkap.' }, 400);
    }
    if (auth.roleAkun !== 'admin' && body.pegawaiId !== auth.pegawaiId) {
      return jsonResponse({ error: 'Tidak memiliki izin mengajukan cuti atas nama pegawai lain.' }, 403);
    }

    const id = `cuti-${Date.now().toString(36)}-${crypto.getRandomValues(new Uint8Array(2))[0].toString(16)}`;
    const now = new Date().toISOString();
    const status: StatusCuti = auth.roleAkun === 'admin' ? body.status ?? 'Menunggu' : 'Menunggu';

    await db
      .prepare(
        `INSERT INTO cuti (
          id, pegawai_id, kategori, jenis_cuti, tanggal_mulai, tanggal_selesai,
          jumlah_hari, jam_ijin, keterangan, status, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .bind(
        id,
        body.pegawaiId,
        body.kategori === 'Ijin' ? 'Ijin' : 'Cuti',
        body.jenisCuti,
        body.tanggalMulai,
        body.tanggalSelesai,
        Number(body.jumlahHari) || 1,
        body.jamIjin ?? null,
        (body.keterangan ?? '').trim(),
        status,
        now
      )
      .run();

    const row = await db.prepare('SELECT * FROM cuti WHERE id = ?').bind(id).first<CutiRow>();
    return jsonResponse({ ok: true, cuti: row ? mapCutiRow(row) : null }, 201);
  }

  // Update Status Cuti (Admin)
  const cutiStatusMatch = path.match(/^\/api\/cuti\/([^/]+)\/status$/);
  if (cutiStatusMatch && method === 'PATCH') {
    if (auth.roleAkun !== 'admin') {
      return jsonResponse({ error: 'Hanya Admin Tata Usaha yang dapat menyetujui/menolak cuti.' }, 403);
    }
    const cutiId = decodeURIComponent(cutiStatusMatch[1]);
    const body = (await request.json().catch(() => null)) as { status?: StatusCuti } | null;
    if (!body?.status || !['Menunggu', 'Disetujui', 'Selesai', 'Ditolak'].includes(body.status)) {
      return jsonResponse({ error: 'Status pengajuan tidak valid.' }, 400);
    }
    await db.prepare('UPDATE cuti SET status = ? WHERE id = ?').bind(body.status, cutiId).run();
    return jsonResponse({ ok: true });
  }

  // Delete Cuti
  const cutiDeleteMatch = path.match(/^\/api\/cuti\/([^/]+)$/);
  if (cutiDeleteMatch && method === 'DELETE') {
    const cutiId = decodeURIComponent(cutiDeleteMatch[1]);
    const existing = await db
      .prepare('SELECT pegawai_id, status FROM cuti WHERE id = ?')
      .bind(cutiId)
      .first<{ pegawai_id: string; status: StatusCuti }>();
    if (!existing) return jsonResponse({ error: 'Pengajuan cuti tidak ditemukan.' }, 404);

    if (auth.roleAkun !== 'admin') {
      if (existing.pegawai_id !== auth.pegawaiId || existing.status !== 'Menunggu') {
        return jsonResponse({ error: 'Hanya dapat membatalkan pengajuan milik sendiri yang masih Menunggu.' }, 403);
      }
    }
    await db.prepare('DELETE FROM cuti WHERE id = ?').bind(cutiId).run();
    return jsonResponse({ ok: true });
  }

  // Admin: Reset database to seed
  if (path === '/api/admin/reset' && method === 'POST') {
    if (auth.roleAkun !== 'admin') {
      return jsonResponse({ error: 'Hanya Admin yang dapat menyetel ulang basis data.' }, 403);
    }
    await db.batch([
      db.prepare('DELETE FROM dokumen_chunks'),
      db.prepare('DELETE FROM dokumen'),
      db.prepare('DELETE FROM cuti'),
      db.prepare('DELETE FROM sessions'),
      db.prepare('DELETE FROM pegawai'),
    ]);
    await seedInitialData(db);
    return jsonResponse({ ok: true });
  }

  // Admin: Import JSON backup into D1
  if (path === '/api/admin/import' && method === 'POST') {
    if (auth.roleAkun !== 'admin') {
      return jsonResponse({ error: 'Hanya Admin yang dapat memulihkan cadangan JSON ke database.' }, 403);
    }
    const body = (await request.json().catch(() => null)) as {
      pegawai?: Pegawai[];
      cuti?: PengajuanCuti[];
    } | null;

    if (!Array.isArray(body?.pegawai) || !Array.isArray(body?.cuti)) {
      return jsonResponse({ error: 'Struktur JSON cadangan tidak valid.' }, 400);
    }

    const statements: D1PreparedStatement[] = [];
    for (const p of body.pegawai) {
      if (!p.id || !p.userId || !p.nama) continue;
      const pwHash = await hashPassword((p.password || 'pegawai123').trim(), 2000);
      statements.push(
        db
          .prepare(
            `INSERT INTO pegawai (
              id, user_id, password_hash, role_akun, nip, nik, no_kk, nama,
              tempat_lahir, tanggal_lahir, jenis_kelamin, pendidikan_terakhir,
              status_kepegawaian, pangkat_golongan, jabatan, rumpun_profesi, unit_kerja,
              tmt_masuk, tmt_pangkat_terakhir, nomor_sk_pangkat_terakhir, tmt_kenaikan_pangkat_berikutnya,
              tmt_kgb_terakhir, tmt_kgb_berikutnya, status_aktif, no_telepon, email, alamat,
              wajib_str_sip, str_nomor, str_berlaku, str_seumur_hidup, sip_nomor, sip_berlaku,
              jatah_cuti_tahunan, riwayat_diklat_json, catatan, updated_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            ON CONFLICT(id) DO UPDATE SET
              user_id = excluded.user_id,
              role_akun = excluded.role_akun,
              nip = excluded.nip,
              nik = excluded.nik,
              no_kk = excluded.no_kk,
              nama = excluded.nama,
              tempat_lahir = excluded.tempat_lahir,
              tanggal_lahir = excluded.tanggal_lahir,
              jenis_kelamin = excluded.jenis_kelamin,
              pendidikan_terakhir = excluded.pendidikan_terakhir,
              status_kepegawaian = excluded.status_kepegawaian,
              pangkat_golongan = excluded.pangkat_golongan,
              jabatan = excluded.jabatan,
              rumpun_profesi = excluded.rumpun_profesi,
              unit_kerja = excluded.unit_kerja,
              tmt_masuk = excluded.tmt_masuk,
              tmt_pangkat_terakhir = excluded.tmt_pangkat_terakhir,
              nomor_sk_pangkat_terakhir = excluded.nomor_sk_pangkat_terakhir,
              tmt_kenaikan_pangkat_berikutnya = excluded.tmt_kenaikan_pangkat_berikutnya,
              tmt_kgb_terakhir = excluded.tmt_kgb_terakhir,
              tmt_kgb_berikutnya = excluded.tmt_kgb_berikutnya,
              status_aktif = excluded.status_aktif,
              no_telepon = excluded.no_telepon,
              email = excluded.email,
              alamat = excluded.alamat,
              wajib_str_sip = excluded.wajib_str_sip,
              str_nomor = excluded.str_nomor,
              str_berlaku = excluded.str_berlaku,
              str_seumur_hidup = excluded.str_seumur_hidup,
              sip_nomor = excluded.sip_nomor,
              sip_berlaku = excluded.sip_berlaku,
              jatah_cuti_tahunan = excluded.jatah_cuti_tahunan,
              riwayat_diklat_json = excluded.riwayat_diklat_json,
              catatan = excluded.catatan,
              updated_at = excluded.updated_at`
          )
          .bind(
            p.id,
            p.userId,
            pwHash,
            p.roleAkun === 'admin' ? 'admin' : 'karyawan',
            p.nip ?? '',
            p.nik ?? '',
            p.noKK ?? '',
            p.nama,
            p.tempatLahir ?? 'Pacitan',
            p.tanggalLahir ?? '1990-01-01',
            p.jenisKelamin ?? 'Perempuan',
            p.pendidikanTerakhir ?? '-',
            p.statusKepegawaian ?? 'PPPK',
            p.pangkatGolongan ?? 'Non-Golongan',
            p.jabatan ?? 'Staf Pelaksana',
            p.rumpunProfesi ?? 'Tata Usaha & Penunjang',
            p.unitKerja ?? 'Poli Umum',
            p.tmtMasuk ?? new Date().toISOString().slice(0, 10),
            p.tmtPangkatTerakhir ?? null,
            p.nomorSkPangkatTerakhir ?? null,
            p.tmtKenaikanPangkatBerikutnya ?? null,
            p.tmtKgbTerakhir ?? null,
            p.tmtKgbBerikutnya ?? null,
            p.statusAktif ?? 'Aktif',
            p.noTelepon ?? '',
            p.email ?? '',
            p.alamat ?? '',
            p.wajibStrSip ? 1 : 0,
            p.strNomor ?? null,
            p.strBerlaku ?? null,
            p.strSeumurHidup ? 1 : 0,
            p.sipNomor ?? null,
            p.sipBerlaku ?? null,
            Number(p.jatahCutiTahunan) || 12,
            JSON.stringify(p.riwayatDiklat ?? []),
            p.catatan ?? null,
            p.updatedAt ?? new Date().toISOString()
          )
      );
    }

    for (const c of body.cuti) {
      if (!c.id || !c.pegawaiId) continue;
      statements.push(
        db
          .prepare(
            `INSERT OR REPLACE INTO cuti (
              id, pegawai_id, kategori, jenis_cuti, tanggal_mulai, tanggal_selesai,
              jumlah_hari, jam_ijin, keterangan, status, created_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
          )
          .bind(
            c.id,
            c.pegawaiId,
            c.kategori === 'Ijin' ? 'Ijin' : 'Cuti',
            c.jenisCuti,
            c.tanggalMulai,
            c.tanggalSelesai,
            Number(c.jumlahHari) || 1,
            c.jamIjin ?? null,
            c.keterangan ?? '',
            c.status ?? 'Menunggu',
            c.createdAt ?? new Date().toISOString()
          )
      );
    }

    if (statements.length > 0) {
      await db.batch(statements);
    }

    const payload = await buildBootstrapPayload(db, auth);
    return jsonResponse({ ok: true, count: payload.pegawai.length, ...payload });
  }

  return jsonResponse({ error: 'Endpoint API tidak ditemukan.' }, 404);
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    if (url.pathname.startsWith('/api/')) {
      return handleApiRequest(request, env);
    }
    return env.ASSETS.fetch(request);
  },
};

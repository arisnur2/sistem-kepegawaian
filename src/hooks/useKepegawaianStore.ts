import { useCallback, useEffect, useState } from 'react';
import { INITIAL_STORE, SEED_PEGAWAI } from '../data/seedData';
import {
  DiklatRecord,
  DokumenPegawai,
  KategoriDokumen,
  KepegawaianDataStore,
  Pegawai,
  PengajuanCuti,
  StatusCuti,
  StatusKepegawaian,
  UnitKerja,
} from '../types/kepegawaian';
import {
  clearAllDocumentFiles,
  deleteDocumentFile,
  saveDocumentFile,
} from '../utils/documentStorage';
import { decodePegawaiSyncToken } from '../utils/syncUtils';

const STORAGE_KEY = 'simpeg_puskesmas_kebonagung_pacitan_v1';
const SESSION_KEY = 'simpeg_puskesmas_kebonagung_session_v1';

function migrateStore(rawObj: Partial<KepegawaianDataStore>): KepegawaianDataStore {
  const seedById = new Map(SEED_PEGAWAI.map((p) => [p.id, p]));
  const pegawai = (rawObj.pegawai ?? INITIAL_STORE.pegawai).map((p, idx) => {
    const seed = seedById.get(p.id);
    return {
      ...p,
      userId: p.userId ?? seed?.userId ?? `pegawai${idx + 1}`,
      password: p.password ?? seed?.password ?? 'pegawai123',
      roleAkun: p.roleAkun ?? seed?.roleAkun ?? 'karyawan',
      noKK: p.noKK ?? seed?.noKK ?? '',
    };
  });

  // Pastikan akun default admin & karyawan selalu tersedia walau cache lama sudah ada
  const requiredDefaults = SEED_PEGAWAI.filter(
    (s) => s.id === 'peg-admin-tu' || s.id === 'peg-karyawan-default'
  );
  const existingUserIds = new Set(pegawai.map((p) => p.userId.trim().toLowerCase()));
  const existingIds = new Set(pegawai.map((p) => p.id));
  const missingDefaults = requiredDefaults.filter(
    (def) => !existingIds.has(def.id) && !existingUserIds.has(def.userId.trim().toLowerCase())
  );
  const mergedPegawai = missingDefaults.length > 0 ? [...missingDefaults, ...pegawai] : pegawai;

  const cuti = (rawObj.cuti ?? INITIAL_STORE.cuti).map((c) => ({
    ...c,
    kategori:
      c.kategori ??
      (c.jenisCuti?.startsWith('Ijin') ? ('Ijin' as const) : ('Cuti' as const)),
  }));

  const dokumen = Array.isArray(rawObj.dokumen) ? rawObj.dokumen : [];

  return {
    pegawai: mergedPegawai,
    cuti,
    dokumen,
    lastUpdated: rawObj.lastUpdated ?? new Date().toISOString(),
  };
}

function loadInitialStore(): KepegawaianDataStore {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return INITIAL_STORE;
    const parsed = JSON.parse(raw) as Partial<KepegawaianDataStore>;
    if (!Array.isArray(parsed.pegawai) || !Array.isArray(parsed.cuti)) {
      return INITIAL_STORE;
    }
    return migrateStore(parsed);
  } catch {
    return INITIAL_STORE;
  }
}

function loadSessionPegawaiId(): string | null {
  try {
    return localStorage.getItem(SESSION_KEY);
  } catch {
    return null;
  }
}

export function useKepegawaianStore() {
  const [store, setStore] = useState<KepegawaianDataStore>(loadInitialStore);
  const [sessionPegawaiId, setSessionPegawaiId] = useState<string | null>(loadSessionPegawaiId);

  const [syncedAccountInfo, setSyncedAccountInfo] = useState<{
    nama: string;
    userId: string;
  } | null>(null);

  const persistNow = useCallback((next: KepegawaianDataStore) => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch (error) {
      console.error('Gagal menyimpan data ke localStorage:', error);
    }
  }, []);

  useEffect(() => {
    const hash = window.location.hash;
    if (!hash.startsWith('#akun=')) return;
    const token = hash.slice('#akun='.length).trim();
    const imported = decodePegawaiSyncToken(token);
    if (!imported) return;

    setStore((prev) => {
      const normalizedUid = imported.userId.trim().toLowerCase();
      const existingIndex = prev.pegawai.findIndex(
        (p) => p.id === imported.id || p.userId.trim().toLowerCase() === normalizedUid
      );
      const nextPegawai =
        existingIndex >= 0
          ? prev.pegawai.map((p, idx) => (idx === existingIndex ? imported : p))
          : [imported, ...prev.pegawai];
      const next: KepegawaianDataStore = {
        ...prev,
        pegawai: nextPegawai,
        lastUpdated: new Date().toISOString(),
      };
      persistNow(next);
      return next;
    });

    setSyncedAccountInfo({ nama: imported.nama, userId: imported.userId });
    window.history.replaceState(null, '', window.location.pathname + window.location.search);
  }, [persistNow]);

  useEffect(() => {
    persistNow(store);
  }, [store, persistNow]);

  useEffect(() => {
    try {
      if (sessionPegawaiId) {
        localStorage.setItem(SESSION_KEY, sessionPegawaiId);
      } else {
        localStorage.removeItem(SESSION_KEY);
      }
    } catch (error) {
      console.error('Gagal menyimpan sesi login:', error);
    }
  }, [sessionPegawaiId]);

  const currentUser =
    store.pegawai.find((p) => p.id === sessionPegawaiId) ?? null;

  const login = useCallback(
    (identifier: string, password: string): { ok: boolean; user?: Pegawai; error?: string } => {
      const normalized = identifier.trim().toLowerCase();
      const normalizedCompact = normalized.replace(/\s+/g, '');
      const cleanPassword = password.trim();

      const matchingAccounts = store.pegawai.filter((p) => {
        const matchUserId = p.userId.trim().toLowerCase() === normalized;
        const matchEmail = Boolean(p.email) && p.email.trim().toLowerCase() === normalized;
        const matchNip =
          Boolean(p.nip) && p.nip.trim().toLowerCase().replace(/\s+/g, '') === normalizedCompact;
        const matchNik =
          Boolean(p.nik) && p.nik.trim().toLowerCase().replace(/\s+/g, '') === normalizedCompact;
        return matchUserId || matchEmail || matchNip || matchNik;
      });

      if (matchingAccounts.length === 0) {
        return {
          ok: false,
          error: `Akun "${identifier.trim()}" belum ada di perangkat ini (tersimpan ${store.pegawai.length} akun lokal). Jika akun baru dibuat di perangkat/URL lain, minta Admin kirim Link Login HP atau pulihkan file cadangan JSON di bawah.`,
        };
      }

      const matched = matchingAccounts.find((p) => p.password.trim() === cleanPassword);

      if (!matched) {
        return {
          ok: false,
          error: `Password untuk akun ${matchingAccounts[0].nama} tidak sesuai.`,
        };
      }

      setSessionPegawaiId(matched.id);
      try {
        localStorage.setItem(SESSION_KEY, matched.id);
      } catch {
        // ignore storage quota errors
      }
      return { ok: true, user: matched };
    },
    [store.pegawai]
  );

  const logout = useCallback(() => {
    setSessionPegawaiId(null);
  }, []);

  const registerKaryawan = useCallback(
    (params: {
      nama: string;
      nipAtauNik: string;
      password: string;
      jabatan?: string;
      unitKerja?: UnitKerja;
      statusKepegawaian?: StatusKepegawaian;
    }): { ok: boolean; user?: Pegawai; error?: string } => {
      const cleanNama = params.nama.trim();
      const cleanIdentifier = params.nipAtauNik.trim();
      const compactIdentifier = cleanIdentifier.replace(/\s+/g, '').toLowerCase();
      const cleanPassword = params.password.trim();

      if (!cleanNama || !cleanIdentifier) {
        return { ok: false, error: 'Nama lengkap dan NIP/NIK wajib diisi.' };
      }
      if (cleanPassword.length < 6) {
        return { ok: false, error: 'Password minimal 6 karakter.' };
      }

      const duplicate = store.pegawai.find((p) => {
        const uid = p.userId.trim().toLowerCase();
        const nip = p.nip.trim().replace(/\s+/g, '').toLowerCase();
        const nik = p.nik.trim().replace(/\s+/g, '').toLowerCase();
        return uid === cleanIdentifier.toLowerCase() || nip === compactIdentifier || (Boolean(nik) && nik === compactIdentifier);
      });

      if (duplicate) {
        return {
          ok: false,
          error: `NIP/NIK "${cleanIdentifier}" sudah terdaftar atas nama ${duplicate.nama}. Silakan langsung masuk melalui tab Masuk Akun.`,
        };
      }

      const is16DigitNik = /^\d{16}$/.test(compactIdentifier);
      const status = params.statusKepegawaian ?? 'PPPK';
      const newPegawai: Pegawai = {
        id: `peg-${Date.now().toString(36)}`,
        userId: cleanIdentifier,
        password: cleanPassword,
        roleAkun: 'karyawan',
        nip: cleanIdentifier,
        nik: is16DigitNik ? compactIdentifier : '',
        noKK: '',
        nama: cleanNama,
        tempatLahir: 'Pacitan',
        tanggalLahir: '1992-01-01',
        jenisKelamin: 'Perempuan',
        pendidikanTerakhir: '-',
        statusKepegawaian: status,
        pangkatGolongan:
          status === 'BLUD' || status === 'Kontrak Daerah' ? 'Non-Golongan' : 'Golongan VII',
        jabatan: params.jabatan?.trim() || 'Staf Pelaksana',
        rumpunProfesi: 'Tata Usaha & Penunjang',
        unitKerja: params.unitKerja ?? 'Poli Umum',
        tmtMasuk: new Date().toISOString().slice(0, 10),
        statusAktif: 'Aktif',
        noTelepon: '',
        email: '',
        alamat: 'Kec. Kebonagung, Kab. Pacitan',
        wajibStrSip: false,
        jatahCutiTahunan: 12,
        riwayatDiklat: [],
        updatedAt: new Date().toISOString(),
      };

      setStore((prev) => {
        const next: KepegawaianDataStore = {
          ...prev,
          pegawai: [newPegawai, ...prev.pegawai],
          lastUpdated: new Date().toISOString(),
        };
        persistNow(next);
        return next;
      });

      setSessionPegawaiId(newPegawai.id);
      try {
        localStorage.setItem(SESSION_KEY, newPegawai.id);
      } catch {
        // ignore storage quota errors
      }

      return { ok: true, user: newPegawai };
    },
    [store.pegawai, persistNow]
  );

  const addPegawai = useCallback(
    (data: Omit<Pegawai, 'id' | 'updatedAt'>) => {
      const newPegawai: Pegawai = {
        ...data,
        id: `peg-${Date.now().toString(36)}`,
        updatedAt: new Date().toISOString(),
      };
      setStore((prev) => {
        const next: KepegawaianDataStore = {
          ...prev,
          pegawai: [newPegawai, ...prev.pegawai],
          lastUpdated: new Date().toISOString(),
        };
        persistNow(next);
        return next;
      });
      return newPegawai;
    },
    [persistNow]
  );

  const updatePegawai = useCallback(
    (id: string, updates: Partial<Pegawai>) => {
      setStore((prev) => {
        const next: KepegawaianDataStore = {
          ...prev,
          pegawai: prev.pegawai.map((p) =>
            p.id === id ? { ...p, ...updates, updatedAt: new Date().toISOString() } : p
          ),
          lastUpdated: new Date().toISOString(),
        };
        persistNow(next);
        return next;
      });
    },
    [persistNow]
  );

  const deletePegawai = useCallback(
    (id: string) => {
      setStore((prev) => {
        const docsToDelete = prev.dokumen.filter((d) => d.pegawaiId === id);
        docsToDelete.forEach((d) => {
          deleteDocumentFile(d.id).catch(() => {});
        });
        const next: KepegawaianDataStore = {
          ...prev,
          pegawai: prev.pegawai.filter((p) => p.id !== id),
          cuti: prev.cuti.filter((c) => c.pegawaiId !== id),
          dokumen: prev.dokumen.filter((d) => d.pegawaiId !== id),
          lastUpdated: new Date().toISOString(),
        };
        persistNow(next);
        return next;
      });
    },
    [persistNow]
  );

  const addDiklat = useCallback(
    (pegawaiId: string, diklat: Omit<DiklatRecord, 'id'>) => {
      const newDiklat: DiklatRecord = {
        ...diklat,
        id: `dik-${Date.now().toString(36)}`,
      };
      setStore((prev) => {
        const next: KepegawaianDataStore = {
          ...prev,
          pegawai: prev.pegawai.map((p) =>
            p.id === pegawaiId
              ? {
                  ...p,
                  riwayatDiklat: [newDiklat, ...p.riwayatDiklat],
                  updatedAt: new Date().toISOString(),
                }
              : p
          ),
          lastUpdated: new Date().toISOString(),
        };
        persistNow(next);
        return next;
      });
    },
    [persistNow]
  );

  const deleteDiklat = useCallback(
    (pegawaiId: string, diklatId: string) => {
      setStore((prev) => {
        const next: KepegawaianDataStore = {
          ...prev,
          pegawai: prev.pegawai.map((p) =>
            p.id === pegawaiId
              ? {
                  ...p,
                  riwayatDiklat: p.riwayatDiklat.filter((d) => d.id !== diklatId),
                  updatedAt: new Date().toISOString(),
                }
              : p
          ),
          lastUpdated: new Date().toISOString(),
        };
        persistNow(next);
        return next;
      });
    },
    [persistNow]
  );

  const uploadDokumen = useCallback(
    async (params: {
      pegawaiId: string;
      kategori: KategoriDokumen;
      namaDokumen: string;
      nomorDokumen?: string;
      file: File;
      uploadedBy: string;
    }): Promise<DokumenPegawai> => {
      const id = `dok-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
      await saveDocumentFile(id, params.file);
      const record: DokumenPegawai = {
        id,
        pegawaiId: params.pegawaiId,
        kategori: params.kategori,
        namaDokumen: params.namaDokumen.trim(),
        nomorDokumen: params.nomorDokumen?.trim() || undefined,
        fileName: params.file.name,
        mimeType: params.file.type || 'application/octet-stream',
        fileSize: params.file.size,
        uploadedAt: new Date().toISOString(),
        uploadedBy: params.uploadedBy,
      };
      setStore((prev) => {
        const next: KepegawaianDataStore = {
          ...prev,
          dokumen: [record, ...prev.dokumen],
          lastUpdated: new Date().toISOString(),
        };
        persistNow(next);
        return next;
      });
      return record;
    },
    [persistNow]
  );

  const deleteDokumen = useCallback(
    async (dokumenId: string) => {
      await deleteDocumentFile(dokumenId).catch(() => {});
      setStore((prev) => {
        const next: KepegawaianDataStore = {
          ...prev,
          dokumen: prev.dokumen.filter((d) => d.id !== dokumenId),
          lastUpdated: new Date().toISOString(),
        };
        persistNow(next);
        return next;
      });
    },
    [persistNow]
  );

  const addCuti = useCallback(
    (data: Omit<PengajuanCuti, 'id' | 'createdAt'>) => {
      const newCuti: PengajuanCuti = {
        ...data,
        id: `cuti-${Date.now().toString(36)}`,
        createdAt: new Date().toISOString(),
      };
      setStore((prev) => {
        const next: KepegawaianDataStore = {
          ...prev,
          cuti: [newCuti, ...prev.cuti],
          lastUpdated: new Date().toISOString(),
        };
        persistNow(next);
        return next;
      });
      return newCuti;
    },
    [persistNow]
  );

  const updateStatusCuti = useCallback(
    (cutiId: string, status: StatusCuti) => {
      setStore((prev) => {
        const next: KepegawaianDataStore = {
          ...prev,
          cuti: prev.cuti.map((c) => (c.id === cutiId ? { ...c, status } : c)),
          lastUpdated: new Date().toISOString(),
        };
        persistNow(next);
        return next;
      });
    },
    [persistNow]
  );

  const deleteCuti = useCallback(
    (cutiId: string) => {
      setStore((prev) => {
        const next: KepegawaianDataStore = {
          ...prev,
          cuti: prev.cuti.filter((c) => c.id !== cutiId),
          lastUpdated: new Date().toISOString(),
        };
        persistNow(next);
        return next;
      });
    },
    [persistNow]
  );

  const importJsonStore = useCallback(
    (rawJson: string): { ok: boolean; error?: string; count?: number } => {
      try {
        const parsed = JSON.parse(rawJson) as Partial<KepegawaianDataStore>;
        if (!Array.isArray(parsed.pegawai) || !Array.isArray(parsed.cuti)) {
          return { ok: false, error: 'Struktur file JSON tidak sesuai format cadangan SIMPEG.' };
        }
        const migrated = migrateStore(parsed);
        setStore(migrated);
        persistNow(migrated);
        return { ok: true, count: migrated.pegawai.length };
      } catch {
        return { ok: false, error: 'File JSON rusak atau tidak dapat dibaca.' };
      }
    },
    [persistNow]
  );

  const resetToSeed = useCallback(() => {
    clearAllDocumentFiles().catch(() => {});
    const next: KepegawaianDataStore = {
      ...INITIAL_STORE,
      lastUpdated: new Date().toISOString(),
    };
    setStore(next);
    persistNow(next);
  }, [persistNow]);

  return {
    pegawai: store.pegawai,
    cuti: store.cuti,
    dokumen: store.dokumen,
    lastUpdated: store.lastUpdated,
    currentUser,
    syncedAccountInfo,
    clearSyncedAccountInfo: () => setSyncedAccountInfo(null),
    login,
    logout,
    registerKaryawan,
    addPegawai,
    updatePegawai,
    deletePegawai,
    addDiklat,
    deleteDiklat,
    uploadDokumen,
    deleteDokumen,
    addCuti,
    updateStatusCuti,
    deleteCuti,
    importJsonStore,
    resetToSeed,
  };
}

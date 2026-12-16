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
} from '../types/kepegawaian';
import {
  clearAllDocumentFiles,
  deleteDocumentFile,
  saveDocumentFile,
} from '../utils/documentStorage';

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

  const cuti = (rawObj.cuti ?? INITIAL_STORE.cuti).map((c) => ({
    ...c,
    kategori:
      c.kategori ??
      (c.jenisCuti?.startsWith('Ijin') ? ('Ijin' as const) : ('Cuti' as const)),
  }));

  const dokumen = Array.isArray(rawObj.dokumen) ? rawObj.dokumen : [];

  return {
    pegawai,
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

  const persistNow = useCallback((next: KepegawaianDataStore) => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch (error) {
      console.error('Gagal menyimpan data ke localStorage:', error);
    }
  }, []);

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

      const matched = store.pegawai.find((p) => {
        const matchUserId = p.userId.trim().toLowerCase() === normalized;
        const matchEmail = Boolean(p.email) && p.email.trim().toLowerCase() === normalized;
        const matchNip =
          Boolean(p.nip) && p.nip.trim().toLowerCase().replace(/\s+/g, '') === normalizedCompact;
        const matchPassword = p.password.trim() === cleanPassword;
        return (matchUserId || matchEmail || matchNip) && matchPassword;
      });

      if (!matched) {
        return { ok: false, error: 'User ID / Email / NIP atau Password tidak sesuai.' };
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

  const deletePegawai = useCallback((id: string) => {
    setStore((prev) => {
      const docsToDelete = prev.dokumen.filter((d) => d.pegawaiId === id);
      docsToDelete.forEach((d) => {
        deleteDocumentFile(d.id).catch(() => {});
      });
      return {
        ...prev,
        pegawai: prev.pegawai.filter((p) => p.id !== id),
        cuti: prev.cuti.filter((c) => c.pegawaiId !== id),
        dokumen: prev.dokumen.filter((d) => d.pegawaiId !== id),
        lastUpdated: new Date().toISOString(),
      };
    });
  }, []);

  const addDiklat = useCallback((pegawaiId: string, diklat: Omit<DiklatRecord, 'id'>) => {
    const newDiklat: DiklatRecord = {
      ...diklat,
      id: `dik-${Date.now().toString(36)}`,
    };
    setStore((prev) => ({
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
    }));
  }, []);

  const deleteDiklat = useCallback((pegawaiId: string, diklatId: string) => {
    setStore((prev) => ({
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
    }));
  }, []);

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
      setStore((prev) => ({
        ...prev,
        dokumen: [record, ...prev.dokumen],
        lastUpdated: new Date().toISOString(),
      }));
      return record;
    },
    []
  );

  const deleteDokumen = useCallback(async (dokumenId: string) => {
    await deleteDocumentFile(dokumenId).catch(() => {});
    setStore((prev) => ({
      ...prev,
      dokumen: prev.dokumen.filter((d) => d.id !== dokumenId),
      lastUpdated: new Date().toISOString(),
    }));
  }, []);

  const addCuti = useCallback((data: Omit<PengajuanCuti, 'id' | 'createdAt'>) => {
    const newCuti: PengajuanCuti = {
      ...data,
      id: `cuti-${Date.now().toString(36)}`,
      createdAt: new Date().toISOString(),
    };
    setStore((prev) => ({
      ...prev,
      cuti: [newCuti, ...prev.cuti],
      lastUpdated: new Date().toISOString(),
    }));
    return newCuti;
  }, []);

  const updateStatusCuti = useCallback((cutiId: string, status: StatusCuti) => {
    setStore((prev) => ({
      ...prev,
      cuti: prev.cuti.map((c) => (c.id === cutiId ? { ...c, status } : c)),
      lastUpdated: new Date().toISOString(),
    }));
  }, []);

  const deleteCuti = useCallback((cutiId: string) => {
    setStore((prev) => ({
      ...prev,
      cuti: prev.cuti.filter((c) => c.id !== cutiId),
      lastUpdated: new Date().toISOString(),
    }));
  }, []);

  const importJsonStore = useCallback((rawJson: string): { ok: boolean; error?: string } => {
    try {
      const parsed = JSON.parse(rawJson) as Partial<KepegawaianDataStore>;
      if (!Array.isArray(parsed.pegawai) || !Array.isArray(parsed.cuti)) {
        return { ok: false, error: 'Struktur file JSON tidak sesuai format cadangan SIMPEG.' };
      }
      setStore(migrateStore(parsed));
      return { ok: true };
    } catch {
      return { ok: false, error: 'File JSON rusak atau tidak dapat dibaca.' };
    }
  }, []);

  const resetToSeed = useCallback(() => {
    clearAllDocumentFiles().catch(() => {});
    setStore({
      ...INITIAL_STORE,
      lastUpdated: new Date().toISOString(),
    });
  }, []);

  return {
    pegawai: store.pegawai,
    cuti: store.cuti,
    dokumen: store.dokumen,
    lastUpdated: store.lastUpdated,
    currentUser,
    login,
    logout,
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

import { useCallback, useEffect, useRef, useState } from 'react';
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
  apiFetch,
  blobToBase64,
  prepareFileForD1Upload,
  setApiSessionToken,
  setD1ModeActive,
} from '../utils/apiClient';
import {
  clearAllDocumentFiles,
  deleteDocumentFile,
  saveDocumentFile,
} from '../utils/documentStorage';
import { decodePegawaiSyncToken } from '../utils/syncUtils';
import type { BulkImportSummary } from '../utils/excelPegawai';

const STORAGE_KEY = 'simpeg_puskesmas_kebonagung_pacitan_v1';
const SESSION_KEY = 'simpeg_puskesmas_kebonagung_session_v1';
const SYNC_SETTINGS_KEY = 'simpeg_puskesmas_kebonagung_sync_v1';

export type StorageMode = 'checking' | 'd1' | 'local';
export type SyncIntervalSeconds = 10 | 15 | 30 | 60;

export interface SyncSettings {
  enabled: boolean;
  intervalSeconds: SyncIntervalSeconds;
  syncOnFocus: boolean;
}

const DEFAULT_SYNC_SETTINGS: SyncSettings = {
  enabled: true,
  intervalSeconds: 15,
  syncOnFocus: true,
};

function loadSyncSettings(): SyncSettings {
  try {
    const raw = localStorage.getItem(SYNC_SETTINGS_KEY);
    if (!raw) return DEFAULT_SYNC_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<SyncSettings>;
    const validIntervals: SyncIntervalSeconds[] = [10, 15, 30, 60];
    return {
      enabled: typeof parsed.enabled === 'boolean' ? parsed.enabled : true,
      intervalSeconds: validIntervals.includes(parsed.intervalSeconds as SyncIntervalSeconds)
        ? (parsed.intervalSeconds as SyncIntervalSeconds)
        : 15,
      syncOnFocus: typeof parsed.syncOnFocus === 'boolean' ? parsed.syncOnFocus : true,
    };
  } catch {
    return DEFAULT_SYNC_SETTINGS;
  }
}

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
      tmtPangkatTerakhir: p.tmtPangkatTerakhir ?? seed?.tmtPangkatTerakhir,
      nomorSkPangkatTerakhir: p.nomorSkPangkatTerakhir ?? seed?.nomorSkPangkatTerakhir,
      tmtKenaikanPangkatBerikutnya:
        p.tmtKenaikanPangkatBerikutnya ?? seed?.tmtKenaikanPangkatBerikutnya,
      tmtKgbTerakhir: p.tmtKgbTerakhir ?? seed?.tmtKgbTerakhir,
    };
  });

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
  const [storageMode, setStorageMode] = useState<StorageMode>('checking');
  const [store, setStore] = useState<KepegawaianDataStore>(loadInitialStore);
  const [d1CurrentUser, setD1CurrentUser] = useState<Pegawai | null>(null);
  const [localSessionId, setLocalSessionId] = useState<string | null>(loadSessionPegawaiId);
  const [syncSettings, setSyncSettings] = useState<SyncSettings>(loadSyncSettings);
  const [isSyncing, setIsSyncing] = useState(false);
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(null);
  const [syncError, setSyncError] = useState<string | null>(null);
  const syncInFlightRef = useRef(false);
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

  // Deteksi apakah backend Cloudflare D1 (/api/health) aktif
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch('/api/health', { method: 'GET' });
        if (res.ok) {
          const data = (await res.json().catch(() => null)) as { ok?: boolean; mode?: string } | null;
          if (!cancelled && data?.ok && data.mode === 'd1') {
            setD1ModeActive(true);
            setStorageMode('d1');
            return;
          }
        }
      } catch {
        // Fallback ke local mode bila API D1 tidak tersedia (misal preview Vite lokal)
      }
      if (!cancelled) {
        setD1ModeActive(false);
        setStorageMode('local');
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  // Hash #akun=... untuk mode lokal
  useEffect(() => {
    if (storageMode !== 'local') return;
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
  }, [storageMode, persistNow]);

  useEffect(() => {
    if (storageMode === 'local') {
      persistNow(store);
    }
  }, [storageMode, store, persistNow]);

  useEffect(() => {
    if (storageMode !== 'local') return;
    try {
      if (localSessionId) {
        localStorage.setItem(SESSION_KEY, localSessionId);
      } else {
        localStorage.removeItem(SESSION_KEY);
      }
    } catch (error) {
      console.error('Gagal menyimpan sesi login:', error);
    }
  }, [storageMode, localSessionId]);

  const updateSyncSettings = useCallback((patch: Partial<SyncSettings>) => {
    setSyncSettings((prev) => {
      const next: SyncSettings = { ...prev, ...patch };
      try {
        localStorage.setItem(SYNC_SETTINGS_KEY, JSON.stringify(next));
      } catch {
        // ignore storage quota errors
      }
      return next;
    });
  }, []);

  const refreshFromD1 = useCallback(async (): Promise<{
    ok: boolean;
    error?: string;
    counts?: { pegawai: number; cuti: number; dokumen: number };
  }> => {
    if (storageMode !== 'd1' || !d1CurrentUser) {
      return { ok: false, error: 'Sesi D1 belum aktif.' };
    }
    if (syncInFlightRef.current) {
      return { ok: false, error: 'Sinkronisasi sedang berjalan.' };
    }
    syncInFlightRef.current = true;
    setIsSyncing(true);
    try {
      const res = await apiFetch('/api/bootstrap', { method: 'GET' });
      if (!res.ok) {
        const msg =
          res.status === 401
            ? 'Sesi login telah berakhir. Silakan masuk kembali.'
            : 'Gagal menyinkronkan data dengan server D1.';
        setSyncError(msg);
        return { ok: false, error: msg };
      }
      const data = (await res.json()) as {
        ok?: boolean;
        currentUser?: Pegawai;
        pegawai?: Pegawai[];
        cuti?: PengajuanCuti[];
        dokumen?: DokumenPegawai[];
        lastUpdated?: string;
      };
      if (data.ok && Array.isArray(data.pegawai) && Array.isArray(data.cuti)) {
        const docs = Array.isArray(data.dokumen) ? data.dokumen : [];
        setStore({
          pegawai: data.pegawai,
          cuti: data.cuti,
          dokumen: docs,
          lastUpdated: data.lastUpdated ?? new Date().toISOString(),
        });
        if (data.currentUser) {
          setD1CurrentUser(data.currentUser);
        }
        setLastSyncedAt(new Date().toISOString());
        setSyncError(null);
        return {
          ok: true,
          counts: {
            pegawai: data.pegawai.length,
            cuti: data.cuti.length,
            dokumen: docs.length,
          },
        };
      }
      const msg = 'Respon sinkronisasi dari D1 tidak valid.';
      setSyncError(msg);
      return { ok: false, error: msg };
    } catch {
      const msg = 'Koneksi internet terganggu saat menyinkronkan data.';
      setSyncError(msg);
      return { ok: false, error: msg };
    } finally {
      syncInFlightRef.current = false;
      setIsSyncing(false);
    }
  }, [storageMode, d1CurrentUser]);

  const syncFromLocalStorage = useCallback((): {
    ok: boolean;
    counts: { pegawai: number; cuti: number; dokumen: number };
  } => {
    const latest = loadInitialStore();
    setStore(latest);
    setLastSyncedAt(new Date().toISOString());
    setSyncError(null);
    return {
      ok: true,
      counts: {
        pegawai: latest.pegawai.length,
        cuti: latest.cuti.length,
        dokumen: latest.dokumen.length,
      },
    };
  }, []);

  const syncNow = useCallback(async (): Promise<{ ok: boolean; message: string }> => {
    if (storageMode === 'd1') {
      const res = await refreshFromD1();
      if (!res.ok) {
        return { ok: false, message: res.error ?? 'Gagal menyinkronkan data D1.' };
      }
      return {
        ok: true,
        message: `Tersinkron dengan Cloud D1 (${res.counts?.pegawai ?? 0} pegawai, ${res.counts?.cuti ?? 0} cuti, ${res.counts?.dokumen ?? 0} dokumen).`,
      };
    }

    setIsSyncing(true);
    try {
      const res = syncFromLocalStorage();
      return {
        ok: true,
        message: `Data lokal peramban diperbarui (${res.counts.pegawai} pegawai, ${res.counts.cuti} cuti, ${res.counts.dokumen} dokumen).`,
      };
    } finally {
      setIsSyncing(false);
    }
  }, [storageMode, refreshFromD1, syncFromLocalStorage]);

  const currentUser =
    storageMode === 'd1'
      ? d1CurrentUser
      : store.pegawai.find((p) => p.id === localSessionId) ?? null;

  // Mesin sinkronisasi berkala sesuai interval pengguna (D1 lintas perangkat & multi-tab lokal)
  useEffect(() => {
    if (!currentUser || storageMode === 'checking') return;

    const runCycle = () => {
      if (document.visibilityState === 'hidden') return;
      if (storageMode === 'd1') {
        void refreshFromD1();
      } else {
        syncFromLocalStorage();
      }
    };

    const intervalId = syncSettings.enabled
      ? window.setInterval(runCycle, syncSettings.intervalSeconds * 1000)
      : undefined;

    const onFocusOrOnline = () => {
      if (!syncSettings.syncOnFocus) return;
      if (storageMode === 'd1') {
        void refreshFromD1();
      } else {
        syncFromLocalStorage();
      }
    };

    const onVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        onFocusOrOnline();
      }
    };

    const onStorageEvent = (e: StorageEvent) => {
      if (storageMode === 'local' && e.key === STORAGE_KEY) {
        syncFromLocalStorage();
      }
    };

    if (syncSettings.syncOnFocus) {
      window.addEventListener('focus', onFocusOrOnline);
      window.addEventListener('online', onFocusOrOnline);
      document.addEventListener('visibilitychange', onVisibilityChange);
    }
    window.addEventListener('storage', onStorageEvent);

    return () => {
      if (intervalId !== undefined) window.clearInterval(intervalId);
      window.removeEventListener('focus', onFocusOrOnline);
      window.removeEventListener('online', onFocusOrOnline);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      window.removeEventListener('storage', onStorageEvent);
    };
  }, [
    currentUser,
    storageMode,
    syncSettings.enabled,
    syncSettings.intervalSeconds,
    syncSettings.syncOnFocus,
    refreshFromD1,
    syncFromLocalStorage,
  ]);

  const login = useCallback(
    async (
      identifier: string,
      password: string
    ): Promise<{ ok: boolean; user?: Pegawai; error?: string }> => {
      if (storageMode === 'd1') {
        try {
          const res = await apiFetch('/api/auth/login', {
            method: 'POST',
            body: JSON.stringify({ identifier, password }),
          });
          const data = (await res.json().catch(() => null)) as {
            ok?: boolean;
            token?: string;
            currentUser?: Pegawai;
            pegawai?: Pegawai[];
            cuti?: PengajuanCuti[];
            dokumen?: DokumenPegawai[];
            lastUpdated?: string;
            error?: string;
          } | null;

          if (!res.ok || !data?.ok || !data.token || !data.currentUser) {
            return {
              ok: false,
              error: data?.error ?? 'User ID atau Password tidak sesuai.',
            };
          }

          setApiSessionToken(data.token);
          setD1CurrentUser(data.currentUser);
          setStore({
            pegawai: data.pegawai ?? [],
            cuti: data.cuti ?? [],
            dokumen: data.dokumen ?? [],
            lastUpdated: data.lastUpdated ?? new Date().toISOString(),
          });
          setLastSyncedAt(new Date().toISOString());
          setSyncError(null);
          return { ok: true, user: data.currentUser };
        } catch {
          return { ok: false, error: 'Gagal menghubungi server database Cloudflare D1.' };
        }
      }

      // Mode Lokal: Login khusus menggunakan User ID (terpisah dari NIP / NIK)
      const normalized = identifier.trim().toLowerCase();
      const cleanPassword = password.trim();

      const matchingAccounts = store.pegawai.filter(
        (p) => p.userId.trim().toLowerCase() === normalized
      );

      if (matchingAccounts.length === 0) {
        return {
          ok: false,
          error: `User ID "${identifier.trim()}" belum terdaftar di perangkat ini (tersimpan ${store.pegawai.length} akun lokal).`,
        };
      }

      const matched = matchingAccounts.find((p) => p.password.trim() === cleanPassword);
      if (!matched) {
        return {
          ok: false,
          error: `Password untuk akun ${matchingAccounts[0].nama} tidak sesuai.`,
        };
      }

      setLocalSessionId(matched.id);
      try {
        localStorage.setItem(SESSION_KEY, matched.id);
      } catch {
        // ignore storage quota errors
      }
      return { ok: true, user: matched };
    },
    [storageMode, store.pegawai]
  );

  const registerKaryawan = useCallback(
    async (params: {
      nama: string;
      userId: string;
      nip?: string;
      nik?: string;
      nipAtauNik?: string;
      password: string;
      jabatan?: string;
      unitKerja?: UnitKerja;
      statusKepegawaian?: StatusKepegawaian;
    }): Promise<{ ok: boolean; user?: Pegawai; error?: string }> => {
      if (storageMode === 'd1') {
        try {
          const res = await apiFetch('/api/auth/register', {
            method: 'POST',
            body: JSON.stringify(params),
          });
          const data = (await res.json().catch(() => null)) as {
            ok?: boolean;
            token?: string;
            currentUser?: Pegawai;
            pegawai?: Pegawai[];
            cuti?: PengajuanCuti[];
            dokumen?: DokumenPegawai[];
            lastUpdated?: string;
            error?: string;
          } | null;

          if (!res.ok || !data?.ok || !data.token || !data.currentUser) {
            return {
              ok: false,
              error: data?.error ?? 'Gagal mendaftarkan akun karyawan.',
            };
          }

          setApiSessionToken(data.token);
          setD1CurrentUser(data.currentUser);
          setStore({
            pegawai: data.pegawai ?? [],
            cuti: data.cuti ?? [],
            dokumen: data.dokumen ?? [],
            lastUpdated: data.lastUpdated ?? new Date().toISOString(),
          });
          setLastSyncedAt(new Date().toISOString());
          setSyncError(null);
          return { ok: true, user: data.currentUser };
        } catch {
          return { ok: false, error: 'Gagal menghubungi server database Cloudflare D1.' };
        }
      }

      const cleanNama = params.nama.trim();
      const cleanUserId = params.userId.trim();
      const cleanNip = (params.nip ?? params.nipAtauNik ?? '').trim();
      const cleanNik = (params.nik ?? '').trim();
      const compactNip = cleanNip.replace(/\s+/g, '').toLowerCase();
      const compactNik = cleanNik.replace(/\s+/g, '').toLowerCase();
      const cleanPassword = params.password.trim();

      if (!cleanNama || !cleanUserId || !cleanNip) {
        return { ok: false, error: 'Nama lengkap, User ID, dan NIP / NRPTT wajib diisi.' };
      }
      if (cleanUserId.length < 3) {
        return { ok: false, error: 'User ID minimal 3 karakter.' };
      }
      if (cleanPassword.length < 6) {
        return { ok: false, error: 'Password minimal 6 karakter.' };
      }

      const duplicate = store.pegawai.find((p) => {
        const uid = p.userId.trim().toLowerCase();
        const existingNip = p.nip.trim().replace(/\s+/g, '').toLowerCase();
        const existingNik = p.nik.trim().replace(/\s+/g, '').toLowerCase();
        return (
          uid === cleanUserId.toLowerCase() ||
          (Boolean(compactNip) && existingNip === compactNip) ||
          (Boolean(compactNik) && Boolean(existingNik) && existingNik === compactNik)
        );
      });

      if (duplicate) {
        const sameUid = duplicate.userId.trim().toLowerCase() === cleanUserId.toLowerCase();
        const sameNip =
          Boolean(compactNip) &&
          duplicate.nip.trim().replace(/\s+/g, '').toLowerCase() === compactNip;
        return {
          ok: false,
          error: sameUid
            ? `User ID "${cleanUserId}" sudah digunakan. Silakan pilih User ID lain.`
            : sameNip
              ? `NIP "${cleanNip}" sudah terdaftar atas nama ${duplicate.nama}.`
              : `NIK "${cleanNik}" sudah terdaftar atas nama ${duplicate.nama}.`,
        };
      }

      const status = params.statusKepegawaian ?? 'PPPK';
      const newPegawai: Pegawai = {
        id: `peg-${Date.now().toString(36)}`,
        userId: cleanUserId,
        password: cleanPassword,
        roleAkun: 'karyawan',
        nip: cleanNip,
        nik: cleanNik,
        noKK: '',
        nama: cleanNama,
        tempatLahir: 'Pacitan',
        tanggalLahir: '1992-01-01',
        jenisKelamin: 'Perempuan',
        pendidikanTerakhir: '-',
        statusKepegawaian: status,
        pangkatGolongan:
          status === 'PPPK PW' ||
          status === 'BLUD' ||
          status === 'Kontrak Daerah' ||
          status === 'Ponkesdes'
            ? 'Non-Golongan'
            : 'Golongan VII',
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

      setLocalSessionId(newPegawai.id);
      try {
        localStorage.setItem(SESSION_KEY, newPegawai.id);
      } catch {
        // ignore storage quota errors
      }
      return { ok: true, user: newPegawai };
    },
    [storageMode, store.pegawai, persistNow]
  );

  const logout = useCallback(async () => {
    if (storageMode === 'd1') {
      await apiFetch('/api/auth/logout', { method: 'POST' }).catch(() => {});
      setApiSessionToken(null);
      setD1CurrentUser(null);
      return;
    }
    setLocalSessionId(null);
  }, [storageMode]);

  const addPegawai = useCallback(
    async (data: Omit<Pegawai, 'id' | 'updatedAt'>): Promise<Pegawai> => {
      if (storageMode === 'd1') {
        const res = await apiFetch('/api/pegawai', {
          method: 'POST',
          body: JSON.stringify(data),
        });
        const body = (await res.json().catch(() => null)) as {
          ok?: boolean;
          pegawai?: Pegawai;
          error?: string;
        } | null;
        if (!res.ok || !body?.ok || !body.pegawai) {
          throw new Error(body?.error ?? 'Gagal menyimpan data pegawai ke D1.');
        }
        const created = body.pegawai;
        setStore((prev) => ({
          ...prev,
          pegawai: [created, ...prev.pegawai],
          lastUpdated: new Date().toISOString(),
        }));
        return created;
      }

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
    [storageMode, persistNow]
  );

  const updatePegawai = useCallback(
    async (id: string, updates: Partial<Pegawai>) => {
      if (storageMode === 'd1') {
        const res = await apiFetch(`/api/pegawai/${encodeURIComponent(id)}`, {
          method: 'PUT',
          body: JSON.stringify(updates),
        });
        const body = (await res.json().catch(() => null)) as {
          ok?: boolean;
          pegawai?: Pegawai;
          error?: string;
        } | null;
        if (!res.ok || !body?.ok || !body.pegawai) {
          throw new Error(body?.error ?? 'Gagal memperbarui data pegawai.');
        }
        const updated = body.pegawai;
        setStore((prev) => ({
          ...prev,
          pegawai: prev.pegawai.map((p) => (p.id === id ? updated : p)),
          lastUpdated: new Date().toISOString(),
        }));
        if (d1CurrentUser?.id === id) {
          setD1CurrentUser(updated);
        }
        return;
      }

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
    [storageMode, d1CurrentUser, persistNow]
  );

  const deletePegawai = useCallback(
    async (id: string) => {
      if (storageMode === 'd1') {
        const res = await apiFetch(`/api/pegawai/${encodeURIComponent(id)}`, {
          method: 'DELETE',
        });
        if (!res.ok) {
          const body = (await res.json().catch(() => null)) as { error?: string } | null;
          throw new Error(body?.error ?? 'Gagal menghapus pegawai.');
        }
        setStore((prev) => ({
          ...prev,
          pegawai: prev.pegawai.filter((p) => p.id !== id),
          cuti: prev.cuti.filter((c) => c.pegawaiId !== id),
          dokumen: prev.dokumen.filter((d) => d.pegawaiId !== id),
          lastUpdated: new Date().toISOString(),
        }));
        return;
      }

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
    [storageMode, persistNow]
  );

  const addDiklat = useCallback(
    async (pegawaiId: string, diklat: Omit<DiklatRecord, 'id'>) => {
      if (storageMode === 'd1') {
        const res = await apiFetch(`/api/pegawai/${encodeURIComponent(pegawaiId)}/diklat`, {
          method: 'POST',
          body: JSON.stringify(diklat),
        });
        const body = (await res.json().catch(() => null)) as {
          ok?: boolean;
          diklat?: DiklatRecord;
          error?: string;
        } | null;
        if (!res.ok || !body?.ok || !body.diklat) {
          throw new Error(body?.error ?? 'Gagal menambahkan riwayat diklat.');
        }
        const created = body.diklat;
        setStore((prev) => ({
          ...prev,
          pegawai: prev.pegawai.map((p) =>
            p.id === pegawaiId ? { ...p, riwayatDiklat: [created, ...p.riwayatDiklat] } : p
          ),
          lastUpdated: new Date().toISOString(),
        }));
        return;
      }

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
    [storageMode, persistNow]
  );

  const deleteDiklat = useCallback(
    async (pegawaiId: string, diklatId: string) => {
      if (storageMode === 'd1') {
        const res = await apiFetch(
          `/api/pegawai/${encodeURIComponent(pegawaiId)}/diklat/${encodeURIComponent(diklatId)}`,
          { method: 'DELETE' }
        );
        if (!res.ok) {
          throw new Error('Gagal menghapus riwayat diklat.');
        }
        setStore((prev) => ({
          ...prev,
          pegawai: prev.pegawai.map((p) =>
            p.id === pegawaiId
              ? { ...p, riwayatDiklat: p.riwayatDiklat.filter((d) => d.id !== diklatId) }
              : p
          ),
          lastUpdated: new Date().toISOString(),
        }));
        return;
      }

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
    [storageMode, persistNow]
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
      if (storageMode === 'd1') {
        const prepared = await prepareFileForD1Upload(params.file);
        if (prepared.fileSize > 4.5 * 1024 * 1024) {
          throw new Error('Ukuran PDF maksimal 4,5 MB untuk penyimpanan Cloudflare D1.');
        }
        const dataBase64 = await blobToBase64(prepared.blob);
        const res = await apiFetch('/api/dokumen', {
          method: 'POST',
          body: JSON.stringify({
            pegawaiId: params.pegawaiId,
            kategori: params.kategori,
            namaDokumen: params.namaDokumen.trim(),
            nomorDokumen: params.nomorDokumen?.trim() || undefined,
            fileName: prepared.fileName,
            mimeType: prepared.mimeType,
            fileSize: prepared.fileSize,
            dataBase64,
          }),
        });
        const body = (await res.json().catch(() => null)) as {
          ok?: boolean;
          dokumen?: DokumenPegawai;
          error?: string;
        } | null;
        if (!res.ok || !body?.ok || !body.dokumen) {
          throw new Error(body?.error ?? 'Gagal mengunggah berkas ke Cloudflare D1.');
        }
        const created = body.dokumen;
        setStore((prev) => ({
          ...prev,
          dokumen: [created, ...prev.dokumen],
          lastUpdated: new Date().toISOString(),
        }));
        return created;
      }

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
    [storageMode, persistNow]
  );

  const deleteDokumen = useCallback(
    async (dokumenId: string) => {
      if (storageMode === 'd1') {
        const res = await apiFetch(`/api/dokumen/${encodeURIComponent(dokumenId)}`, {
          method: 'DELETE',
        });
        if (!res.ok) {
          throw new Error('Gagal menghapus berkas dari Cloudflare D1.');
        }
        setStore((prev) => ({
          ...prev,
          dokumen: prev.dokumen.filter((d) => d.id !== dokumenId),
          lastUpdated: new Date().toISOString(),
        }));
        return;
      }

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
    [storageMode, persistNow]
  );

  const addCuti = useCallback(
    async (data: Omit<PengajuanCuti, 'id' | 'createdAt'>): Promise<PengajuanCuti> => {
      if (storageMode === 'd1') {
        const res = await apiFetch('/api/cuti', {
          method: 'POST',
          body: JSON.stringify(data),
        });
        const body = (await res.json().catch(() => null)) as {
          ok?: boolean;
          cuti?: PengajuanCuti;
          error?: string;
        } | null;
        if (!res.ok || !body?.ok || !body.cuti) {
          throw new Error(body?.error ?? 'Gagal mengirim pengajuan cuti/ijin.');
        }
        const created = body.cuti;
        setStore((prev) => ({
          ...prev,
          cuti: [created, ...prev.cuti],
          lastUpdated: new Date().toISOString(),
        }));
        return created;
      }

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
    [storageMode, persistNow]
  );

  const updateStatusCuti = useCallback(
    async (cutiId: string, status: StatusCuti) => {
      if (storageMode === 'd1') {
        const res = await apiFetch(`/api/cuti/${encodeURIComponent(cutiId)}/status`, {
          method: 'PATCH',
          body: JSON.stringify({ status }),
        });
        if (!res.ok) {
          throw new Error('Gagal memperbarui status pengajuan cuti/ijin.');
        }
        setStore((prev) => ({
          ...prev,
          cuti: prev.cuti.map((c) => (c.id === cutiId ? { ...c, status } : c)),
          lastUpdated: new Date().toISOString(),
        }));
        return;
      }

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
    [storageMode, persistNow]
  );

  const deleteCuti = useCallback(
    async (cutiId: string) => {
      if (storageMode === 'd1') {
        const res = await apiFetch(`/api/cuti/${encodeURIComponent(cutiId)}`, {
          method: 'DELETE',
        });
        if (!res.ok) {
          throw new Error('Gagal menghapus pengajuan cuti/ijin.');
        }
        setStore((prev) => ({
          ...prev,
          cuti: prev.cuti.filter((c) => c.id !== cutiId),
          lastUpdated: new Date().toISOString(),
        }));
        return;
      }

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
    [storageMode, persistNow]
  );

  const importJsonStore = useCallback(
    async (rawJson: string): Promise<{ ok: boolean; error?: string; count?: number }> => {
      try {
        const parsed = JSON.parse(rawJson) as Partial<KepegawaianDataStore>;
        if (!Array.isArray(parsed.pegawai) || !Array.isArray(parsed.cuti)) {
          return { ok: false, error: 'Struktur file JSON tidak sesuai format cadangan SIMPEG.' };
        }

        if (storageMode === 'd1') {
          const res = await apiFetch('/api/admin/import', {
            method: 'POST',
            body: JSON.stringify({ pegawai: parsed.pegawai, cuti: parsed.cuti }),
          });
          const body = (await res.json().catch(() => null)) as {
            ok?: boolean;
            pegawai?: Pegawai[];
            cuti?: PengajuanCuti[];
            dokumen?: DokumenPegawai[];
            count?: number;
            error?: string;
          } | null;
          if (!res.ok || !body?.ok) {
            return { ok: false, error: body?.error ?? 'Gagal mengimpor cadangan ke D1.' };
          }
          setStore({
            pegawai: body.pegawai ?? [],
            cuti: body.cuti ?? [],
            dokumen: body.dokumen ?? [],
            lastUpdated: new Date().toISOString(),
          });
          return { ok: true, count: body.count };
        }

        const migrated = migrateStore(parsed);
        setStore(migrated);
        persistNow(migrated);
        return { ok: true, count: migrated.pegawai.length };
      } catch {
        return { ok: false, error: 'File JSON rusak atau tidak dapat dibaca.' };
      }
    },
    [storageMode, persistNow]
  );

  const resetToSeed = useCallback(async () => {
    if (storageMode === 'd1') {
      const res = await apiFetch('/api/admin/reset', { method: 'POST' });
      if (!res.ok) {
        throw new Error('Gagal menyetel ulang database D1.');
      }
      await refreshFromD1();
      return;
    }

    clearAllDocumentFiles().catch(() => {});
    const next: KepegawaianDataStore = {
      ...INITIAL_STORE,
      lastUpdated: new Date().toISOString(),
    };
    setStore(next);
    persistNow(next);
  }, [storageMode, refreshFromD1, persistNow]);

  const importPegawaiBulk = useCallback(
    async (
      rows: Omit<Pegawai, 'id' | 'updatedAt'>[],
      mode: 'skip' | 'update' = 'skip'
    ): Promise<BulkImportSummary> => {
      if (rows.length === 0) {
        return { ok: false, added: 0, updated: 0, skipped: 0, errors: ['Tidak ada data pegawai untuk diimpor.'] };
      }

      if (storageMode === 'd1') {
        const chunkSize = 25;
        let totalAdded = 0;
        let totalUpdated = 0;
        let totalSkipped = 0;
        const allErrors: string[] = [];
        let latestPegawai: Pegawai[] | null = null;
        let latestCuti: PengajuanCuti[] | null = null;
        let latestDokumen: DokumenPegawai[] | null = null;

        for (let offset = 0; offset < rows.length; offset += chunkSize) {
          const slice = rows.slice(offset, offset + chunkSize);
          try {
            const res = await apiFetch('/api/pegawai/import-bulk', {
              method: 'POST',
              body: JSON.stringify({ rows: slice, mode }),
            });
            const body = (await res.json().catch(() => null)) as {
              ok?: boolean;
              added?: number;
              updated?: number;
              skipped?: number;
              errors?: string[];
              pegawai?: Pegawai[];
              cuti?: PengajuanCuti[];
              dokumen?: DokumenPegawai[];
              error?: string;
            } | null;

            if (!res.ok || !body?.ok) {
              return {
                ok: false,
                added: totalAdded,
                updated: totalUpdated,
                skipped: totalSkipped,
                errors: [...allErrors, body?.error ?? 'Gagal mengimpor sebagian data pegawai ke D1.'],
              };
            }

            totalAdded += body.added ?? 0;
            totalUpdated += body.updated ?? 0;
            totalSkipped += body.skipped ?? 0;
            if (Array.isArray(body.errors)) allErrors.push(...body.errors);
            if (body.pegawai) latestPegawai = body.pegawai;
            if (body.cuti) latestCuti = body.cuti;
            if (body.dokumen) latestDokumen = body.dokumen;
          } catch {
            return {
              ok: false,
              added: totalAdded,
              updated: totalUpdated,
              skipped: totalSkipped,
              errors: [...allErrors, 'Koneksi ke server Cloudflare D1 terputus saat mengimpor data.'],
            };
          }
        }

        if (latestPegawai) {
          setStore((prev) => ({
            pegawai: latestPegawai ?? prev.pegawai,
            cuti: latestCuti ?? prev.cuti,
            dokumen: latestDokumen ?? prev.dokumen,
            lastUpdated: new Date().toISOString(),
          }));
          setLastSyncedAt(new Date().toISOString());
        }

        return {
          ok: true,
          added: totalAdded,
          updated: totalUpdated,
          skipped: totalSkipped,
          errors: allErrors,
        };
      }

      // Mode lokal
      const now = new Date().toISOString();
      let added = 0;
      let updated = 0;
      let skipped = 0;
      const errors: string[] = [];

      setStore((prev) => {
        const nextPegawai = [...prev.pegawai];
        const byUid = new Map<string, number>();
        const byNip = new Map<string, number>();
        nextPegawai.forEach((p, idx) => {
          byUid.set(p.userId.trim().toLowerCase(), idx);
          const cn = p.nip.replace(/\s+/g, '').toLowerCase();
          if (cn) byNip.set(cn, idx);
        });

        rows.forEach((row, i) => {
          const normUid = row.userId.trim().toLowerCase();
          const compactNip = row.nip.replace(/\s+/g, '').toLowerCase();
          const existingIdx = byUid.get(normUid) ?? byNip.get(compactNip);

          if (existingIdx !== undefined) {
            if (mode === 'skip') {
              skipped++;
              return;
            }
            const existing = nextPegawai[existingIdx];
            if (existing.roleAkun === 'admin') {
              skipped++;
              errors.push(`"${row.nama}": Akun Admin tidak dapat ditimpa melalui unggah Excel.`);
              return;
            }
            nextPegawai[existingIdx] = {
              ...existing,
              ...row,
              id: existing.id,
              userId: existing.userId,
              roleAkun: 'karyawan',
              password: row.password?.trim().length >= 6 ? row.password.trim() : existing.password,
              riwayatDiklat: existing.riwayatDiklat,
              updatedAt: now,
            };
            updated++;
            return;
          }

          const newPegawai: Pegawai = {
            ...row,
            roleAkun: 'karyawan',
            id: `peg-${Date.now().toString(36)}-${i}`,
            updatedAt: now,
          };
          const newIdx = nextPegawai.length;
          nextPegawai.push(newPegawai);
          byUid.set(normUid, newIdx);
          if (compactNip) byNip.set(compactNip, newIdx);
          added++;
        });

        const next: KepegawaianDataStore = {
          ...prev,
          pegawai: nextPegawai,
          lastUpdated: now,
        };
        persistNow(next);
        return next;
      });

      return { ok: true, added, updated, skipped, errors };
    },
    [storageMode, persistNow]
  );

  return {
    storageMode,
    pegawai: store.pegawai,
    cuti: store.cuti,
    dokumen: store.dokumen,
    lastUpdated: store.lastUpdated,
    currentUser,
    syncedAccountInfo,
    clearSyncedAccountInfo: () => setSyncedAccountInfo(null),
    syncSettings,
    updateSyncSettings,
    isSyncing,
    lastSyncedAt,
    syncError,
    syncNow,
    refreshFromD1,
    login,
    logout,
    registerKaryawan,
    addPegawai,
    importPegawaiBulk,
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

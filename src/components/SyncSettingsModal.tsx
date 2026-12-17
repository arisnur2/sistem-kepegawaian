import React, { useEffect } from 'react';
import { CheckCircle2, Cloud, HardDrive, RefreshCw, X } from 'lucide-react';
import {
  StorageMode,
  SyncIntervalSeconds,
  SyncSettings,
} from '../hooks/useKepegawaianStore';

interface SyncSettingsModalProps {
  open: boolean;
  storageMode: StorageMode;
  syncSettings: SyncSettings;
  isSyncing: boolean;
  lastSyncedAt: string | null;
  syncError: string | null;
  onUpdateSettings: (patch: Partial<SyncSettings>) => void;
  onSyncNow: () => Promise<void>;
  onClose: () => void;
}

const INTERVAL_OPTIONS: { value: SyncIntervalSeconds; label: string }[] = [
  { value: 10, label: '10 detik' },
  { value: 15, label: '15 detik' },
  { value: 30, label: '30 detik' },
  { value: 60, label: '1 menit' },
];

function formatSyncTimestamp(iso: string | null): string {
  if (!iso) return 'Belum disinkronkan pada sesi ini';
  try {
    return new Intl.DateTimeFormat('id-ID', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

export const SyncSettingsModal: React.FC<SyncSettingsModalProps> = ({
  open,
  storageMode,
  syncSettings,
  isSyncing,
  lastSyncedAt,
  syncError,
  onUpdateSettings,
  onSyncNow,
  onClose,
}) => {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/55 no-print"
      role="dialog"
      aria-modal="true"
      aria-labelledby="sync-modal-title"
    >
      <div className="bg-white border border-slate-200 rounded-2xl max-w-lg w-full shadow-xl overflow-hidden animate-fade-up">
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-teal-50 text-teal-700 flex items-center justify-center shrink-0">
              <RefreshCw className={`w-4 h-4 ${isSyncing ? 'animate-spin' : ''}`} />
            </div>
            <div>
              <h2 id="sync-modal-title" className="text-base font-bold text-slate-900">
                Pengaturan Sinkronisasi Berkala
              </h2>
              <p className="text-xs text-slate-500">
                Atur jadwal pembaruan data otomatis antar perangkat
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-100 transition-colors"
            aria-label="Tutup pengaturan sinkronisasi"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          {/* Sumber Penyimpanan & Sinkron Terakhir */}
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 space-y-2">
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="inline-flex items-center gap-1.5 font-semibold text-slate-900">
                {storageMode === 'd1' ? (
                  <Cloud className="w-4 h-4 text-teal-700 shrink-0" />
                ) : (
                  <HardDrive className="w-4 h-4 text-slate-600 shrink-0" />
                )}
                <span>
                  {storageMode === 'd1'
                    ? 'Database Cloud Cloudflare D1'
                    : 'Penyimpanan Peramban Lokal'}
                </span>
              </span>
              <span className="text-slate-500 font-mono tabular-nums">
                {syncSettings.enabled
                  ? `Setiap ${syncSettings.intervalSeconds} dtk`
                  : 'Mode Manual'}
              </span>
            </div>
            <div className="text-xs text-slate-600 tabular-nums">
              Sinkron terakhir: <strong className="text-slate-800">{formatSyncTimestamp(lastSyncedAt)}</strong>
            </div>
            <p className="text-xs text-slate-500 leading-relaxed">
              {storageMode === 'd1'
                ? 'Setiap pembaruan data pegawai, berkas dokumen, atau pengajuan cuti dari laptop Admin dan HP karyawan tersinkronisasi otomatis sesuai jadwal.'
                : 'Saat di mode lokal, sinkronisasi berkala memperbarui data antar tab pada peramban yang sama. Setelah dideploy dengan D1, sinkronisasi berjalan lintas perangkat.'}
            </p>
          </div>

          {syncError && (
            <div
              role="alert"
              className="px-3.5 py-2.5 text-xs font-medium text-red-700 bg-red-50 border border-red-200 rounded-lg"
            >
              {syncError}
            </div>
          )}

          {/* Toggle Sinkronisasi Berkala */}
          <div className="flex items-center justify-between gap-4 py-1">
            <div>
              <div className="text-sm font-semibold text-slate-900">
                Aktifkan Sinkronisasi Berkala
              </div>
              <div className="text-xs text-slate-500">
                Menarik data terbaru otomatis saat aplikasi sedang dibuka
              </div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={syncSettings.enabled}
              onClick={() => onUpdateSettings({ enabled: !syncSettings.enabled })}
              className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap shrink-0 ${
                syncSettings.enabled
                  ? 'bg-teal-700 text-white border-teal-700'
                  : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
              }`}
            >
              {syncSettings.enabled ? 'Aktif' : 'Nonaktif'}
            </button>
          </div>

          {/* Interval Pilihan */}
          <div className="space-y-2 pt-2 border-t border-slate-100">
            <div className="text-xs font-semibold text-slate-700">
              Interval Pembaruan Otomatis
            </div>
            <div
              className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 p-1 bg-slate-100 rounded-xl"
              role="group"
              aria-label="Pilih interval sinkronisasi berkala"
            >
              {INTERVAL_OPTIONS.map((opt) => {
                const selected = syncSettings.intervalSeconds === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    disabled={!syncSettings.enabled}
                    onClick={() => onUpdateSettings({ intervalSeconds: opt.value })}
                    className={`py-2 px-3 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap disabled:opacity-50 ${
                      selected
                        ? 'bg-white text-teal-800 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Toggle Sinkron Saat Tab Aktif / Online */}
          <div className="flex items-center justify-between gap-4 pt-2 border-t border-slate-100">
            <div>
              <div className="text-sm font-semibold text-slate-900">
                Sinkron Saat Layar Dibuka &amp; Koneksi Pulih
              </div>
              <div className="text-xs text-slate-500">
                Segarkan data seketika saat berpindah kembali ke aplikasi atau jaringan tersambung
              </div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={syncSettings.syncOnFocus}
              onClick={() => onUpdateSettings({ syncOnFocus: !syncSettings.syncOnFocus })}
              className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap shrink-0 ${
                syncSettings.syncOnFocus
                  ? 'bg-teal-700 text-white border-teal-700'
                  : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
              }`}
            >
              {syncSettings.syncOnFocus ? 'Aktif' : 'Nonaktif'}
            </button>
          </div>
        </div>

        <div className="px-6 py-4 bg-slate-50 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-1.5 text-xs text-slate-500">
            <CheckCircle2 className="w-3.5 h-3.5 text-teal-700 shrink-0" />
            <span>Preferensi tersimpan otomatis</span>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-100 transition-colors"
            >
              Tutup
            </button>
            <button
              type="button"
              disabled={isSyncing}
              onClick={() => void onSyncNow()}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-teal-700 rounded-lg hover:bg-teal-800 disabled:opacity-60 transition-colors whitespace-nowrap"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin' : ''}`} />
              <span>{isSyncing ? 'Menyinkronkan...' : 'Sinkronkan Sekarang'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

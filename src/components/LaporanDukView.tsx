import React, { useMemo, useRef, useState } from 'react';
import {
  Download,
  FileSpreadsheet,
  FileUp,
  Printer,
  RefreshCw,
  RotateCcw,
  Save,
  SlidersHorizontal,
} from 'lucide-react';
import { StorageMode, SyncSettings } from '../hooks/useKepegawaianStore';
import { DokumenPegawai, Pegawai, PengajuanCuti } from '../types/kepegawaian';
import { exportPegawaiToExcel } from '../utils/excelPegawai';
import {
  exportPegawaiToCsv,
  formatTanggalID,
  getGolonganRank,
  hitungMasaKerja,
} from '../utils/kepegawaianUtils';

interface LaporanDukViewProps {
  storageMode: StorageMode;
  pegawaiList: Pegawai[];
  cutiList: PengajuanCuti[];
  dokumenList: DokumenPegawai[];
  lastUpdated: string;
  syncSettings: SyncSettings;
  isSyncing: boolean;
  lastSyncedAt: string | null;
  onSyncNow: () => Promise<void>;
  onOpenSyncModal: () => void;
  onImportJson: (
    raw: string
  ) => Promise<{ ok: boolean; error?: string; count?: number }> | { ok: boolean; error?: string; count?: number };
  onResetRequest: () => void;
  onNotify: (msg: string, isError?: boolean) => void;
}

export const LaporanDukView: React.FC<LaporanDukViewProps> = ({
  storageMode,
  pegawaiList,
  cutiList,
  dokumenList,
  lastUpdated,
  syncSettings,
  isSyncing,
  lastSyncedAt,
  onSyncNow,
  onOpenSyncModal,
  onImportJson,
  onResetRequest,
  onNotify,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isExportingExcel, setIsExportingExcel] = useState(false);
  const formattedLastSync = lastSyncedAt
    ? new Intl.DateTimeFormat('id-ID', {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      }).format(new Date(lastSyncedAt))
    : null;

  const dukSorted = useMemo(() => {
    return [...pegawaiList].sort((a, b) => {
      const rankDiff = getGolonganRank(a.pangkatGolongan) - getGolonganRank(b.pangkatGolongan);
      if (rankDiff !== 0) return rankDiff;
      return a.tmtMasuk.localeCompare(b.tmtMasuk);
    });
  }, [pegawaiList]);

  const handleDownloadJsonBackup = () => {
    const payload = JSON.stringify(
      {
        pegawai: pegawaiList,
        cuti: cutiList,
        dokumen: dokumenList,
        lastUpdated,
      },
      null,
      2
    );
    const blob = new Blob([payload], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `cadangan-simpeg-kebonagung-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    onNotify('Berkas cadangan JSON berhasil diunduh.');
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async () => {
      const text = typeof reader.result === 'string' ? reader.result : '';
      const result = await onImportJson(text);
      if (result.ok) {
        onNotify('Data kepegawaian berhasil dipulihkan dari berkas cadangan.');
      } else {
        onNotify(result.error ?? 'Gagal memulihkan data JSON.', true);
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div className="space-y-6">
      {/* Header Controls */}
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 pb-2 border-b border-slate-200 no-print">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Laporan DUK &amp; Cadangan Data
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Daftar Urut Kepangkatan (DUK) resmi, cetak laporan dinas, serta ekspor/impor basis data lokal.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={isExportingExcel || dukSorted.length === 0}
            onClick={async () => {
              setIsExportingExcel(true);
              try {
                await exportPegawaiToExcel(
                  dukSorted,
                  `DUK-Puskesmas-Kebonagung-${new Date().toISOString().slice(0, 10)}.xlsx`
                );
                onNotify(`Laporan DUK Excel (${dukSorted.length} pegawai) berhasil diunduh.`);
              } catch {
                onNotify('Gagal membuat file Excel Laporan DUK.', true);
              } finally {
                setIsExportingExcel(false);
              }
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-800 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 disabled:opacity-50 whitespace-nowrap"
          >
            <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-700" />
            <span>{isExportingExcel ? 'Menyiapkan...' : 'Unduh Excel (.xlsx)'}</span>
          </button>
          <button
            type="button"
            disabled={dukSorted.length === 0}
            onClick={() => exportPegawaiToCsv(dukSorted, 'DUK-Puskesmas-Kebonagung-Pacitan.csv')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 disabled:opacity-50 whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Ekspor CSV</span>
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-teal-700 rounded-lg hover:bg-teal-800 whitespace-nowrap"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Cetak Laporan DUK</span>
          </button>
        </div>
      </div>

      {/* Periodic Sync & Backup Restore Bar */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 no-print">
        <div>
          <h2 className="text-sm font-semibold text-slate-900">
            Sinkronisasi Berkala &amp; Cadangan Data
          </h2>
          <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
            {storageMode === 'd1' ? 'Cloud D1' : 'Penyimpanan Lokal'} ·{' '}
            {syncSettings.enabled
              ? `Sinkron otomatis tiap ${syncSettings.intervalSeconds} detik`
              : 'Sinkron otomatis nonaktif'}
            {formattedLastSync ? ` · Terakhir tersinkron pukul ${formattedLastSync}` : ''} · Pembaruan data: {formatTanggalID(lastUpdated.slice(0, 10))}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            disabled={isSyncing}
            onClick={() => void onSyncNow()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-teal-800 bg-teal-50 border border-teal-200 rounded-lg hover:bg-teal-100 disabled:opacity-60 whitespace-nowrap"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin' : ''}`} />
            <span>{isSyncing ? 'Menyinkronkan...' : 'Sinkronkan Sekarang'}</span>
          </button>

          <button
            type="button"
            onClick={onOpenSyncModal}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 whitespace-nowrap"
          >
            <SlidersHorizontal className="w-3.5 h-3.5 text-slate-600" />
            <span>Atur Jadwal</span>
          </button>

          <button
            type="button"
            onClick={handleDownloadJsonBackup}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 whitespace-nowrap"
          >
            <Save className="w-3.5 h-3.5 text-teal-700" />
            <span>Unduh Cadangan JSON</span>
          </button>

          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            onChange={handleFileChange}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 whitespace-nowrap"
          >
            <FileUp className="w-3.5 h-3.5 text-slate-600" />
            <span>Pulihkan JSON</span>
          </button>

          <button
            type="button"
            onClick={onResetRequest}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-red-700 bg-white border border-red-200 rounded-lg hover:bg-red-50 whitespace-nowrap"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Setel Ulang Data Awal</span>
          </button>
        </div>
      </div>

      {/* Printable Official DUK Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden print-full">
        <div className="px-6 py-5 border-b border-slate-200 text-center space-y-1">
          <div className="text-xs font-semibold tracking-wide text-slate-600">
            PEMERINTAH KABUPATEN PACITAN · DINAS KESEHATAN
          </div>
          <h2 className="text-lg font-bold text-slate-900">
            DAFTAR URUT KEPANGKATAN &amp; KETENAGAAN UPTD PUSKESMAS KEBONAGUNG
          </h2>
          <p className="text-xs text-slate-500">
            Jl. Raya Pacitan–Lorok KM 14, Kec. Kebonagung, Kab. Pacitan · Total {dukSorted.length} Pegawai
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-slate-700 font-semibold">
                <th className="py-2.5 pl-5 pr-2 w-10 text-center">No</th>
                <th className="py-2.5 px-3">Nama Lengkap &amp; NIP/NRPTT</th>
                <th className="py-2.5 px-3">Status</th>
                <th className="py-2.5 px-3">Pangkat / Golongan</th>
                <th className="py-2.5 px-3">Jabatan &amp; Unit Kerja</th>
                <th className="py-2.5 px-3 whitespace-nowrap">TMT Masuk</th>
                <th className="py-2.5 px-3 whitespace-nowrap">Masa Kerja</th>
                <th className="py-2.5 pl-3 pr-5">Pendidikan Terakhir</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {dukSorted.map((p, idx) => (
                <tr key={p.id}>
                  <td className="py-2.5 pl-5 pr-2 text-center font-mono tabular-nums text-slate-500">
                    {idx + 1}
                  </td>
                  <td className="py-2.5 px-3">
                    <div className="font-semibold text-slate-900">{p.nama}</div>
                    <div className="font-mono tabular-nums text-slate-500">{p.nip}</div>
                  </td>
                  <td className="py-2.5 px-3 whitespace-nowrap text-slate-700">
                    {p.statusKepegawaian}
                  </td>
                  <td className="py-2.5 px-3 whitespace-nowrap font-medium text-slate-800">
                    {p.pangkatGolongan}
                  </td>
                  <td className="py-2.5 px-3">
                    <div className="text-slate-900">{p.jabatan}</div>
                    <div className="text-slate-500">{p.unitKerja}</div>
                  </td>
                  <td className="py-2.5 px-3 whitespace-nowrap tabular-nums text-slate-700">
                    {formatTanggalID(p.tmtMasuk)}
                  </td>
                  <td className="py-2.5 px-3 whitespace-nowrap tabular-nums text-slate-700">
                    {hitungMasaKerja(p.tmtMasuk)}
                  </td>
                  <td className="py-2.5 pl-3 pr-5 text-slate-700">{p.pendidikanTerakhir}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

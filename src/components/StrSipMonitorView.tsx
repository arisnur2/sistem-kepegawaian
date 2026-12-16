import React, { useMemo, useState } from 'react';
import { AlertTriangle, CheckCircle2, FileCheck2, RefreshCw, ShieldAlert, X } from 'lucide-react';
import { Pegawai } from '../types/kepegawaian';
import {
  evaluateSipStatus,
  evaluateStrStatus,
  getOverallLegalitasStatus,
} from '../utils/kepegawaianUtils';

interface StrSipMonitorViewProps {
  currentUser: Pegawai;
  pegawaiList: Pegawai[];
  onUpdatePegawai: (id: string, updates: Partial<Pegawai>) => void;
  onSelectPegawai: (pegawai: Pegawai) => void;
}

type FilterMode = 'semua' | 'perhatian' | 'kedaluwarsa' | 'berlaku';

export const StrSipMonitorView: React.FC<StrSipMonitorViewProps> = ({
  currentUser,
  pegawaiList,
  onUpdatePegawai,
  onSelectPegawai,
}) => {
  const isAdmin = currentUser.roleAkun === 'admin';
  const [filterMode, setFilterMode] = useState<FilterMode>('semua');
  const [renewTarget, setRenewTarget] = useState<Pegawai | null>(null);
  const [strNomor, setStrNomor] = useState('');
  const [strSeumurHidup, setStrSeumurHidup] = useState(true);
  const [strBerlaku, setStrBerlaku] = useState('');
  const [sipNomor, setSipNomor] = useState('');
  const [sipBerlaku, setSipBerlaku] = useState('');

  const nakesList = useMemo(() => {
    const baseList = isAdmin ? pegawaiList : [currentUser];
    return baseList
      .filter((p) => p.wajibStrSip)
      .map((p) => ({
        pegawai: p,
        str: evaluateStrStatus(p),
        sip: evaluateSipStatus(p),
        overall: getOverallLegalitasStatus(p),
      }))
      .sort((a, b) => {
        const order = {
          kedaluwarsa: 0,
          belum_tercatat: 1,
          segera_berakhir: 2,
          berlaku: 3,
          seumur_hidup: 4,
          tidak_wajib: 5,
        };
        return order[a.overall] - order[b.overall];
      });
  }, [isAdmin, pegawaiList, currentUser]);

  const counts = useMemo(() => {
    const total = nakesList.length;
    const kedaluwarsa = nakesList.filter((i) => i.overall === 'kedaluwarsa').length;
    const segera = nakesList.filter(
      (i) => i.overall === 'segera_berakhir' || i.overall === 'belum_tercatat'
    ).length;
    const berlaku = nakesList.filter(
      (i) => i.overall === 'berlaku' || i.overall === 'seumur_hidup'
    ).length;
    return { total, kedaluwarsa, segera, berlaku };
  }, [nakesList]);

  const filtered = useMemo(() => {
    return nakesList.filter((item) => {
      if (filterMode === 'semua') return true;
      if (filterMode === 'kedaluwarsa') return item.overall === 'kedaluwarsa';
      if (filterMode === 'perhatian') {
        return (
          item.overall === 'kedaluwarsa' ||
          item.overall === 'segera_berakhir' ||
          item.overall === 'belum_tercatat'
        );
      }
      return item.overall === 'berlaku' || item.overall === 'seumur_hidup';
    });
  }, [nakesList, filterMode]);

  const openRenewModal = (p: Pegawai) => {
    setRenewTarget(p);
    setStrNomor(p.strNomor ?? '');
    setStrSeumurHidup(Boolean(p.strSeumurHidup));
    setStrBerlaku(p.strBerlaku ?? '');
    setSipNomor(p.sipNomor ?? '');
    setSipBerlaku(p.sipBerlaku ?? '');
  };

  const handleRenewSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!renewTarget) return;
    onUpdatePegawai(renewTarget.id, {
      strNomor: strNomor.trim() || undefined,
      strSeumurHidup,
      strBerlaku: strSeumurHidup ? undefined : strBerlaku || undefined,
      sipNomor: sipNomor.trim() || undefined,
      sipBerlaku: sipBerlaku || undefined,
    });
    setRenewTarget(null);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 pb-2 border-b border-slate-200">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Pemantauan STR &amp; SIP Tenaga Kesehatan
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Kontrol masa berlaku Surat Tanda Registrasi (STR) dan Surat Izin Praktik (SIP) sesuai regulasi layanan klinis FKTP.
          </p>
        </div>
      </div>

      {/* 4 KPI cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-xs font-medium text-slate-500">Nakes Wajib Perizinan</div>
          <div className="mt-1.5 text-2xl font-bold text-slate-900 tabular-nums">
            {counts.total}
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-xs font-medium text-slate-500">Status Berlaku Penuh</div>
          <div className="mt-1.5 text-2xl font-bold text-emerald-700 tabular-nums">
            {counts.berlaku}
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-xs font-medium text-slate-500">Berakhir ≤ 90 Hari / Kosong</div>
          <div className="mt-1.5 text-2xl font-bold text-amber-700 tabular-nums">
            {counts.segera}
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-xs font-medium text-slate-500">Sudah Kedaluwarsa</div>
          <div className="mt-1.5 text-2xl font-bold text-red-700 tabular-nums">
            {counts.kedaluwarsa}
          </div>
        </div>
      </div>

      {/* Filter Segmented Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div
          className="inline-flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg"
          role="group"
          aria-label="Filter status STR dan SIP"
        >
          {(
            [
              { id: 'semua', label: `Semua (${counts.total})` },
              { id: 'perhatian', label: `Perlu Tindak Lanjut (${counts.kedaluwarsa + counts.segera})` },
              { id: 'kedaluwarsa', label: `Kedaluwarsa (${counts.kedaluwarsa})` },
              { id: 'berlaku', label: `Berlaku (${counts.berlaku})` },
            ] as { id: FilterMode; label: string }[]
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilterMode(tab.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                filterMode === tab.id
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        {filtered.length === 0 ? (
          <div className="px-6 py-12 text-center">
            <FileCheck2 className="w-8 h-8 text-slate-300 mx-auto" />
            <p className="mt-2 text-sm font-medium text-slate-900">
              Tidak ada tenaga kesehatan dalam kategori ini
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-semibold text-slate-600">
                  <th className="py-3 pl-5 pr-3 whitespace-nowrap">Nama Tenaga Kesehatan</th>
                  <th className="py-3 px-3 whitespace-nowrap">Profesi &amp; Unit</th>
                  <th className="py-3 px-3 whitespace-nowrap">Nomor &amp; Masa STR</th>
                  <th className="py-3 px-3 whitespace-nowrap">Nomor &amp; Masa SIP</th>
                  <th className="py-3 px-3 whitespace-nowrap">Kepatuhan</th>
                  <th className="py-3 pl-3 pr-5 text-right whitespace-nowrap">Tindakan</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {filtered.map(({ pegawai, str, sip, overall }) => (
                  <tr key={pegawai.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-3.5 pl-5 pr-3">
                      <button
                        type="button"
                        onClick={() => onSelectPegawai(pegawai)}
                        className="font-semibold text-slate-900 hover:text-teal-700 text-left block"
                      >
                        {pegawai.nama}
                      </button>
                      <div className="font-mono tabular-nums text-slate-500 mt-0.5">
                        {pegawai.nip}
                      </div>
                    </td>
                    <td className="py-3.5 px-3 whitespace-nowrap">
                      <div className="font-medium text-slate-800">{pegawai.rumpunProfesi}</div>
                      <div className="text-slate-500 mt-0.5">{pegawai.unitKerja}</div>
                    </td>
                    <td className="py-3.5 px-3 whitespace-nowrap tabular-nums">
                      <div className="font-mono text-slate-700">{pegawai.strNomor || '—'}</div>
                      <div
                        className={`mt-0.5 font-medium ${
                          str.status === 'kedaluwarsa'
                            ? 'text-red-700'
                            : str.status === 'segera_berakhir' || str.status === 'belum_tercatat'
                              ? 'text-amber-700'
                              : 'text-emerald-700'
                        }`}
                      >
                        {str.label}
                      </div>
                    </td>
                    <td className="py-3.5 px-3 whitespace-nowrap tabular-nums">
                      <div className="font-mono text-slate-700">{pegawai.sipNomor || '—'}</div>
                      <div
                        className={`mt-0.5 font-medium ${
                          sip.status === 'kedaluwarsa'
                            ? 'text-red-700'
                            : sip.status === 'segera_berakhir' || sip.status === 'belum_tercatat'
                              ? 'text-amber-700'
                              : 'text-emerald-700'
                        }`}
                      >
                        {sip.label}
                      </div>
                    </td>
                    <td className="py-3.5 px-3 whitespace-nowrap">
                      {overall === 'kedaluwarsa' ? (
                        <span className="inline-flex items-center gap-1 font-semibold text-red-700">
                          <ShieldAlert className="w-3.5 h-3.5" />
                          <span>Kedaluwarsa</span>
                        </span>
                      ) : overall === 'segera_berakhir' || overall === 'belum_tercatat' ? (
                        <span className="inline-flex items-center gap-1 font-semibold text-amber-700">
                          <AlertTriangle className="w-3.5 h-3.5" />
                          <span>{overall === 'belum_tercatat' ? 'Belum Lengkap' : 'Segera Habis'}</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 font-medium text-emerald-700">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Memenuhi Syarat</span>
                        </span>
                      )}
                    </td>
                    <td className="py-3.5 pl-3 pr-5 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => openRenewModal(pegawai)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-teal-800 bg-teal-50 border border-teal-200 rounded-lg hover:bg-teal-100 transition-colors"
                      >
                        <RefreshCw className="w-3.5 h-3.5" />
                        <span>Perbarui STR/SIP</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modal Perbarui STR & SIP */}
      {renewTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50"
          role="dialog"
          aria-modal="true"
          aria-labelledby="renew-modal-title"
        >
          <div className="bg-white border border-slate-200 rounded-xl w-full max-w-lg p-6 shadow-2xl">
            <div className="flex items-start justify-between gap-4 pb-4 border-b border-slate-100">
              <div>
                <h2 id="renew-modal-title" className="text-base font-bold text-slate-900">
                  Pembaruan Nomor &amp; Masa Berlaku STR / SIP
                </h2>
                <p className="text-xs text-slate-600 mt-0.5">{renewTarget.nama}</p>
              </div>
              <button
                type="button"
                onClick={() => setRenewTarget(null)}
                className="p-1 text-slate-400 hover:text-slate-800 rounded"
                aria-label="Tutup modal pembaruan"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleRenewSubmit} className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Nomor STR</label>
                <input
                  type="text"
                  value={strNomor}
                  onChange={(e) => setStrNomor(e.target.value)}
                  className="w-full px-3 py-2 text-sm font-mono border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-700"
                />
              </div>

              <div className="flex items-center justify-between gap-4">
                <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={strSeumurHidup}
                    onChange={(e) => setStrSeumurHidup(e.target.checked)}
                    className="rounded border-slate-300 text-teal-700 focus:ring-teal-700"
                  />
                  <span>STR Berlaku Seumur Hidup (UU Kesehatan No. 17/2023)</span>
                </label>
              </div>

              {!strSeumurHidup && (
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Tanggal Berakhir STR
                  </label>
                  <input
                    type="date"
                    value={strBerlaku}
                    onChange={(e) => setStrBerlaku(e.target.value)}
                    className="w-full px-3 py-2 text-sm tabular-nums border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-700"
                  />
                </div>
              )}

              <div className="pt-2 border-t border-slate-100">
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Nomor SIP / SIK
                </label>
                <input
                  type="text"
                  value={sipNomor}
                  onChange={(e) => setSipNomor(e.target.value)}
                  className="w-full px-3 py-2 text-sm font-mono border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-700"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Tanggal Berakhir SIP
                </label>
                <input
                  type="date"
                  value={sipBerlaku}
                  onChange={(e) => setSipBerlaku(e.target.value)}
                  className="w-full px-3 py-2 text-sm tabular-nums border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-700"
                />
              </div>

              <div className="pt-4 border-t border-slate-100 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setRenewTarget(null)}
                  className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-sm font-medium text-white bg-teal-700 rounded-lg hover:bg-teal-800"
                >
                  Simpan Pembaruan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

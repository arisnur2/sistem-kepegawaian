import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowUpRight,
  CheckCircle2,
  Clock,
  Pencil,
  Search,
  ShieldAlert,
  TrendingUp,
  X,
} from 'lucide-react';
import { KenaikanStatus, Pegawai } from '../types/kepegawaian';
import {
  addYearsToIsoDate,
  evaluateKenaikanStatus,
  formatTanggalID,
  getNextGolonganSuggestion,
  getOverallKenaikanStatus,
  GOLONGAN_OPTIONS,
  isPegawaiAsn,
} from '../utils/kepegawaianUtils';

interface PangkatMonitorViewProps {
  currentUser: Pegawai;
  pegawaiList: Pegawai[];
  onUpdatePegawai: (id: string, updates: Partial<Pegawai>) => Promise<void>;
  onSelectPegawai: (pegawai: Pegawai) => void;
}

type FilterMode = 'semua' | 'perhatian' | 'jatuh_tempo' | 'belum_diisi' | 'terjadwal';
type StatusFilter = 'Semua' | 'PNS' | 'PPPK' | 'Non-ASN';

export const PangkatMonitorView: React.FC<PangkatMonitorViewProps> = ({
  currentUser,
  pegawaiList,
  onUpdatePegawai,
  onSelectPegawai,
}) => {
  const isAdmin = currentUser.roleAkun === 'admin';
  const [filterMode, setFilterMode] = useState<FilterMode>('semua');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('Semua');
  const [searchQuery, setSearchQuery] = useState('');

  const [editTarget, setEditTarget] = useState<Pegawai | null>(null);
  const [pangkatGolongan, setPangkatGolongan] = useState('');
  const [tmtPangkatTerakhir, setTmtPangkatTerakhir] = useState('');
  const [nomorSkPangkatTerakhir, setNomorSkPangkatTerakhir] = useState('');
  const [tmtKenaikanPangkatBerikutnya, setTmtKenaikanPangkatBerikutnya] = useState('');
  const [tmtKgbTerakhir, setTmtKgbTerakhir] = useState('');
  const [tmtKgbBerikutnya, setTmtKgbBerikutnya] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  const monitoredList = useMemo(() => {
    const baseList = isAdmin ? pegawaiList : [currentUser];
    const order: Record<KenaikanStatus, number> = {
      jatuh_tempo: 0,
      segera: 1,
      belum_tercatat: 2,
      terjadwal: 3,
      non_asn: 4,
    };

    return baseList
      .map((p) => {
        const isPns = p.statusKepegawaian === 'PNS';
        const isAsn = isPegawaiAsn(p);
        const kpEval = evaluateKenaikanStatus(p.tmtKenaikanPangkatBerikutnya, isPns);
        const kgbEval = evaluateKenaikanStatus(p.tmtKgbBerikutnya, isAsn);
        const overall = getOverallKenaikanStatus(p);
        return {
          pegawai: p,
          isAsn,
          isPns,
          kp: kpEval,
          kgb: kgbEval,
          overall,
          nextGolongan: isPns ? getNextGolonganSuggestion(p.pangkatGolongan) : null,
        };
      })
      .sort((a, b) => {
        const diff = order[a.overall] - order[b.overall];
        if (diff !== 0) return diff;
        return a.pegawai.nama.localeCompare(b.pegawai.nama, 'id-ID');
      });
  }, [isAdmin, pegawaiList, currentUser]);

  const counts = useMemo(() => {
    const asnOnly = monitoredList.filter((i) => i.isAsn);
    const totalAsn = asnOnly.length;
    const jatuhTempo = asnOnly.filter((i) => i.overall === 'jatuh_tempo').length;
    const segera = asnOnly.filter((i) => i.overall === 'segera').length;
    const belumDiisi = asnOnly.filter((i) => i.overall === 'belum_tercatat').length;
    const terjadwal = asnOnly.filter((i) => i.overall === 'terjadwal').length;
    return {
      totalAll: monitoredList.length,
      totalAsn,
      jatuhTempo,
      segera,
      belumDiisi,
      perhatian: jatuhTempo + segera + belumDiisi,
      terjadwal,
    };
  }, [monitoredList]);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return monitoredList.filter((item) => {
      if (statusFilter === 'PNS' && item.pegawai.statusKepegawaian !== 'PNS') return false;
      if (statusFilter === 'PPPK' && item.pegawai.statusKepegawaian !== 'PPPK') return false;
      if (statusFilter === 'Non-ASN' && item.isAsn) return false;

      if (filterMode === 'jatuh_tempo' && item.overall !== 'jatuh_tempo') return false;
      if (filterMode === 'belum_diisi' && item.overall !== 'belum_tercatat') return false;
      if (filterMode === 'terjadwal' && item.overall !== 'terjadwal') return false;
      if (
        filterMode === 'perhatian' &&
        item.overall !== 'jatuh_tempo' &&
        item.overall !== 'segera' &&
        item.overall !== 'belum_tercatat'
      ) {
        return false;
      }

      if (!q) return true;
      return (
        item.pegawai.nama.toLowerCase().includes(q) ||
        item.pegawai.nip.toLowerCase().includes(q) ||
        item.pegawai.pangkatGolongan.toLowerCase().includes(q) ||
        (item.pegawai.nomorSkPangkatTerakhir ?? '').toLowerCase().includes(q)
      );
    });
  }, [monitoredList, filterMode, statusFilter, searchQuery]);

  const openEditModal = (p: Pegawai) => {
    setEditTarget(p);
    setPangkatGolongan(p.pangkatGolongan);
    setTmtPangkatTerakhir(p.tmtPangkatTerakhir ?? '');
    setNomorSkPangkatTerakhir(p.nomorSkPangkatTerakhir ?? '');
    setTmtKenaikanPangkatBerikutnya(p.tmtKenaikanPangkatBerikutnya ?? '');
    setTmtKgbTerakhir(p.tmtKgbTerakhir ?? '');
    setTmtKgbBerikutnya(p.tmtKgbBerikutnya ?? '');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editTarget || isSaving) return;
    setIsSaving(true);
    try {
      await onUpdatePegawai(editTarget.id, {
        pangkatGolongan,
        tmtPangkatTerakhir: tmtPangkatTerakhir || undefined,
        nomorSkPangkatTerakhir: nomorSkPangkatTerakhir.trim() || undefined,
        tmtKenaikanPangkatBerikutnya: tmtKenaikanPangkatBerikutnya || undefined,
        tmtKgbTerakhir: tmtKgbTerakhir || undefined,
        tmtKgbBerikutnya: tmtKgbBerikutnya || undefined,
      });
      setEditTarget(null);
    } finally {
      setIsSaving(false);
    }
  };

  const renderStatusText = (status: KenaikanStatus, customLabel?: string) => {
    if (status === 'jatuh_tempo') {
      return (
        <span className="inline-flex items-center gap-1 font-semibold text-red-700">
          <ShieldAlert className="w-3.5 h-3.5 shrink-0" />
          <span>{customLabel ?? 'Jatuh Tempo'}</span>
        </span>
      );
    }
    if (status === 'segera') {
      return (
        <span className="inline-flex items-center gap-1 font-semibold text-amber-700">
          <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
          <span>{customLabel ?? 'Segera (≤ 90 Hari)'}</span>
        </span>
      );
    }
    if (status === 'belum_tercatat') {
      return (
        <span className="inline-flex items-center gap-1 font-medium text-amber-700">
          <Clock className="w-3.5 h-3.5 shrink-0" />
          <span>{customLabel ?? 'Belum Diisi'}</span>
        </span>
      );
    }
    if (status === 'terjadwal') {
      return (
        <span className="inline-flex items-center gap-1 font-medium text-emerald-700">
          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
          <span>{customLabel ?? 'Terjadwal'}</span>
        </span>
      );
    }
    return <span className="text-slate-500">{customLabel ?? 'Non-ASN'}</span>;
  };

  const editTargetNextGolongan = editTarget
    ? getNextGolonganSuggestion(pangkatGolongan)
    : null;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 pb-2 border-b border-slate-200">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Pemantauan Kenaikan Pangkat &amp; Berkala
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            {isAdmin
              ? 'Pantau riwayat kenaikan pangkat terakhir, jadwal kenaikan pangkat reguler (4 tahunan PNS), serta kenaikan gaji berkala (KGB 2 tahunan ASN).'
              : 'Isi dan perbarui data kenaikan pangkat terakhir, nomor SK pangkat, serta jadwal kenaikan pangkat & berkala Anda.'}
          </p>
        </div>

        <button
          type="button"
          onClick={() => openEditModal(currentUser)}
          className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-teal-700 rounded-lg hover:bg-teal-800 transition-colors whitespace-nowrap shrink-0"
        >
          <TrendingUp className="w-4 h-4" />
          <span>Isi Data Pangkat Terakhir Saya</span>
        </button>
      </div>

      {/* 4 KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-xs font-medium text-slate-500">
            {isAdmin ? 'Pegawai ASN (PNS & PPPK)' : 'Pangkat / Golongan Saat Ini'}
          </div>
          <div className="mt-1.5 text-2xl font-bold text-slate-900 tabular-nums truncate">
            {isAdmin ? counts.totalAsn : currentUser.pangkatGolongan}
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-xs font-medium text-slate-500">Jadwal Terpantau Aman</div>
          <div className="mt-1.5 text-2xl font-bold text-emerald-700 tabular-nums">
            {counts.terjadwal}
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-xs font-medium text-slate-500">
            Segera ≤ 90 Hari / Belum Diisi
          </div>
          <div className="mt-1.5 text-2xl font-bold text-amber-700 tabular-nums">
            {counts.segera + counts.belumDiisi}
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-xs font-medium text-slate-500">Sudah Jatuh Tempo</div>
          <div className="mt-1.5 text-2xl font-bold text-red-700 tabular-nums">
            {counts.jatuhTempo}
          </div>
        </div>
      </div>

      {/* Filter & Search Bar */}
      {isAdmin && (
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div
            className="inline-flex flex-wrap items-center gap-1 p-1 bg-slate-200/70 rounded-lg"
            role="group"
            aria-label="Filter pemantauan kenaikan pangkat"
          >
            {(
              [
                { id: 'semua', label: `Semua (${counts.totalAll})` },
                { id: 'perhatian', label: `Perlu Tindak Lanjut (${counts.perhatian})` },
                { id: 'jatuh_tempo', label: `Jatuh Tempo (${counts.jatuhTempo})` },
                { id: 'belum_diisi', label: `Belum Diisi (${counts.belumDiisi})` },
                { id: 'terjadwal', label: `Terjadwal (${counts.terjadwal})` },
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

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari nama, NIP, pangkat, SK..."
                className="pl-8 pr-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg text-slate-800 w-56 focus:outline-none focus:ring-2 focus:ring-teal-700"
              />
            </div>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as StatusFilter)}
              aria-label="Filter status kepegawaian"
              className="px-3 py-1.5 text-xs font-medium bg-white border border-slate-200 rounded-lg text-slate-700 focus:outline-none focus:ring-2 focus:ring-teal-700"
            >
              <option value="Semua">Semua Status</option>
              <option value="PNS">PNS</option>
              <option value="PPPK">PPPK</option>
              <option value="Non-ASN">Non-ASN (BLUD/Kontrak)</option>
            </select>
          </div>
        </div>
      )}

      {/* Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        {filtered.length === 0 ? (
          <div className="px-6 py-12 text-center">
            <TrendingUp className="w-8 h-8 text-slate-300 mx-auto" />
            <p className="mt-2 text-sm font-medium text-slate-900">
              Tidak ada pegawai dalam kategori pemantauan ini
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-semibold text-slate-600">
                  <th className="py-3 pl-5 pr-3 whitespace-nowrap">Nama Pegawai &amp; Status</th>
                  <th className="py-3 px-3 whitespace-nowrap">Pangkat / Golongan</th>
                  <th className="py-3 px-3 whitespace-nowrap">Kenaikan Pangkat Terakhir</th>
                  <th className="py-3 px-3 whitespace-nowrap">Kenaikan Berkala (KGB)</th>
                  <th className="py-3 px-3 whitespace-nowrap">Status Pemantauan</th>
                  <th className="py-3 pl-3 pr-5 text-right whitespace-nowrap">Tindakan</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {filtered.map(({ pegawai, isPns, isAsn, kp, kgb, overall, nextGolongan }) => (
                  <tr key={pegawai.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-3.5 pl-5 pr-3">
                      <button
                        type="button"
                        onClick={() => onSelectPegawai(pegawai)}
                        className="font-semibold text-slate-900 hover:text-teal-700 text-left block"
                      >
                        {pegawai.nama}
                      </button>
                      <div className="mt-0.5 text-slate-500 tabular-nums">
                        <span className="font-mono">{pegawai.nip}</span>
                        <span className="mx-1.5 text-slate-300">·</span>
                        <span>{pegawai.statusKepegawaian}</span>
                        <span className="mx-1.5 text-slate-300">·</span>
                        <span>{pegawai.unitKerja}</span>
                      </div>
                    </td>

                    <td className="py-3.5 px-3 whitespace-nowrap">
                      <div className="font-semibold text-slate-900">{pegawai.pangkatGolongan}</div>
                      {isPns && nextGolongan ? (
                        <div className="mt-0.5 text-slate-500 inline-flex items-center gap-1">
                          <ArrowUpRight className="w-3 h-3 text-teal-700" />
                          <span>Proyeksi: {nextGolongan}</span>
                        </div>
                      ) : (
                        <div className="mt-0.5 text-slate-500">
                          {isAsn ? 'PPPK / Golongan Tetap' : 'Non-Golongan'}
                        </div>
                      )}
                    </td>

                    <td className="py-3.5 px-3 whitespace-nowrap tabular-nums">
                      <div className="text-slate-900 font-medium">
                        TMT: {formatTanggalID(pegawai.tmtPangkatTerakhir)}
                      </div>
                      <div className="font-mono text-[11px] text-slate-500 mt-0.5">
                        SK: {pegawai.nomorSkPangkatTerakhir || 'Belum diisi'}
                      </div>
                      {isPns && (
                        <div
                          className={`mt-0.5 font-medium ${
                            kp.status === 'jatuh_tempo'
                              ? 'text-red-700'
                              : kp.status === 'segera' || kp.status === 'belum_tercatat'
                                ? 'text-amber-700'
                                : 'text-emerald-700'
                          }`}
                        >
                          Berikutnya: {kp.label}
                        </div>
                      )}
                    </td>

                    <td className="py-3.5 px-3 whitespace-nowrap tabular-nums">
                      <div className="text-slate-900 font-medium">
                        Terakhir: {formatTanggalID(pegawai.tmtKgbTerakhir)}
                      </div>
                      <div
                        className={`mt-0.5 font-medium ${
                          !isAsn
                            ? 'text-slate-500'
                            : kgb.status === 'jatuh_tempo'
                              ? 'text-red-700'
                              : kgb.status === 'segera' || kgb.status === 'belum_tercatat'
                                ? 'text-amber-700'
                                : 'text-emerald-700'
                        }`}
                      >
                        Berikutnya: {kgb.label}
                      </div>
                    </td>

                    <td className="py-3.5 px-3 whitespace-nowrap">
                      {renderStatusText(overall)}
                    </td>

                    <td className="py-3.5 pl-3 pr-5 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => openEditModal(pegawai)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-teal-800 bg-teal-50 border border-teal-200 rounded-lg hover:bg-teal-100 transition-colors"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                        <span>
                          {pegawai.tmtPangkatTerakhir || pegawai.tmtKgbTerakhir
                            ? 'Perbarui Data'
                            : 'Isi Data Pangkat'}
                        </span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modal Isi / Perbarui Kenaikan Pangkat Terakhir & Berkala */}
      {editTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50"
          role="dialog"
          aria-modal="true"
          aria-labelledby="pangkat-modal-title"
        >
          <div className="bg-white border border-slate-200 rounded-xl w-full max-w-lg shadow-2xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <div>
                <h2 id="pangkat-modal-title" className="text-base font-bold text-slate-900">
                  Data Kenaikan Pangkat &amp; Berkala
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  {editTarget.nama} · {editTarget.statusKepegawaian}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditTarget(null)}
                className="p-1.5 text-slate-400 hover:text-slate-800 rounded-lg hover:bg-slate-100"
                aria-label="Tutup modal kenaikan pangkat"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-4 max-h-[82vh] overflow-y-auto">
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-xs font-medium text-slate-700">
                    Pangkat / Golongan Saat Ini
                  </label>
                  {editTarget.statusKepegawaian === 'PNS' && editTargetNextGolongan && (
                    <button
                      type="button"
                      onClick={() => setPangkatGolongan(editTargetNextGolongan)}
                      className="text-[11px] font-semibold text-teal-700 hover:text-teal-900"
                    >
                      Naik ke {editTargetNextGolongan}
                    </button>
                  )}
                </div>
                <select
                  value={pangkatGolongan}
                  onChange={(e) => setPangkatGolongan(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-700"
                >
                  {GOLONGAN_OPTIONS.map((gol) => (
                    <option key={gol} value={gol}>
                      {gol}
                    </option>
                  ))}
                </select>
              </div>

              <div className="p-4 bg-slate-50 border border-slate-200 rounded-lg space-y-3.5">
                <div className="text-xs font-semibold text-slate-900">
                  1. Kenaikan Pangkat (KP)
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      TMT Pangkat Terakhir
                    </label>
                    <input
                      type="date"
                      value={tmtPangkatTerakhir}
                      onChange={(e) => {
                        const val = e.target.value;
                        setTmtPangkatTerakhir(val);
                        if (
                          val &&
                          !tmtKenaikanPangkatBerikutnya &&
                          editTarget.statusKepegawaian === 'PNS'
                        ) {
                          setTmtKenaikanPangkatBerikutnya(addYearsToIsoDate(val, 4));
                        }
                      }}
                      className="w-full px-3 py-2 text-sm tabular-nums bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-700"
                    />
                  </div>
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="block text-xs font-medium text-slate-700">
                        Jadwal KP Berikutnya
                      </label>
                      {tmtPangkatTerakhir && (
                        <button
                          type="button"
                          onClick={() =>
                            setTmtKenaikanPangkatBerikutnya(
                              addYearsToIsoDate(tmtPangkatTerakhir, 4)
                            )
                          }
                          className="text-[11px] font-medium text-teal-700 hover:text-teal-900"
                        >
                          +4 Tahun
                        </button>
                      )}
                    </div>
                    <input
                      type="date"
                      value={tmtKenaikanPangkatBerikutnya}
                      onChange={(e) => setTmtKenaikanPangkatBerikutnya(e.target.value)}
                      className="w-full px-3 py-2 text-sm tabular-nums bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-700"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Nomor SK Kenaikan Pangkat Terakhir
                  </label>
                  <input
                    type="text"
                    value={nomorSkPangkatTerakhir}
                    onChange={(e) => setNomorSkPangkatTerakhir(e.target.value)}
                    placeholder="Contoh: 823.3/0412/BKD/2023"
                    className="w-full px-3 py-2 text-sm font-mono bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-700"
                  />
                </div>
              </div>

              <div className="p-4 bg-slate-50 border border-slate-200 rounded-lg space-y-3.5">
                <div className="text-xs font-semibold text-slate-900">
                  2. Kenaikan Pangkat / Gaji Berkala (KGB)
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      TMT Berkala Terakhir
                    </label>
                    <input
                      type="date"
                      value={tmtKgbTerakhir}
                      onChange={(e) => {
                        const val = e.target.value;
                        setTmtKgbTerakhir(val);
                        if (val && !tmtKgbBerikutnya) {
                          setTmtKgbBerikutnya(addYearsToIsoDate(val, 2));
                        }
                      }}
                      className="w-full px-3 py-2 text-sm tabular-nums bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-700"
                    />
                  </div>
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="block text-xs font-medium text-slate-700">
                        Jadwal Berkala Berikutnya
                      </label>
                      {tmtKgbTerakhir && (
                        <button
                          type="button"
                          onClick={() => setTmtKgbBerikutnya(addYearsToIsoDate(tmtKgbTerakhir, 2))}
                          className="text-[11px] font-medium text-teal-700 hover:text-teal-900"
                        >
                          +2 Tahun
                        </button>
                      )}
                    </div>
                    <input
                      type="date"
                      value={tmtKgbBerikutnya}
                      onChange={(e) => setTmtKgbBerikutnya(e.target.value)}
                      className="w-full px-3 py-2 text-sm tabular-nums bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-700"
                    />
                  </div>
                </div>
              </div>

              <div className="pt-3 border-t border-slate-200 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setEditTarget(null)}
                  disabled={isSaving}
                  className="px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isSaving}
                  className="px-4 py-2 text-xs font-semibold text-white bg-teal-700 rounded-lg hover:bg-teal-800 disabled:opacity-60"
                >
                  {isSaving ? 'Menyimpan...' : 'Simpan Data Kenaikan Pangkat'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

import React, { useMemo, useState } from 'react';
import {
  ArrowUpDown,
  Download,
  FileSpreadsheet,
  Pencil,
  Search,
  Upload,
  UserPlus,
  Users,
} from 'lucide-react';
import { Pegawai, StatusKepegawaian, UnitKerja } from '../types/kepegawaian';
import { exportPegawaiToExcel } from '../utils/excelPegawai';
import {
  evaluateSipStatus,
  evaluateStrStatus,
  exportPegawaiToCsv,
  getGolonganRank,
  getInisial,
  getOverallLegalitasStatus,
  hitungMasaKerja,
  UNIT_KERJA_OPTIONS,
} from '../utils/kepegawaianUtils';

interface PegawaiDirectoryViewProps {
  pegawaiList: Pegawai[];
  onSelectPegawai: (pegawai: Pegawai) => void;
  onEditPegawai: (pegawai: Pegawai) => void;
  onAddPegawai: () => void;
  onOpenExcelImport?: () => void;
  onNotify?: (msg: string, isError?: boolean) => void;
}

type SortField = 'nama' | 'golongan' | 'tmtMasuk' | 'unitKerja';

export const PegawaiDirectoryView: React.FC<PegawaiDirectoryViewProps> = ({
  pegawaiList,
  onSelectPegawai,
  onEditPegawai,
  onAddPegawai,
  onOpenExcelImport,
  onNotify,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'Semua' | StatusKepegawaian>('Semua');
  const [unitFilter, setUnitFilter] = useState<'Semua' | UnitKerja>('Semua');
  const [sortField, setSortField] = useState<SortField>('golongan');
  const [sortAsc, setSortAsc] = useState(true);
  const [isExportingExcel, setIsExportingExcel] = useState(false);

  const handleExportExcel = async () => {
    setIsExportingExcel(true);
    try {
      await exportPegawaiToExcel(filteredList);
      onNotify?.(`Berhasil mengunduh ${filteredList.length} data pegawai ke file Excel (.xlsx).`);
    } catch {
      onNotify?.('Gagal membuat file Excel data pegawai.', true);
    } finally {
      setIsExportingExcel(false);
    }
  };

  const filteredList = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = pegawaiList.filter((p) => {
      if (statusFilter !== 'Semua' && p.statusKepegawaian !== statusFilter) return false;
      if (unitFilter !== 'Semua' && p.unitKerja !== unitFilter) return false;
      if (!q) return true;
      return (
        p.nama.toLowerCase().includes(q) ||
        p.userId.toLowerCase().includes(q) ||
        p.nip.toLowerCase().includes(q) ||
        p.nik.toLowerCase().includes(q) ||
        p.jabatan.toLowerCase().includes(q) ||
        p.rumpunProfesi.toLowerCase().includes(q) ||
        p.unitKerja.toLowerCase().includes(q)
      );
    });

    return [...list].sort((a, b) => {
      let cmp = 0;
      if (sortField === 'nama') {
        cmp = a.nama.localeCompare(b.nama, 'id');
      } else if (sortField === 'golongan') {
        cmp = getGolonganRank(a.pangkatGolongan) - getGolonganRank(b.pangkatGolongan);
      } else if (sortField === 'tmtMasuk') {
        cmp = a.tmtMasuk.localeCompare(b.tmtMasuk);
      } else if (sortField === 'unitKerja') {
        cmp = a.unitKerja.localeCompare(b.unitKerja, 'id');
      }
      return sortAsc ? cmp : -cmp;
    });
  }, [pegawaiList, searchQuery, statusFilter, unitFilter, sortField, sortAsc]);

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortAsc((prev) => !prev);
    } else {
      setSortField(field);
      setSortAsc(true);
    }
  };

  const statusTabs: ('Semua' | StatusKepegawaian)[] = [
    'Semua',
    'PNS',
    'PPPK',
    'PPPK PW',
    'BLUD',
    'Kontrak Daerah',
    'Ponkesdes',
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 pb-2 border-b border-slate-200">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Direktori Induk Pegawai
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Basis data kepegawaian PNS, PPPK, BLUD, dan tenaga kontrak UPTD Puskesmas Kebonagung.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
          {onOpenExcelImport && (
            <button
              type="button"
              onClick={onOpenExcelImport}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-teal-800 bg-teal-50 border border-teal-200 rounded-lg hover:bg-teal-100 transition-colors whitespace-nowrap shrink-0"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>Unggah Excel</span>
            </button>
          )}
          <button
            type="button"
            disabled={isExportingExcel || filteredList.length === 0}
            onClick={() => void handleExportExcel()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-800 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 disabled:opacity-50 transition-colors whitespace-nowrap shrink-0"
          >
            <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-700" />
            <span>
              {isExportingExcel ? 'Menyiapkan...' : `Unduh Excel (${filteredList.length})`}
            </span>
          </button>
          <button
            type="button"
            disabled={filteredList.length === 0}
            onClick={() => exportPegawaiToCsv(filteredList)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 disabled:opacity-50 transition-colors whitespace-nowrap shrink-0"
          >
            <Download className="w-3.5 h-3.5 text-slate-500" />
            <span>Unduh CSV</span>
          </button>
        </div>
      </div>

      {/* Filter & Search Toolbar */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari nama, NIP/NRPTT, jabatan, atau profesi..."
              aria-label="Cari pegawai"
              className="w-full pl-9 pr-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-700 focus:border-teal-700"
            />
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {/* Segmented status filter */}
            <div
              className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg overflow-x-auto max-w-full"
              role="group"
              aria-label="Filter status kepegawaian"
            >
              {statusTabs.map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setStatusFilter(tab)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                    statusFilter === tab
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {tab}
                </button>
              ))}
            </div>

            <select
              value={unitFilter}
              onChange={(e) => setUnitFilter(e.target.value as 'Semua' | UnitKerja)}
              aria-label="Filter unit kerja"
              className="px-3 py-2 text-xs font-medium bg-white border border-slate-200 rounded-lg text-slate-700 focus:outline-none focus:ring-2 focus:ring-teal-700"
            >
              <option value="Semua">Semua Unit Kerja</option>
              {UNIT_KERJA_OPTIONS.map((unit) => (
                <option key={unit} value={unit}>
                  {unit}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Data Grid */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        {filteredList.length === 0 ? (
          <div className="px-6 py-14 text-center">
            <Users className="w-9 h-9 text-slate-300 mx-auto" />
            <h3 className="mt-3 text-sm font-semibold text-slate-900">
              {pegawaiList.length === 0
                ? 'Belum ada data pegawai tercatat'
                : 'Tidak ada pegawai yang cocok dengan filter'}
            </h3>
            <p className="mt-1 text-xs text-slate-500 max-w-sm mx-auto">
              {pegawaiList.length === 0
                ? 'Mulai dengan menambahkan data induk pegawai Puskesmas Kebonagung.'
                : 'Ubah kata kunci pencarian atau setel ulang filter status dan unit kerja.'}
            </p>
            <div className="mt-5 flex items-center justify-center gap-3">
              {pegawaiList.length > 0 ? (
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    setStatusFilter('Semua');
                    setUnitFilter('Semua');
                  }}
                  className="px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50"
                >
                  Setel Ulang Filter
                </button>
              ) : (
                <div className="flex flex-wrap items-center justify-center gap-2.5">
                  <button
                    type="button"
                    onClick={onAddPegawai}
                    className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-white bg-teal-700 rounded-lg hover:bg-teal-800"
                  >
                    <UserPlus className="w-4 h-4" />
                    <span>Tambah Pegawai Pertama</span>
                  </button>
                  {onOpenExcelImport && (
                    <button
                      type="button"
                      onClick={onOpenExcelImport}
                      className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-teal-800 bg-teal-50 border border-teal-200 rounded-lg hover:bg-teal-100"
                    >
                      <Upload className="w-4 h-4" />
                      <span>Unggah File Excel</span>
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-semibold text-slate-600">
                  <th className="py-3 pl-5 pr-3 whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => handleSort('nama')}
                      className="inline-flex items-center gap-1 hover:text-slate-900"
                    >
                      <span>Nama &amp; NIP / NRPTT</span>
                      <ArrowUpDown className="w-3.5 h-3.5 text-slate-400" />
                    </button>
                  </th>
                  <th className="py-3 px-3 whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => handleSort('golongan')}
                      className="inline-flex items-center gap-1 hover:text-slate-900"
                    >
                      <span>Status &amp; Golongan</span>
                      <ArrowUpDown className="w-3.5 h-3.5 text-slate-400" />
                    </button>
                  </th>
                  <th className="py-3 px-3 whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => handleSort('unitKerja')}
                      className="inline-flex items-center gap-1 hover:text-slate-900"
                    >
                      <span>Jabatan &amp; Unit</span>
                      <ArrowUpDown className="w-3.5 h-3.5 text-slate-400" />
                    </button>
                  </th>
                  <th className="py-3 px-3 whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => handleSort('tmtMasuk')}
                      className="inline-flex items-center gap-1 hover:text-slate-900"
                    >
                      <span>Masa Kerja</span>
                      <ArrowUpDown className="w-3.5 h-3.5 text-slate-400" />
                    </button>
                  </th>
                  <th className="py-3 px-3 whitespace-nowrap">Legalitas STR / SIP</th>
                  <th className="py-3 pl-3 pr-5 text-right whitespace-nowrap">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filteredList.map((p) => {
                  const overall = getOverallLegalitasStatus(p);
                  const str = evaluateStrStatus(p);
                  const sip = evaluateSipStatus(p);

                  return (
                    <tr
                      key={p.id}
                      className="hover:bg-slate-50/90 transition-colors cursor-pointer"
                      onClick={() => onSelectPegawai(p)}
                    >
                      <td className="py-3 pl-5 pr-3">
                        <div className="flex items-center gap-3 min-w-[230px]">
                          <div
                            className={`w-8 h-8 rounded-lg border font-semibold text-xs flex items-center justify-center shrink-0 ${
                              p.rumpunProfesi === 'Dokter Umum' || p.rumpunProfesi === 'Dokter Gigi'
                                ? 'bg-teal-50 border-teal-200 text-teal-800'
                                : p.rumpunProfesi === 'Perawat' || p.rumpunProfesi === 'Bidan'
                                  ? 'bg-sky-50 border-sky-200 text-sky-800'
                                  : p.rumpunProfesi === 'Tata Usaha & Penunjang'
                                    ? 'bg-slate-100 border-slate-200 text-slate-700'
                                    : 'bg-amber-50 border-amber-200 text-amber-800'
                            }`}
                          >
                            {getInisial(p.nama)}
                          </div>
                          <div className="min-w-0">
                            <div className="font-semibold text-slate-900 truncate max-w-[260px]">
                              {p.nama}
                            </div>
                            <div className="text-xs font-mono tabular-nums text-slate-500">
                              {p.nip}
                            </div>
                          </div>
                        </div>
                      </td>

                      <td className="py-3 px-3 whitespace-nowrap">
                        <div className="text-xs font-semibold text-slate-800">
                          {p.statusKepegawaian}
                        </div>
                        <div className="text-xs text-slate-500">
                          {p.pangkatGolongan}
                        </div>
                      </td>

                      <td className="py-3 px-3">
                        <div className="text-xs font-medium text-slate-900 max-w-[240px] truncate">
                          {p.jabatan}
                        </div>
                        <div className="text-xs text-slate-500 mt-0.5 flex items-center gap-1.5">
                          <span>{p.unitKerja}</span>
                          {p.statusAktif !== 'Aktif' && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="text-amber-700 font-medium">{p.statusAktif}</span>
                            </>
                          )}
                        </div>
                      </td>

                      <td className="py-3 px-3 whitespace-nowrap text-xs text-slate-700 tabular-nums">
                        {hitungMasaKerja(p.tmtMasuk)}
                      </td>

                      <td className="py-3 px-3 whitespace-nowrap text-xs tabular-nums">
                        {!p.wajibStrSip ? (
                          <span className="text-slate-400">Non-Klinis</span>
                        ) : overall === 'kedaluwarsa' ? (
                          <span className="font-semibold text-red-700">
                            Kedaluwarsa ({str.status === 'kedaluwarsa' ? 'STR' : 'SIP'})
                          </span>
                        ) : overall === 'segera_berakhir' ? (
                          <span className="font-semibold text-amber-700">
                            Segera Habis ({sip.daysLeft ?? str.daysLeft} hari)
                          </span>
                        ) : overall === 'belum_tercatat' ? (
                          <span className="font-medium text-amber-700">Belum Lengkap</span>
                        ) : (
                          <span className="text-emerald-700 font-medium">
                            {str.status === 'seumur_hidup' ? 'STR Seumur Hidup · SIP Aktif' : 'STR & SIP Berlaku'}
                          </span>
                        )}
                      </td>

                      <td
                        className="py-3 pl-3 pr-5 text-right whitespace-nowrap"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <button
                          type="button"
                          onClick={() => onEditPegawai(p)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:text-teal-800 hover:bg-teal-50 rounded-md transition-colors"
                          aria-label={`Ubah data ${p.nama}`}
                        >
                          <Pencil className="w-3.5 h-3.5" />
                          <span>Ubah</span>
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

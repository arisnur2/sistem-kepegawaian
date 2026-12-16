import React, { useMemo, useState } from 'react';
import { CalendarPlus, Check, Trash2, X } from 'lucide-react';
import {
  JenisCutiIjin,
  KategoriPengajuan,
  Pegawai,
  PengajuanCuti,
  StatusCuti,
} from '../types/kepegawaian';
import {
  CUTI_OPTIONS,
  formatTanggalID,
  hitungSisaCutiTahunan,
  IJIN_OPTIONS,
} from '../utils/kepegawaianUtils';

interface CutiViewProps {
  currentUser: Pegawai;
  pegawaiList: Pegawai[];
  cutiList: PengajuanCuti[];
  onAddCuti: (data: Omit<PengajuanCuti, 'id' | 'createdAt'>) => void;
  onUpdateStatusCuti: (cutiId: string, status: StatusCuti) => void;
  onDeleteCuti: (cutiId: string) => void;
}

export const CutiView: React.FC<CutiViewProps> = ({
  currentUser,
  pegawaiList,
  cutiList,
  onAddCuti,
  onUpdateStatusCuti,
  onDeleteCuti,
}) => {
  const isAdmin = currentUser.roleAkun === 'admin';

  const [kategoriFilter, setKategoriFilter] = useState<'Semua' | KategoriPengajuan>('Semua');
  const [statusFilter, setStatusFilter] = useState<'Semua' | StatusCuti>('Semua');
  const [showAddModal, setShowAddModal] = useState(false);

  const [pegawaiId, setPegawaiId] = useState(currentUser.id);
  const [kategori, setKategori] = useState<KategoriPengajuan>('Cuti');
  const [jenisCuti, setJenisCuti] = useState<JenisCutiIjin>('Cuti Tahunan');
  const [tanggalMulai, setTanggalMulai] = useState('2026-12-20');
  const [tanggalSelesai, setTanggalSelesai] = useState('2026-12-20');
  const [jamIjin, setJamIjin] = useState('');
  const [keterangan, setKeterangan] = useState('');
  const [statusAwal, setStatusAwal] = useState<StatusCuti>('Menunggu');

  const computedDays = useMemo(() => {
    const start = new Date(tanggalMulai + 'T00:00:00');
    const end = new Date(tanggalSelesai + 'T00:00:00');
    if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) return 1;
    const diff = Math.round((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)) + 1;
    return Math.max(1, diff);
  }, [tanggalMulai, tanggalSelesai]);

  const targetPegawai = useMemo(() => {
    if (!isAdmin) return currentUser;
    return pegawaiList.find((p) => p.id === pegawaiId) ?? currentUser;
  }, [isAdmin, currentUser, pegawaiList, pegawaiId]);

  const sisaCutiSelected = hitungSisaCutiTahunan(targetPegawai, cutiList);

  const scopedCutiList = useMemo(() => {
    if (isAdmin) return cutiList;
    return cutiList.filter((c) => c.pegawaiId === currentUser.id);
  }, [isAdmin, cutiList, currentUser.id]);

  const filteredCuti = useMemo(() => {
    return scopedCutiList.filter((c) => {
      if (kategoriFilter !== 'Semua' && c.kategori !== kategoriFilter) return false;
      if (statusFilter !== 'Semua' && c.status !== statusFilter) return false;
      return true;
    });
  }, [scopedCutiList, kategoriFilter, statusFilter]);

  const handleOpenAdd = (initialKategori: KategoriPengajuan) => {
    setPegawaiId(currentUser.id);
    setKategori(initialKategori);
    setJenisCuti(initialKategori === 'Cuti' ? CUTI_OPTIONS[0] : IJIN_OPTIONS[0]);
    setJamIjin(initialKategori === 'Ijin' ? '08:00 - 11:00 WIB' : '');
    setStatusAwal('Menunggu');
    setShowAddModal(true);
  };

  const handleKategoriChange = (nextKategori: KategoriPengajuan) => {
    setKategori(nextKategori);
    setJenisCuti(nextKategori === 'Cuti' ? CUTI_OPTIONS[0] : IJIN_OPTIONS[0]);
    setJamIjin(nextKategori === 'Ijin' ? '08:00 - 11:00 WIB' : '');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const submitPegawaiId = isAdmin ? pegawaiId : currentUser.id;
    onAddCuti({
      pegawaiId: submitPegawaiId,
      kategori,
      jenisCuti,
      tanggalMulai,
      tanggalSelesai,
      jumlahHari: computedDays,
      jamIjin: kategori === 'Ijin' && jamIjin.trim() ? jamIjin.trim() : undefined,
      keterangan: keterangan.trim() || '-',
      status: isAdmin ? statusAwal : 'Menunggu',
    });
    setKeterangan('');
    setShowAddModal(false);
  };

  const activeJenisOptions = kategori === 'Cuti' ? CUTI_OPTIONS : IJIN_OPTIONS;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 pb-2 border-b border-slate-200">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            {isAdmin ? 'Cuti & Ijin Pegawai' : 'Pengajuan Cuti & Ijin Saya'}
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            {isAdmin
              ? 'Kelola pengajuan cuti tahunan, sakit, melahirkan, serta ijin keperluan pribadi dan dinas luar.'
              : `Sisa kuota cuti tahunan Anda: ${hitungSisaCutiTahunan(currentUser, cutiList)} dari ${currentUser.jatahCutiTahunan} hari.`}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => handleOpenAdd('Ijin')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 whitespace-nowrap"
          >
            <CalendarPlus className="w-3.5 h-3.5 text-teal-700" />
            <span>Ajukan Ijin</span>
          </button>
          <button
            type="button"
            onClick={() => handleOpenAdd('Cuti')}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-teal-700 rounded-lg hover:bg-teal-800 whitespace-nowrap"
          >
            <CalendarPlus className="w-4 h-4" />
            <span>Ajukan Cuti</span>
          </button>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <div
            className="inline-flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg"
            role="group"
            aria-label="Filter kategori cuti atau ijin"
          >
            {(['Semua', 'Cuti', 'Ijin'] as ('Semua' | KategoriPengajuan)[]).map((kat) => (
              <button
                key={kat}
                type="button"
                onClick={() => setKategoriFilter(kat)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  kategoriFilter === kat
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {kat}
              </button>
            ))}
          </div>

          <div
            className="inline-flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg"
            role="group"
            aria-label="Filter status pengajuan"
          >
            {(['Semua', 'Menunggu', 'Disetujui', 'Selesai', 'Ditolak'] as ('Semua' | StatusCuti)[]).map(
              (tab) => (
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
              )
            )}
          </div>
        </div>
      </div>

      {/* Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        {filteredCuti.length === 0 ? (
          <div className="px-6 py-12 text-center">
            <p className="text-sm font-medium text-slate-900">
              Belum ada data pengajuan cuti atau ijin pada filter ini
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Gunakan tombol Ajukan Cuti atau Ajukan Ijin di kanan atas untuk membuat pengajuan baru.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-semibold text-slate-600">
                  <th className="py-3 pl-5 pr-3 whitespace-nowrap">Pegawai</th>
                  <th className="py-3 px-3 whitespace-nowrap">Kategori &amp; Jenis</th>
                  <th className="py-3 px-3 whitespace-nowrap">Tanggal &amp; Durasi</th>
                  <th className="py-3 px-3 whitespace-nowrap">Keterangan</th>
                  <th className="py-3 px-3 whitespace-nowrap">Status</th>
                  <th className="py-3 pl-3 pr-5 text-right whitespace-nowrap">Tindakan</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {filteredCuti.map((item) => {
                  const peg = pegawaiList.find((p) => p.id === item.pegawaiId);
                  const canDelete = isAdmin || (item.pegawaiId === currentUser.id && item.status === 'Menunggu');

                  return (
                    <tr key={item.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3.5 pl-5 pr-3 whitespace-nowrap">
                        <div className="font-semibold text-slate-900">
                          {peg ? peg.nama : 'Pegawai Terhapus'}
                        </div>
                        <div className="text-slate-500 mt-0.5">
                          {peg
                            ? `${peg.unitKerja} · Sisa cuti ${hitungSisaCutiTahunan(peg, cutiList)} hr`
                            : '—'}
                        </div>
                      </td>
                      <td className="py-3.5 px-3 whitespace-nowrap">
                        <div className="font-semibold text-slate-900">{item.jenisCuti}</div>
                        <div className="text-slate-500 mt-0.5">Kategori: {item.kategori}</div>
                      </td>
                      <td className="py-3.5 px-3 whitespace-nowrap tabular-nums">
                        <div className="text-slate-900 font-medium">
                          {formatTanggalID(item.tanggalMulai)}
                          {item.tanggalSelesai !== item.tanggalMulai
                            ? ` – ${formatTanggalID(item.tanggalSelesai)}`
                            : ''}
                        </div>
                        <div className="text-slate-500 mt-0.5">
                          {item.jumlahHari} hari{item.jamIjin ? ` · ${item.jamIjin}` : ''}
                        </div>
                      </td>
                      <td className="py-3.5 px-3 max-w-[260px]">
                        <p className="text-slate-600 line-clamp-2">{item.keterangan}</p>
                      </td>
                      <td className="py-3.5 px-3 whitespace-nowrap font-semibold">
                        <span
                          className={
                            item.status === 'Disetujui'
                              ? 'text-emerald-700'
                              : item.status === 'Menunggu'
                                ? 'text-amber-700'
                                : item.status === 'Ditolak'
                                  ? 'text-red-700'
                                  : 'text-slate-600'
                          }
                        >
                          {item.status}
                        </span>
                      </td>
                      <td className="py-3.5 pl-3 pr-5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          {isAdmin && item.status === 'Menunggu' && (
                            <>
                              <button
                                type="button"
                                onClick={() => onUpdateStatusCuti(item.id, 'Disetujui')}
                                className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-md hover:bg-emerald-100"
                              >
                                <Check className="w-3.5 h-3.5" />
                                <span>Setujui</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => onUpdateStatusCuti(item.id, 'Ditolak')}
                                className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-red-700 bg-red-50 border border-red-200 rounded-md hover:bg-red-100"
                              >
                                <X className="w-3.5 h-3.5" />
                                <span>Tolak</span>
                              </button>
                            </>
                          )}
                          {isAdmin && item.status === 'Disetujui' && (
                            <button
                              type="button"
                              onClick={() => onUpdateStatusCuti(item.id, 'Selesai')}
                              className="px-2.5 py-1 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-md hover:bg-slate-50"
                            >
                              Tandai Selesai
                            </button>
                          )}
                          {canDelete && (
                            <button
                              type="button"
                              onClick={() => onDeleteCuti(item.id)}
                              className="p-1.5 text-slate-400 hover:text-red-700 rounded-md"
                              aria-label="Hapus pengajuan"
                              title={isAdmin ? 'Hapus catatan' : 'Batalkan pengajuan'}
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Add Cuti / Ijin Modal */}
      {showAddModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50"
          role="dialog"
          aria-modal="true"
          aria-labelledby="cuti-modal-title"
        >
          <div className="bg-white border border-slate-200 rounded-xl w-full max-w-lg p-6 shadow-2xl">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <h2 id="cuti-modal-title" className="text-base font-bold text-slate-900">
                Form Pengajuan {kategori}
              </h2>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="p-1 text-slate-400 hover:text-slate-800 rounded"
                aria-label="Tutup form"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="mt-4 space-y-4">
              {isAdmin ? (
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Pilih Pegawai
                  </label>
                  <select
                    value={pegawaiId}
                    onChange={(e) => setPegawaiId(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-teal-700"
                  >
                    {pegawaiList.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.nama} ({p.unitKerja})
                      </option>
                    ))}
                  </select>
                  <p className="mt-1 text-xs text-slate-500 tabular-nums">
                    Sisa kuota cuti tahunan: <span className="font-semibold text-slate-800">{sisaCutiSelected} hari</span>
                  </p>
                </div>
              ) : (
                <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg text-xs">
                  <div className="font-semibold text-slate-900">{currentUser.nama}</div>
                  <div className="text-slate-500 mt-0.5 tabular-nums">
                    {currentUser.unitKerja} · Sisa cuti tahunan: {sisaCutiSelected} hari
                  </div>
                </div>
              )}

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Kategori Pengajuan
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {(['Cuti', 'Ijin'] as KategoriPengajuan[]).map((k) => (
                    <button
                      key={k}
                      type="button"
                      onClick={() => handleKategoriChange(k)}
                      className={`py-2 px-3 text-xs font-semibold rounded-lg border transition-colors ${
                        kategori === k
                          ? 'bg-teal-50 border-teal-700 text-teal-900'
                          : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      {k}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className={isAdmin ? '' : 'sm:col-span-2'}>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Jenis {kategori}
                  </label>
                  <select
                    value={jenisCuti}
                    onChange={(e) => setJenisCuti(e.target.value as JenisCutiIjin)}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-teal-700"
                  >
                    {activeJenisOptions.map((j) => (
                      <option key={j} value={j}>
                        {j}
                      </option>
                    ))}
                  </select>
                </div>

                {isAdmin && (
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Status Awal
                    </label>
                    <select
                      value={statusAwal}
                      onChange={(e) => setStatusAwal(e.target.value as StatusCuti)}
                      className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-teal-700"
                    >
                      <option value="Menunggu">Menunggu Persetujuan</option>
                      <option value="Disetujui">Disetujui</option>
                    </select>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Tanggal Mulai
                  </label>
                  <input
                    type="date"
                    required
                    value={tanggalMulai}
                    onChange={(e) => {
                      setTanggalMulai(e.target.value);
                      if (e.target.value > tanggalSelesai) {
                        setTanggalSelesai(e.target.value);
                      }
                    }}
                    className="w-full px-3 py-2 text-sm tabular-nums border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-700"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Tanggal Selesai
                  </label>
                  <input
                    type="date"
                    required
                    value={tanggalSelesai}
                    min={tanggalMulai}
                    onChange={(e) => setTanggalSelesai(e.target.value)}
                    className="w-full px-3 py-2 text-sm tabular-nums border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-700"
                  />
                </div>
              </div>

              {kategori === 'Ijin' && (
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Jam Ijin (Opsional)
                  </label>
                  <input
                    type="text"
                    value={jamIjin}
                    onChange={(e) => setJamIjin(e.target.value)}
                    placeholder="Contoh: 08:00 - 11:00 WIB atau Sehari Penuh"
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-700"
                  />
                </div>
              )}

              <div className="text-xs text-slate-600 tabular-nums">
                Total durasi terhitung: <span className="font-semibold text-slate-900">{computedDays} hari kalender</span>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Alasan &amp; Pelimpahan Tugas <span className="text-red-600">*</span>
                </label>
                <textarea
                  rows={2}
                  required
                  value={keterangan}
                  onChange={(e) => setKeterangan(e.target.value)}
                  placeholder="Contoh: Keperluan keluarga, pelayanan Poli dilimpahkan sementara..."
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-700"
                />
              </div>

              <div className="pt-4 border-t border-slate-100 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-sm font-medium text-white bg-teal-700 rounded-lg hover:bg-teal-800"
                >
                  Kirim Pengajuan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

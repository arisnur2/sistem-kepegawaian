import React, { useEffect, useState } from 'react';
import { FileSpreadsheet, UserPlus, X } from 'lucide-react';
import {
  JenisKelamin,
  Pegawai,
  RoleAkun,
  RumpunProfesi,
  StatusAktif,
  StatusKepegawaian,
  UnitKerja,
} from '../types/kepegawaian';
import { BulkImportSummary } from '../utils/excelPegawai';
import {
  addYearsToIsoDate,
  GOLONGAN_OPTIONS,
  RUMPUN_PROFESI_OPTIONS,
  STATUS_KEPEGAWAIAN_OPTIONS,
  UNIT_KERJA_OPTIONS,
} from '../utils/kepegawaianUtils';
import { PegawaiExcelImportPanel } from './PegawaiExcelImportPanel';

interface PegawaiFormModalProps {
  open: boolean;
  editingPegawai: Pegawai | null;
  onClose: () => void;
  onSave: (data: Omit<Pegawai, 'id' | 'updatedAt'>, editingId?: string) => void;
  onImportRows?: (
    rows: Omit<Pegawai, 'id' | 'updatedAt'>[],
    mode: 'skip' | 'update'
  ) => Promise<BulkImportSummary>;
  onNotify?: (msg: string, isError?: boolean) => void;
}

export const PegawaiFormModal: React.FC<PegawaiFormModalProps> = ({
  open,
  editingPegawai,
  onClose,
  onSave,
  onImportRows,
  onNotify,
}) => {
  const [createMode, setCreateMode] = useState<'manual' | 'excel'>('manual');
  const [nama, setNama] = useState('');
  const [userId, setUserId] = useState('');
  const [password, setPassword] = useState('pegawai123');
  const [roleAkun, setRoleAkun] = useState<RoleAkun>('karyawan');
  const [nip, setNip] = useState('');
  const [nik, setNik] = useState('');
  const [noKK, setNoKK] = useState('');
  const [tempatLahir, setTempatLahir] = useState('Pacitan');
  const [tanggalLahir, setTanggalLahir] = useState('1990-01-01');
  const [jenisKelamin, setJenisKelamin] = useState<JenisKelamin>('Perempuan');
  const [pendidikanTerakhir, setPendidikanTerakhir] = useState('D3 Kebidanan');
  const [statusKepegawaian, setStatusKepegawaian] = useState<StatusKepegawaian>('PNS');
  const [pangkatGolongan, setPangkatGolongan] = useState('Penata Muda (III/a)');
  const [jabatan, setJabatan] = useState('');
  const [rumpunProfesi, setRumpunProfesi] = useState<RumpunProfesi>('Perawat');
  const [unitKerja, setUnitKerja] = useState<UnitKerja>('Poli Umum');
  const [tmtMasuk, setTmtMasuk] = useState('2020-01-01');
  const [tmtPangkatTerakhir, setTmtPangkatTerakhir] = useState('');
  const [nomorSkPangkatTerakhir, setNomorSkPangkatTerakhir] = useState('');
  const [tmtKenaikanPangkatBerikutnya, setTmtKenaikanPangkatBerikutnya] = useState('');
  const [tmtKgbTerakhir, setTmtKgbTerakhir] = useState('');
  const [tmtKgbBerikutnya, setTmtKgbBerikutnya] = useState('');
  const [statusAktif, setStatusAktif] = useState<StatusAktif>('Aktif');
  const [noTelepon, setNoTelepon] = useState('');
  const [email, setEmail] = useState('');
  const [alamat, setAlamat] = useState('Kec. Kebonagung, Kab. Pacitan');
  const [wajibStrSip, setWajibStrSip] = useState(true);
  const [strNomor, setStrNomor] = useState('');
  const [strSeumurHidup, setStrSeumurHidup] = useState(true);
  const [strBerlaku, setStrBerlaku] = useState('');
  const [sipNomor, setSipNomor] = useState('');
  const [sipBerlaku, setSipBerlaku] = useState('');
  const [jatahCutiTahunan, setJatahCutiTahunan] = useState(12);
  const [catatan, setCatatan] = useState('');

  useEffect(() => {
    if (!open) return;
    setCreateMode('manual');
    if (editingPegawai) {
      setNama(editingPegawai.nama);
      setUserId(editingPegawai.userId);
      setPassword(editingPegawai.password);
      setRoleAkun(editingPegawai.roleAkun);
      setNip(editingPegawai.nip);
      setNik(editingPegawai.nik);
      setNoKK(editingPegawai.noKK ?? '');
      setTempatLahir(editingPegawai.tempatLahir);
      setTanggalLahir(editingPegawai.tanggalLahir);
      setJenisKelamin(editingPegawai.jenisKelamin);
      setPendidikanTerakhir(editingPegawai.pendidikanTerakhir);
      setStatusKepegawaian(editingPegawai.statusKepegawaian);
      setPangkatGolongan(editingPegawai.pangkatGolongan);
      setJabatan(editingPegawai.jabatan);
      setRumpunProfesi(editingPegawai.rumpunProfesi);
      setUnitKerja(editingPegawai.unitKerja);
      setTmtMasuk(editingPegawai.tmtMasuk);
      setTmtPangkatTerakhir(editingPegawai.tmtPangkatTerakhir ?? '');
      setNomorSkPangkatTerakhir(editingPegawai.nomorSkPangkatTerakhir ?? '');
      setTmtKenaikanPangkatBerikutnya(editingPegawai.tmtKenaikanPangkatBerikutnya ?? '');
      setTmtKgbTerakhir(editingPegawai.tmtKgbTerakhir ?? '');
      setTmtKgbBerikutnya(editingPegawai.tmtKgbBerikutnya ?? '');
      setStatusAktif(editingPegawai.statusAktif);
      setNoTelepon(editingPegawai.noTelepon);
      setEmail(editingPegawai.email);
      setAlamat(editingPegawai.alamat);
      setWajibStrSip(editingPegawai.wajibStrSip);
      setStrNomor(editingPegawai.strNomor ?? '');
      setStrSeumurHidup(Boolean(editingPegawai.strSeumurHidup));
      setStrBerlaku(editingPegawai.strBerlaku ?? '');
      setSipNomor(editingPegawai.sipNomor ?? '');
      setSipBerlaku(editingPegawai.sipBerlaku ?? '');
      setJatahCutiTahunan(editingPegawai.jatahCutiTahunan);
      setCatatan(editingPegawai.catatan ?? '');
    } else {
      setNama('');
      setUserId('');
      setPassword('pegawai123');
      setRoleAkun('karyawan');
      setNip('');
      setNik('');
      setNoKK('');
      setTempatLahir('Pacitan');
      setTanggalLahir('1992-05-10');
      setJenisKelamin('Perempuan');
      setPendidikanTerakhir('D3 Keperawatan');
      setStatusKepegawaian('PPPK');
      setPangkatGolongan('Golongan VII');
      setJabatan('');
      setRumpunProfesi('Perawat');
      setUnitKerja('Poli Umum');
      setTmtMasuk('2024-03-01');
      setTmtPangkatTerakhir('');
      setNomorSkPangkatTerakhir('');
      setTmtKenaikanPangkatBerikutnya('');
      setTmtKgbTerakhir('');
      setTmtKgbBerikutnya('');
      setStatusAktif('Aktif');
      setNoTelepon('');
      setEmail('');
      setAlamat('Kec. Kebonagung, Kab. Pacitan');
      setWajibStrSip(true);
      setStrNomor('');
      setStrSeumurHidup(true);
      setStrBerlaku('');
      setSipNomor('');
      setSipBerlaku('');
      setJatahCutiTahunan(12);
      setCatatan('');
    }
  }, [open, editingPegawai]);

  if (!open) return null;

  const isPasswordOptionalOnEdit = Boolean(editingPegawai && !editingPegawai.password);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (
      !nama.trim() ||
      !nip.trim() ||
      !jabatan.trim() ||
      !userId.trim() ||
      (!isPasswordOptionalOnEdit && !password.trim())
    ) {
      return;
    }

    onSave(
      {
        nama: nama.trim(),
        userId: userId.trim(),
        password: password.trim(),
        roleAkun,
        nip: nip.trim(),
        nik: nik.trim(),
        noKK: noKK.trim() || undefined,
        tempatLahir: tempatLahir.trim(),
        tanggalLahir,
        jenisKelamin,
        pendidikanTerakhir: pendidikanTerakhir.trim(),
        statusKepegawaian,
        pangkatGolongan,
        jabatan: jabatan.trim(),
        rumpunProfesi,
        unitKerja,
        tmtMasuk,
        tmtPangkatTerakhir: tmtPangkatTerakhir || undefined,
        nomorSkPangkatTerakhir: nomorSkPangkatTerakhir.trim() || undefined,
        tmtKenaikanPangkatBerikutnya: tmtKenaikanPangkatBerikutnya || undefined,
        tmtKgbTerakhir: tmtKgbTerakhir || undefined,
        tmtKgbBerikutnya: tmtKgbBerikutnya || undefined,
        statusAktif,
        noTelepon: noTelepon.trim(),
        email: email.trim(),
        alamat: alamat.trim(),
        wajibStrSip,
        strNomor: wajibStrSip ? strNomor.trim() || undefined : undefined,
        strSeumurHidup: wajibStrSip ? strSeumurHidup : false,
        strBerlaku: wajibStrSip && !strSeumurHidup ? strBerlaku || undefined : undefined,
        sipNomor: wajibStrSip ? sipNomor.trim() || undefined : undefined,
        sipBerlaku: wajibStrSip ? sipBerlaku || undefined : undefined,
        jatahCutiTahunan: Number(jatahCutiTahunan) || 12,
        riwayatDiklat: editingPegawai?.riwayatDiklat ?? [],
        catatan: catatan.trim() || undefined,
      },
      editingPegawai?.id
    );
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 no-print"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pegawai-form-title"
    >
      <div className="bg-white border border-slate-200 rounded-xl w-full max-w-3xl max-h-[90vh] flex flex-col shadow-2xl">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <div>
            <h2 id="pegawai-form-title" className="text-lg font-bold text-slate-900">
              {editingPegawai ? 'Ubah Data Pegawai' : 'Tambah Pegawai Baru'}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              {editingPegawai
                ? 'Perbarui identitas, kredensial akun login, status kepegawaian, dan legalitas praktik'
                : 'Tambah satu pegawai secara manual atau unggah data massal lewat file Excel (.xlsx)'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-800 rounded-lg hover:bg-slate-100"
            aria-label="Tutup form pegawai"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {!editingPegawai && onImportRows && (
          <div className="px-6 pt-4 pb-0 border-b border-slate-100 bg-slate-50/70">
            <div
              className="inline-flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg mb-3"
              role="tablist"
              aria-label="Metode tambah pegawai"
            >
              <button
                type="button"
                role="tab"
                aria-selected={createMode === 'manual'}
                onClick={() => setCreateMode('manual')}
                className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                  createMode === 'manual'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <UserPlus className="w-3.5 h-3.5" />
                <span>Input Manual</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={createMode === 'excel'}
                onClick={() => setCreateMode('excel')}
                className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                  createMode === 'excel'
                    ? 'bg-white text-teal-800 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <FileSpreadsheet className="w-3.5 h-3.5" />
                <span>Unggah File Excel</span>
              </button>
            </div>
          </div>
        )}

        {!editingPegawai && onImportRows && createMode === 'excel' ? (
          <div className="overflow-y-auto p-6">
            <PegawaiExcelImportPanel
              onImportRows={onImportRows}
              onDone={onClose}
              onCancel={onClose}
              onNotify={onNotify}
            />
          </div>
        ) : (
        <form onSubmit={handleSubmit} className="overflow-y-auto p-6 space-y-6">
          {/* Identitas Utama */}
          <div className="space-y-4">
            <h3 className="text-sm font-semibold text-slate-900">1. Identitas &amp; Kependudukan</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Nama Lengkap &amp; Gelar <span className="text-red-600">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={nama}
                  onChange={(e) => setNama(e.target.value)}
                  placeholder="Contoh: dr. Budi Santoso / Siti Aminah, A.Md.Keb."
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-700"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  NIP / NIPPPK / NRPTT <span className="text-red-600">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={nip}
                  onChange={(e) => setNip(e.target.value)}
                  placeholder="19900101 202012 2 001 atau BLUD-2024-001"
                  className="w-full px-3 py-2 text-sm font-mono border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-700"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">NIK (KTP)</label>
                <input
                  type="text"
                  value={nik}
                  onChange={(e) => setNik(e.target.value)}
                  placeholder="16 digit NIK"
                  className="w-full px-3 py-2 text-sm font-mono border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-700"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Nomor Kartu Keluarga (KK)
                </label>
                <input
                  type="text"
                  value={noKK}
                  onChange={(e) => setNoKK(e.target.value)}
                  placeholder="16 digit No. KK"
                  className="w-full px-3 py-2 text-sm font-mono border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-700"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Pendidikan / Ijazah Terakhir
                </label>
                <input
                  type="text"
                  value={pendidikanTerakhir}
                  onChange={(e) => setPendidikanTerakhir(e.target.value)}
                  placeholder="Contoh: S1 Keperawatan Profesi Ners"
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-700"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Tempat Lahir</label>
                <input
                  type="text"
                  value={tempatLahir}
                  onChange={(e) => setTempatLahir(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-700"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Tanggal Lahir</label>
                <input
                  type="date"
                  value={tanggalLahir}
                  onChange={(e) => setTanggalLahir(e.target.value)}
                  className="w-full px-3 py-2 text-sm tabular-nums border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-700"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Jenis Kelamin</label>
                <select
                  value={jenisKelamin}
                  onChange={(e) => setJenisKelamin(e.target.value as JenisKelamin)}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-teal-700"
                >
                  <option value="Perempuan">Perempuan</option>
                  <option value="Laki-laki">Laki-laki</option>
                </select>
              </div>
            </div>
          </div>

          {/* Kredensial Akun Login Pegawai */}
          <div className="space-y-4 pt-4 border-t border-slate-100">
            <h3 className="text-sm font-semibold text-slate-900">
              2. Akun Login Karyawan (User ID &amp; Password)
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 bg-slate-50 border border-slate-200 rounded-lg p-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  User ID <span className="text-red-600">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={userId}
                  onChange={(e) => setUserId(e.target.value)}
                  placeholder="Contoh: budi.perawat (bukan NIP/NIK)"
                  className="w-full px-3 py-2 text-sm font-mono bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-700"
                />
                <p className="mt-1 text-[11px] text-slate-500">
                  Digunakan khusus untuk login (terpisah dari NIP / NIK).
                </p>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Password Login {!isPasswordOptionalOnEdit && <span className="text-red-600">*</span>}
                </label>
                <input
                  type="text"
                  required={!isPasswordOptionalOnEdit}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={
                    isPasswordOptionalOnEdit
                      ? 'Kosongkan bila tidak diubah'
                      : 'Minimal 6 karakter'
                  }
                  className="w-full px-3 py-2 text-sm font-mono bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-700"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Peran Akses
                </label>
                <select
                  value={roleAkun}
                  onChange={(e) => setRoleAkun(e.target.value as RoleAkun)}
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-700"
                >
                  <option value="karyawan">Karyawan</option>
                  <option value="admin">Admin / Tata Usaha</option>
                </select>
              </div>
            </div>
          </div>

          {/* Kepegawaian & Penempatan */}
          <div className="space-y-4 pt-4 border-t border-slate-100">
            <h3 className="text-sm font-semibold text-slate-900">3. Status &amp; Penempatan Kerja</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Status Kepegawaian
                </label>
                <select
                  value={statusKepegawaian}
                  onChange={(e) => {
                    const val = e.target.value as StatusKepegawaian;
                    setStatusKepegawaian(val);
                    if (
                      val === 'PPPK PW' ||
                      val === 'BLUD' ||
                      val === 'Kontrak Daerah' ||
                      val === 'Ponkesdes'
                    ) {
                      setPangkatGolongan('Non-Golongan');
                    }
                  }}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-teal-700"
                >
                  {STATUS_KEPEGAWAIAN_OPTIONS.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Pangkat / Golongan
                </label>
                <select
                  value={pangkatGolongan}
                  onChange={(e) => setPangkatGolongan(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-teal-700"
                >
                  {GOLONGAN_OPTIONS.map((gol) => (
                    <option key={gol} value={gol}>
                      {gol}
                    </option>
                  ))}
                </select>
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Jabatan <span className="text-red-600">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={jabatan}
                  onChange={(e) => setJabatan(e.target.value)}
                  placeholder="Contoh: Bidan Terampil (Pustu Wonogondo)"
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-700"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Rumpun Profesi
                </label>
                <select
                  value={rumpunProfesi}
                  onChange={(e) => setRumpunProfesi(e.target.value as RumpunProfesi)}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-teal-700"
                >
                  {RUMPUN_PROFESI_OPTIONS.map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Unit Kerja / Ruangan
                </label>
                <select
                  value={unitKerja}
                  onChange={(e) => setUnitKerja(e.target.value as UnitKerja)}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-teal-700"
                >
                  {UNIT_KERJA_OPTIONS.map((u) => (
                    <option key={u} value={u}>
                      {u}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  TMT Masuk / CPNS / Kontrak
                </label>
                <input
                  type="date"
                  value={tmtMasuk}
                  onChange={(e) => setTmtMasuk(e.target.value)}
                  className="w-full px-3 py-2 text-sm tabular-nums border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-700"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Status Kedinasan
                </label>
                <select
                  value={statusAktif}
                  onChange={(e) => setStatusAktif(e.target.value as StatusAktif)}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-teal-700"
                >
                  <option value="Aktif">Aktif</option>
                  <option value="Cuti">Cuti</option>
                  <option value="Tugas Belajar">Tugas Belajar</option>
                  <option value="Pensiun / Mutasi">Pensiun / Mutasi</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Jatah Cuti Tahunan (Hari)
                </label>
                <input
                  type="number"
                  min={0}
                  max={30}
                  value={jatahCutiTahunan}
                  onChange={(e) => setJatahCutiTahunan(Number(e.target.value))}
                  className="w-full px-3 py-2 text-sm tabular-nums border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-700"
                />
              </div>

              {/* Sub-blok Kenaikan Pangkat & Kenaikan Berkala (KGB) */}
              <div className="sm:col-span-2 bg-slate-50 border border-slate-200 rounded-lg p-4 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="text-xs font-semibold text-slate-900">
                      Riwayat Kenaikan Pangkat &amp; Kenaikan Berkala (KGB)
                    </div>
                    <div className="text-[11px] text-slate-500">
                      Catat TMT pangkat/berkala terakhir agar sistem otomatis memantau jatuh tempo berikutnya
                    </div>
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      TMT Kenaikan Pangkat Terakhir
                    </label>
                    <input
                      type="date"
                      value={tmtPangkatTerakhir}
                      onChange={(e) => {
                        const val = e.target.value;
                        setTmtPangkatTerakhir(val);
                        if (val && !tmtKenaikanPangkatBerikutnya && statusKepegawaian === 'PNS') {
                          setTmtKenaikanPangkatBerikutnya(addYearsToIsoDate(val, 4));
                        }
                      }}
                      className="w-full px-3 py-2 text-sm tabular-nums bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-700"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Nomor SK Pangkat Terakhir
                    </label>
                    <input
                      type="text"
                      value={nomorSkPangkatTerakhir}
                      onChange={(e) => setNomorSkPangkatTerakhir(e.target.value)}
                      placeholder="Contoh: 823.3/0412/BKD/2023"
                      className="w-full px-3 py-2 text-sm font-mono bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-700"
                    />
                  </div>
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="block text-xs font-medium text-slate-700">
                        Jadwal Kenaikan Pangkat Berikutnya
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
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      TMT Kenaikan Berkala (KGB) Terakhir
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
                  <div className="sm:col-span-2">
                    <div className="flex items-center justify-between mb-1">
                      <label className="block text-xs font-medium text-slate-700">
                        Jadwal Kenaikan Berkala (KGB) Berikutnya (ASN)
                      </label>
                      {tmtKgbTerakhir && (
                        <button
                          type="button"
                          onClick={() => setTmtKgbBerikutnya(addYearsToIsoDate(tmtKgbTerakhir, 2))}
                          className="text-[11px] font-medium text-teal-700 hover:text-teal-900"
                        >
                          Hitung KGB +2 Tahun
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
            </div>
          </div>

          {/* Legalitas STR & SIP */}
          <div className="space-y-4 pt-4 border-t border-slate-100">
            <div className="flex items-center justify-between gap-4">
              <h3 className="text-sm font-semibold text-slate-900">
                4. Legalitas Tenaga Kesehatan (STR &amp; SIP)
              </h3>
              <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={wajibStrSip}
                  onChange={(e) => setWajibStrSip(e.target.checked)}
                  className="rounded border-slate-300 text-teal-700 focus:ring-teal-700"
                />
                <span>Wajib memiliki STR &amp; SIP</span>
              </label>
            </div>

            {wajibStrSip && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-slate-50 border border-slate-200 rounded-lg p-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Nomor STR</label>
                  <input
                    type="text"
                    value={strNomor}
                    onChange={(e) => setStrNomor(e.target.value)}
                    placeholder="Nomor Registrasi STR"
                    className="w-full px-3 py-2 text-sm font-mono bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-700"
                  />
                </div>
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-xs font-medium text-slate-700">
                      Berlaku STR Hingga
                    </label>
                    <label className="inline-flex items-center gap-1.5 text-xs text-teal-800 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={strSeumurHidup}
                        onChange={(e) => setStrSeumurHidup(e.target.checked)}
                        className="rounded border-slate-300 text-teal-700 focus:ring-teal-700"
                      />
                      <span>Seumur Hidup</span>
                    </label>
                  </div>
                  <input
                    type="date"
                    disabled={strSeumurHidup}
                    value={strSeumurHidup ? '' : strBerlaku}
                    onChange={(e) => setStrBerlaku(e.target.value)}
                    className="w-full px-3 py-2 text-sm tabular-nums bg-white border border-slate-200 rounded-lg disabled:bg-slate-100 disabled:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-700"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Nomor SIP / SIK
                  </label>
                  <input
                    type="text"
                    value={sipNomor}
                    onChange={(e) => setSipNomor(e.target.value)}
                    placeholder="503/.../SIP.../408.36/202X"
                    className="w-full px-3 py-2 text-sm font-mono bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-700"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Berlaku SIP Hingga
                  </label>
                  <input
                    type="date"
                    value={sipBerlaku}
                    onChange={(e) => setSipBerlaku(e.target.value)}
                    className="w-full px-3 py-2 text-sm tabular-nums bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-700"
                  />
                </div>
              </div>
            )}
          </div>

          {/* Kontak & Alamat */}
          <div className="space-y-4 pt-4 border-t border-slate-100">
            <h3 className="text-sm font-semibold text-slate-900">5. Kontak &amp; Domisili</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Nomor HP / WhatsApp
                </label>
                <input
                  type="tel"
                  value={noTelepon}
                  onChange={(e) => setNoTelepon(e.target.value)}
                  placeholder="0812xxxxxxxx"
                  className="w-full px-3 py-2 text-sm font-mono border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-700"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Email</label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="nama@pacitankab.go.id"
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-700"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-slate-700 mb-1">Alamat</label>
                <input
                  type="text"
                  value={alamat}
                  onChange={(e) => setAlamat(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-700"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Catatan Kepegawaian (Opsional)
                </label>
                <textarea
                  rows={2}
                  value={catatan}
                  onChange={(e) => setCatatan(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-700"
                />
              </div>
            </div>
          </div>

          <div className="pt-4 border-t border-slate-200 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50"
            >
              Batal
            </button>
            <button
              type="submit"
              className="px-5 py-2 text-sm font-medium text-white bg-teal-700 rounded-lg hover:bg-teal-800"
            >
              {editingPegawai ? 'Simpan Perubahan' : 'Simpan Pegawai'}
            </button>
          </div>
        </form>
        )}
      </div>
    </div>
  );
};

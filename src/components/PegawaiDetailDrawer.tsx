import React, { useState } from 'react';
import {
  Award,
  Link2,
  Pencil,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import { DiklatRecord, Pegawai, PengajuanCuti } from '../types/kepegawaian';
import { buildPegawaiInviteUrl } from '../utils/syncUtils';
import {
  evaluateSipStatus,
  evaluateStrStatus,
  formatTanggalID,
  getInisial,
  hitungMasaKerja,
  hitungSisaCutiTahunan,
} from '../utils/kepegawaianUtils';

interface PegawaiDetailDrawerProps {
  pegawai: Pegawai | null;
  cutiList: PengajuanCuti[];
  showInviteLink?: boolean;
  onClose: () => void;
  onEdit: (pegawai: Pegawai) => void;
  onDeleteRequest: (pegawai: Pegawai) => void;
  onAddDiklat: (pegawaiId: string, diklat: Omit<DiklatRecord, 'id'>) => void;
  onDeleteDiklat: (pegawaiId: string, diklatId: string) => void;
  onNotify?: (msg: string, isError?: boolean) => void;
}

export const PegawaiDetailDrawer: React.FC<PegawaiDetailDrawerProps> = ({
  pegawai,
  cutiList,
  showInviteLink = false,
  onClose,
  onEdit,
  onDeleteRequest,
  onAddDiklat,
  onDeleteDiklat,
  onNotify,
}) => {
  const [showDiklatForm, setShowDiklatForm] = useState(false);
  const [namaPelatihan, setNamaPelatihan] = useState('');
  const [penyelenggara, setPenyelenggara] = useState('');
  const [tahun, setTahun] = useState(String(new Date().getFullYear()));
  const [jamPelajaran, setJamPelajaran] = useState('16');
  const [nomorSertifikat, setNomorSertifikat] = useState('');

  if (!pegawai) return null;

  const strEval = evaluateStrStatus(pegawai);
  const sipEval = evaluateSipStatus(pegawai);
  const sisaCuti = hitungSisaCutiTahunan(pegawai, cutiList);

  const handleSubmitDiklat = (e: React.FormEvent) => {
    e.preventDefault();
    if (!namaPelatihan.trim() || !penyelenggara.trim()) return;
    onAddDiklat(pegawai.id, {
      namaPelatihan: namaPelatihan.trim(),
      penyelenggara: penyelenggara.trim(),
      tahun: Number(tahun) || new Date().getFullYear(),
      jamPelajaran: Number(jamPelajaran) || 0,
      nomorSertifikat: nomorSertifikat.trim() || '-',
    });
    setNamaPelatihan('');
    setPenyelenggara('');
    setNomorSertifikat('');
    setShowDiklatForm(false);
  };

  const handleCopyInviteLink = async () => {
    const url = buildPegawaiInviteUrl(pegawai);
    try {
      await navigator.clipboard.writeText(url);
      onNotify?.(
        `Link Login HP untuk ${pegawai.nama} disalin. Kirim link ini ke HP karyawan agar bisa langsung login.`
      );
    } catch {
      onNotify?.('Gagal menyalin link ke clipboard peramban.', true);
    }
  };

  return (
    <div
      className="fixed inset-0 z-40 flex justify-end bg-slate-900/40 no-print"
      role="dialog"
      aria-modal="true"
      aria-label={`Detail Pegawai ${pegawai.nama}`}
    >
      <div className="fixed inset-0" onClick={onClose} aria-hidden="true" />
      <div className="relative w-full max-w-xl bg-white h-full overflow-y-auto border-l border-slate-200 shadow-2xl flex flex-col">
        {/* Header */}
        <div className="sticky top-0 z-10 bg-white border-b border-slate-200 px-6 py-4 flex items-start justify-between gap-4">
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-11 h-11 rounded-xl bg-teal-50 border border-teal-200 text-teal-800 font-bold text-sm flex items-center justify-center shrink-0">
              {getInisial(pegawai.nama)}
            </div>
            <div className="min-w-0">
              <h2 className="text-lg font-bold text-slate-900 truncate">{pegawai.nama}</h2>
              <div className="text-xs text-slate-500 mt-0.5 flex flex-wrap items-center gap-x-2">
                <span className="font-mono tabular-nums text-slate-700">{pegawai.nip}</span>
                <span aria-hidden="true">·</span>
                <span>{pegawai.statusKepegawaian}</span>
                <span aria-hidden="true">·</span>
                <span>{pegawai.statusAktif}</span>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-800 rounded-lg hover:bg-slate-100"
            aria-label="Tutup panel detail"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 space-y-6 flex-1">
          {/* Action bar */}
          <div className="flex items-center justify-between gap-3 pb-4 border-b border-slate-100">
            <div className="text-xs text-slate-500 tabular-nums">
              Sisa Cuti Tahunan: <span className="font-semibold text-slate-900">{sisaCuti} dari {pegawai.jatahCutiTahunan} hari</span>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {showInviteLink && (
                <button
                  type="button"
                  onClick={handleCopyInviteLink}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-teal-800 bg-teal-50 border border-teal-200 rounded-lg hover:bg-teal-100 whitespace-nowrap"
                  title="Salin link agar karyawan bisa membuka akunnya di HP/perangkat lain"
                >
                  <Link2 className="w-3.5 h-3.5" />
                  <span>Salin Link Login HP</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => onEdit(pegawai)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50"
              >
                <Pencil className="w-3.5 h-3.5" />
                <span>Ubah Data</span>
              </button>
              <button
                type="button"
                onClick={() => onDeleteRequest(pegawai)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-red-700 bg-white border border-red-200 rounded-lg hover:bg-red-50"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Hapus</span>
              </button>
            </div>
          </div>

          {/* Section 1: Kepegawaian & Jabatan */}
          <section className="space-y-3">
            <h3 className="text-sm font-semibold text-slate-900">Informasi Kepegawaian</h3>
            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-3 text-xs border-t border-slate-100 pt-3">
              <div>
                <dt className="text-slate-500">User ID (Login Akun)</dt>
                <dd className="mt-0.5 font-mono font-semibold text-teal-800">{pegawai.userId}</dd>
              </div>
              <div>
                <dt className="text-slate-500">NIP / NRPTT</dt>
                <dd className="mt-0.5 font-mono text-slate-900">{pegawai.nip || '—'}</dd>
              </div>
              <div>
                <dt className="text-slate-500">NIK (KTP)</dt>
                <dd className="mt-0.5 font-mono text-slate-900">{pegawai.nik || '—'}</dd>
              </div>
              <div>
                <dt className="text-slate-500">Jabatan</dt>
                <dd className="mt-0.5 font-medium text-slate-900">{pegawai.jabatan}</dd>
              </div>
              <div>
                <dt className="text-slate-500">Unit Kerja / Layanan</dt>
                <dd className="mt-0.5 font-medium text-slate-900">{pegawai.unitKerja}</dd>
              </div>
              <div>
                <dt className="text-slate-500">Rumpun Profesi</dt>
                <dd className="mt-0.5 font-medium text-slate-900">{pegawai.rumpunProfesi}</dd>
              </div>
              <div>
                <dt className="text-slate-500">Pangkat / Golongan</dt>
                <dd className="mt-0.5 font-medium text-slate-900">{pegawai.pangkatGolongan}</dd>
              </div>
              <div>
                <dt className="text-slate-500">TMT Masuk &amp; Masa Kerja</dt>
                <dd className="mt-0.5 font-medium text-slate-900 tabular-nums">
                  {formatTanggalID(pegawai.tmtMasuk)} · {hitungMasaKerja(pegawai.tmtMasuk)}
                </dd>
              </div>
              <div>
                <dt className="text-slate-500">TMT Pangkat Terakhir</dt>
                <dd className="mt-0.5 font-medium text-slate-900 tabular-nums">
                  {formatTanggalID(pegawai.tmtPangkatTerakhir)}
                </dd>
              </div>
              <div>
                <dt className="text-slate-500">No. SK Pangkat Terakhir</dt>
                <dd className="mt-0.5 font-mono text-slate-900">
                  {pegawai.nomorSkPangkatTerakhir || '—'}
                </dd>
              </div>
              <div>
                <dt className="text-slate-500">Jadwal Kenaikan Pangkat Berikutnya</dt>
                <dd className="mt-0.5 font-medium text-slate-900 tabular-nums">
                  {formatTanggalID(pegawai.tmtKenaikanPangkatBerikutnya)}
                </dd>
              </div>
              <div>
                <dt className="text-slate-500">TMT KGB Terakhir</dt>
                <dd className="mt-0.5 font-medium text-slate-900 tabular-nums">
                  {formatTanggalID(pegawai.tmtKgbTerakhir)}
                </dd>
              </div>
              <div>
                <dt className="text-slate-500">Jadwal KGB Berikutnya</dt>
                <dd className="mt-0.5 font-medium text-slate-900 tabular-nums">
                  {formatTanggalID(pegawai.tmtKgbBerikutnya)}
                </dd>
              </div>
            </dl>
          </section>

          {/* Section 2: Legalitas STR & SIP */}
          <section className="space-y-3 pt-4 border-t border-slate-100">
            <h3 className="text-sm font-semibold text-slate-900">Legalitas Praktik (STR &amp; SIP)</h3>
            {!pegawai.wajibStrSip ? (
              <p className="text-xs text-slate-500">
                Pegawai ini berada pada rumpun non-klinis / penunjang yang tidak diwajibkan memiliki STR dan SIP.
              </p>
            ) : (
              <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-3 text-xs">
                <div>
                  <dt className="text-slate-500">Nomor STR</dt>
                  <dd className="mt-0.5 font-mono tabular-nums text-slate-900">
                    {pegawai.strNomor || '—'}
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-500">Status Masa Berlaku STR</dt>
                  <dd
                    className={`mt-0.5 font-semibold tabular-nums ${
                      strEval.status === 'kedaluwarsa'
                        ? 'text-red-700'
                        : strEval.status === 'segera_berakhir'
                          ? 'text-amber-700'
                          : 'text-emerald-700'
                    }`}
                  >
                    {strEval.label}
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-500">Nomor SIP / SIK</dt>
                  <dd className="mt-0.5 font-mono tabular-nums text-slate-900">
                    {pegawai.sipNomor || '—'}
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-500">Status Masa Berlaku SIP</dt>
                  <dd
                    className={`mt-0.5 font-semibold tabular-nums ${
                      sipEval.status === 'kedaluwarsa'
                        ? 'text-red-700'
                        : sipEval.status === 'segera_berakhir'
                          ? 'text-amber-700'
                          : 'text-emerald-700'
                    }`}
                  >
                    {sipEval.label}
                  </dd>
                </div>
              </dl>
            )}
          </section>

          {/* Section 3: Identitas Pribadi & Kontak */}
          <section className="space-y-3 pt-4 border-t border-slate-100">
            <h3 className="text-sm font-semibold text-slate-900">Identitas Pribadi &amp; Kontak</h3>
            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-3 text-xs">
              <div>
                <dt className="text-slate-500">NIK (KTP)</dt>
                <dd className="mt-0.5 font-mono tabular-nums text-slate-900">{pegawai.nik || '—'}</dd>
              </div>
              <div>
                <dt className="text-slate-500">Nomor Kartu Keluarga (KK)</dt>
                <dd className="mt-0.5 font-mono tabular-nums text-slate-900">{pegawai.noKK || '—'}</dd>
              </div>
              <div>
                <dt className="text-slate-500">User ID Login &amp; Peran</dt>
                <dd className="mt-0.5 font-mono text-slate-900">
                  {pegawai.userId} · {pegawai.roleAkun === 'admin' ? 'Admin / TU' : 'Karyawan'}
                </dd>
              </div>
              <div>
                <dt className="text-slate-500">Tempat, Tanggal Lahir</dt>
                <dd className="mt-0.5 font-medium text-slate-900 tabular-nums">
                  {pegawai.tempatLahir}, {formatTanggalID(pegawai.tanggalLahir)}
                </dd>
              </div>
              <div>
                <dt className="text-slate-500">Jenis Kelamin &amp; Pendidikan</dt>
                <dd className="mt-0.5 font-medium text-slate-900">
                  {pegawai.jenisKelamin} · {pegawai.pendidikanTerakhir}
                </dd>
              </div>
              <div>
                <dt className="text-slate-500">Telepon / WhatsApp</dt>
                <dd className="mt-0.5 font-mono tabular-nums text-slate-900">{pegawai.noTelepon || '—'}</dd>
              </div>
              <div className="sm:col-span-2">
                <dt className="text-slate-500">Email</dt>
                <dd className="mt-0.5 font-medium text-slate-900">{pegawai.email || '—'}</dd>
              </div>
              <div className="sm:col-span-2">
                <dt className="text-slate-500">Alamat Domisili</dt>
                <dd className="mt-0.5 font-medium text-slate-900 leading-relaxed">{pegawai.alamat || '—'}</dd>
              </div>
              {pegawai.catatan && (
                <div className="sm:col-span-2">
                  <dt className="text-slate-500">Catatan Administrasi</dt>
                  <dd className="mt-0.5 text-slate-700 leading-relaxed">{pegawai.catatan}</dd>
                </div>
              )}
            </dl>
          </section>

          {/* Section 4: Riwayat Diklat & Sertifikasi */}
          <section className="space-y-3 pt-4 border-t border-slate-100">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-slate-900">
                Riwayat Diklat &amp; Pelatihan ({pegawai.riwayatDiklat.length})
              </h3>
              <button
                type="button"
                onClick={() => setShowDiklatForm((prev) => !prev)}
                className="inline-flex items-center gap-1 text-xs font-medium text-teal-700 hover:text-teal-900"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{showDiklatForm ? 'Tutup Form' : 'Tambah Diklat'}</span>
              </button>
            </div>

            {showDiklatForm && (
              <form
                onSubmit={handleSubmitDiklat}
                className="p-4 bg-slate-50 border border-slate-200 rounded-lg space-y-3"
              >
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Nama Pelatihan / Workshop
                    </label>
                    <input
                      type="text"
                      required
                      value={namaPelatihan}
                      onChange={(e) => setNamaPelatihan(e.target.value)}
                      placeholder="Contoh: Pelatihan BTCLS / Manajemen Puskesmas"
                      className="w-full px-3 py-1.5 text-xs bg-white border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-teal-700"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Penyelenggara
                    </label>
                    <input
                      type="text"
                      required
                      value={penyelenggara}
                      onChange={(e) => setPenyelenggara(e.target.value)}
                      placeholder="Contoh: Bapelkes Jatim"
                      className="w-full px-3 py-1.5 text-xs bg-white border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-teal-700"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">Tahun</label>
                      <input
                        type="number"
                        min="2000"
                        max="2035"
                        value={tahun}
                        onChange={(e) => setTahun(e.target.value)}
                        className="w-full px-3 py-1.5 text-xs bg-white border border-slate-200 rounded-md tabular-nums focus:outline-none focus:ring-2 focus:ring-teal-700"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">JPL</label>
                      <input
                        type="number"
                        min="1"
                        max="500"
                        value={jamPelajaran}
                        onChange={(e) => setJamPelajaran(e.target.value)}
                        className="w-full px-3 py-1.5 text-xs bg-white border border-slate-200 rounded-md tabular-nums focus:outline-none focus:ring-2 focus:ring-teal-700"
                      />
                    </div>
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Nomor Sertifikat
                    </label>
                    <input
                      type="text"
                      value={nomorSertifikat}
                      onChange={(e) => setNomorSertifikat(e.target.value)}
                      placeholder="Opsional"
                      className="w-full px-3 py-1.5 text-xs bg-white border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-teal-700"
                    />
                  </div>
                </div>
                <div className="flex justify-end gap-2">
                  <button
                    type="submit"
                    className="px-3.5 py-1.5 text-xs font-medium text-white bg-teal-700 rounded-md hover:bg-teal-800"
                  >
                    Simpan Riwayat
                  </button>
                </div>
              </form>
            )}

            {pegawai.riwayatDiklat.length === 0 ? (
              <p className="text-xs text-slate-500 py-2">
                Belum ada catatan diklat atau sertifikasi kompetensi yang diinput.
              </p>
            ) : (
              <div className="divide-y divide-slate-100 border border-slate-200 rounded-lg">
                {pegawai.riwayatDiklat.map((diklat) => (
                  <div
                    key={diklat.id}
                    className="px-3.5 py-2.5 flex items-start justify-between gap-3"
                  >
                    <div className="flex items-start gap-2.5 min-w-0">
                      <Award className="w-4 h-4 text-teal-700 mt-0.5 shrink-0" />
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-slate-900">
                          {diklat.namaPelatihan}
                        </div>
                        <div className="text-xs text-slate-500 mt-0.5 tabular-nums">
                          {diklat.penyelenggara} · {diklat.tahun} · {diklat.jamPelajaran} JPL · No. {diklat.nomorSertifikat}
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => onDeleteDiklat(pegawai.id, diklat.id)}
                      className="p-1 text-slate-400 hover:text-red-700 rounded"
                      aria-label={`Hapus diklat ${diklat.namaPelatihan}`}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
};

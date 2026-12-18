import React, { useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  Download,
  Eye,
  FileText,
  FolderOpen,
  Printer,
  Trash2,
  TrendingUp,
  Upload,
  X,
} from 'lucide-react';
import { DokumenPegawai, KategoriDokumen, NavTab, Pegawai } from '../types/kepegawaian';
import {
  downloadDocumentFile,
  getDocumentPreviewUrl,
  printDocumentFile,
} from '../utils/documentActions';
import {
  formatFileSize,
  formatTanggalID,
  getInisial,
  KATEGORI_DOKUMEN_OPTIONS,
} from '../utils/kepegawaianUtils';
import { ConfirmModal } from './ConfirmModal';

interface DataPegawaiViewProps {
  currentUser: Pegawai;
  pegawaiList: Pegawai[];
  dokumenList: DokumenPegawai[];
  onUploadDokumen: (params: {
    pegawaiId: string;
    kategori: KategoriDokumen;
    namaDokumen: string;
    nomorDokumen?: string;
    file: File;
    uploadedBy: string;
  }) => Promise<DokumenPegawai>;
  onDeleteDokumen: (dokumenId: string) => Promise<void>;
  onNavigate?: (tab: NavTab) => void;
  onNotify: (msg: string, isError?: boolean) => void;
}

const REQUIRED_CORE_DOCS: KategoriDokumen[] = ['Ijazah', 'KTP', 'KK', 'SK Pengangkatan / Kontrak'];

export const DataPegawaiView: React.FC<DataPegawaiViewProps> = ({
  currentUser,
  pegawaiList,
  dokumenList,
  onUploadDokumen,
  onDeleteDokumen,
  onNavigate,
  onNotify,
}) => {
  const isAdmin = currentUser.roleAkun === 'admin';
  const [selectedPegawaiId, setSelectedPegawaiId] = useState<string>(currentUser.id);

  const activePegawai = useMemo(() => {
    if (!isAdmin) return currentUser;
    return pegawaiList.find((p) => p.id === selectedPegawaiId) ?? currentUser;
  }, [isAdmin, currentUser, pegawaiList, selectedPegawaiId]);

  const [kategoriFilter, setKategoriFilter] = useState<'Semua' | KategoriDokumen>('Semua');
  const [uploadModalOpen, setUploadModalOpen] = useState(false);
  const [kategori, setKategori] = useState<KategoriDokumen>('Ijazah');
  const [namaDokumen, setNamaDokumen] = useState('');
  const [nomorDokumen, setNomorDokumen] = useState('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isUploading, setIsUploading] = useState(false);

  const [previewState, setPreviewState] = useState<{
    doc: DokumenPegawai;
    url: string;
  } | null>(null);

  const [deleteTarget, setDeleteTarget] = useState<DokumenPegawai | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const employeeDocs = useMemo(() => {
    return dokumenList
      .filter((d) => d.pegawaiId === activePegawai.id)
      .filter((d) => (kategoriFilter === 'Semua' ? true : d.kategori === kategoriFilter));
  }, [dokumenList, activePegawai.id, kategoriFilter]);

  const allEmployeeDocs = useMemo(
    () => dokumenList.filter((d) => d.pegawaiId === activePegawai.id),
    [dokumenList, activePegawai.id]
  );

  const handleOpenUploadModal = (presetKategori?: KategoriDokumen) => {
    const kat = presetKategori ?? 'Ijazah';
    setKategori(kat);
    setNamaDokumen(
      kat === 'KTP'
        ? `KTP — ${activePegawai.nama}`
        : kat === 'KK'
          ? `Kartu Keluarga — ${activePegawai.nama}`
          : kat === 'Ijazah'
            ? `Ijazah ${activePegawai.pendidikanTerakhir}`
            : ''
    );
    setNomorDokumen(
      kat === 'KTP' ? activePegawai.nik : kat === 'KK' ? activePegawai.noKK ?? '' : ''
    );
    setSelectedFile(null);
    setUploadModalOpen(true);
  };

  const handleUploadSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFile) {
      onNotify('Silakan pilih berkas PDF atau gambar terlebih dahulu.', true);
      return;
    }
    if (selectedFile.size > 10 * 1024 * 1024) {
      onNotify('Ukuran berkas maksimal 10 MB.', true);
      return;
    }
    setIsUploading(true);
    try {
      await onUploadDokumen({
        pegawaiId: activePegawai.id,
        kategori,
        namaDokumen: namaDokumen.trim() || `${kategori} — ${selectedFile.name}`,
        nomorDokumen: nomorDokumen.trim() || undefined,
        file: selectedFile,
        uploadedBy: currentUser.nama,
      });
      setUploadModalOpen(false);
      onNotify(`Dokumen ${kategori} berhasil diunggah.`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gagal mengunggah dokumen ke penyimpanan.';
      onNotify(msg, true);
    } finally {
      setIsUploading(false);
    }
  };

  const handleViewDocument = async (doc: DokumenPegawai) => {
    try {
      const url = await getDocumentPreviewUrl(doc);
      if (!url) {
        onNotify('Berkas fisik tidak ditemukan di penyimpanan.', true);
        return;
      }
      setPreviewState({ doc, url });
    } catch {
      onNotify('Gagal membuka pratinjau dokumen.', true);
    }
  };

  const handleClosePreview = () => {
    if (previewState) {
      URL.revokeObjectURL(previewState.url);
    }
    setPreviewState(null);
  };

  const handleDownloadDocument = async (doc: DokumenPegawai) => {
    try {
      const ok = await downloadDocumentFile(doc);
      if (!ok) {
        onNotify('Berkas fisik tidak ditemukan di penyimpanan.', true);
        return;
      }
      onNotify(`Mengunduh ${doc.fileName}...`);
    } catch {
      onNotify('Gagal mengunduh berkas dokumen.', true);
    }
  };

  const handlePrintDocument = async (doc: DokumenPegawai) => {
    try {
      const ownerLabel = `${activePegawai.nama} (NIP: ${activePegawai.nip})`;
      const result = await printDocumentFile(doc, ownerLabel);
      if (result === 'missing') {
        onNotify('Berkas fisik tidak ditemukan di penyimpanan.', true);
      } else if (result === 'blocked') {
        onNotify('Pratinjau cetak dibuka. Gunakan tombol Unduh jika peramban memblokir cetak PDF.', true);
      }
    } catch {
      onNotify('Gagal menyiapkan dokumen untuk dicetak.', true);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    await onDeleteDokumen(deleteTarget.id);
    onNotify(`Dokumen ${deleteTarget.namaDokumen} berhasil dihapus.`);
    setDeleteTarget(null);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 pb-2 border-b border-slate-200 no-print">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Data Pegawai &amp; Arsip Dokumen
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Kelola identitas pegawai serta berkas digital (Ijazah, KTP, KK, SK, STR, SIP) dengan fitur lihat, cetak, dan unduh.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 whitespace-nowrap"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Cetak Biodata</span>
          </button>
          <button
            type="button"
            onClick={() => handleOpenUploadModal()}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-teal-700 rounded-lg hover:bg-teal-800 whitespace-nowrap"
          >
            <Upload className="w-3.5 h-3.5" />
            <span>Unggah Dokumen</span>
          </button>
        </div>
      </div>

      {/* Admin Employee Selector */}
      {isAdmin && (
        <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 no-print">
          <div className="text-xs font-medium text-slate-700">
            Pilih Pegawai untuk Melihat / Mengelola Berkas:
          </div>
          <select
            value={activePegawai.id}
            onChange={(e) => setSelectedPegawaiId(e.target.value)}
            aria-label="Pilih pegawai"
            className="w-full sm:w-96 px-3 py-2 text-xs font-medium bg-slate-50 border border-slate-200 rounded-lg text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-700"
          >
            {pegawaiList.map((p) => (
              <option key={p.id} value={p.id}>
                {p.nama} — {p.nip}
              </option>
            ))}
          </select>
        </div>
      )}

      {/* Employee Core Identity Card (Printable) */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 print-full">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-teal-700 to-[#0B2E2B] text-white font-bold text-sm flex items-center justify-center shrink-0">
              {getInisial(activePegawai.nama)}
            </div>
            <div className="min-w-0">
              <div className="text-xs font-medium text-slate-500">Identitas Data Induk Pegawai</div>
              <h2 className="text-lg font-bold text-slate-900 mt-0.5 truncate">{activePegawai.nama}</h2>
            </div>
          </div>
          <div className="text-xs text-slate-600 tabular-nums shrink-0">
            User ID: <span className="font-mono font-semibold text-teal-800">{activePegawai.userId}</span>
            <span className="mx-2 text-slate-300">·</span>
            <span>{activePegawai.statusKepegawaian}</span>
          </div>
        </div>

        <dl className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-x-6 gap-y-4 pt-4 text-xs">
          <div>
            <dt className="text-slate-500">NIP / NRPTT</dt>
            <dd className="mt-1 font-mono font-semibold tabular-nums text-slate-900">
              {activePegawai.nip}
            </dd>
          </div>
          <div>
            <dt className="text-slate-500">NIK (Sesuai KTP)</dt>
            <dd className="mt-1 font-mono font-semibold tabular-nums text-slate-900">
              {activePegawai.nik || '—'}
            </dd>
          </div>
          <div>
            <dt className="text-slate-500">Nomor Kartu Keluarga (KK)</dt>
            <dd className="mt-1 font-mono font-semibold tabular-nums text-slate-900">
              {activePegawai.noKK || '—'}
            </dd>
          </div>
          <div>
            <dt className="text-slate-500">Pendidikan / Ijazah Terakhir</dt>
            <dd className="mt-1 font-medium text-slate-900">
              {activePegawai.pendidikanTerakhir}
            </dd>
          </div>
          <div>
            <dt className="text-slate-500">Jabatan &amp; Pangkat</dt>
            <dd className="mt-1 font-medium text-slate-900">
              {activePegawai.jabatan} ({activePegawai.pangkatGolongan})
            </dd>
          </div>
          <div>
            <dt className="text-slate-500">Unit Kerja</dt>
            <dd className="mt-1 font-medium text-slate-900">{activePegawai.unitKerja}</dd>
          </div>
          <div>
            <dt className="text-slate-500">Tempat, Tanggal Lahir</dt>
            <dd className="mt-1 font-medium text-slate-900 tabular-nums">
              {activePegawai.tempatLahir}, {formatTanggalID(activePegawai.tanggalLahir)}
            </dd>
          </div>
          <div>
            <dt className="text-slate-500">Alamat Domisili</dt>
            <dd className="mt-1 font-medium text-slate-900">{activePegawai.alamat}</dd>
          </div>
          <div>
            <dt className="text-slate-500">TMT Pangkat Terakhir</dt>
            <dd className="mt-1 font-medium text-slate-900 tabular-nums">
              {formatTanggalID(activePegawai.tmtPangkatTerakhir)}
            </dd>
          </div>
          <div>
            <dt className="text-slate-500">No. SK Pangkat Terakhir</dt>
            <dd className="mt-1 font-mono font-medium text-slate-900">
              {activePegawai.nomorSkPangkatTerakhir || '—'}
            </dd>
          </div>
          <div>
            <dt className="text-slate-500">Jadwal Kenaikan Pangkat Berikutnya</dt>
            <dd className="mt-1 font-medium text-slate-900 tabular-nums">
              {formatTanggalID(activePegawai.tmtKenaikanPangkatBerikutnya)}
            </dd>
          </div>
          <div>
            <dt className="text-slate-500">Kenaikan Berkala (KGB) Terakhir / Berikutnya</dt>
            <dd className="mt-1 font-medium text-slate-900 tabular-nums">
              {formatTanggalID(activePegawai.tmtKgbTerakhir)} →{' '}
              {formatTanggalID(activePegawai.tmtKgbBerikutnya)}
            </dd>
          </div>
        </dl>

        {onNavigate && (
          <div className="mt-4 pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3 no-print">
            <span className="text-xs text-slate-500">
              Perlu mengisi atau memperbarui riwayat kenaikan pangkat terakhir &amp; berkala?
            </span>
            <button
              type="button"
              onClick={() => onNavigate('kenaikan-pangkat')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-teal-800 bg-teal-50 border border-teal-200 rounded-lg hover:bg-teal-100 transition-colors"
            >
              <TrendingUp className="w-3.5 h-3.5" />
              <span>Isi / Pantau Kenaikan Pangkat</span>
            </button>
          </div>
        )}

        {/* Core Document Checklist */}
        <div className="mt-5 pt-4 border-t border-slate-100 no-print">
          <div className="text-xs font-medium text-slate-500 mb-2.5">
            Kelengkapan Berkas Wajib (Klik untuk unggah cepat):
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            {REQUIRED_CORE_DOCS.map((kat) => {
              const count = allEmployeeDocs.filter((d) => d.kategori === kat).length;
              return (
                <button
                  key={kat}
                  type="button"
                  onClick={() => handleOpenUploadModal(kat)}
                  className="flex items-center justify-between gap-2 px-3 py-2 text-left bg-slate-50 hover:bg-teal-50/70 border border-slate-200 rounded-lg transition-colors"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-slate-900 truncate">{kat}</div>
                    <div
                      className={`text-xs mt-0.5 tabular-nums ${
                        count > 0 ? 'text-emerald-700 font-medium' : 'text-amber-700'
                      }`}
                    >
                      {count > 0 ? `${count} berkas` : 'Belum diunggah'}
                    </div>
                  </div>
                  {count > 0 ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  ) : (
                    <Upload className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Category Filter + Document List */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden no-print">
        <div className="px-5 py-4 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-semibold text-slate-900">
              Arsip Berkas Digital ({employeeDocs.length})
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Format yang didukung: PDF (maks. 4,5 MB) &amp; Foto JPG/PNG/WebP (kompresi otomatis)
            </p>
          </div>
          <select
            value={kategoriFilter}
            onChange={(e) => setKategoriFilter(e.target.value as 'Semua' | KategoriDokumen)}
            aria-label="Filter kategori dokumen"
            className="px-3 py-1.5 text-xs font-medium bg-white border border-slate-200 rounded-lg text-slate-700 focus:outline-none focus:ring-2 focus:ring-teal-700"
          >
            <option value="Semua">Semua Kategori Berkas</option>
            {KATEGORI_DOKUMEN_OPTIONS.map((k) => (
              <option key={k} value={k}>
                {k}
              </option>
            ))}
          </select>
        </div>

        {employeeDocs.length === 0 ? (
          <div className="px-6 py-12 text-center">
            <FolderOpen className="w-9 h-9 text-slate-300 mx-auto" />
            <h4 className="mt-3 text-sm font-semibold text-slate-900">
              Belum ada dokumen diunggah
            </h4>
            <p className="mt-1 text-xs text-slate-500 max-w-sm mx-auto">
              Unggah scan Ijazah, KTP, Kartu Keluarga, SK Pengangkatan, STR, atau SIP milik {activePegawai.nama}.
            </p>
            <button
              type="button"
              onClick={() => handleOpenUploadModal()}
              className="mt-4 inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-teal-700 rounded-lg hover:bg-teal-800"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>Unggah Dokumen Sekarang</span>
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 font-semibold text-slate-600">
                  <th className="py-3 pl-5 pr-3 whitespace-nowrap">Kategori &amp; Nama Berkas</th>
                  <th className="py-3 px-3 whitespace-nowrap">Nomor Dokumen</th>
                  <th className="py-3 px-3 whitespace-nowrap">Nama File &amp; Ukuran</th>
                  <th className="py-3 px-3 whitespace-nowrap">Diunggah</th>
                  <th className="py-3 pl-3 pr-5 text-right whitespace-nowrap">Tindakan</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {employeeDocs.map((doc) => (
                  <tr key={doc.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-3.5 pl-5 pr-3">
                      <div className="flex items-center gap-2.5">
                        <FileText className="w-4 h-4 text-teal-700 shrink-0" />
                        <div>
                          <div className="font-semibold text-slate-900">{doc.namaDokumen}</div>
                          <div className="text-slate-500 mt-0.5">{doc.kategori}</div>
                        </div>
                      </div>
                    </td>
                    <td className="py-3.5 px-3 font-mono tabular-nums text-slate-700 whitespace-nowrap">
                      {doc.nomorDokumen || '—'}
                    </td>
                    <td className="py-3.5 px-3 tabular-nums">
                      <div className="text-slate-800 max-w-[200px] truncate">{doc.fileName}</div>
                      <div className="text-slate-500 mt-0.5">{formatFileSize(doc.fileSize)}</div>
                    </td>
                    <td className="py-3.5 px-3 whitespace-nowrap tabular-nums text-slate-600">
                      <div>{formatTanggalID(doc.uploadedAt.slice(0, 10))}</div>
                      <div className="text-slate-400 truncate max-w-[140px]">{doc.uploadedBy}</div>
                    </td>
                    <td className="py-3.5 pl-3 pr-5 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => handleViewDocument(doc)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:text-teal-800 hover:bg-teal-50 rounded-md transition-colors"
                          title="Lihat Dokumen"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>Lihat</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handlePrintDocument(doc)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:text-teal-800 hover:bg-teal-50 rounded-md transition-colors"
                          title="Cetak Dokumen"
                        >
                          <Printer className="w-3.5 h-3.5" />
                          <span>Cetak</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDownloadDocument(doc)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:text-teal-800 hover:bg-teal-50 rounded-md transition-colors"
                          title="Unduh Dokumen"
                        >
                          <Download className="w-3.5 h-3.5" />
                          <span>Unduh</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(doc)}
                          className="p-1.5 text-slate-400 hover:text-red-700 hover:bg-red-50 rounded-md transition-colors"
                          aria-label={`Hapus ${doc.namaDokumen}`}
                          title="Hapus Dokumen"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Upload Document Modal */}
      {uploadModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 no-print"
          role="dialog"
          aria-modal="true"
          aria-labelledby="upload-doc-title"
        >
          <div className="bg-white border border-slate-200 rounded-xl w-full max-w-lg p-6 shadow-2xl">
            <div className="flex items-start justify-between gap-4 pb-4 border-b border-slate-100">
              <div>
                <h2 id="upload-doc-title" className="text-base font-bold text-slate-900">
                  Unggah Dokumen Pegawai
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">{activePegawai.nama}</p>
              </div>
              <button
                type="button"
                onClick={() => setUploadModalOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-800 rounded"
                aria-label="Tutup dialog unggah"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleUploadSubmit} className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Jenis / Kategori Dokumen
                </label>
                <select
                  value={kategori}
                  onChange={(e) => setKategori(e.target.value as KategoriDokumen)}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-teal-700"
                >
                  {KATEGORI_DOKUMEN_OPTIONS.map((k) => (
                    <option key={k} value={k}>
                      {k}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Nama / Keterangan Dokumen <span className="text-red-600">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={namaDokumen}
                  onChange={(e) => setNamaDokumen(e.target.value)}
                  placeholder="Contoh: Ijazah S1 Keperawatan / KTP / Kartu Keluarga"
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-700"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Nomor Dokumen / Seri (Opsional)
                </label>
                <input
                  type="text"
                  value={nomorDokumen}
                  onChange={(e) => setNomorDokumen(e.target.value)}
                  placeholder="Nomor Ijazah, NIK, Nomor KK, atau Nomor SK"
                  className="w-full px-3 py-2 text-sm font-mono border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-700"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Pilih Berkas (PDF, JPG, PNG) <span className="text-red-600">*</span>
                </label>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="application/pdf,image/jpeg,image/png,image/webp"
                  onChange={(e) => setSelectedFile(e.target.files?.[0] ?? null)}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="w-full px-4 py-5 border border-dashed border-slate-300 rounded-lg text-center hover:border-teal-700 hover:bg-teal-50/40 transition-colors"
                >
                  <Upload className="w-5 h-5 text-teal-700 mx-auto" />
                  <div className="mt-2 text-xs font-medium text-slate-800">
                    {selectedFile ? selectedFile.name : 'Klik untuk memilih berkas dari perangkat'}
                  </div>
                  <div className="mt-0.5 text-xs text-slate-500 tabular-nums">
                    {selectedFile
                      ? `${formatFileSize(selectedFile.size)} · Siap diunggah`
                      : 'PDF atau Gambar (maks. 10 MB)'}
                  </div>
                </button>
              </div>

              <div className="pt-4 border-t border-slate-100 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setUploadModalOpen(false)}
                  className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isUploading || !selectedFile}
                  className="px-4 py-2 text-sm font-medium text-white bg-teal-700 rounded-lg hover:bg-teal-800 disabled:opacity-50"
                >
                  {isUploading ? 'Menyimpan...' : 'Simpan Dokumen'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Document Preview Modal */}
      {previewState && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/70 no-print"
          role="dialog"
          aria-modal="true"
          aria-label={`Pratinjau ${previewState.doc.namaDokumen}`}
        >
          <div className="bg-white border border-slate-200 rounded-xl w-full max-w-4xl h-[86vh] flex flex-col shadow-2xl overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between gap-4">
              <div className="min-w-0">
                <div className="text-sm font-bold text-slate-900 truncate">
                  {previewState.doc.namaDokumen}
                </div>
                <div className="text-xs text-slate-500 truncate tabular-nums">
                  {previewState.doc.kategori} · {previewState.doc.fileName} ·{' '}
                  {formatFileSize(previewState.doc.fileSize)}
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => handlePrintDocument(previewState.doc)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>Cetak</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleDownloadDocument(previewState.doc)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-teal-700 rounded-lg hover:bg-teal-800"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Unduh</span>
                </button>
                <button
                  type="button"
                  onClick={handleClosePreview}
                  className="p-1.5 text-slate-400 hover:text-slate-800 rounded-lg hover:bg-slate-100"
                  aria-label="Tutup pratinjau dokumen"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div className="flex-1 bg-slate-100 overflow-auto flex items-center justify-center p-4">
              {previewState.doc.mimeType.startsWith('image/') ? (
                <img
                  src={previewState.url}
                  alt={previewState.doc.namaDokumen}
                  className="max-w-full max-h-full object-contain rounded-lg shadow-sm bg-white"
                />
              ) : (
                <iframe
                  src={previewState.url}
                  title={previewState.doc.namaDokumen}
                  className="w-full h-full rounded-lg bg-white border border-slate-200"
                />
              )}
            </div>
          </div>
        </div>
      )}

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Hapus Dokumen Pegawai?"
        description={
          deleteTarget
            ? `Berkas "${deleteTarget.namaDokumen}" (${deleteTarget.fileName}) akan dihapus permanen dari penyimpanan lokal.`
            : ''
        }
        confirmLabel="Ya, Hapus Dokumen"
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
};

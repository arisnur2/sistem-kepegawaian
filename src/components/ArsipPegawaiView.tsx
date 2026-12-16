import React, { useMemo, useState } from 'react';
import {
  Archive,
  Download,
  Eye,
  FileText,
  Printer,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { DokumenPegawai, KategoriDokumen, Pegawai } from '../types/kepegawaian';
import {
  downloadDocumentFile,
  getDocumentPreviewUrl,
  printDocumentFile,
} from '../utils/documentActions';
import {
  formatFileSize,
  formatTanggalID,
  KATEGORI_DOKUMEN_OPTIONS,
} from '../utils/kepegawaianUtils';
import { ConfirmModal } from './ConfirmModal';

interface ArsipPegawaiViewProps {
  pegawaiList: Pegawai[];
  dokumenList: DokumenPegawai[];
  onDeleteDokumen: (dokumenId: string) => Promise<void>;
  onSelectPegawai: (pegawai: Pegawai) => void;
  onNotify: (msg: string, isError?: boolean) => void;
}

export const ArsipPegawaiView: React.FC<ArsipPegawaiViewProps> = ({
  pegawaiList,
  dokumenList,
  onDeleteDokumen,
  onSelectPegawai,
  onNotify,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [pegawaiFilter, setPegawaiFilter] = useState<string>('Semua');
  const [kategoriFilter, setKategoriFilter] = useState<'Semua' | KategoriDokumen>('Semua');

  const [previewState, setPreviewState] = useState<{
    doc: DokumenPegawai;
    ownerName: string;
    url: string;
  } | null>(null);

  const [deleteTarget, setDeleteTarget] = useState<DokumenPegawai | null>(null);

  const pegawaiMap = useMemo(
    () => new Map(pegawaiList.map((p) => [p.id, p])),
    [pegawaiList]
  );

  const stats = useMemo(() => {
    const totalDokumen = dokumenList.length;
    const uniqueOwners = new Set(dokumenList.map((d) => d.pegawaiId)).size;
    const totalBytes = dokumenList.reduce((sum, d) => sum + d.fileSize, 0);
    const totalCoreDocs = dokumenList.filter((d) =>
      ['Ijazah', 'KTP', 'KK', 'SK Pengangkatan / Kontrak'].includes(d.kategori)
    ).length;

    return {
      totalDokumen,
      uniqueOwners,
      totalBytes,
      totalCoreDocs,
    };
  }, [dokumenList]);

  const filteredDokumen = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return dokumenList.filter((doc) => {
      if (pegawaiFilter !== 'Semua' && doc.pegawaiId !== pegawaiFilter) return false;
      if (kategoriFilter !== 'Semua' && doc.kategori !== kategoriFilter) return false;
      if (!q) return true;

      const owner = pegawaiMap.get(doc.pegawaiId);
      return (
        doc.namaDokumen.toLowerCase().includes(q) ||
        doc.fileName.toLowerCase().includes(q) ||
        doc.kategori.toLowerCase().includes(q) ||
        (doc.nomorDokumen ?? '').toLowerCase().includes(q) ||
        (owner?.nama ?? '').toLowerCase().includes(q) ||
        (owner?.nip ?? '').toLowerCase().includes(q)
      );
    });
  }, [dokumenList, pegawaiFilter, kategoriFilter, searchQuery, pegawaiMap]);

  const handleView = async (doc: DokumenPegawai) => {
    try {
      const url = await getDocumentPreviewUrl(doc);
      if (!url) {
        onNotify('Berkas fisik tidak ditemukan di penyimpanan lokal.', true);
        return;
      }
      const owner = pegawaiMap.get(doc.pegawaiId);
      setPreviewState({
        doc,
        ownerName: owner ? `${owner.nama} (${owner.nip})` : 'Pegawai Tidak Ditemukan',
        url,
      });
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

  const handleDownload = async (doc: DokumenPegawai) => {
    try {
      const ok = await downloadDocumentFile(doc);
      if (!ok) {
        onNotify('Berkas fisik tidak ditemukan di penyimpanan lokal.', true);
        return;
      }
      onNotify(`Mengunduh ${doc.fileName}...`);
    } catch {
      onNotify('Gagal mengunduh berkas dokumen.', true);
    }
  };

  const handlePrint = async (doc: DokumenPegawai) => {
    try {
      const owner = pegawaiMap.get(doc.pegawaiId);
      const ownerLabel = owner ? `${owner.nama} (NIP: ${owner.nip})` : 'Pegawai Puskesmas Kebonagung';
      const result = await printDocumentFile(doc, ownerLabel);
      if (result === 'missing') {
        onNotify('Berkas fisik tidak ditemukan di penyimpanan lokal.', true);
      } else if (result === 'blocked') {
        onNotify('Pratinjau cetak PDF diblokir peramban. Silakan gunakan tombol Unduh.', true);
      }
    } catch {
      onNotify('Gagal menyiapkan dokumen untuk dicetak.', true);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    await onDeleteDokumen(deleteTarget.id);
    onNotify(`Dokumen "${deleteTarget.namaDokumen}" berhasil dihapus dari arsip.`);
    setDeleteTarget(null);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 pb-2 border-b border-slate-200">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Arsip Dokumen Seluruh Pegawai
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Pusat peninjauan seluruh berkas karyawan (Ijazah, KTP, KK, SK, STR, SIP) oleh Admin Tata Usaha.
          </p>
        </div>
      </div>

      {/* Summary Strip */}
      <section aria-label="Ringkasan Arsip Dokumen" className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-4 hover:border-teal-300/80 transition-colors">
          <div className="text-xs font-medium text-slate-500">Total Dokumen Terarsip</div>
          <div className="mt-1.5 text-2xl font-bold text-slate-900 tabular-nums">
            {stats.totalDokumen}
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4 hover:border-teal-300/80 transition-colors">
          <div className="text-xs font-medium text-slate-500">Pegawai Sudah Mengunggah</div>
          <div className="mt-1.5 flex items-baseline justify-between">
            <span className="text-2xl font-bold text-teal-700 tabular-nums">
              {stats.uniqueOwners}
            </span>
            <span className="text-xs text-slate-500 tabular-nums">
              dari {pegawaiList.length} pegawai
            </span>
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4 hover:border-teal-300/80 transition-colors">
          <div className="text-xs font-medium text-slate-500">Berkas Wajib (Ijazah/KTP/KK/SK)</div>
          <div className="mt-1.5 text-2xl font-bold text-slate-900 tabular-nums">
            {stats.totalCoreDocs}
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4 hover:border-teal-300/80 transition-colors">
          <div className="text-xs font-medium text-slate-500">Total Ukuran Arsip</div>
          <div className="mt-1.5 text-2xl font-bold text-slate-900 tabular-nums">
            {formatFileSize(stats.totalBytes)}
          </div>
        </div>
      </section>

      {/* Filter & Search Toolbar */}
      <div className="bg-white border border-slate-200 rounded-xl p-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari nama pegawai, NIP, nama/nomor dokumen, atau file..."
              aria-label="Cari arsip dokumen"
              className="w-full pl-9 pr-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-700 focus:border-teal-700"
            />
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <select
              value={pegawaiFilter}
              onChange={(e) => setPegawaiFilter(e.target.value)}
              aria-label="Filter pemilik dokumen"
              className="px-3 py-2 text-xs font-medium bg-white border border-slate-200 rounded-lg text-slate-700 max-w-[240px] focus:outline-none focus:ring-2 focus:ring-teal-700"
            >
              <option value="Semua">Semua Pegawai ({pegawaiList.length})</option>
              {pegawaiList.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.nama}
                </option>
              ))}
            </select>

            <select
              value={kategoriFilter}
              onChange={(e) => setKategoriFilter(e.target.value as 'Semua' | KategoriDokumen)}
              aria-label="Filter kategori dokumen"
              className="px-3 py-2 text-xs font-medium bg-white border border-slate-200 rounded-lg text-slate-700 focus:outline-none focus:ring-2 focus:ring-teal-700"
            >
              <option value="Semua">Semua Kategori</option>
              {KATEGORI_DOKUMEN_OPTIONS.map((k) => (
                <option key={k} value={k}>
                  {k}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Document Archive Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        {filteredDokumen.length === 0 ? (
          <div className="px-6 py-14 text-center">
            <Archive className="w-9 h-9 text-slate-300 mx-auto" />
            <h3 className="mt-3 text-sm font-semibold text-slate-900">
              {dokumenList.length === 0
                ? 'Belum ada dokumen karyawan yang diunggah'
                : 'Tidak ada dokumen yang cocok dengan filter'}
            </h3>
            <p className="mt-1 text-xs text-slate-500 max-w-md mx-auto">
              {dokumenList.length === 0
                ? 'Seluruh file Ijazah, KTP, Kartu Keluarga, SK, STR, dan SIP yang diunggah oleh karyawan atau admin melalui menu Data Pegawai akan tampil otomatis di sini.'
                : 'Ubah kata kunci pencarian atau setel ulang filter pegawai dan kategori.'}
            </p>
            {dokumenList.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setPegawaiFilter('Semua');
                  setKategoriFilter('Semua');
                }}
                className="mt-4 px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50"
              >
                Setel Ulang Filter
              </button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 font-semibold text-slate-600">
                  <th className="py-3 pl-5 pr-3 whitespace-nowrap">Pemilik Dokumen</th>
                  <th className="py-3 px-3 whitespace-nowrap">Dokumen &amp; Kategori</th>
                  <th className="py-3 px-3 whitespace-nowrap">Nomor Dokumen</th>
                  <th className="py-3 px-3 whitespace-nowrap">Nama File &amp; Ukuran</th>
                  <th className="py-3 px-3 whitespace-nowrap">Waktu Unggah</th>
                  <th className="py-3 pl-3 pr-5 text-right whitespace-nowrap">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredDokumen.map((doc) => {
                  const owner = pegawaiMap.get(doc.pegawaiId);
                  return (
                    <tr key={doc.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3.5 pl-5 pr-3">
                        {owner ? (
                          <div>
                            <button
                              type="button"
                              onClick={() => onSelectPegawai(owner)}
                              className="font-semibold text-slate-900 hover:text-teal-700 text-left block"
                            >
                              {owner.nama}
                            </button>
                            <div className="text-slate-500 mt-0.5 font-mono tabular-nums">
                              {owner.nip} · {owner.unitKerja}
                            </div>
                          </div>
                        ) : (
                          <span className="text-slate-400">Pegawai Terhapus</span>
                        )}
                      </td>

                      <td className="py-3.5 px-3">
                        <div className="flex items-start gap-2.5">
                          <FileText className="w-4 h-4 text-teal-700 mt-0.5 shrink-0" />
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
                        <div className="text-slate-800 max-w-[210px] truncate">{doc.fileName}</div>
                        <div className="text-slate-500 mt-0.5">{formatFileSize(doc.fileSize)}</div>
                      </td>

                      <td className="py-3.5 px-3 whitespace-nowrap tabular-nums text-slate-600">
                        <div>{formatTanggalID(doc.uploadedAt.slice(0, 10))}</div>
                        <div className="text-slate-400 truncate max-w-[140px]">
                          oleh {doc.uploadedBy}
                        </div>
                      </td>

                      <td className="py-3.5 pl-3 pr-5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => handleView(doc)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:text-teal-800 hover:bg-teal-50 rounded-md transition-colors"
                            title="Lihat Dokumen"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span>View</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDownload(doc)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:text-teal-800 hover:bg-teal-50 rounded-md transition-colors"
                            title="Unduh Dokumen"
                          >
                            <Download className="w-3.5 h-3.5" />
                            <span>Download</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handlePrint(doc)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:text-teal-800 hover:bg-teal-50 rounded-md transition-colors"
                            title="Cetak Dokumen"
                          >
                            <Printer className="w-3.5 h-3.5" />
                            <span>Print</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(doc)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-red-700 hover:bg-red-50 rounded-md transition-colors"
                            title="Hapus Dokumen"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>Delete</span>
                          </button>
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
                  {previewState.ownerName} · {previewState.doc.kategori}
                  {previewState.doc.nomorDokumen ? ` · No. ${previewState.doc.nomorDokumen}` : ''} ·{' '}
                  {formatFileSize(previewState.doc.fileSize)}
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => handlePrint(previewState.doc)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>Print</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleDownload(previewState.doc)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-teal-700 rounded-lg hover:bg-teal-800"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download</span>
                </button>
                <button
                  type="button"
                  onClick={handleClosePreview}
                  className="p-1.5 text-slate-400 hover:text-slate-800 rounded-lg hover:bg-slate-100"
                  aria-label="Tutup pratinjau"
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
        title="Hapus Berkas dari Arsip?"
        description={
          deleteTarget
            ? `Dokumen "${deleteTarget.namaDokumen}" (${deleteTarget.fileName}) akan dihapus permanen dari arsip kepegawaian.`
            : ''
        }
        confirmLabel="Ya, Hapus Berkas"
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
};

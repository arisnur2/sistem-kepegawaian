import React, { useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  Upload,
  X,
} from 'lucide-react';
import { Pegawai } from '../types/kepegawaian';
import {
  BulkImportSummary,
  downloadPegawaiTemplateExcel,
  MAX_IMPORT_ROWS,
  ParsedPegawaiImportRow,
  parsePegawaiSpreadsheet,
} from '../utils/excelPegawai';

interface PegawaiExcelImportPanelProps {
  onImportRows: (
    rows: Omit<Pegawai, 'id' | 'updatedAt'>[],
    mode: 'skip' | 'update'
  ) => Promise<BulkImportSummary>;
  onDone?: () => void;
  onCancel?: () => void;
  onNotify?: (msg: string, isError?: boolean) => void;
}

export const PegawaiExcelImportPanel: React.FC<PegawaiExcelImportPanelProps> = ({
  onImportRows,
  onDone,
  onCancel,
  onNotify,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [selectedFileName, setSelectedFileName] = useState<string | null>(null);
  const [parsedRows, setParsedRows] = useState<ParsedPegawaiImportRow[]>([]);
  const [parseErrors, setParseErrors] = useState<string[]>([]);
  const [duplicateMode, setDuplicateMode] = useState<'skip' | 'update'>('skip');
  const [isParsing, setIsParsing] = useState(false);
  const [isImporting, setIsImporting] = useState(false);
  const [isDragOver, setIsDragOver] = useState(false);
  const [summary, setSummary] = useState<BulkImportSummary | null>(null);

  const handleDownloadTemplate = async () => {
    try {
      await downloadPegawaiTemplateExcel();
      onNotify?.('Template Excel berhasil diunduh. Isi data pegawai lalu unggah kembali.');
    } catch {
      onNotify?.('Gagal membuat file template Excel.', true);
    }
  };

  const handleProcessFile = async (file: File) => {
    setSummary(null);
    setParseErrors([]);
    setParsedRows([]);
    setSelectedFileName(file.name);
    setIsParsing(true);
    try {
      const result = await parsePegawaiSpreadsheet(file);
      setParsedRows(result.rows);
      setParseErrors(result.errors);
    } finally {
      setIsParsing(false);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      void handleProcessFile(file);
    }
    e.target.value = '';
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragOver(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      void handleProcessFile(file);
    }
  };

  const handleReset = () => {
    setSelectedFileName(null);
    setParsedRows([]);
    setParseErrors([]);
    setSummary(null);
  };

  const handleSubmitImport = async () => {
    if (parsedRows.length === 0 || isImporting) return;
    setIsImporting(true);
    try {
      const result = await onImportRows(
        parsedRows.map((r) => r.data),
        duplicateMode
      );
      setSummary(result);
      if (result.ok) {
        onNotify?.(
          `Impor selesai: ${result.added} ditambah, ${result.updated} diperbarui, ${result.skipped} dilewati.`
        );
      } else {
        onNotify?.(result.errors[0] ?? 'Gagal mengimpor data pegawai dari Excel.', true);
      }
    } finally {
      setIsImporting(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Template Download Strip */}
      <div className="bg-teal-50/70 border border-teal-200 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start gap-3">
          <FileSpreadsheet className="w-5 h-5 text-teal-700 shrink-0 mt-0.5" />
          <div className="text-xs text-slate-700 leading-relaxed">
            <div className="font-semibold text-slate-900">
              Gunakan Template Excel Resmi SIMPEG
            </div>
            <p className="mt-0.5 text-slate-600">
              Format yang didukung: <span className="font-mono">.xlsx</span> atau{' '}
              <span className="font-mono">.csv</span> (maks. {MAX_IMPORT_ROWS} pegawai / 5 MB). Akun hasil unggah otomatis diberi peran Karyawan dengan login <span className="font-medium text-slate-900">User ID &amp; Password</span>.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => void handleDownloadTemplate()}
          className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-teal-800 bg-white border border-teal-300 rounded-lg hover:bg-teal-50 transition-colors whitespace-nowrap shrink-0"
        >
          <Download className="w-3.5 h-3.5" />
          <span>Unduh Template Excel</span>
        </button>
      </div>

      {/* Dropzone */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragOver(true);
        }}
        onDragLeave={() => setIsDragOver(false)}
        onDrop={handleDrop}
        className={`border-2 border-dashed rounded-xl p-6 text-center transition-colors ${
          isDragOver
            ? 'border-teal-600 bg-teal-50/60'
            : 'border-slate-300 bg-slate-50/70 hover:border-teal-500'
        }`}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept=".xlsx,.csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,text/csv"
          onChange={handleFileChange}
          className="hidden"
        />
        <Upload className="w-8 h-8 text-teal-700 mx-auto" />
        <div className="mt-2.5 text-sm font-semibold text-slate-900">
          {selectedFileName ? selectedFileName : 'Pilih atau seret file Excel pegawai ke sini'}
        </div>
        <p className="mt-1 text-xs text-slate-500">
          Kolom wajib: <span className="font-medium text-slate-700">Nama Lengkap</span> dan{' '}
          <span className="font-medium text-slate-700">NIP / NRPTT</span>. Kolom{' '}
          <span className="font-medium text-slate-700">User ID</span> &amp;{' '}
          <span className="font-medium text-slate-700">Password Awal</span> opsional (default password:{' '}
          <span className="font-mono">pegawai123</span>).
        </p>
        <div className="mt-4 flex items-center justify-center gap-2.5">
          <button
            type="button"
            disabled={isParsing || isImporting}
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-teal-700 rounded-lg hover:bg-teal-800 disabled:opacity-60 transition-colors"
          >
            <FileSpreadsheet className="w-3.5 h-3.5" />
            <span>{isParsing ? 'Membaca File...' : selectedFileName ? 'Ganti File' : 'Pilih File Excel / CSV'}</span>
          </button>
          {selectedFileName && !isImporting && (
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-1 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50"
            >
              <X className="w-3.5 h-3.5" />
              <span>Bersihkan</span>
            </button>
          )}
        </div>
      </div>

      {/* Parse Errors */}
      {parseErrors.length > 0 && (
        <div
          role="alert"
          className="bg-amber-50 border border-amber-200 rounded-xl p-4 space-y-1.5 text-xs text-amber-900"
        >
          <div className="font-semibold flex items-center gap-1.5">
            <AlertCircle className="w-4 h-4 text-amber-700 shrink-0" />
            <span>Catatan Pembacaan File ({parseErrors.length})</span>
          </div>
          <ul className="list-disc pl-5 space-y-0.5 max-h-28 overflow-y-auto">
            {parseErrors.slice(0, 12).map((err, idx) => (
              <li key={idx}>{err}</li>
            ))}
          </ul>
        </div>
      )}

      {/* Import Result Summary */}
      {summary && (
        <div
          role="status"
          className={`rounded-xl p-4 border text-xs space-y-1.5 ${
            summary.ok
              ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
              : 'bg-red-50 border-red-200 text-red-900'
          }`}
        >
          <div className="font-semibold flex items-center gap-1.5">
            {summary.ok ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 text-red-700 shrink-0" />
            )}
            <span>
              {summary.ok ? 'Unggah Data Pegawai Selesai' : 'Gagal Mengimpor Data Pegawai'}
            </span>
          </div>
          {summary.ok && (
            <div className="tabular-nums text-emerald-800">
              Ditambahkan: <strong>{summary.added}</strong> · Diperbarui:{' '}
              <strong>{summary.updated}</strong> · Dilewati: <strong>{summary.skipped}</strong>
            </div>
          )}
          {summary.errors.length > 0 && (
            <ul className="list-disc pl-5 space-y-0.5 max-h-24 overflow-y-auto">
              {summary.errors.slice(0, 10).map((err, idx) => (
                <li key={idx}>{err}</li>
              ))}
            </ul>
          )}
        </div>
      )}

      {/* Live Preview Table */}
      {parsedRows.length > 0 && !summary?.ok && (
        <div className="space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div className="text-xs font-semibold text-slate-900 tabular-nums">
              Pratinjau Data Siap Diunggah ({parsedRows.length} pegawai)
            </div>
            <div className="flex items-center gap-3 text-xs">
              <span className="text-slate-500">Jika User ID / NIP sudah ada:</span>
              <select
                value={duplicateMode}
                onChange={(e) => setDuplicateMode(e.target.value as 'skip' | 'update')}
                aria-label="Penanganan data duplikat"
                className="px-2.5 py-1 text-xs font-medium bg-white border border-slate-200 rounded-lg text-slate-800 focus:outline-none focus:ring-2 focus:ring-teal-700"
              >
                <option value="skip">Lewati yang sudah ada</option>
                <option value="update">Perbarui data karyawan</option>
              </select>
            </div>
          </div>

          <div className="border border-slate-200 rounded-xl overflow-hidden">
            <div className="overflow-x-auto max-h-60">
              <table className="w-full text-left border-collapse text-xs">
                <thead className="sticky top-0 bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold">
                  <tr>
                    <th className="py-2 pl-3 pr-2 whitespace-nowrap">Baris</th>
                    <th className="py-2 px-2 whitespace-nowrap">User ID Login</th>
                    <th className="py-2 px-2 whitespace-nowrap">Nama &amp; NIP</th>
                    <th className="py-2 px-2 whitespace-nowrap">Status &amp; Gol.</th>
                    <th className="py-2 px-2 whitespace-nowrap">Unit Kerja</th>
                    <th className="py-2 pl-2 pr-3 whitespace-nowrap">Catatan</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 bg-white">
                  {parsedRows.slice(0, 50).map((row) => (
                    <tr key={row.rowNumber}>
                      <td className="py-2 pl-3 pr-2 font-mono tabular-nums text-slate-400">
                        {row.rowNumber}
                      </td>
                      <td className="py-2 px-2 font-mono text-teal-800 font-medium whitespace-nowrap">
                        {row.data.userId}
                      </td>
                      <td className="py-2 px-2 min-w-[180px]">
                        <div className="font-semibold text-slate-900">{row.data.nama}</div>
                        <div className="font-mono text-slate-500 tabular-nums">{row.data.nip}</div>
                      </td>
                      <td className="py-2 px-2 whitespace-nowrap text-slate-700">
                        {row.data.statusKepegawaian} · {row.data.pangkatGolongan}
                      </td>
                      <td className="py-2 px-2 whitespace-nowrap text-slate-600">
                        {row.data.unitKerja}
                      </td>
                      <td className="py-2 pl-2 pr-3 text-slate-500 max-w-[200px] truncate">
                        {row.warnings.length > 0 ? row.warnings.join('; ') : 'Siap'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {parsedRows.length > 50 && (
              <div className="px-3 py-2 bg-slate-50 border-t border-slate-100 text-[11px] text-slate-500">
                Menampilkan 50 dari {parsedRows.length} baris. Seluruh baris valid akan diunggah.
              </div>
            )}
          </div>
        </div>
      )}

      {/* Actions */}
      <div className="pt-4 border-t border-slate-200 flex items-center justify-end gap-3">
        {summary?.ok && onDone ? (
          <button
            type="button"
            onClick={onDone}
            className="px-5 py-2 text-sm font-medium text-white bg-teal-700 rounded-lg hover:bg-teal-800"
          >
            Selesai &amp; Tutup
          </button>
        ) : (
          <>
            {onCancel && (
              <button
                type="button"
                disabled={isImporting}
                onClick={onCancel}
                className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50"
              >
                Batal
              </button>
            )}
            <button
              type="button"
              disabled={parsedRows.length === 0 || isImporting || isParsing}
              onClick={() => void handleSubmitImport()}
              className="inline-flex items-center gap-2 px-5 py-2 text-sm font-medium text-white bg-teal-700 rounded-lg hover:bg-teal-800 disabled:opacity-50"
            >
              <Upload className="w-4 h-4" />
              <span>
                {isImporting
                  ? 'Mengunggah ke Database...'
                  : `Impor ${parsedRows.length} Pegawai`}
              </span>
            </button>
          </>
        )}
      </div>
    </div>
  );
};

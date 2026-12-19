import React from 'react';
import { X } from 'lucide-react';
import { Pegawai } from '../types/kepegawaian';
import { BulkImportSummary } from '../utils/excelPegawai';
import { PegawaiExcelImportPanel } from './PegawaiExcelImportPanel';

interface PegawaiExcelImportModalProps {
  open: boolean;
  onClose: () => void;
  onImportRows: (
    rows: Omit<Pegawai, 'id' | 'updatedAt'>[],
    mode: 'skip' | 'update'
  ) => Promise<BulkImportSummary>;
  onNotify?: (msg: string, isError?: boolean) => void;
}

export const PegawaiExcelImportModal: React.FC<PegawaiExcelImportModalProps> = ({
  open,
  onClose,
  onImportRows,
  onNotify,
}) => {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 no-print"
      role="dialog"
      aria-modal="true"
      aria-labelledby="excel-import-modal-title"
    >
      <div className="bg-white border border-slate-200 rounded-xl w-full max-w-3xl max-h-[90vh] flex flex-col shadow-2xl">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <div>
            <h2 id="excel-import-modal-title" className="text-lg font-bold text-slate-900">
              Unggah Data Pegawai dari Excel
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Tambahkan banyak pegawai sekaligus menggunakan file Excel (.xlsx) atau CSV
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-800 rounded-lg hover:bg-slate-100"
            aria-label="Tutup modal unggah Excel"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="overflow-y-auto p-6">
          <PegawaiExcelImportPanel
            onImportRows={onImportRows}
            onDone={onClose}
            onCancel={onClose}
            onNotify={onNotify}
          />
        </div>
      </div>
    </div>
  );
};

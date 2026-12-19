/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useMemo, useState } from 'react';
import { AlertCircle, CheckCircle2, FolderOpen, Menu, UserPlus } from 'lucide-react';
import { ArsipPegawaiView } from './components/ArsipPegawaiView';
import { ConfirmModal } from './components/ConfirmModal';
import { CutiView } from './components/CutiView';
import { DataPegawaiView } from './components/DataPegawaiView';
import { LaporanDukView } from './components/LaporanDukView';
import { LoginView } from './components/LoginView';
import { PangkatMonitorView } from './components/PangkatMonitorView';
import { PegawaiDetailDrawer } from './components/PegawaiDetailDrawer';
import { PegawaiDirectoryView } from './components/PegawaiDirectoryView';
import { PegawaiExcelImportModal } from './components/PegawaiExcelImportModal';
import { PegawaiFormModal } from './components/PegawaiFormModal';
import { RingkasanView } from './components/RingkasanView';
import { Sidebar } from './components/Sidebar';
import { StrSipMonitorView } from './components/StrSipMonitorView';
import { SyncSettingsModal } from './components/SyncSettingsModal';
import { useKepegawaianStore } from './hooks/useKepegawaianStore';
import { NavTab, Pegawai } from './types/kepegawaian';
import {
  getOverallKenaikanStatus,
  getOverallLegalitasStatus,
} from './utils/kepegawaianUtils';

const TAB_TITLES: Record<NavTab, string> = {
  ringkasan: 'Ringkasan Kepegawaian',
  'data-pegawai': 'Data Pegawai & Arsip Dokumen',
  'arsip-pegawai': 'Arsip Pegawai (Semua Dokumen)',
  pegawai: 'Direktori Induk Pegawai',
  'str-sip': 'Pemantauan STR & SIP',
  'kenaikan-pangkat': 'Pemantauan Kenaikan Pangkat',
  cuti: 'Cuti & Ijin',
  laporan: 'Laporan & DUK',
};

export default function App() {
  const {
    storageMode,
    pegawai,
    cuti,
    dokumen,
    lastUpdated,
    currentUser,
    syncedAccountInfo,
    clearSyncedAccountInfo,
    syncSettings,
    updateSyncSettings,
    isSyncing,
    lastSyncedAt,
    syncError,
    syncNow,
    login,
    logout,
    registerKaryawan,
    addPegawai,
    importPegawaiBulk,
    updatePegawai,
    deletePegawai,
    addDiklat,
    deleteDiklat,
    uploadDokumen,
    deleteDokumen,
    addCuti,
    updateStatusCuti,
    deleteCuti,
    importJsonStore,
    resetToSeed,
  } = useKepegawaianStore();

  const [activeTab, setActiveTab] = useState<NavTab>('ringkasan');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [syncModalOpen, setSyncModalOpen] = useState(false);

  const [selectedPegawaiId, setSelectedPegawaiId] = useState<string | null>(null);
  const [formModalOpen, setFormModalOpen] = useState(false);
  const [excelImportModalOpen, setExcelImportModalOpen] = useState(false);
  const [editingPegawai, setEditingPegawai] = useState<Pegawai | null>(null);

  const [deleteTarget, setDeleteTarget] = useState<Pegawai | null>(null);
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);

  const [toast, setToast] = useState<{ message: string; isError?: boolean } | null>(null);

  const showToast = (message: string, isError = false) => {
    setToast({ message, isError });
    window.setTimeout(() => {
      setToast((prev) => (prev?.message === message ? null : prev));
    }, 3600);
  };

  const selectedPegawai = useMemo(
    () => pegawai.find((p) => p.id === selectedPegawaiId) ?? null,
    [pegawai, selectedPegawaiId]
  );

  const alertLegalitasCount = useMemo(() => {
    return pegawai.filter((p) => {
      const status = getOverallLegalitasStatus(p);
      return (
        status === 'kedaluwarsa' ||
        status === 'segera_berakhir' ||
        status === 'belum_tercatat'
      );
    }).length;
  }, [pegawai]);

  const alertPangkatCount = useMemo(() => {
    return pegawai.filter((p) => {
      const status = getOverallKenaikanStatus(p);
      return status === 'jatuh_tempo' || status === 'segera' || status === 'belum_tercatat';
    }).length;
  }, [pegawai]);

  const pendingCutiCount = useMemo(() => {
    if (!currentUser) return 0;
    if (currentUser.roleAkun === 'admin') {
      return cuti.filter((c) => c.status === 'Menunggu').length;
    }
    return cuti.filter((c) => c.pegawaiId === currentUser.id && c.status === 'Menunggu').length;
  }, [cuti, currentUser]);

  if (!currentUser) {
    return (
      <LoginView
        storageMode={storageMode}
        pegawaiList={pegawai}
        syncedAccountInfo={syncedAccountInfo}
        onImportJson={storageMode === 'local' ? importJsonStore : undefined}
        onLogin={async (uid, pwd) => {
          const res = await login(uid, pwd);
          if (res.ok && res.user) {
            clearSyncedAccountInfo();
            setActiveTab(res.user.roleAkun === 'admin' ? 'ringkasan' : 'data-pegawai');
            showToast(`Berhasil masuk sebagai ${res.user.nama}`);
          }
          return res;
        }}
        onRegisterKaryawan={async (params) => {
          const res = await registerKaryawan(params);
          if (res.ok && res.user) {
            clearSyncedAccountInfo();
            setActiveTab('data-pegawai');
            showToast(`Akun ${res.user.nama} berhasil didaftarkan dan masuk.`);
          }
          return res;
        }}
      />
    );
  }

  const isAdmin = currentUser.roleAkun === 'admin';

  const handleOpenAddPegawai = () => {
    setEditingPegawai(null);
    setFormModalOpen(true);
  };

  const handleOpenEditPegawai = (target: Pegawai) => {
    setEditingPegawai(target);
    setFormModalOpen(true);
  };

  const handleSavePegawai = async (
    data: Omit<Pegawai, 'id' | 'updatedAt'>,
    editingId?: string
  ) => {
    try {
      if (editingId) {
        await updatePegawai(editingId, data);
        showToast(`Data ${data.nama} berhasil diperbarui.`);
      } else {
        const created = await addPegawai(data);
        setSelectedPegawaiId(created.id);
        showToast(`Pegawai baru ${data.nama} berhasil ditambahkan.`);
      }
      setFormModalOpen(false);
      setEditingPegawai(null);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal menyimpan data pegawai.', true);
    }
  };

  const handleConfirmDeletePegawai = async () => {
    if (!deleteTarget) return;
    const deletedName = deleteTarget.nama;
    try {
      await deletePegawai(deleteTarget.id);
      if (selectedPegawaiId === deleteTarget.id) {
        setSelectedPegawaiId(null);
      }
      setDeleteTarget(null);
      showToast(`Data ${deletedName} telah dihapus.`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal menghapus data pegawai.', true);
    }
  };

  const handleConfirmReset = async () => {
    try {
      await resetToSeed();
      setSelectedPegawaiId(null);
      setConfirmResetOpen(false);
      showToast('Basis data berhasil disetel ulang ke data awal Puskesmas Kebonagung.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal menyetel ulang basis data.', true);
    }
  };

  const handleTriggerSyncNow = async () => {
    const res = await syncNow();
    showToast(res.message, !res.ok);
  };

  return (
    <div className="min-h-screen flex bg-[#F4F7F6] text-slate-900">
      <Sidebar
        currentUser={currentUser}
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        onLogout={() => {
          setSelectedPegawaiId(null);
          void logout();
        }}
        alertLegalitasCount={alertLegalitasCount}
        alertPangkatCount={alertPangkatCount}
        pendingCutiCount={pendingCutiCount}
        totalDokumenCount={dokumen.length}
        syncSettings={syncSettings}
        isSyncing={isSyncing}
        lastSyncedAt={lastSyncedAt}
        onOpenSyncModal={() => setSyncModalOpen(true)}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Bar Contract: Breadcrumb on left, 1 primary CTA on right */}
        <header className="sticky top-0 z-30 h-16 bg-white/95 backdrop-blur-sm border-b border-slate-200 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4 no-print">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 -ml-2 text-slate-600 hover:text-slate-900 rounded-lg hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700"
              aria-label="Buka menu navigasi"
            >
              <Menu className="w-5 h-5" />
            </button>
            <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-sm min-w-0">
              <span className="hidden sm:inline text-slate-500 whitespace-nowrap shrink-0">
                SIMPEG Kebonagung
              </span>
              <span className="hidden sm:inline text-slate-300" aria-hidden="true">
                /
              </span>
              <span className="font-semibold text-slate-900 truncate">
                {TAB_TITLES[activeTab]}
              </span>
            </nav>
          </div>

          <div className="shrink-0">
            {isAdmin ? (
              <button
                type="button"
                onClick={handleOpenAddPegawai}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-teal-700 rounded-lg hover:bg-teal-800 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 focus-visible:ring-offset-2"
              >
                <UserPlus className="w-4 h-4" />
                <span>Tambah Pegawai</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setActiveTab('data-pegawai')}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-teal-700 rounded-lg hover:bg-teal-800 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 focus-visible:ring-offset-2"
              >
                <FolderOpen className="w-4 h-4" />
                <span>Arsip Dokumen Saya</span>
              </button>
            )}
          </div>
        </header>

        {/* Main Content Viewport */}
        <main
          key={activeTab}
          className="flex-1 px-4 sm:px-6 lg:px-8 py-6 max-w-[1280px] w-full mx-auto animate-fade-up"
        >
          {activeTab === 'ringkasan' && (
            <RingkasanView
              currentUser={currentUser}
              pegawaiList={pegawai}
              cutiList={cuti}
              dokumenList={dokumen}
              onNavigate={setActiveTab}
              onSelectPegawai={(p) => {
                if (isAdmin) setSelectedPegawaiId(p.id);
              }}
            />
          )}

          {activeTab === 'data-pegawai' && (
            <DataPegawaiView
              currentUser={currentUser}
              pegawaiList={pegawai}
              dokumenList={dokumen}
              onUploadDokumen={uploadDokumen}
              onDeleteDokumen={deleteDokumen}
              onNavigate={setActiveTab}
              onNotify={showToast}
            />
          )}

          {activeTab === 'arsip-pegawai' && isAdmin && (
            <ArsipPegawaiView
              pegawaiList={pegawai}
              dokumenList={dokumen}
              onDeleteDokumen={deleteDokumen}
              onSelectPegawai={(p) => setSelectedPegawaiId(p.id)}
              onNotify={showToast}
            />
          )}

          {activeTab === 'pegawai' && isAdmin && (
            <PegawaiDirectoryView
              pegawaiList={pegawai}
              onSelectPegawai={(p) => setSelectedPegawaiId(p.id)}
              onEditPegawai={handleOpenEditPegawai}
              onAddPegawai={handleOpenAddPegawai}
              onOpenExcelImport={() => setExcelImportModalOpen(true)}
              onNotify={showToast}
            />
          )}

          {activeTab === 'str-sip' && (
            <StrSipMonitorView
              currentUser={currentUser}
              pegawaiList={pegawai}
              onUpdatePegawai={async (id, updates) => {
                try {
                  await updatePegawai(id, updates);
                  showToast('Masa berlaku STR / SIP berhasil diperbarui.');
                } catch (err) {
                  showToast(err instanceof Error ? err.message : 'Gagal memperbarui STR / SIP.', true);
                }
              }}
              onSelectPegawai={(p) => {
                if (isAdmin) setSelectedPegawaiId(p.id);
              }}
            />
          )}

          {activeTab === 'kenaikan-pangkat' && (
            <PangkatMonitorView
              currentUser={currentUser}
              pegawaiList={pegawai}
              onUpdatePegawai={async (id, updates) => {
                try {
                  await updatePegawai(id, updates);
                  showToast('Data kenaikan pangkat & berkala berhasil diperbarui.');
                } catch (err) {
                  showToast(
                    err instanceof Error
                      ? err.message
                      : 'Gagal memperbarui data kenaikan pangkat.',
                    true
                  );
                }
              }}
              onSelectPegawai={(p) => {
                if (isAdmin) setSelectedPegawaiId(p.id);
              }}
            />
          )}

          {activeTab === 'cuti' && (
            <CutiView
              currentUser={currentUser}
              pegawaiList={pegawai}
              cutiList={cuti}
              onAddCuti={async (data) => {
                try {
                  await addCuti(data);
                  showToast(`Pengajuan ${data.kategori} berhasil dikirim.`);
                } catch (err) {
                  showToast(err instanceof Error ? err.message : 'Gagal mengirim pengajuan.', true);
                }
              }}
              onUpdateStatusCuti={async (cutiId, status) => {
                try {
                  await updateStatusCuti(cutiId, status);
                  showToast(`Status pengajuan diubah menjadi ${status}.`);
                } catch (err) {
                  showToast(err instanceof Error ? err.message : 'Gagal mengubah status.', true);
                }
              }}
              onDeleteCuti={async (cutiId) => {
                try {
                  await deleteCuti(cutiId);
                  showToast('Catatan pengajuan telah dihapus.');
                } catch (err) {
                  showToast(err instanceof Error ? err.message : 'Gagal menghapus pengajuan.', true);
                }
              }}
            />
          )}

          {activeTab === 'laporan' && isAdmin && (
            <LaporanDukView
              storageMode={storageMode}
              pegawaiList={pegawai}
              cutiList={cuti}
              dokumenList={dokumen}
              lastUpdated={lastUpdated}
              syncSettings={syncSettings}
              isSyncing={isSyncing}
              lastSyncedAt={lastSyncedAt}
              onSyncNow={handleTriggerSyncNow}
              onOpenSyncModal={() => setSyncModalOpen(true)}
              onImportJson={importJsonStore}
              onResetRequest={() => setConfirmResetOpen(true)}
              onNotify={showToast}
            />
          )}
        </main>
      </div>

      {/* Detail Slide-over Drawer (Admin) */}
      {isAdmin && (
        <PegawaiDetailDrawer
          pegawai={selectedPegawai}
          cutiList={cuti}
          showInviteLink={storageMode === 'local'}
          onClose={() => setSelectedPegawaiId(null)}
          onEdit={(p) => handleOpenEditPegawai(p)}
          onDeleteRequest={(p) => setDeleteTarget(p)}
          onAddDiklat={async (pegawaiId, diklat) => {
            try {
              await addDiklat(pegawaiId, diklat);
              showToast('Riwayat diklat berhasil ditambahkan.');
            } catch (err) {
              showToast(err instanceof Error ? err.message : 'Gagal menambah diklat.', true);
            }
          }}
          onDeleteDiklat={async (pegawaiId, diklatId) => {
            try {
              await deleteDiklat(pegawaiId, diklatId);
              showToast('Riwayat diklat telah dihapus.');
            } catch (err) {
              showToast(err instanceof Error ? err.message : 'Gagal menghapus diklat.', true);
            }
          }}
          onNotify={showToast}
        />
      )}

      {/* Add / Edit Employee Modal */}
      {isAdmin && (
        <PegawaiFormModal
          open={formModalOpen}
          editingPegawai={editingPegawai}
          onClose={() => {
            setFormModalOpen(false);
            setEditingPegawai(null);
          }}
          onSave={handleSavePegawai}
          onImportRows={importPegawaiBulk}
          onNotify={showToast}
        />
      )}

      {/* Standalone Excel Bulk Import Modal */}
      {isAdmin && (
        <PegawaiExcelImportModal
          open={excelImportModalOpen}
          onClose={() => setExcelImportModalOpen(false)}
          onImportRows={importPegawaiBulk}
          onNotify={showToast}
        />
      )}

      {/* Delete Confirmation Modal */}
      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Hapus Data Pegawai?"
        description={
          deleteTarget
            ? `Data induk ${deleteTarget.nama} (${deleteTarget.nip}) beserta seluruh riwayat cuti dan dokumennya akan dihapus permanen dari penyimpanan lokal.`
            : ''
        }
        confirmLabel="Ya, Hapus Data"
        onConfirm={handleConfirmDeletePegawai}
        onCancel={() => setDeleteTarget(null)}
      />

      {/* Reset Confirmation Modal */}
      <ConfirmModal
        open={confirmResetOpen}
        title="Setel Ulang ke Data Awal?"
        description="Seluruh perubahan data pegawai, berkas dokumen, dan cuti/ijin yang Anda buat akan digantikan kembali dengan data awal UPTD Puskesmas Kebonagung Pacitan."
        confirmLabel="Setel Ulang Data"
        onConfirm={handleConfirmReset}
        onCancel={() => setConfirmResetOpen(false)}
      />

      {/* Periodic Sync Settings Modal */}
      <SyncSettingsModal
        open={syncModalOpen}
        storageMode={storageMode}
        syncSettings={syncSettings}
        isSyncing={isSyncing}
        lastSyncedAt={lastSyncedAt}
        syncError={syncError}
        onUpdateSettings={updateSyncSettings}
        onSyncNow={handleTriggerSyncNow}
        onClose={() => setSyncModalOpen(false)}
      />

      {/* Toast Notification */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-50 flex items-center gap-2.5 px-4 py-3 bg-white border border-slate-200 rounded-xl shadow-lg text-xs font-medium text-slate-900 max-w-sm no-print"
        >
          {toast.isError ? (
            <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
          ) : (
            <CheckCircle2 className="w-4 h-4 text-teal-700 shrink-0" />
          )}
          <span>{toast.message}</span>
        </div>
      )}
    </div>
  );
}

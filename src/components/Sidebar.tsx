import React from 'react';
import {
  Archive,
  CalendarClock,
  FileCheck2,
  FileSpreadsheet,
  FolderOpen,
  LayoutDashboard,
  LogOut,
  RefreshCw,
  TrendingUp,
  Users,
  X,
} from 'lucide-react';
import { SyncSettings } from '../hooks/useKepegawaianStore';
import { NavTab, Pegawai } from '../types/kepegawaian';
import { getInisial } from '../utils/kepegawaianUtils';

interface SidebarProps {
  currentUser: Pegawai;
  activeTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  onLogout: () => void;
  alertLegalitasCount: number;
  alertPangkatCount: number;
  pendingCutiCount: number;
  totalDokumenCount: number;
  syncSettings: SyncSettings;
  isSyncing: boolean;
  lastSyncedAt: string | null;
  onOpenSyncModal: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

const NAV_ITEMS: {
  id: NavTab;
  label: string;
  karyawanLabel?: string;
  adminOnly?: boolean;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: 'ringkasan', label: 'Ringkasan', karyawanLabel: 'Ringkasan Saya', icon: LayoutDashboard },
  { id: 'data-pegawai', label: 'Data Pegawai', icon: FolderOpen },
  { id: 'arsip-pegawai', label: 'Arsip Pegawai', adminOnly: true, icon: Archive },
  { id: 'pegawai', label: 'Direktori Pegawai', adminOnly: true, icon: Users },
  { id: 'str-sip', label: 'Pemantauan STR & SIP', icon: FileCheck2 },
  {
    id: 'kenaikan-pangkat',
    label: 'Pemantauan Kenaikan Pangkat',
    karyawanLabel: 'Kenaikan Pangkat Saya',
    icon: TrendingUp,
  },
  { id: 'cuti', label: 'Cuti & Ijin', icon: CalendarClock },
  { id: 'laporan', label: 'Laporan & DUK', adminOnly: true, icon: FileSpreadsheet },
];

export const Sidebar: React.FC<SidebarProps> = ({
  currentUser,
  activeTab,
  onSelectTab,
  onLogout,
  alertLegalitasCount,
  alertPangkatCount,
  pendingCutiCount,
  totalDokumenCount,
  syncSettings,
  isSyncing,
  lastSyncedAt,
  onOpenSyncModal,
  mobileOpen,
  onCloseMobile,
}) => {
  const isAdmin = currentUser.roleAkun === 'admin';
  const visibleItems = NAV_ITEMS.filter((item) => !item.adminOnly || isAdmin);
  const formattedSyncTime = lastSyncedAt
    ? new Intl.DateTimeFormat('id-ID', {
        hour: '2-digit',
        minute: '2-digit',
      }).format(new Date(lastSyncedAt))
    : null;

  const renderContent = () => (
    <div className="flex h-full flex-col justify-between bg-[#071E1D] text-slate-100 border-r border-[#123634]">
      <div>
        <div className="flex items-center justify-between px-5 py-5 border-b border-[#123634]">
          <div className="flex items-center gap-3 min-w-0">
            <svg
              width="40"
              height="40"
              viewBox="0 0 38 38"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              aria-hidden="true"
              className="shrink-0"
            >
              <rect width="38" height="38" rx="10" fill="#0F766E" />
              <rect x="0.75" y="0.75" width="36.5" height="36.5" rx="9.25" stroke="#5EEAD4" strokeOpacity="0.35" strokeWidth="1.5" />
              <path
                d="M19 9.5C13.753 9.5 9.5 13.753 9.5 19C9.5 24.247 13.753 28.5 19 28.5C24.247 28.5 28.5 24.247 28.5 19C28.5 13.753 24.247 9.5 19 9.5Z"
                stroke="#99F6E4"
                strokeWidth="1.4"
              />
              <path
                d="M19 13.5V24.5M13.5 19H24.5"
                stroke="#FFFFFF"
                strokeWidth="2.5"
                strokeLinecap="round"
              />
            </svg>
            <div className="min-w-0">
              <div className="text-sm font-bold tracking-tight text-white truncate font-display">
                Puskesmas Kebonagung
              </div>
              <div className="text-xs text-teal-200/75 truncate tracking-[0.01em]">
                Dinkes Kab. Pacitan
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={onCloseMobile}
            className="lg:hidden p-1.5 text-teal-200/80 hover:text-white rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-400"
            aria-label="Tutup menu navigasi"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="px-3 py-5 space-y-1" aria-label="Navigasi Utama">
          {visibleItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            const label = !isAdmin && item.karyawanLabel ? item.karyawanLabel : item.label;
            const count =
              item.id === 'str-sip' && isAdmin
                ? alertLegalitasCount
                : item.id === 'kenaikan-pangkat' && isAdmin
                  ? alertPangkatCount
                  : item.id === 'cuti'
                    ? pendingCutiCount
                    : item.id === 'arsip-pegawai'
                      ? totalDokumenCount
                      : 0;

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  onSelectTab(item.id);
                  onCloseMobile();
                }}
                className={`w-full flex items-center justify-between px-3.5 py-2.5 text-sm rounded-xl transition-all duration-150 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-400 ${
                  isActive
                    ? 'bg-[#114A45] text-white font-semibold border border-teal-400/20 shadow-sm'
                    : 'text-teal-100/80 font-medium border border-transparent hover:bg-[#0E2E2C] hover:text-white'
                }`}
              >
                <span className="flex items-center gap-3 min-w-0">
                  <Icon
                    className={`w-4 h-4 shrink-0 ${
                      isActive ? 'text-teal-300' : 'text-teal-300/60'
                    }`}
                  />
                  <span className="truncate tracking-[0.01em]">{label}</span>
                </span>
                {count > 0 && (
                  <span
                    className={`text-xs font-mono tabular-nums shrink-0 ${
                      item.id === 'str-sip' || item.id === 'kenaikan-pangkat'
                        ? 'text-amber-300 font-semibold'
                        : isActive
                          ? 'text-teal-200 font-semibold'
                          : 'text-teal-200/70 font-medium'
                    }`}
                  >
                    {count}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Logged-in Account & Logout */}
      <div className="p-4 border-t border-[#123634] bg-[#061817] space-y-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#0F766E] to-[#114A45] border border-teal-400/30 text-white font-bold text-xs flex items-center justify-center shrink-0">
            {getInisial(currentUser.nama)}
          </div>
          <div className="min-w-0">
            <div className="text-xs font-semibold text-white truncate tracking-[0.01em]">
              {currentUser.nama}
            </div>
            <div className="text-xs text-teal-200/70 truncate font-mono">
              {currentUser.userId} · {isAdmin ? 'Admin' : 'Karyawan'}
            </div>
          </div>
        </div>

        <div className="space-y-2">
          <button
            type="button"
            onClick={() => {
              onOpenSyncModal();
              onCloseMobile();
            }}
            className="w-full flex items-center justify-between gap-2 px-3 py-2 text-xs font-medium text-teal-100 bg-[#0D2B29] border border-[#194542] rounded-xl hover:bg-[#133A37] hover:text-white transition-colors"
          >
            <span className="flex items-center gap-2 min-w-0">
              <RefreshCw
                className={`w-3.5 h-3.5 text-teal-300 shrink-0 ${isSyncing ? 'animate-spin' : ''}`}
              />
              <span className="truncate">Sinkronisasi Berkala</span>
            </span>
            <span className="text-[11px] font-mono tabular-nums text-teal-200/80 shrink-0">
              {isSyncing
                ? '...'
                : syncSettings.enabled
                  ? `${syncSettings.intervalSeconds}d${formattedSyncTime ? ` · ${formattedSyncTime}` : ''}`
                  : 'Manual'}
            </span>
          </button>

          <button
            type="button"
            onClick={onLogout}
            className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 text-xs font-medium text-teal-100 bg-[#0D2B29] border border-[#194542] rounded-xl hover:bg-[#133A37] hover:text-white transition-colors"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Keluar Akun</span>
          </button>
        </div>

        <div className="text-[11px] text-teal-200/50 leading-snug pt-0.5">
          Jl. Raya Pacitan–Lorok KM 14, Kebonagung
        </div>
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden lg:block w-[268px] shrink-0 no-print">
        <div className="sticky top-0 h-screen">{renderContent()}</div>
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex no-print">
          <div
            className="fixed inset-0 bg-slate-950/60"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <div className="relative w-[276px] max-w-[85vw] h-full shadow-2xl">
            {renderContent()}
          </div>
        </div>
      )}
    </>
  );
};

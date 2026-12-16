import React from 'react';
import {
  CalendarClock,
  FileCheck2,
  FileSpreadsheet,
  FolderOpen,
  LayoutDashboard,
  LogOut,
  Users,
  X,
} from 'lucide-react';
import { NavTab, Pegawai } from '../types/kepegawaian';
import { getInisial } from '../utils/kepegawaianUtils';

interface SidebarProps {
  currentUser: Pegawai;
  activeTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  onLogout: () => void;
  alertLegalitasCount: number;
  pendingCutiCount: number;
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
  { id: 'pegawai', label: 'Direktori Pegawai', adminOnly: true, icon: Users },
  { id: 'str-sip', label: 'Pemantauan STR & SIP', icon: FileCheck2 },
  { id: 'cuti', label: 'Cuti & Ijin', icon: CalendarClock },
  { id: 'laporan', label: 'Laporan & DUK', adminOnly: true, icon: FileSpreadsheet },
];

export const Sidebar: React.FC<SidebarProps> = ({
  currentUser,
  activeTab,
  onSelectTab,
  onLogout,
  alertLegalitasCount,
  pendingCutiCount,
  mobileOpen,
  onCloseMobile,
}) => {
  const isAdmin = currentUser.roleAkun === 'admin';
  const visibleItems = NAV_ITEMS.filter((item) => !item.adminOnly || isAdmin);

  const renderContent = () => (
    <div className="flex h-full flex-col justify-between bg-white border-r border-slate-200">
      <div>
        <div className="flex items-center justify-between px-5 py-5 border-b border-slate-100">
          <div className="flex items-center gap-3 min-w-0">
            <svg
              width="36"
              height="36"
              viewBox="0 0 36 36"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              aria-hidden="true"
              className="shrink-0"
            >
              <rect width="36" height="36" rx="8" fill="#0F766E" />
              <path
                d="M18 8.5C12.753 8.5 8.5 12.753 8.5 18C8.5 23.247 12.753 27.5 18 27.5C23.247 27.5 27.5 23.247 27.5 18C27.5 12.753 23.247 8.5 18 8.5Z"
                stroke="#CCFBF1"
                strokeWidth="1.5"
              />
              <path
                d="M18 12.5V23.5M12.5 18H23.5"
                stroke="#FFFFFF"
                strokeWidth="2.4"
                strokeLinecap="round"
              />
            </svg>
            <div className="min-w-0">
              <div className="text-sm font-bold tracking-tight text-slate-900 truncate font-display">
                Puskesmas Kebonagung
              </div>
              <div className="text-xs text-slate-500 truncate">
                Dinkes Kab. Pacitan
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={onCloseMobile}
            className="lg:hidden p-1.5 text-slate-500 hover:text-slate-900 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700"
            aria-label="Tutup menu navigasi"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="px-3 py-4 space-y-1" aria-label="Navigasi Utama">
          {visibleItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            const label = !isAdmin && item.karyawanLabel ? item.karyawanLabel : item.label;
            const count =
              item.id === 'str-sip' && isAdmin
                ? alertLegalitasCount
                : item.id === 'cuti'
                  ? pendingCutiCount
                  : 0;

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  onSelectTab(item.id);
                  onCloseMobile();
                }}
                className={`w-full flex items-center justify-between px-3 py-2.5 text-sm font-medium rounded-lg transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 ${
                  isActive
                    ? 'bg-teal-50 text-teal-900 font-semibold'
                    : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                }`}
              >
                <span className="flex items-center gap-3 min-w-0">
                  <Icon
                    className={`w-4 h-4 shrink-0 ${
                      isActive ? 'text-teal-700' : 'text-slate-400'
                    }`}
                  />
                  <span className="truncate">{label}</span>
                </span>
                {count > 0 && (
                  <span
                    className={`text-xs font-mono tabular-nums shrink-0 ${
                      item.id === 'str-sip'
                        ? 'text-amber-700 font-semibold'
                        : 'text-slate-500 font-medium'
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
      <div className="p-4 border-t border-slate-100 space-y-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-lg bg-teal-50 border border-teal-200 text-teal-800 font-bold text-xs flex items-center justify-center shrink-0">
            {getInisial(currentUser.nama)}
          </div>
          <div className="min-w-0">
            <div className="text-xs font-semibold text-slate-900 truncate">
              {currentUser.nama}
            </div>
            <div className="text-xs text-slate-500 truncate font-mono">
              {currentUser.userId} · {isAdmin ? 'Admin' : 'Karyawan'}
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={onLogout}
          className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 text-xs font-medium text-slate-700 bg-slate-50 border border-slate-200 rounded-lg hover:bg-slate-100 hover:text-slate-900 transition-colors"
        >
          <LogOut className="w-3.5 h-3.5" />
          <span>Keluar Akun</span>
        </button>

        <div className="text-[11px] text-slate-400 leading-snug pt-1">
          Jl. Raya Pacitan–Lorok KM 14, Kebonagung
        </div>
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden lg:block w-[264px] shrink-0 no-print">
        <div className="sticky top-0 h-screen">{renderContent()}</div>
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex no-print">
          <div
            className="fixed inset-0 bg-slate-900/40"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <div className="relative w-[272px] max-w-[85vw] h-full bg-white shadow-xl">
            {renderContent()}
          </div>
        </div>
      )}
    </>
  );
};

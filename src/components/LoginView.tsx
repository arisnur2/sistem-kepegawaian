import React, { useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Eye,
  EyeOff,
  FileCheck2,
  FolderOpen,
  KeyRound,
  LogIn,
  ShieldCheck,
  User,
  Users,
} from 'lucide-react';
import { Pegawai } from '../types/kepegawaian';

interface LoginViewProps {
  pegawaiList: Pegawai[];
  onLogin: (userId: string, password: string) => { ok: boolean; error?: string };
}

export const LoginView: React.FC<LoginViewProps> = ({ pegawaiList, onLogin }) => {
  const [userId, setUserId] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showDirectory, setShowDirectory] = useState(true);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const res = onLogin(userId, password);
    if (!res.ok) {
      setError(res.error ?? 'Gagal masuk. Periksa User ID dan Password Anda.');
    }
  };

  const handleQuickFill = (p: Pegawai) => {
    setUserId(p.userId);
    setPassword(p.password);
    setError(null);
  };

  return (
    <div className="min-h-screen bg-[#F3F6F6] flex flex-col justify-center py-8 px-4 sm:px-6 lg:px-10">
      <div className="max-w-6xl w-full mx-auto grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Left: Institutional Showcase + Account Selector */}
        <div className="lg:col-span-6 bg-[#0B2322] text-slate-100 rounded-2xl p-7 sm:p-9 flex flex-col justify-between relative overflow-hidden border border-[#173B39]">
          {/* Subtle architectural coastal/medical SVG pattern */}
          <svg
            className="absolute right-0 top-0 w-72 h-72 text-teal-400/10 pointer-events-none"
            viewBox="0 0 240 240"
            fill="none"
            aria-hidden="true"
          >
            <circle cx="190" cy="50" r="90" stroke="currentColor" strokeWidth="1" />
            <circle cx="190" cy="50" r="130" stroke="currentColor" strokeWidth="1" />
            <circle cx="190" cy="50" r="170" stroke="currentColor" strokeWidth="1" />
          </svg>

          <div className="relative space-y-6">
            <div className="flex items-center gap-3.5">
              <svg
                width="44"
                height="44"
                viewBox="0 0 38 38"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
                aria-hidden="true"
                className="shrink-0"
              >
                <rect width="38" height="38" rx="9" fill="#0F766E" />
                <rect x="0.75" y="0.75" width="36.5" height="36.5" rx="8.25" stroke="#2DD4BF" strokeOpacity="0.4" strokeWidth="1.5" />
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
              <div>
                <div className="text-base font-bold tracking-tight text-white font-display">
                  UPTD Puskesmas Kebonagung
                </div>
                <div className="text-xs text-teal-200/80">
                  Dinas Kesehatan Kabupaten Pacitan · Jawa Timur
                </div>
              </div>
            </div>

            <div>
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white text-balance leading-snug">
                Sistem Informasi Data Kepegawaian Terpadu
              </h1>
              <p className="mt-2.5 text-sm text-teal-100/80 leading-relaxed max-w-lg">
                Akses mandiri untuk pengelolaan arsip berkas pegawai, pemantauan masa berlaku STR &amp; SIP, serta pengajuan cuti dan ijin dinas.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
              <div className="bg-[#123331] border border-[#1E4A47] rounded-xl p-3.5">
                <FolderOpen className="w-4 h-4 text-teal-300" />
                <div className="mt-2 text-xs font-semibold text-white">Arsip Berkas</div>
                <div className="mt-0.5 text-xs text-teal-200/70">Ijazah, KTP, KK &amp; SK</div>
              </div>
              <div className="bg-[#123331] border border-[#1E4A47] rounded-xl p-3.5">
                <FileCheck2 className="w-4 h-4 text-teal-300" />
                <div className="mt-2 text-xs font-semibold text-white">Kendali STR/SIP</div>
                <div className="mt-0.5 text-xs text-teal-200/70">Notifikasi jatuh tempo</div>
              </div>
              <div className="bg-[#123331] border border-[#1E4A47] rounded-xl p-3.5">
                <Users className="w-4 h-4 text-teal-300" />
                <div className="mt-2 text-xs font-semibold text-white">Cuti &amp; Ijin</div>
                <div className="mt-0.5 text-xs text-teal-200/70">Pengajuan &amp; kuota</div>
              </div>
            </div>
          </div>

          <div className="relative mt-8 pt-4 border-t border-[#173B39] flex items-center justify-between text-xs text-teal-200/70">
            <span>Jl. Raya Pacitan–Lorok KM 14, Kebonagung</span>
            <span className="font-mono tabular-nums">{pegawaiList.length} Akun</span>
          </div>
        </div>

        {/* Right: Login Card + Quick Account Picker */}
        <div className="lg:col-span-6 flex flex-col gap-5">
          <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 shadow-sm">
            <div>
              <h2 className="text-xl font-bold text-slate-900">Masuk ke Portal Pegawai</h2>
              <p className="mt-1 text-sm text-slate-600">
                Masukkan User ID, Email, atau NIP beserta Password akun Anda.
              </p>
            </div>

            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              {error && (
                <div
                  role="alert"
                  className="px-3.5 py-2.5 text-xs font-medium text-red-700 bg-red-50 border border-red-200 rounded-lg"
                >
                  {error}
                </div>
              )}

              <div>
                <label
                  htmlFor="login-userid"
                  className="block text-xs font-semibold text-slate-700 mb-1.5"
                >
                  User ID / Email / NIP Pegawai
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="login-userid"
                    type="text"
                    required
                    autoComplete="username"
                    value={userId}
                    onChange={(e) => setUserId(e.target.value)}
                    placeholder="Contoh: endang.tu atau ratna.dokter"
                    className="w-full pl-10 pr-3.5 py-2.5 text-sm font-mono bg-slate-50 border border-slate-200 rounded-xl text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-700 focus:border-teal-700 transition-colors"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="login-password"
                  className="block text-xs font-semibold text-slate-700 mb-1.5"
                >
                  Password
                </label>
                <div className="relative">
                  <KeyRound className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="login-password"
                    type={showPassword ? 'text' : 'password'}
                    required
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Masukkan password akun"
                    className="w-full pl-10 pr-11 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-700 focus:border-teal-700 transition-colors"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700 rounded"
                    aria-label={showPassword ? 'Sembunyikan password' : 'Tampilkan password'}
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 text-sm font-semibold text-white bg-teal-700 rounded-xl hover:bg-teal-800 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 focus-visible:ring-offset-2"
              >
                <LogIn className="w-4 h-4" />
                <span>Masuk ke Aplikasi</span>
              </button>
            </form>
          </div>

          {/* Quick Account Reference Card */}
          <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
            <button
              type="button"
              onClick={() => setShowDirectory((prev) => !prev)}
              className="w-full px-5 py-3.5 flex items-center justify-between text-left hover:bg-slate-50 transition-colors"
            >
              <div className="flex items-center gap-2.5">
                <ShieldCheck className="w-4 h-4 text-teal-700 shrink-0" />
                <div>
                  <div className="text-xs font-semibold text-slate-900">
                    Daftar Akun Pegawai Terdaftar
                  </div>
                  <div className="text-xs text-slate-500">
                    Klik baris untuk mengisi User ID &amp; Password otomatis
                  </div>
                </div>
              </div>
              {showDirectory ? (
                <ChevronUp className="w-4 h-4 text-slate-400 shrink-0" />
              ) : (
                <ChevronDown className="w-4 h-4 text-slate-400 shrink-0" />
              )}
            </button>

            {showDirectory && (
              <div className="border-t border-slate-100 overflow-y-auto max-h-[210px] divide-y divide-slate-100">
                {pegawaiList.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => handleQuickFill(p)}
                    className="w-full px-5 py-2.5 text-left hover:bg-teal-50/60 transition-colors flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-slate-900 truncate">
                        {p.nama}
                      </div>
                      <div className="text-xs text-slate-500 truncate">
                        {p.jabatan} · {p.roleAkun === 'admin' ? 'Admin TU' : 'Karyawan'}
                      </div>
                    </div>
                    <div className="text-right shrink-0 font-mono text-xs tabular-nums">
                      <div className="text-teal-800 font-semibold">{p.userId}</div>
                      <div className="text-slate-400">{p.password}</div>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

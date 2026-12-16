import React, { useState } from 'react';
import { Eye, EyeOff, KeyRound, LogIn, ShieldCheck, User } from 'lucide-react';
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
    <div className="min-h-screen bg-slate-50 flex flex-col justify-center py-10 px-4 sm:px-6 lg:px-8">
      <div className="max-w-5xl w-full mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
        {/* Left: Login Form Card */}
        <div className="lg:col-span-6 bg-white border border-slate-200 rounded-xl p-6 sm:p-8 flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-3.5 pb-6 border-b border-slate-100">
              <svg
                width="42"
                height="42"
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
              <div>
                <h1 className="text-lg font-bold tracking-tight text-slate-900">
                  SIMPEG Puskesmas Kebonagung
                </h1>
                <p className="text-xs text-slate-500">
                  Dinas Kesehatan Kabupaten Pacitan · Portal Kepegawaian
                </p>
              </div>
            </div>

            <div className="mt-6">
              <h2 className="text-xl font-bold text-slate-900">Masuk Akun Pegawai</h2>
              <p className="mt-1 text-sm text-slate-600">
                Gunakan User ID dan Password Anda untuk mengakses Data Pegawai, arsip dokumen (Ijazah, KTP, KK), serta pengajuan Cuti &amp; Ijin.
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
                  className="block text-xs font-medium text-slate-700 mb-1.5"
                >
                  User ID Pegawai
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="login-userid"
                    type="text"
                    required
                    autoComplete="username"
                    value={userId}
                    onChange={(e) => setUserId(e.target.value)}
                    placeholder="Contoh: endang.tu atau ratna.dokter"
                    className="w-full pl-9 pr-3 py-2.5 text-sm font-mono bg-white border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-700 focus:border-teal-700"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="login-password"
                  className="block text-xs font-medium text-slate-700 mb-1.5"
                >
                  Password
                </label>
                <div className="relative">
                  <KeyRound className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="login-password"
                    type={showPassword ? 'text' : 'password'}
                    required
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Masukkan password akun"
                    className="w-full pl-9 pr-10 py-2.5 text-sm bg-white border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-700 focus:border-teal-700"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700 rounded"
                    aria-label={showPassword ? 'Sembunyikan password' : 'Tampilkan password'}
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-teal-700 rounded-lg hover:bg-teal-800 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 focus-visible:ring-offset-2"
              >
                <LogIn className="w-4 h-4" />
                <span>Masuk ke Aplikasi</span>
              </button>
            </form>
          </div>

          <div className="mt-8 pt-4 border-t border-slate-100 text-xs text-slate-500 flex items-center justify-between gap-2">
            <span>UPTD Puskesmas Kebonagung · Kab. Pacitan</span>
            <button
              type="button"
              onClick={() => setShowDirectory((prev) => !prev)}
              className="font-medium text-teal-700 hover:text-teal-900 whitespace-nowrap"
            >
              {showDirectory ? 'Sembunyikan Daftar Akun' : 'Lihat Daftar Akun'}
            </button>
          </div>
        </div>

        {/* Right: Employee Account Reference Panel */}
        {showDirectory && (
          <div className="lg:col-span-6 bg-white border border-slate-200 rounded-xl flex flex-col overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between gap-3">
              <div>
                <h2 className="text-sm font-semibold text-slate-900">
                  Daftar Akun Pegawai Terdaftar
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Klik salah satu baris untuk mengisi User ID &amp; Password secara otomatis
                </p>
              </div>
              <ShieldCheck className="w-4 h-4 text-teal-700 shrink-0" />
            </div>

            <div className="overflow-y-auto max-h-[430px] divide-y divide-slate-100">
              {pegawaiList.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => handleQuickFill(p)}
                  className="w-full px-5 py-3 text-left hover:bg-teal-50/50 transition-colors flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-slate-900 truncate">
                      {p.nama}
                    </div>
                    <div className="text-xs text-slate-500 mt-0.5 truncate">
                      {p.jabatan} · {p.roleAkun === 'admin' ? 'Admin / Tata Usaha' : 'Karyawan'}
                    </div>
                  </div>
                  <div className="text-right shrink-0 font-mono text-xs tabular-nums">
                    <div className="text-teal-800 font-medium">{p.userId}</div>
                    <div className="text-slate-400">{p.password}</div>
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

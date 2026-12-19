import React, { useEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Eye,
  EyeOff,
  FileCheck2,
  FileUp,
  FolderOpen,
  KeyRound,
  LogIn,
  ShieldCheck,
  User,
  UserPlus,
  Users,
} from 'lucide-react';
import { StorageMode } from '../hooks/useKepegawaianStore';
import { Pegawai, StatusKepegawaian, UnitKerja } from '../types/kepegawaian';
import { STATUS_KEPEGAWAIAN_OPTIONS, UNIT_KERJA_OPTIONS } from '../utils/kepegawaianUtils';

interface LoginViewProps {
  storageMode: StorageMode;
  pegawaiList: Pegawai[];
  syncedAccountInfo?: { nama: string; userId: string } | null;
  onImportJson?: (
    raw: string
  ) => Promise<{ ok: boolean; error?: string; count?: number }> | { ok: boolean; error?: string; count?: number };
  onLogin: (
    userId: string,
    password: string
  ) => Promise<{ ok: boolean; error?: string }> | { ok: boolean; error?: string };
  onRegisterKaryawan: (params: {
    nama: string;
    userId: string;
    nip: string;
    nik: string;
    password: string;
    unitKerja: UnitKerja;
    statusKepegawaian: StatusKepegawaian;
  }) => Promise<{ ok: boolean; error?: string }> | { ok: boolean; error?: string };
}

export const LoginView: React.FC<LoginViewProps> = ({
  storageMode,
  pegawaiList,
  syncedAccountInfo,
  onImportJson,
  onLogin,
  onRegisterKaryawan,
}) => {
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [userId, setUserId] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const [regNama, setRegNama] = useState('');
  const [regUserId, setRegUserId] = useState('');
  const [regNip, setRegNip] = useState('');
  const [regNik, setRegNik] = useState('');
  const [regUnitKerja, setRegUnitKerja] = useState<UnitKerja>('Poli Umum');
  const [regStatus, setRegStatus] = useState<StatusKepegawaian>('PPPK');
  const [regPassword, setRegPassword] = useState('');
  const [regConfirmPassword, setRegConfirmPassword] = useState('');
  const [showRegPassword, setShowRegPassword] = useState(false);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [syncNotice, setSyncNotice] = useState<string | null>(null);
  const [showDirectory, setShowDirectory] = useState(true);
  const [heroImgFailed, setHeroImgFailed] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (syncedAccountInfo) {
      setAuthMode('login');
      setUserId(syncedAccountInfo.userId);
      setError(null);
      setSyncNotice(
        `Akun ${syncedAccountInfo.nama} (${syncedAccountInfo.userId}) berhasil ditambahkan ke perangkat ini. Silakan masukkan password Anda.`
      );
    }
  }, [syncedAccountInfo]);

  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !onImportJson) return;
    const reader = new FileReader();
    reader.onload = async () => {
      const text = typeof reader.result === 'string' ? reader.result : '';
      const result = await onImportJson(text);
      if (result.ok) {
        setError(null);
        setSyncNotice(
          `Data berhasil dipulihkan (${result.count ?? pegawaiList.length} akun pegawai tersedia di perangkat ini).`
        );
      } else {
        setSyncNotice(null);
        setError(result.error ?? 'Gagal membaca file cadangan JSON.');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsSubmitting(true);
    try {
      const res = await onLogin(userId, password);
      if (!res.ok) {
        setError(res.error ?? 'Gagal masuk. Periksa User ID dan Password Anda.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSyncNotice(null);
    if (regPassword.trim() !== regConfirmPassword.trim()) {
      setError('Konfirmasi password tidak sama dengan password.');
      return;
    }
    setIsSubmitting(true);
    try {
      const res = await onRegisterKaryawan({
        nama: regNama,
        userId: regUserId.trim(),
        nip: regNip.trim(),
        nik: regNik.trim(),
        password: regPassword,
        unitKerja: regUnitKerja,
        statusKepegawaian: regStatus,
      });
      if (!res.ok) {
        setError(res.error ?? 'Gagal mendaftarkan akun karyawan.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleQuickFill = (p: Pegawai) => {
    setAuthMode('login');
    setUserId(p.userId);
    setPassword(p.password);
    setError(null);
  };

  return (
    <div className="min-h-screen bg-[#F4F7F6] flex flex-col justify-center py-8 px-4 sm:px-6 lg:px-10">
      <div className="max-w-6xl w-full mx-auto grid grid-cols-1 lg:grid-cols-12 gap-7 items-stretch animate-fade-up">
        {/* Left: Institutional Showcase with Architectural Backdrop */}
        <div className="lg:col-span-6 bg-[#071E1D] text-slate-100 rounded-2xl p-7 sm:p-9 flex flex-col justify-between relative overflow-hidden border border-[#143D3A]">
          {!heroImgFailed ? (
            <img
              src="/src/assets/images/hero_puskesmas_building_1797423201541.jpg"
              alt="Gedung UPTD Puskesmas Kebonagung Kabupaten Pacitan"
              referrerPolicy="no-referrer"
              onError={() => setHeroImgFailed(true)}
              className="absolute inset-0 w-full h-full object-cover object-center opacity-55"
            />
          ) : (
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-br from-[#0F766E]/35 via-[#071E1D] to-[#041413]"
            />
          )}

          {/* Measured Contrast Scrim (>= 4.5:1 text legibility) */}
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-t from-[#051817] via-[#07211F]/88 to-[#092B29]/70"
          />

          <div className="relative space-y-6">
            <div className="flex items-center gap-3.5">
              <svg
                width="44"
                height="44"
                viewBox="0 0 38 38"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
                aria-hidden="true"
                className="shrink-0 drop-shadow-sm"
              >
                <rect width="38" height="38" rx="10" fill="#0F766E" />
                <rect x="0.75" y="0.75" width="36.5" height="36.5" rx="9.25" stroke="#5EEAD4" strokeOpacity="0.45" strokeWidth="1.5" />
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
                <div className="text-xs text-teal-100/85">
                  Dinas Kesehatan Kabupaten Pacitan · Jawa Timur
                </div>
              </div>
            </div>

            <div className="pt-2">
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white text-balance leading-snug">
                Sistem Informasi Data Kepegawaian Terpadu
              </h1>
              <p className="mt-3 text-sm text-teal-50/85 leading-relaxed max-w-lg">
                Akses mandiri pengelolaan arsip berkas pegawai, pemantauan masa berlaku STR &amp; SIP, serta pengajuan cuti dan ijin dinas dalam satu portal terpadu.
              </p>
            </div>

            {/* Clean unboxed hairline capability rows (no cards-within-cards) */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-4 border-t border-white/15">
              <div className="space-y-1">
                <div className="flex items-center gap-2 text-xs font-semibold text-white">
                  <FolderOpen className="w-3.5 h-3.5 text-teal-300 shrink-0" />
                  <span>Arsip Berkas</span>
                </div>
                <p className="text-xs text-teal-100/75 leading-relaxed">
                  Ijazah, KTP, KK &amp; SK terstruktur
                </p>
              </div>
              <div className="space-y-1">
                <div className="flex items-center gap-2 text-xs font-semibold text-white">
                  <FileCheck2 className="w-3.5 h-3.5 text-teal-300 shrink-0" />
                  <span>Kendali STR/SIP</span>
                </div>
                <p className="text-xs text-teal-100/75 leading-relaxed">
                  Pantau jatuh tempo izin praktik
                </p>
              </div>
              <div className="space-y-1">
                <div className="flex items-center gap-2 text-xs font-semibold text-white">
                  <Users className="w-3.5 h-3.5 text-teal-300 shrink-0" />
                  <span>Cuti &amp; Ijin</span>
                </div>
                <p className="text-xs text-teal-100/75 leading-relaxed">
                  Pengajuan &amp; sisa kuota tahunan
                </p>
              </div>
            </div>
          </div>

          <div className="relative mt-8 pt-4 border-t border-white/15 flex flex-wrap items-center justify-between gap-2 text-xs text-teal-100/80">
            <span>Jl. Raya Pacitan–Lorok KM 14, Kebonagung</span>
            <span className="font-mono tabular-nums text-teal-200">
              {storageMode === 'd1'
                ? 'Sinkronisasi Cloud D1'
                : storageMode === 'checking'
                  ? 'Memeriksa Koneksi...'
                  : `${pegawaiList.length} Akun Lokal`}
            </span>
          </div>
        </div>

        {/* Right: Login Card + Quick Account Picker */}
        <div className="lg:col-span-6 flex flex-col gap-5">
          <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 shadow-sm flex-1 flex flex-col justify-center">
            {/* Mode Switcher */}
            <div
              className="grid grid-cols-2 gap-1 p-1 bg-slate-100 rounded-xl mb-5"
              role="tablist"
              aria-label="Mode akses portal"
            >
              <button
                type="button"
                role="tab"
                aria-selected={authMode === 'login'}
                onClick={() => {
                  setAuthMode('login');
                  setError(null);
                }}
                className={`inline-flex items-center justify-center gap-2 py-2 px-3 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
                  authMode === 'login'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <LogIn className="w-3.5 h-3.5" />
                <span>Masuk Akun</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={authMode === 'register'}
                onClick={() => {
                  setAuthMode('register');
                  setError(null);
                  setSyncNotice(null);
                }}
                className={`inline-flex items-center justify-center gap-2 py-2 px-3 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
                  authMode === 'register'
                    ? 'bg-white text-teal-800 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <UserPlus className="w-3.5 h-3.5" />
                <span>Daftar Karyawan</span>
              </button>
            </div>

            {authMode === 'login' ? (
              <>
                <div>
                  <h2 className="text-xl font-bold text-slate-900">Masuk ke Portal Pegawai</h2>
                  <p className="mt-1 text-sm text-slate-600">
                    Masukkan User ID dan Password akun Anda untuk masuk ke Portal Pegawai.
                  </p>
                </div>

                <form onSubmit={handleSubmit} className="mt-5 space-y-4">
                  {syncNotice && (
                    <div
                      role="status"
                      className="px-3.5 py-2.5 text-xs font-medium text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg flex items-start gap-2"
                    >
                      <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
                      <span>{syncNotice}</span>
                    </div>
                  )}

                  {error && (
                    <div
                      role="alert"
                      className="px-3.5 py-2.5 text-xs font-medium text-red-700 bg-red-50 border border-red-200 rounded-lg leading-relaxed"
                    >
                      {error}
                    </div>
                  )}

                  <div>
                    <label
                      htmlFor="login-userid"
                      className="block text-xs font-semibold text-slate-700 mb-1.5"
                    >
                      User ID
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
                        placeholder="Contoh: ratna.dokter"
                        className="w-full pl-10 pr-3.5 py-2.5 text-sm font-mono bg-slate-50 border border-slate-200 rounded-xl text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-700 focus:border-teal-700 transition-colors"
                      />
                    </div>
                    <p className="mt-1 text-[11px] text-slate-500">
                      Login menggunakan User ID akun (terpisah dari NIP / NIK).
                    </p>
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
                    disabled={isSubmitting || storageMode === 'checking'}
                    className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 text-sm font-semibold text-white bg-teal-700 rounded-xl hover:bg-teal-800 disabled:opacity-60 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 focus-visible:ring-offset-2"
                  >
                    <LogIn className="w-4 h-4" />
                    <span>{isSubmitting ? 'Memeriksa Akun...' : 'Masuk ke Aplikasi'}</span>
                  </button>
                </form>
              </>
            ) : (
              <>
                <div>
                  <h2 className="text-xl font-bold text-slate-900">Pendaftaran Akun Karyawan</h2>
                  <p className="mt-1 text-sm text-slate-600">
                    Daftar mandiri dengan membuat User ID &amp; Password untuk mengakses Data Pegawai serta Cuti &amp; Ijin.
                  </p>
                </div>

                <form onSubmit={handleRegisterSubmit} className="mt-5 space-y-3.5">
                  {error && (
                    <div
                      role="alert"
                      className="px-3.5 py-2.5 text-xs font-medium text-red-700 bg-red-50 border border-red-200 rounded-lg leading-relaxed"
                    >
                      {error}
                    </div>
                  )}

                  <div>
                    <label
                      htmlFor="reg-nama"
                      className="block text-xs font-semibold text-slate-700 mb-1"
                    >
                      Nama Lengkap &amp; Gelar <span className="text-red-600">*</span>
                    </label>
                    <input
                      id="reg-nama"
                      type="text"
                      required
                      value={regNama}
                      onChange={(e) => setRegNama(e.target.value)}
                      placeholder="Contoh: Siti Rahmawati, A.Md.Keb."
                      className="w-full px-3.5 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-700"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="reg-userid"
                      className="block text-xs font-semibold text-slate-700 mb-1"
                    >
                      User ID (Khusus Login) <span className="text-red-600">*</span>
                    </label>
                    <input
                      id="reg-userid"
                      type="text"
                      required
                      minLength={3}
                      autoComplete="username"
                      value={regUserId}
                      onChange={(e) => setRegUserId(e.target.value)}
                      placeholder="Contoh: siti.bidan (berbeda dari NIP/NIK)"
                      className="w-full px-3.5 py-2 text-sm font-mono bg-slate-50 border border-slate-200 rounded-xl text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-700"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label
                        htmlFor="reg-nip"
                        className="block text-xs font-semibold text-slate-700 mb-1"
                      >
                        NIP / NRPTT <span className="text-red-600">*</span>
                      </label>
                      <input
                        id="reg-nip"
                        type="text"
                        required
                        value={regNip}
                        onChange={(e) => setRegNip(e.target.value)}
                        placeholder="Contoh: 19950101 202421 2 001"
                        className="w-full px-3.5 py-2 text-sm font-mono bg-slate-50 border border-slate-200 rounded-xl text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-700"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="reg-nik"
                        className="block text-xs font-semibold text-slate-700 mb-1"
                      >
                        NIK (KTP)
                      </label>
                      <input
                        id="reg-nik"
                        type="text"
                        value={regNik}
                        onChange={(e) => setRegNik(e.target.value)}
                        placeholder="16 digit NIK KTP"
                        className="w-full px-3.5 py-2 text-sm font-mono bg-slate-50 border border-slate-200 rounded-xl text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-700"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label
                        htmlFor="reg-status"
                        className="block text-xs font-semibold text-slate-700 mb-1"
                      >
                        Status Kepegawaian
                      </label>
                      <select
                        id="reg-status"
                        value={regStatus}
                        onChange={(e) => setRegStatus(e.target.value as StatusKepegawaian)}
                        className="w-full px-3 py-2 text-xs font-medium bg-slate-50 border border-slate-200 rounded-xl text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-700"
                      >
                        {STATUS_KEPEGAWAIAN_OPTIONS.map((opt) => (
                          <option key={opt} value={opt}>
                            {opt}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label
                        htmlFor="reg-unit"
                        className="block text-xs font-semibold text-slate-700 mb-1"
                      >
                        Unit Kerja
                      </label>
                      <select
                        id="reg-unit"
                        value={regUnitKerja}
                        onChange={(e) => setRegUnitKerja(e.target.value as UnitKerja)}
                        className="w-full px-3 py-2 text-xs font-medium bg-slate-50 border border-slate-200 rounded-xl text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-700"
                      >
                        {UNIT_KERJA_OPTIONS.map((u) => (
                          <option key={u} value={u}>
                            {u}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label
                        htmlFor="reg-pass"
                        className="block text-xs font-semibold text-slate-700 mb-1"
                      >
                        Password <span className="text-red-600">*</span>
                      </label>
                      <div className="relative">
                        <input
                          id="reg-pass"
                          type={showRegPassword ? 'text' : 'password'}
                          required
                          minLength={6}
                          value={regPassword}
                          onChange={(e) => setRegPassword(e.target.value)}
                          placeholder="Min. 6 karakter"
                          className="w-full pl-3.5 pr-9 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-700"
                        />
                        <button
                          type="button"
                          onClick={() => setShowRegPassword((prev) => !prev)}
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700 rounded"
                          aria-label={showRegPassword ? 'Sembunyikan password' : 'Tampilkan password'}
                        >
                          {showRegPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>
                    </div>
                    <div>
                      <label
                        htmlFor="reg-confirm"
                        className="block text-xs font-semibold text-slate-700 mb-1"
                      >
                        Ulangi Password <span className="text-red-600">*</span>
                      </label>
                      <input
                        id="reg-confirm"
                        type={showRegPassword ? 'text' : 'password'}
                        required
                        minLength={6}
                        value={regConfirmPassword}
                        onChange={(e) => setRegConfirmPassword(e.target.value)}
                        placeholder="Ketik ulang password"
                        className="w-full px-3.5 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-700"
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={isSubmitting || storageMode === 'checking'}
                    className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 text-sm font-semibold text-white bg-teal-700 rounded-xl hover:bg-teal-800 disabled:opacity-60 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 focus-visible:ring-offset-2"
                  >
                    <UserPlus className="w-4 h-4" />
                    <span>
                      {isSubmitting ? 'Mendaftarkan Akun...' : 'Daftar & Masuk ke Aplikasi'}
                    </span>
                  </button>
                </form>
              </>
            )}
          </div>

          {storageMode === 'd1' ? (
            <div className="bg-white border border-slate-200 rounded-2xl p-5">
              <div className="flex items-start gap-3">
                <ShieldCheck className="w-4 h-4 text-teal-700 shrink-0 mt-0.5" />
                <div className="text-xs text-slate-600 space-y-1.5 leading-relaxed">
                  <div className="font-semibold text-slate-900">
                    Terhubung ke Database Cloud Puskesmas (Cloudflare D1)
                  </div>
                  <p>
                    Data pegawai, arsip dokumen (Ijazah, KTP, KK), serta pengajuan cuti &amp; ijin otomatis tersinkronisasi antara laptop Admin dan HP seluruh karyawan.
                  </p>
                  <p className="text-slate-500">
                    Belum punya akun? Buka tab <span className="font-semibold text-teal-800">Daftar Karyawan</span> di atas lalu buat User ID &amp; Password Anda.
                  </p>
                </div>
              </div>
            </div>
          ) : (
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
                      Daftar Akun Pegawai (Mode Pratinjau Lokal)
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

              {onImportJson && (
                <div className="px-5 py-3 bg-slate-50 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs text-slate-600">
                    Akun baru dibuat di perangkat lain?
                  </span>
                  <div>
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="application/json,.json"
                      onChange={handleImportFile}
                      className="hidden"
                    />
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-teal-800 bg-white border border-slate-200 rounded-lg hover:bg-teal-50 transition-colors"
                    >
                      <FileUp className="w-3.5 h-3.5" />
                      <span>Pulihkan Cadangan JSON</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

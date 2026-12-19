import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Archive,
  ArrowRight,
  Award,
  BriefcaseMedical,
  CalendarClock,
  CheckCircle2,
  FileCheck2,
  FolderOpen,
  ShieldAlert,
  TrendingUp,
  Users,
} from 'lucide-react';
import { DokumenPegawai, NavTab, Pegawai, PengajuanCuti } from '../types/kepegawaian';
import {
  evaluateKenaikanStatus,
  evaluateSipStatus,
  evaluateStrStatus,
  formatTanggalID,
  getOverallLegalitasStatus,
  hitungSelisihHari,
  hitungSisaCutiTahunan,
  RUMPUN_PROFESI_OPTIONS,
} from '../utils/kepegawaianUtils';

interface RingkasanViewProps {
  currentUser: Pegawai;
  pegawaiList: Pegawai[];
  cutiList: PengajuanCuti[];
  dokumenList: DokumenPegawai[];
  onNavigate: (tab: NavTab) => void;
  onSelectPegawai: (pegawai: Pegawai) => void;
}

export const RingkasanView: React.FC<RingkasanViewProps> = ({
  currentUser,
  pegawaiList,
  cutiList,
  dokumenList,
  onNavigate,
  onSelectPegawai,
}) => {
  const isAdmin = currentUser.roleAkun === 'admin';
  const [heroImgFailed, setHeroImgFailed] = useState(false);
  const [archiveImgFailed, setArchiveImgFailed] = useState(false);

  const todayFormatted = useMemo(() => {
    return new Intl.DateTimeFormat('id-ID', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    }).format(new Date());
  }, []);

  const stats = useMemo(() => {
    const total = pegawaiList.length;
    const pns = pegawaiList.filter((p) => p.statusKepegawaian === 'PNS').length;
    const pppk = pegawaiList.filter((p) => p.statusKepegawaian === 'PPPK').length;
    const pppkPw = pegawaiList.filter((p) => p.statusKepegawaian === 'PPPK PW').length;
    const blud = pegawaiList.filter((p) => p.statusKepegawaian === 'BLUD').length;
    const kontrak = pegawaiList.filter((p) => p.statusKepegawaian === 'Kontrak Daerah').length;
    const ponkesdes = pegawaiList.filter((p) => p.statusKepegawaian === 'Ponkesdes').length;
    const bludKontrak = blud + kontrak + ponkesdes;

    const legalitasAlerts = pegawaiList
      .map((p) => {
        const overall = getOverallLegalitasStatus(p);
        const str = evaluateStrStatus(p);
        const sip = evaluateSipStatus(p);
        return { pegawai: p, overall, str, sip };
      })
      .filter(
        (item) =>
          item.overall === 'kedaluwarsa' ||
          item.overall === 'segera_berakhir' ||
          item.overall === 'belum_tercatat'
      )
      .sort((a, b) => {
        const scoreA =
          a.overall === 'kedaluwarsa' ? 0 : a.overall === 'belum_tercatat' ? 1 : 2;
        const scoreB =
          b.overall === 'kedaluwarsa' ? 0 : b.overall === 'belum_tercatat' ? 1 : 2;
        return scoreA - scoreB;
      });

    const kgbTerdekat = pegawaiList
      .filter((p) => Boolean(p.tmtKgbBerikutnya))
      .map((p) => ({
        pegawai: p,
        daysLeft: hitungSelisihHari(p.tmtKgbBerikutnya),
      }))
      .filter((item) => item.daysLeft !== null && item.daysLeft >= -90 && item.daysLeft <= 120)
      .sort((a, b) => (a.daysLeft ?? 999) - (b.daysLeft ?? 999));

    const kpTerdekat = pegawaiList
      .filter((p) => p.statusKepegawaian === 'PNS' && Boolean(p.tmtKenaikanPangkatBerikutnya))
      .map((p) => ({
        pegawai: p,
        daysLeft: hitungSelisihHari(p.tmtKenaikanPangkatBerikutnya),
      }))
      .filter((item) => item.daysLeft !== null && item.daysLeft >= -90 && item.daysLeft <= 150)
      .sort((a, b) => (a.daysLeft ?? 999) - (b.daysLeft ?? 999));

    const pendingCuti = cutiList.filter((c) => c.status === 'Menunggu');

    const rumpunCounts = RUMPUN_PROFESI_OPTIONS.map((rumpun) => ({
      rumpun,
      count: pegawaiList.filter((p) => p.rumpunProfesi === rumpun).length,
    })).filter((r) => r.count > 0);

    return {
      total,
      pns,
      pppk,
      pppkPw,
      blud,
      kontrak,
      ponkesdes,
      asn: pns + pppk + pppkPw,
      bludKontrak,
      legalitasAlerts,
      kgbTerdekat,
      kpTerdekat,
      pendingCuti,
      rumpunCounts,
    };
  }, [pegawaiList, cutiList]);

  if (!isAdmin) {
    const myDocs = dokumenList.filter((d) => d.pegawaiId === currentUser.id);
    const myCuti = cutiList.filter((c) => c.pegawaiId === currentUser.id);
    const sisaCuti = hitungSisaCutiTahunan(currentUser, cutiList);
    const str = evaluateStrStatus(currentUser);
    const sip = evaluateSipStatus(currentUser);

    return (
      <div className="space-y-6">
        {/* Personal Hero Banner */}
        <section className="relative overflow-hidden rounded-2xl bg-[#072220] text-white p-6 sm:p-8 border border-[#143D3A]">
          {!heroImgFailed ? (
            <img
              src="/src/assets/images/hero_puskesmas_building_1797423201541.jpg"
              alt="Gedung UPTD Puskesmas Kebonagung"
              referrerPolicy="no-referrer"
              onError={() => setHeroImgFailed(true)}
              className="hidden sm:block absolute right-0 top-0 h-full w-[58%] object-cover object-center opacity-50"
            />
          ) : (
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-br from-[#0F766E]/35 via-[#072220] to-[#051817]"
            />
          )}
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-r from-[#072220] via-[#072220]/90 to-[#072220]/35"
          />

          <div className="relative flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div>
              <div className="text-xs font-medium text-teal-200/90 tabular-nums">
                {todayFormatted} · Portal Mandiri Pegawai
              </div>
              <h1 className="mt-1.5 text-2xl sm:text-3xl font-bold tracking-tight text-balance">
                Selamat Datang, {currentUser.nama}
              </h1>
              <p className="mt-1.5 text-sm text-teal-50/85">
                {currentUser.jabatan} · {currentUser.unitKerja} · NIP/NRPTT{' '}
                <span className="font-mono">{currentUser.nip}</span>
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={() => onNavigate('data-pegawai')}
                className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold bg-white text-teal-950 rounded-xl hover:bg-teal-50 transition-colors whitespace-nowrap shadow-sm"
              >
                <FolderOpen className="w-4 h-4 text-teal-700" />
                <span>Data Pegawai &amp; Berkas</span>
              </button>
              <button
                type="button"
                onClick={() => onNavigate('kenaikan-pangkat')}
                className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold bg-[#103D39]/90 text-white border border-teal-400/35 rounded-xl hover:bg-[#154E49] transition-colors whitespace-nowrap"
              >
                <TrendingUp className="w-4 h-4 text-teal-200" />
                <span>Kenaikan Pangkat</span>
              </button>
              <button
                type="button"
                onClick={() => onNavigate('cuti')}
                className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold bg-[#103D39]/90 text-white border border-teal-400/35 rounded-xl hover:bg-[#154E49] transition-colors whitespace-nowrap"
              >
                <CalendarClock className="w-4 h-4 text-teal-200" />
                <span>Ajukan Cuti / Ijin</span>
              </button>
            </div>
          </div>
        </section>

        {/* 4-column Personal KPI Strip */}
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white border border-slate-200 rounded-xl p-5 hover:border-teal-300/80 hover:shadow-sm transition-all duration-150">
            <div className="flex items-center justify-between">
              <div className="text-xs font-medium text-slate-500">Arsip Dokumen Pribadi</div>
              <div className="w-8 h-8 rounded-lg bg-teal-50 text-teal-700 flex items-center justify-center">
                <FolderOpen className="w-4 h-4" />
              </div>
            </div>
            <div className="mt-2 text-3xl font-bold text-slate-900 tabular-nums">
              {myDocs.length}
            </div>
            <div className="mt-3 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => onNavigate('data-pegawai')}
                className="text-xs font-medium text-teal-700 hover:text-teal-900 inline-flex items-center gap-1"
              >
                <span>Kelola Ijazah, KTP &amp; KK</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-5 hover:border-teal-300/80 hover:shadow-sm transition-all duration-150">
            <div className="flex items-center justify-between">
              <div className="text-xs font-medium text-slate-500">Sisa Cuti Tahunan</div>
              <div className="w-8 h-8 rounded-lg bg-sky-50 text-sky-700 flex items-center justify-center">
                <CalendarClock className="w-4 h-4" />
              </div>
            </div>
            <div className="mt-2 flex items-baseline justify-between">
              <span className="text-3xl font-bold text-slate-900 tabular-nums">{sisaCuti}</span>
              <span className="text-xs text-slate-500 tabular-nums">
                dari {currentUser.jatahCutiTahunan} hari
              </span>
            </div>
            <div className="mt-3 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => onNavigate('cuti')}
                className="text-xs font-medium text-teal-700 hover:text-teal-900 inline-flex items-center gap-1"
              >
                <span>Ajukan Cuti / Ijin</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-5 hover:border-teal-300/80 hover:shadow-sm transition-all duration-150">
            <div className="flex items-center justify-between">
              <div className="text-xs font-medium text-slate-500">Status STR</div>
              <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center">
                <FileCheck2 className="w-4 h-4" />
              </div>
            </div>
            <div className="mt-3 text-sm font-semibold text-slate-900 tabular-nums">
              {str.label}
            </div>
            <div className="mt-3 pt-3 border-t border-slate-100 text-xs font-mono text-slate-500 truncate">
              {currentUser.strNomor || 'Non-Klinis / Belum diisi'}
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-5 hover:border-teal-300/80 hover:shadow-sm transition-all duration-150">
            <div className="flex items-center justify-between">
              <div className="text-xs font-medium text-slate-500">Status SIP</div>
              <div className="w-8 h-8 rounded-lg bg-amber-50 text-amber-700 flex items-center justify-center">
                <Award className="w-4 h-4" />
              </div>
            </div>
            <div className="mt-3 text-sm font-semibold text-slate-900 tabular-nums">
              {sip.label}
            </div>
            <div className="mt-3 pt-3 border-t border-slate-100 text-xs font-mono text-slate-500 truncate">
              {currentUser.sipNomor || 'Non-Klinis / Belum diisi'}
            </div>
          </div>
        </section>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white border border-slate-200 rounded-xl">
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
              <h2 className="text-base font-semibold text-slate-900">
                Riwayat Cuti &amp; Ijin Terbaru
              </h2>
              <button
                type="button"
                onClick={() => onNavigate('cuti')}
                className="text-xs font-medium text-teal-700 hover:text-teal-900"
              >
                Lihat semua
              </button>
            </div>
            {myCuti.length === 0 ? (
              <div className="px-5 py-10 text-center text-xs text-slate-500">
                Belum ada riwayat pengajuan cuti atau ijin.
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {myCuti.slice(0, 5).map((item) => (
                  <div key={item.id} className="px-5 py-3.5 flex items-center justify-between gap-4">
                    <div>
                      <div className="text-xs font-semibold text-slate-900">
                        {item.jenisCuti} · {item.kategori}
                      </div>
                      <div className="text-xs text-slate-500 mt-0.5 tabular-nums">
                        {formatTanggalID(item.tanggalMulai)} – {formatTanggalID(item.tanggalSelesai)} ({item.jumlahHari} hr)
                      </div>
                    </div>
                    <span
                      className={`text-xs font-semibold ${
                        item.status === 'Disetujui'
                          ? 'text-emerald-700'
                          : item.status === 'Menunggu'
                            ? 'text-amber-700'
                            : item.status === 'Ditolak'
                              ? 'text-red-700'
                              : 'text-slate-600'
                      }`}
                    >
                      {item.status}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-lg bg-teal-50 text-teal-700 flex items-center justify-center shrink-0">
                    <TrendingUp className="w-4 h-4" />
                  </div>
                  <div>
                    <h2 className="text-base font-semibold text-slate-900">
                      Kenaikan Pangkat &amp; Berkala Saya
                    </h2>
                    <p className="text-xs text-slate-500">
                      {currentUser.pangkatGolongan} · {currentUser.statusKepegawaian}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate('kenaikan-pangkat')}
                  className="text-xs font-medium text-teal-700 hover:text-teal-900 whitespace-nowrap"
                >
                  Isi / Perbarui
                </button>
              </div>
              <dl className="mt-4 grid grid-cols-2 gap-3 text-xs border-t border-slate-100 pt-4">
                <div>
                  <dt className="text-slate-500">TMT Pangkat Terakhir</dt>
                  <dd className="mt-0.5 font-semibold text-slate-900 tabular-nums">
                    {formatTanggalID(currentUser.tmtPangkatTerakhir)}
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-500">Jadwal KP Berikutnya</dt>
                  <dd className="mt-0.5 font-semibold text-slate-900 tabular-nums">
                    {evaluateKenaikanStatus(
                      currentUser.tmtKenaikanPangkatBerikutnya,
                      currentUser.statusKepegawaian === 'PNS'
                    ).label}
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-500">TMT Berkala Terakhir</dt>
                  <dd className="mt-0.5 font-semibold text-slate-900 tabular-nums">
                    {formatTanggalID(currentUser.tmtKgbTerakhir)}
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-500">Jadwal Berkala (KGB)</dt>
                  <dd className="mt-0.5 font-semibold text-slate-900 tabular-nums">
                    {evaluateKenaikanStatus(
                      currentUser.tmtKgbBerikutnya,
                      currentUser.statusKepegawaian === 'PNS' ||
                        currentUser.statusKepegawaian === 'PPPK'
                    ).label}
                  </dd>
                </div>
              </dl>
            </div>
            <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
              <span className="text-slate-500 font-mono truncate">
                SK: {currentUser.nomorSkPangkatTerakhir || 'Belum diisi'}
              </span>
              <button
                type="button"
                onClick={() => onNavigate('kenaikan-pangkat')}
                className="font-semibold text-teal-700 hover:text-teal-900 inline-flex items-center gap-1 shrink-0"
              >
                <span>Buka Pemantauan</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <div className="lg:col-span-2 bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col justify-between">
            <div>
              <div className="relative h-32 w-full bg-slate-100 overflow-hidden">
                {!archiveImgFailed ? (
                  <img
                    src="/src/assets/images/medical_records_archive_1797423201710.jpg"
                    alt="Arsip dokumen kepegawaian puskesmas"
                    referrerPolicy="no-referrer"
                    onError={() => setArchiveImgFailed(true)}
                    className="w-full h-full object-cover object-center"
                  />
                ) : (
                  <div
                    aria-hidden="true"
                    className="w-full h-full bg-gradient-to-br from-teal-700/15 via-slate-100 to-teal-900/10 flex items-center justify-center"
                  >
                    <FolderOpen className="w-8 h-8 text-teal-700/40" />
                  </div>
                )}
                <div
                  aria-hidden="true"
                  className="absolute inset-x-0 bottom-0 h-12 bg-gradient-to-t from-black/25 to-transparent"
                />
              </div>

              <div className="p-6 pb-2">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-teal-50 text-teal-700 flex items-center justify-center shrink-0">
                    <FolderOpen className="w-4 h-4" />
                  </div>
                  <div>
                    <h2 className="text-base font-semibold text-slate-900">
                      Kelengkapan Berkas Kepegawaian
                    </h2>
                    <p className="text-xs text-slate-500">
                      Ijazah, KTP, Kartu Keluarga, SK, STR, dan SIP
                    </p>
                  </div>
                </div>
                <p className="mt-3.5 text-xs text-slate-600 leading-relaxed">
                  Pastikan seluruh berkas penting Anda sudah diunggah pada menu Data Pegawai agar siap dilihat, dicetak, atau diunduh sewaktu-waktu oleh Anda maupun Tata Usaha Puskesmas Kebonagung.
                </p>
              </div>
            </div>
            <div className="px-6 py-4 mt-4 border-t border-slate-100 flex items-center justify-between">
              <span className="text-xs text-slate-500 tabular-nums">
                <strong className="text-slate-900">{myDocs.length}</strong> dokumen tersimpan
              </span>
              <button
                type="button"
                onClick={() => onNavigate('data-pegawai')}
                className="px-4 py-2 text-xs font-semibold text-white bg-teal-700 rounded-lg hover:bg-teal-800 transition-colors"
              >
                Buka Data Pegawai
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const maxRumpunCount = Math.max(1, ...stats.rumpunCounts.map((r) => r.count));
  const pctPns = stats.total > 0 ? Math.round((stats.pns / stats.total) * 100) : 0;
  const pctPppk = stats.total > 0 ? Math.round((stats.pppk / stats.total) * 100) : 0;
  const pctPppkPw = stats.total > 0 ? Math.round((stats.pppkPw / stats.total) * 100) : 0;
  const pctBlud = stats.total > 0 ? Math.round((stats.blud / stats.total) * 100) : 0;
  const pctKontrak = stats.total > 0 ? Math.round((stats.kontrak / stats.total) * 100) : 0;
  const pctPonkesdes =
    stats.total > 0 ? Math.max(0, 100 - pctPns - pctPppk - pctPppkPw - pctBlud - pctKontrak) : 0;
  const pctAsn = stats.total > 0 ? Math.round((stats.asn / stats.total) * 100) : 0;
  const pctNonAsn = stats.total > 0 ? Math.max(0, 100 - pctAsn) : 0;

  const donutRadius = 42;
  const donutCircumference = 2 * Math.PI * donutRadius;
  const donutSegments = useMemo(() => {
    const raw = [
      { label: 'PNS', count: stats.pns, color: '#0F766E' },
      { label: 'PPPK', count: stats.pppk, color: '#14B8A6' },
      { label: 'PPPK PW', count: stats.pppkPw, color: '#06B6D4' },
      { label: 'BLUD', count: stats.blud, color: '#0284C7' },
      { label: 'Kontrak', count: stats.kontrak, color: '#94A3B8' },
      { label: 'Ponkesdes', count: stats.ponkesdes, color: '#D97706' },
    ].filter((seg) => seg.count > 0);
    let offset = 0;
    return raw.map((seg) => {
      const fraction = stats.total > 0 ? seg.count / stats.total : 0;
      const length = fraction * donutCircumference;
      const currentOffset = offset;
      offset += length;
      return { ...seg, length, offset: currentOffset };
    });
  }, [
    stats.pns,
    stats.pppk,
    stats.pppkPw,
    stats.blud,
    stats.kontrak,
    stats.ponkesdes,
    stats.total,
    donutCircumference,
  ]);

  return (
    <div className="space-y-6">
      {/* Executive Welcome Hero Banner */}
      <section className="relative overflow-hidden rounded-2xl bg-[#072220] text-white p-6 sm:p-8 border border-[#143D3A]">
        {!heroImgFailed ? (
          <img
            src="/src/assets/images/hero_puskesmas_building_1797423201541.jpg"
            alt="Gedung UPTD Puskesmas Kebonagung Pacitan"
            referrerPolicy="no-referrer"
            onError={() => setHeroImgFailed(true)}
            className="hidden sm:block absolute right-0 top-0 h-full w-[56%] object-cover object-center opacity-50"
          />
        ) : (
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-br from-[#0F766E]/35 via-[#072220] to-[#051817]"
          />
        )}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-r from-[#072220] via-[#072220]/90 to-[#072220]/35"
        />

        <div className="relative flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div>
            <div className="text-xs font-medium text-teal-200/90 tabular-nums">
              {todayFormatted} · UPTD Puskesmas Kebonagung, Kab. Pacitan
            </div>
            <h1 className="mt-1.5 text-2xl sm:text-3xl font-bold tracking-tight text-balance">
              Ikhtisar Kepegawaian Puskesmas
            </h1>
            <p className="mt-1.5 text-sm text-teal-50/85 max-w-2xl">
              Pantau kekuatan formasi SDM ASN &amp; Non-ASN, kepatuhan legalitas STR/SIP tenaga kesehatan, jadwal KGB, serta pengarsipan berkas karyawan.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => onNavigate('arsip-pegawai')}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold bg-white text-teal-950 rounded-xl hover:bg-teal-50 transition-colors whitespace-nowrap shadow-sm"
            >
              <Archive className="w-4 h-4 text-teal-700" />
              <span>Arsip Pegawai ({dokumenList.length})</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('pegawai')}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold bg-[#103D39]/90 text-white border border-teal-400/35 rounded-xl hover:bg-[#154E49] transition-colors whitespace-nowrap"
            >
              <Users className="w-4 h-4 text-teal-200" />
              <span>Direktori Pegawai</span>
            </button>
          </div>
        </div>
      </section>

      {/* 4-column KPI strip */}
      <section aria-label="Metrik Utama Kepegawaian" className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5 hover:border-teal-300/80 hover:shadow-sm transition-all duration-150">
          <div className="flex items-center justify-between">
            <div className="text-xs font-medium text-slate-500">Total Pegawai Aktif</div>
            <div className="w-8 h-8 rounded-lg bg-teal-50 text-teal-700 flex items-center justify-center">
              <Users className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="text-3xl font-bold tracking-tight text-slate-900 tabular-nums">
              {stats.total}
            </span>
            <span className="text-xs text-slate-500 tabular-nums">
              {pegawaiList.filter((p) => p.statusAktif === 'Aktif').length} Bertugas
            </span>
          </div>
          <div className="mt-3 pt-3 border-t border-slate-100 text-xs text-slate-500">
            Induk Puskesmas &amp; Pustu/Polindes
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5 hover:border-teal-300/80 hover:shadow-sm transition-all duration-150">
          <div className="flex items-center justify-between">
            <div className="text-xs font-medium text-slate-500">Aparatur Sipil Negara</div>
            <div className="w-8 h-8 rounded-lg bg-sky-50 text-sky-700 flex items-center justify-center">
              <Award className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="text-3xl font-bold tracking-tight text-slate-900 tabular-nums">
              {stats.asn}
            </span>
            <span className="text-xs text-slate-600 tabular-nums">
              {stats.pns} PNS · {stats.pppk} PPPK · {stats.pppkPw} PW
            </span>
          </div>
          <div className="mt-3 pt-3 border-t border-slate-100 space-y-1.5">
            <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
              <div className="h-full bg-teal-700 rounded-full" style={{ width: `${pctAsn}%` }} />
            </div>
            <div className="text-xs text-slate-500 tabular-nums">
              {pctAsn}% dari total formasi SDM
            </div>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5 hover:border-teal-300/80 hover:shadow-sm transition-all duration-150">
          <div className="flex items-center justify-between">
            <div className="text-xs font-medium text-slate-500">Non-ASN</div>
            <div className="w-8 h-8 rounded-lg bg-slate-100 text-slate-700 flex items-center justify-center">
              <BriefcaseMedical className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="text-3xl font-bold tracking-tight text-slate-900 tabular-nums">
              {stats.bludKontrak}
            </span>
            <span className="text-xs text-slate-600 tabular-nums">
              {pctNonAsn}% Formasi
            </span>
          </div>
          <div className="mt-3 pt-3 border-t border-slate-100 space-y-1.5">
            <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
              <div className="h-full bg-sky-600 rounded-full" style={{ width: `${pctNonAsn}%` }} />
            </div>
            <div className="text-xs text-slate-500 tabular-nums">
              {stats.blud} BLUD · {stats.kontrak} Kontrak · {stats.ponkesdes} Ponkesdes
            </div>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5 hover:border-teal-300/80 hover:shadow-sm transition-all duration-150">
          <div className="flex items-center justify-between">
            <div className="text-xs font-medium text-slate-500">Peringatan STR &amp; SIP</div>
            <div
              className={`w-8 h-8 rounded-lg flex items-center justify-center ${
                stats.legalitasAlerts.length > 0
                  ? 'bg-amber-50 text-amber-700'
                  : 'bg-emerald-50 text-emerald-700'
              }`}
            >
              <FileCheck2 className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline justify-between">
            <span
              className={`text-3xl font-bold tracking-tight tabular-nums ${
                stats.legalitasAlerts.length > 0 ? 'text-amber-700' : 'text-emerald-700'
              }`}
            >
              {stats.legalitasAlerts.length}
            </span>
            <span className="text-xs text-slate-600">
              {stats.legalitasAlerts.length > 0 ? 'Perlu Tindak Lanjut' : 'Semua Berlaku'}
            </span>
          </div>
          <div className="mt-3 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={() => onNavigate('str-sip')}
              className="text-xs font-medium text-teal-700 hover:text-teal-900 inline-flex items-center gap-1 focus-visible:outline-none focus-visible:underline"
            >
              <span>Periksa status perizinan</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </section>

      {/* Main 2-column grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 space-y-6">
          <div className="bg-white border border-slate-200 rounded-xl">
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between gap-4">
              <div>
                <h2 className="text-base font-semibold text-slate-900">
                  Pemantauan Legalitas STR &amp; SIP
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Tenaga kesehatan dengan izin praktik kedaluwarsa atau berakhir dalam 90 hari
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('str-sip')}
                className="text-xs font-medium text-teal-700 hover:text-teal-900 whitespace-nowrap shrink-0"
              >
                Lihat semua
              </button>
            </div>

            {stats.legalitasAlerts.length === 0 ? (
              <div className="px-5 py-8 text-center">
                <CheckCircle2 className="w-8 h-8 text-emerald-600 mx-auto" />
                <p className="mt-2 text-sm font-medium text-slate-900">
                  Seluruh STR dan SIP dalam kondisi berlaku
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  Tidak ada izin praktik tenaga kesehatan yang kedaluwarsa dalam 90 hari ke depan.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {stats.legalitasAlerts.map(({ pegawai, overall, str, sip }) => (
                  <div
                    key={pegawai.id}
                    className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50/80 transition-colors"
                  >
                    <div className="min-w-0">
                      <button
                        type="button"
                        onClick={() => onSelectPegawai(pegawai)}
                        className="text-sm font-semibold text-slate-900 hover:text-teal-700 text-left truncate block max-w-full"
                      >
                        {pegawai.nama}
                      </button>
                      <div className="mt-0.5 text-xs text-slate-500 flex flex-wrap items-center gap-x-2 gap-y-0.5">
                        <span>{pegawai.rumpunProfesi}</span>
                        <span aria-hidden="true">·</span>
                        <span>{pegawai.unitKerja}</span>
                      </div>
                    </div>

                    <div className="flex items-center gap-4 shrink-0">
                      <div className="text-right text-xs tabular-nums space-y-0.5">
                        <div className="text-slate-600">
                          STR: <span className={str.status === 'kedaluwarsa' ? 'text-red-700 font-semibold' : str.status === 'segera_berakhir' ? 'text-amber-700 font-semibold' : 'text-slate-700'}>{str.label}</span>
                        </div>
                        <div className="text-slate-600">
                          SIP: <span className={sip.status === 'kedaluwarsa' ? 'text-red-700 font-semibold' : sip.status === 'segera_berakhir' ? 'text-amber-700 font-semibold' : 'text-slate-700'}>{sip.label}</span>
                        </div>
                      </div>
                      <span
                        className={`inline-flex items-center gap-1 text-xs font-medium whitespace-nowrap ${
                          overall === 'kedaluwarsa' ? 'text-red-700' : 'text-amber-700'
                        }`}
                      >
                        {overall === 'kedaluwarsa' ? (
                          <ShieldAlert className="w-4 h-4 shrink-0" />
                        ) : (
                          <AlertTriangle className="w-4 h-4 shrink-0" />
                        )}
                        <span>{overall === 'kedaluwarsa' ? 'Kedaluwarsa' : 'Segera Habis'}</span>
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="bg-white border border-slate-200 rounded-xl">
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between gap-4">
              <div>
                <h2 className="text-base font-semibold text-slate-900">
                  Jadwal Kenaikan Pangkat, KGB &amp; Cuti / Ijin
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Agenda kepegawaian dalam rentang waktu terdekat
                </p>
              </div>
              <div className="flex items-center gap-3 shrink-0">
                <button
                  type="button"
                  onClick={() => onNavigate('kenaikan-pangkat')}
                  className="text-xs font-medium text-teal-700 hover:text-teal-900 whitespace-nowrap"
                >
                  Pantau pangkat
                </button>
                <span className="text-slate-300" aria-hidden="true">·</span>
                <button
                  type="button"
                  onClick={() => onNavigate('cuti')}
                  className="text-xs font-medium text-teal-700 hover:text-teal-900 whitespace-nowrap"
                >
                  Cuti &amp; ijin
                </button>
              </div>
            </div>

            <div className="divide-y divide-slate-100">
              {stats.kpTerdekat.map(({ pegawai, daysLeft }) => (
                <div
                  key={`kp-${pegawai.id}`}
                  className="px-5 py-3.5 flex items-center justify-between gap-4"
                >
                  <div className="min-w-0">
                    <button
                      type="button"
                      onClick={() => onSelectPegawai(pegawai)}
                      className="text-sm font-medium text-slate-900 hover:text-teal-700 truncate block text-left"
                    >
                      {pegawai.nama}
                    </button>
                    <div className="text-xs text-slate-500 mt-0.5">
                      Kenaikan Pangkat · {pegawai.pangkatGolongan} · {pegawai.unitKerja}
                    </div>
                  </div>
                  <div className="text-right shrink-0 tabular-nums">
                    <div className="text-xs font-semibold text-slate-900">
                      {formatTanggalID(pegawai.tmtKenaikanPangkatBerikutnya)}
                    </div>
                    <div
                      className={`text-xs font-medium ${
                        daysLeft !== null && daysLeft <= 0
                          ? 'text-red-700'
                          : daysLeft !== null && daysLeft <= 90
                            ? 'text-amber-700'
                            : 'text-slate-500'
                      }`}
                    >
                      {daysLeft !== null && daysLeft > 0
                        ? `${daysLeft} hari lagi`
                        : 'Sudah jatuh tempo'}
                    </div>
                  </div>
                </div>
              ))}

              {stats.pendingCuti.map((cuti) => {
                const peg = pegawaiList.find((p) => p.id === cuti.pegawaiId);
                if (!peg) return null;
                return (
                  <div
                    key={cuti.id}
                    className="px-5 py-3.5 flex items-center justify-between gap-4"
                  >
                    <div className="min-w-0">
                      <div className="text-sm font-medium text-slate-900 truncate">
                        {peg.nama}
                      </div>
                      <div className="text-xs text-slate-500 mt-0.5 flex items-center gap-2">
                        <span>{cuti.jenisCuti}</span>
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums">
                          {formatTanggalID(cuti.tanggalMulai)} – {formatTanggalID(cuti.tanggalSelesai)} ({cuti.jumlahHari} hari)
                        </span>
                      </div>
                    </div>
                    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-700 whitespace-nowrap shrink-0">
                      <CalendarClock className="w-3.5 h-3.5" />
                      Menunggu Persetujuan
                    </span>
                  </div>
                );
              })}

              {stats.kgbTerdekat.map(({ pegawai, daysLeft }) => (
                <div
                  key={`kgb-${pegawai.id}`}
                  className="px-5 py-3.5 flex items-center justify-between gap-4"
                >
                  <div className="min-w-0">
                    <button
                      type="button"
                      onClick={() => onSelectPegawai(pegawai)}
                      className="text-sm font-medium text-slate-900 hover:text-teal-700 truncate block text-left"
                    >
                      {pegawai.nama}
                    </button>
                    <div className="text-xs text-slate-500 mt-0.5">
                      Jadwal KGB · {pegawai.pangkatGolongan} · {pegawai.unitKerja}
                    </div>
                  </div>
                  <div className="text-right shrink-0 tabular-nums">
                    <div className="text-xs font-semibold text-slate-900">
                      {formatTanggalID(pegawai.tmtKgbBerikutnya)}
                    </div>
                    <div
                      className={`text-xs font-medium ${
                        daysLeft !== null && daysLeft <= 0
                          ? 'text-red-700'
                          : daysLeft !== null && daysLeft <= 90
                            ? 'text-amber-700'
                            : 'text-slate-500'
                      }`}
                    >
                      {daysLeft !== null && daysLeft > 0
                        ? `${daysLeft} hari lagi`
                        : 'Sudah jatuh tempo'}
                    </div>
                  </div>
                </div>
              ))}

              {stats.kpTerdekat.length === 0 &&
                stats.pendingCuti.length === 0 &&
                stats.kgbTerdekat.length === 0 && (
                  <div className="px-5 py-6 text-center text-xs text-slate-500">
                    Tidak ada agenda kenaikan pangkat, pengajuan cuti/ijin tertunda, atau jadwal KGB dalam waktu dekat.
                  </div>
                )}
            </div>
          </div>
        </div>

        {/* Right column (5 cols): Komposisi Status & Distribusi Profesi */}
        <div className="lg:col-span-5 space-y-6">
          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-5">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Proporsi Status Kepegawaian
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Perbandingan formasi ASN dan Non-ASN aktif
              </p>
            </div>

            <div className="flex flex-col sm:flex-row items-center gap-5">
              {/* SVG Multi-segment Donut Chart */}
              <div className="relative w-32 h-32 shrink-0">
                <svg
                  viewBox="0 0 120 120"
                  className="w-full h-full -rotate-90"
                  role="img"
                  aria-label={`Komposisi status pegawai dari total ${stats.total} pegawai`}
                >
                  <circle
                    cx="60"
                    cy="60"
                    r={donutRadius}
                    fill="none"
                    stroke="#F1F5F9"
                    strokeWidth="14"
                  />
                  {donutSegments.map((seg) => (
                    <circle
                      key={seg.label}
                      cx="60"
                      cy="60"
                      r={donutRadius}
                      fill="none"
                      stroke={seg.color}
                      strokeWidth="14"
                      strokeDasharray={`${seg.length} ${donutCircumference - seg.length}`}
                      strokeDashoffset={-seg.offset}
                    />
                  ))}
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none">
                  <span className="text-2xl font-bold text-slate-900 tabular-nums leading-none">
                    {stats.total}
                  </span>
                  <span className="mt-1 text-[11px] font-medium text-slate-500">Pegawai</span>
                </div>
              </div>

              <div className="flex-1 w-full space-y-2.5 text-xs tabular-nums">
                <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                  <span className="flex items-center gap-2 text-slate-700">
                    <span className="w-2.5 h-2.5 rounded-sm bg-teal-700 shrink-0" />
                    <span>PNS</span>
                  </span>
                  <span className="font-mono font-semibold text-slate-900">
                    {stats.pns}{' '}
                    <span className="text-slate-400 font-normal">({pctPns}%)</span>
                  </span>
                </div>
                <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                  <span className="flex items-center gap-2 text-slate-700">
                    <span className="w-2.5 h-2.5 rounded-sm bg-teal-500 shrink-0" />
                    <span>PPPK</span>
                  </span>
                  <span className="font-mono font-semibold text-slate-900">
                    {stats.pppk}{' '}
                    <span className="text-slate-400 font-normal">({pctPppk}%)</span>
                  </span>
                </div>
                <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                  <span className="flex items-center gap-2 text-slate-700">
                    <span className="w-2.5 h-2.5 rounded-sm bg-cyan-500 shrink-0" />
                    <span>PPPK PW</span>
                  </span>
                  <span className="font-mono font-semibold text-slate-900">
                    {stats.pppkPw}{' '}
                    <span className="text-slate-400 font-normal">({pctPppkPw}%)</span>
                  </span>
                </div>
                <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                  <span className="flex items-center gap-2 text-slate-700">
                    <span className="w-2.5 h-2.5 rounded-sm bg-sky-600 shrink-0" />
                    <span>BLUD</span>
                  </span>
                  <span className="font-mono font-semibold text-slate-900">
                    {stats.blud}{' '}
                    <span className="text-slate-400 font-normal">({pctBlud}%)</span>
                  </span>
                </div>
                <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                  <span className="flex items-center gap-2 text-slate-700">
                    <span className="w-2.5 h-2.5 rounded-sm bg-slate-400 shrink-0" />
                    <span>Kontrak Daerah</span>
                  </span>
                  <span className="font-mono font-semibold text-slate-900">
                    {stats.kontrak}{' '}
                    <span className="text-slate-400 font-normal">({pctKontrak}%)</span>
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-2 text-slate-700">
                    <span className="w-2.5 h-2.5 rounded-sm bg-amber-600 shrink-0" />
                    <span>Ponkesdes</span>
                  </span>
                  <span className="font-mono font-semibold text-slate-900">
                    {stats.ponkesdes}{' '}
                    <span className="text-slate-400 font-normal">({pctPonkesdes}%)</span>
                  </span>
                </div>
              </div>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl">
            <div className="px-5 py-4 border-b border-slate-100">
              <h2 className="text-base font-semibold text-slate-900">
                Distribusi Rumpun Profesi
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Peta kekuatan tenaga medis, paramedis, dan penunjang
              </p>
            </div>

            <div className="p-5 space-y-3.5">
              {stats.rumpunCounts.map(({ rumpun, count }) => {
                const pct = Math.round((count / maxRumpunCount) * 100);
                return (
                  <div key={rumpun} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-slate-700">{rumpun}</span>
                      <span className="font-mono tabular-nums text-slate-900 font-semibold">
                        {count} org
                      </span>
                    </div>
                    <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-teal-700 rounded-full transition-all duration-300"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}

              <div className="pt-3.5 mt-3.5 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                <span>Rasio Tenaga Klinis vs Non-Klinis</span>
                <span className="font-mono tabular-nums font-medium text-slate-800">
                  {pegawaiList.filter((p) => p.wajibStrSip).length} :{' '}
                  {pegawaiList.filter((p) => !p.wajibStrSip).length}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

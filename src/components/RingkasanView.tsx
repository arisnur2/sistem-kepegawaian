import React, { useMemo } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  FolderOpen,
  ShieldAlert,
} from 'lucide-react';
import { DokumenPegawai, NavTab, Pegawai, PengajuanCuti } from '../types/kepegawaian';
import {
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

  const stats = useMemo(() => {
    const total = pegawaiList.length;
    const pns = pegawaiList.filter((p) => p.statusKepegawaian === 'PNS').length;
    const pppk = pegawaiList.filter((p) => p.statusKepegawaian === 'PPPK').length;
    const bludKontrak = pegawaiList.filter(
      (p) => p.statusKepegawaian === 'BLUD' || p.statusKepegawaian === 'Kontrak Daerah'
    ).length;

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
      .filter((item) => item.daysLeft !== null && item.daysLeft >= -30 && item.daysLeft <= 120)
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
      asn: pns + pppk,
      bludKontrak,
      legalitasAlerts,
      kgbTerdekat,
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
        <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 pb-2 border-b border-slate-200">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
              Selamat Datang, {currentUser.nama}
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              {currentUser.jabatan} · {currentUser.unitKerja} · NIP/NRPTT: {currentUser.nip}
            </p>
          </div>
          <div className="text-xs text-slate-500 font-mono">
            User ID: {currentUser.userId}
          </div>
        </div>

        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <div className="text-xs font-medium text-slate-500">Arsip Dokumen Pribadi</div>
            <div className="mt-2 text-3xl font-bold text-slate-900 tabular-nums">
              {myDocs.length}
            </div>
            <div className="mt-3 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => onNavigate('data-pegawai')}
                className="text-xs font-medium text-teal-700 hover:text-teal-900 inline-flex items-center gap-1"
              >
                <span>Buka Data Pegawai &amp; Berkas</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <div className="text-xs font-medium text-slate-500">Sisa Cuti Tahunan</div>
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

          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <div className="text-xs font-medium text-slate-500">Status STR</div>
            <div className="mt-2 text-sm font-semibold text-slate-900 tabular-nums">
              {str.label}
            </div>
            <div className="mt-3 pt-3 border-t border-slate-100 text-xs font-mono text-slate-500 truncate">
              {currentUser.strNomor || 'Non-Klinis / Belum diisi'}
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <div className="text-xs font-medium text-slate-500">Status SIP</div>
            <div className="mt-2 text-sm font-semibold text-slate-900 tabular-nums">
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
                Kelola
              </button>
            </div>
            {myCuti.length === 0 ? (
              <div className="px-5 py-8 text-center text-xs text-slate-500">
                Belum ada riwayat pengajuan cuti atau ijin.
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {myCuti.slice(0, 5).map((item) => (
                  <div key={item.id} className="px-5 py-3.5 flex items-center justify-between gap-4">
                    <div>
                      <div className="text-xs font-semibold text-slate-900">
                        {item.jenisCuti} ({item.kategori})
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
              <div className="flex items-center gap-2.5">
                <FolderOpen className="w-5 h-5 text-teal-700" />
                <h2 className="text-base font-semibold text-slate-900">
                  Berkas Kepegawaian Anda
                </h2>
              </div>
              <p className="mt-2 text-xs text-slate-600 leading-relaxed">
                Pastikan dokumen Ijazah, KTP, Kartu Keluarga (KK), SK Pengangkatan, STR, dan SIP Anda sudah diunggah pada menu Data Pegawai agar mudah diakses, dicetak, atau diunduh sewaktu-waktu.
              </p>
            </div>
            <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between">
              <span className="text-xs text-slate-500 tabular-nums">
                {myDocs.length} dokumen tersimpan
              </span>
              <button
                type="button"
                onClick={() => onNavigate('data-pegawai')}
                className="px-4 py-2 text-xs font-semibold text-white bg-teal-700 rounded-lg hover:bg-teal-800"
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

  return (
    <div className="space-y-6">
      {/* Intro summary header */}
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 pb-2 border-b border-slate-200">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Ikhtisar Kepegawaian
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Rekapitulasi sumber daya manusia, legalitas praktik klinis, dan jadwal administrasi UPTD Puskesmas Kebonagung.
          </p>
        </div>
        <div className="text-xs text-slate-500 tabular-nums whitespace-nowrap">
          Data aktif · {stats.total} Personel Terdaftar
        </div>
      </div>

      {/* 4-column flat KPI strip */}
      <section aria-label="Metrik Utama Kepegawaian" className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="text-xs font-medium text-slate-500">Total Pegawai Aktif</div>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="text-3xl font-bold tracking-tight text-slate-900 tabular-nums">
              {stats.total}
            </span>
            <span className="text-xs text-slate-500 tabular-nums">
              {pegawaiList.filter((p) => p.statusAktif === 'Aktif').length} Bertugas
            </span>
          </div>
          <div className="mt-3 pt-3 border-t border-slate-100 text-xs text-slate-500">
            Meliputi induk Puskesmas &amp; Pustu/Polindes
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="text-xs font-medium text-slate-500">Aparatur Sipil Negara</div>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="text-3xl font-bold tracking-tight text-slate-900 tabular-nums">
              {stats.asn}
            </span>
            <span className="text-xs text-slate-600 tabular-nums">
              {stats.pns} PNS · {stats.pppk} PPPK
            </span>
          </div>
          <div className="mt-3 pt-3 border-t border-slate-100 text-xs text-slate-500 tabular-nums">
            {stats.total > 0 ? Math.round((stats.asn / stats.total) * 100) : 0}% dari total formasi SDM
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="text-xs font-medium text-slate-500">Non-ASN (BLUD &amp; Kontrak)</div>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="text-3xl font-bold tracking-tight text-slate-900 tabular-nums">
              {stats.bludKontrak}
            </span>
            <span className="text-xs text-slate-600">Tenaga Penunjang &amp; Klinis</span>
          </div>
          <div className="mt-3 pt-3 border-t border-slate-100 text-xs text-slate-500">
            {pegawaiList.filter((p) => p.statusKepegawaian === 'BLUD').length} BLUD ·{' '}
            {pegawaiList.filter((p) => p.statusKepegawaian === 'Kontrak Daerah').length} Kontrak
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="text-xs font-medium text-slate-500">Peringatan STR &amp; SIP</div>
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
                  Jadwal Kenaikan Gaji Berkala (KGB) &amp; Cuti / Ijin
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Agenda kepegawaian dalam rentang waktu terdekat
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('cuti')}
                className="text-xs font-medium text-teal-700 hover:text-teal-900 whitespace-nowrap shrink-0"
              >
                Kelola cuti &amp; ijin
              </button>
            </div>

            <div className="divide-y divide-slate-100">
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
                    <div className="text-xs text-slate-500">
                      {daysLeft !== null && daysLeft >= 0
                        ? `${daysLeft} hari lagi`
                        : 'Sudah jatuh tempo'}
                    </div>
                  </div>
                </div>
              ))}

              {stats.pendingCuti.length === 0 && stats.kgbTerdekat.length === 0 && (
                <div className="px-5 py-6 text-center text-xs text-slate-500">
                  Tidak ada pengajuan cuti/ijin tertunda atau jadwal KGB dalam 120 hari ke depan.
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl">
          <div className="px-5 py-4 border-b border-slate-100">
            <h2 className="text-base font-semibold text-slate-900">
              Distribusi Rumpun Profesi
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Peta kekuatan tenaga medis, paramedis, dan penunjang Puskesmas
            </p>
          </div>

          <div className="p-5 space-y-4">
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

            <div className="pt-4 mt-4 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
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
  );
};

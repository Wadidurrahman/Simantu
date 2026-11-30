import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Head, router } from '@inertiajs/react';
import { Award, ChevronLeft, ChevronRight, RotateCcw, Search, Users, X } from 'lucide-react';
import AuthenticatedLayout from '@/Components/Layout/AuthenticatedLayout';
import CustomSelect from '@/Components/CustomSelect';

const DAFTAR_BULAN = [
    { value: 'all', label: 'Semua Bulan' },
    { value: '1', label: '01 - Januari' },
    { value: '2', label: '02 - Februari' },
    { value: '3', label: '03 - Maret' },
    { value: '4', label: '04 - April' },
    { value: '5', label: '05 - Mei' },
    { value: '6', label: '06 - Juni' },
    { value: '7', label: '07 - Juli' },
    { value: '8', label: '08 - Agustus' },
    { value: '9', label: '09 - September' },
    { value: '10', label: '10 - Oktober' },
    { value: '11', label: '11 - November' },
    { value: '12', label: '12 - Desember' },
];

const OPSI_KATEGORI = [
    { value: 'all', label: 'Semua Kategori' },
    { value: 'ketua_tim', label: 'Ketua Tim (Oleh Pimpinan)' },
    { value: 'anggota', label: 'Anggota Tim (Oleh Ketua Tim)' },
];

const NAMA_BULAN = {
    1: 'Januari', 2: 'Februari', 3: 'Maret', 4: 'April', 5: 'Mei', 6: 'Juni',
    7: 'Juli', 8: 'Agustus', 9: 'September', 10: 'Oktober', 11: 'November', 12: 'Desember',
};

const BADGE_PREDIKAT = {
    'Sangat Baik': 'bg-emerald-50 text-emerald-700 border-emerald-200',
    Baik: 'bg-blue-50 text-blue-700 border-blue-200',
    Cukup: 'bg-amber-50 text-amber-700 border-amber-200',
    Kurang: 'bg-rose-50 text-rose-700 border-rose-200',
};

const TINGGI_HEADER = 38;
const TINGGI_BARIS = 44;

const buatHalaman = (aktif, total) => {
    if (total <= 5) return Array.from({ length: total }, (_, i) => i + 1);
    if (aktif <= 3) return [1, 2, 3, 4, '...', total];
    if (aktif >= total - 2) return [1, '...', total - 3, total - 2, total - 1, total];
    return [1, '...', aktif - 1, aktif, aktif + 1, '...', total];
};

export default function RekapPenilaian({
    tahun,
    bulan = 'all',
    evaluatorId = 'all',
    kategori = 'all',
    isPimpinanAtauAdmin = false,
    daftarKetua = [],
    hasil = [],
}) {
    const daftarHasil = Array.isArray(hasil) ? hasil : [];
    const [cari, setCari] = useState('');
    const [halaman, setHalaman] = useState(1);
    const [perHalaman, setPerHalaman] = useState(10);
    const [lompatNomor, setLompatNomor] = useState('');
    const areaTabelRef = useRef(null);

    useLayoutEffect(() => {
        const el = areaTabelRef.current;
        if (!el) return;

        const hitungBaris = () => {
            const muat = Math.floor((el.clientHeight - TINGGI_HEADER) / TINGGI_BARIS);
            setPerHalaman(Math.max(1, muat));
        };

        hitungBaris();
        const observer = new ResizeObserver(hitungBaris);
        observer.observe(el);
        return () => observer.disconnect();
    }, []);

    const opsiKetua = [
        { value: 'all', label: 'Semua Ketua Tim' },
        ...daftarKetua.map((k) => ({
            value: String(k.id),
            label: `${k.nama_tim} (${k.name})`,
        })),
    ];

    const ubahFilter = (paramBaru) => {
        setHalaman(1);
        router.get(
            route('penilaian.rekap'),
            { bulan, evaluator_id: evaluatorId, kategori, ...paramBaru },
            { preserveState: true, preserveScroll: true }
        );
    };

    const tersaring = useMemo(() => {
        const kataKunci = cari.trim().toLowerCase();
        if (!kataKunci) return daftarHasil;
        return daftarHasil.filter((row) =>
            [row.nama_anggota, row.nip_anggota, row.nama_ketua, row.nama_tim, row.predikat]
                .filter(Boolean)
                .some((val) => String(val).toLowerCase().includes(kataKunci))
        );
    }, [daftarHasil, cari]);

    const rataKeseluruhan = useMemo(() => {
        if (tersaring.length === 0) return 0;
        const total = tersaring.reduce((acc, r) => acc + (Number(r.rata_rata) || 0), 0);
        return (total / tersaring.length).toFixed(2);
    }, [tersaring]);

    const total = tersaring.length;
    const totalHalaman = Math.max(1, Math.ceil(total / perHalaman));
    const halamanAktif = Math.min(halaman, totalHalaman);
    const indeksAwal = (halamanAktif - 1) * perHalaman;
    const barisTampil = tersaring.slice(indeksAwal, indeksAwal + perHalaman);
    const barisKosong = total > 0 ? Math.max(0, perHalaman - barisTampil.length) : 0;

    const keNomorBaris = (e) => {
        e.preventDefault();
        const nomor = parseInt(lompatNomor, 10);
        if (!nomor || nomor < 1 || nomor > total) return;
        setHalaman(Math.ceil(nomor / perHalaman));
        setLompatNomor('');
    };

    const thHeader = 'border-y border-r border-slate-300 bg-slate-100 last:border-r-0';
    const tombolHal =
        'inline-flex h-7 min-w-7 items-center justify-center rounded-md px-2 text-xs font-medium tabular-nums transition-colors';

    return (
        <AuthenticatedLayout>
            <Head title="Rekap Penilaian Kinerja" />

            <div className="flex h-full min-h-0 w-full flex-col gap-3 overflow-hidden">
                <div className="flex shrink-0 flex-wrap items-center justify-between gap-2">
                    <div>
                        <div className="flex items-center gap-2">
                            <h1 className="text-lg font-semibold leading-none tracking-tight text-slate-900">
                                Rekapitulasi Penilaian Kinerja Pegawai
                            </h1>
                            <span className="rounded bg-blue-50 px-2 py-0.5 font-mono text-[11px] font-bold text-blue-700">
                                TA {tahun}
                            </span>
                        </div>
                        <p className="mt-1 text-xs text-slate-500">
                            Memantau hasil evaluasi kinerja Ketua Tim (oleh Pimpinan) maupun Anggota Tim (oleh Ketua Tim)
                        </p>
                    </div>

                    <div className="flex items-center gap-3">
                        <div className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs shadow-xs">
                            <Users className="h-3.5 w-3.5 text-blue-600" />
                            <span className="text-slate-500">Total Dinilai:</span>
                            <span className="font-bold text-slate-900 tabular-nums">{total}</span>
                        </div>
                        <div className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs shadow-xs">
                            <Award className="h-3.5 w-3.5 text-emerald-600" />
                            <span className="text-slate-500">Rata-Rata Kantor:</span>
                            <span className="font-bold text-emerald-700 tabular-nums">{rataKeseluruhan}</span>
                        </div>
                    </div>
                </div>

                <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-lg border border-slate-200 bg-white shadow-xs">
                    <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 px-3.5 py-2.5">
                        <div className="flex flex-wrap items-center gap-2">
                            <div className="w-40">
                                <CustomSelect
                                    value={String(bulan)}
                                    onChange={(val) => ubahFilter({ bulan: val })}
                                    options={DAFTAR_BULAN}
                                    placeholder="Pilih Bulan"
                                />
                            </div>
                            {isPimpinanAtauAdmin && (
                                <div className="w-56">
                                    <CustomSelect
                                        value={String(kategori)}
                                        onChange={(val) => ubahFilter({ kategori: val })}
                                        options={OPSI_KATEGORI}
                                        placeholder="Semua Kategori"
                                    />
                                </div>
                            )}
                            {isPimpinanAtauAdmin && kategori !== 'ketua_tim' && (
                                <div className="w-60">
                                    <CustomSelect
                                        value={String(evaluatorId)}
                                        onChange={(val) => ubahFilter({ evaluator_id: val })}
                                        options={opsiKetua}
                                        placeholder="Semua Ketua Tim"
                                    />
                                </div>
                            )}
                            <div className="relative w-56 sm:w-64">
                                <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                                <input
                                    type="text"
                                    value={cari}
                                    onChange={(e) => {
                                        setCari(e.target.value);
                                        setHalaman(1);
                                    }}
                                    placeholder="Cari pegawai, tim, atau predikat..."
                                    className="h-9 w-full rounded-md border border-slate-300 bg-white pl-8 pr-7 text-xs text-slate-800 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-1 focus:ring-blue-600"
                                />
                                {cari && (
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setCari('');
                                            setHalaman(1);
                                        }}
                                        className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-0.5 text-slate-400 hover:text-slate-700"
                                    >
                                        <X className="h-3.5 w-3.5" />
                                    </button>
                                )}
                            </div>
                        </div>

                        {(cari || bulan !== 'all' || evaluatorId !== 'all' || kategori !== 'all') && (
                            <button
                                type="button"
                                onClick={() => {
                                    setCari('');
                                    ubahFilter({ bulan: 'all', evaluator_id: 'all', kategori: 'all' });
                                }}
                                className="inline-flex h-9 items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 text-xs font-medium text-slate-700 hover:bg-slate-50"
                            >
                                <RotateCcw className="h-3.5 w-3.5" />
                                <span>Reset</span>
                            </button>
                        )}
                    </div>

                    <div ref={areaTabelRef} className="min-h-0 flex-1 overflow-x-auto overflow-y-hidden">
                        <table className="w-full min-w-[960px] border-collapse text-left text-xs text-slate-700">
                            <thead>
                                <tr className="text-[11px] font-semibold uppercase tracking-wider text-slate-700" style={{ height: TINGGI_HEADER }}>
                                    <th className={`${thHeader} w-12 px-3 text-center`}>No</th>
                                    <th className={`${thHeader} w-28 px-3`}>Periode</th>
                                    <th className={`${thHeader} px-3`}>Nama Pegawai Dinilai</th>
                                    <th className={`${thHeader} w-52 px-3`}>Tim & Penilai</th>
                                    <th className={`${thHeader} w-20 px-2 text-center`}>Disiplin</th>
                                    <th className={`${thHeader} w-20 px-2 text-center`}>Kinerja</th>
                                    <th className={`${thHeader} w-24 px-2 text-center`}>Kerja Sama</th>
                                    <th className={`${thHeader} w-36 px-3 text-center`}>Rata-Rata & Predikat</th>
                                    <th className={`${thHeader} w-48 px-3`}>Catatan</th>
                                </tr>
                            </thead>
                            <tbody>
                                {total > 0 ? (
                                    <>
                                        {barisTampil.map((row, idx) => {
                                            const dinilaiOlehPimpinan = ['pimpinan', 'ketua', 'kepala_bps'].includes(
                                                String(row.role_penilai || '').toLowerCase()
                                            );

                                            return (
                                                <tr
                                                    key={row.id}
                                                    style={{ height: TINGGI_BARIS }}
                                                    className="transition-colors odd:bg-white even:bg-slate-100/80 hover:bg-blue-50/60"
                                                >
                                                    <td className="px-3 text-center font-mono text-[11px] text-slate-500 tabular-nums">
                                                        {indeksAwal + idx + 1}
                                                    </td>
                                                    <td className="px-3 whitespace-nowrap font-medium text-slate-700">
                                                        {NAMA_BULAN[row.periode_bulan] || row.periode_bulan}
                                                    </td>
                                                    <td className="px-3">
                                                        <div className="flex items-center gap-1.5">
                                                            <span className="truncate font-semibold text-slate-900">{row.nama_anggota}</span>
                                                            {dinilaiOlehPimpinan && (
                                                                <span className="shrink-0 rounded border border-indigo-200 bg-indigo-50 px-1.5 py-0.2 text-[9px] font-bold uppercase text-indigo-700">
                                                                    Ketua Tim
                                                                </span>
                                                            )}
                                                        </div>
                                                        <div className="font-mono text-[10px] leading-tight text-slate-400">{row.nip_anggota || '-'}</div>
                                                    </td>
                                                    <td className="px-3">
                                                        <div className="truncate font-medium text-slate-800">{row.nama_tim || '-'}</div>
                                                        <div className="truncate text-[10px] leading-tight text-slate-500">
                                                            Penilai: {row.nama_ketua} {dinilaiOlehPimpinan ? '(Pimpinan)' : ''}
                                                        </div>
                                                    </td>
                                                    <td className="px-2 text-center tabular-nums">{row.nilai_kedisiplinan}</td>
                                                    <td className="px-2 text-center tabular-nums">{row.nilai_kinerja}</td>
                                                    <td className="px-2 text-center tabular-nums">{row.nilai_kerjasama}</td>
                                                    <td className="px-3 text-center">
                                                        <div className="inline-flex items-center gap-1.5">
                                                            <span className="font-bold text-slate-900 tabular-nums">{row.rata_rata}</span>
                                                            <span
                                                                className={`rounded border px-1.5 py-0.5 text-[10px] font-semibold ${
                                                                    BADGE_PREDIKAT[row.predikat] || BADGE_PREDIKAT.Cukup
                                                                }`}
                                                            >
                                                                {row.predikat}
                                                            </span>
                                                        </div>
                                                    </td>
                                                    <td className="truncate px-3 text-slate-600" title={row.catatan || ''}>
                                                        {row.catatan || '-'}
                                                    </td>
                                                </tr>
                                            );
                                        })}
                                        {Array.from({ length: barisKosong }).map((_, idx) => (
                                            <tr
                                                key={`kosong-${idx}`}
                                                style={{ height: TINGGI_BARIS }}
                                                className={(barisTampil.length + idx) % 2 === 0 ? 'bg-white' : 'bg-slate-100/80'}
                                            >
                                                <td colSpan={9} />
                                            </tr>
                                        ))}
                                    </>
                                ) : (
                                    <tr style={{ height: TINGGI_BARIS * Math.max(3, perHalaman) }}>
                                        <td colSpan={9} className="bg-white px-4 text-center text-xs text-slate-400">
                                            Belum ada data penilaian kinerja untuk filter yang dipilih.
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>

                    <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-t border-slate-200 bg-white px-4 py-2">
                        <p className="text-xs font-medium text-slate-500 tabular-nums">
                            Menampilkan {total === 0 ? 0 : indeksAwal + 1} sampai {indeksAwal + barisTampil.length} dari {total} data
                        </p>

                        <div className="flex flex-wrap items-center gap-3">
                            <nav className="flex items-center gap-1" aria-label="Navigasi halaman">
                                <button
                                    type="button"
                                    onClick={() => setHalaman(Math.max(1, halamanAktif - 1))}
                                    disabled={halamanAktif === 1}
                                    className={`${tombolHal} text-slate-600 hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40`}
                                >
                                    <ChevronLeft className="h-3.5 w-3.5" />
                                </button>
                                {buatHalaman(halamanAktif, totalHalaman).map((p, i) =>
                                    p === '...' ? (
                                        <span key={`jeda-${i}`} className="select-none px-1 text-xs text-slate-400">
                                            …
                                        </span>
                                    ) : (
                                        <button
                                            key={p}
                                            type="button"
                                            onClick={() => setHalaman(p)}
                                            className={`${tombolHal} ${
                                                p === halamanAktif ? 'bg-blue-600 text-white' : 'text-slate-600 hover:bg-slate-100'
                                            }`}
                                        >
                                            {p}
                                        </button>
                                    )
                                )}
                                <button
                                    type="button"
                                    onClick={() => setHalaman(Math.min(totalHalaman, halamanAktif + 1))}
                                    disabled={halamanAktif === totalHalaman}
                                    className={`${tombolHal} text-slate-600 hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40`}
                                >
                                    <ChevronRight className="h-3.5 w-3.5" />
                                </button>
                            </nav>

                            <form onSubmit={keNomorBaris} className="flex items-center gap-1.5">
                                <span className="text-xs text-slate-500">Ke No</span>
                                <input
                                    type="number"
                                    min={1}
                                    max={total || 1}
                                    value={lompatNomor}
                                    onChange={(e) => setLompatNomor(e.target.value)}
                                    className="h-7 w-14 rounded-md border border-slate-300 px-2 text-center text-xs tabular-nums focus:border-blue-600 focus:outline-none"
                                />
                            </form>
                        </div>
                    </div>
                </div>
            </div>
        </AuthenticatedLayout>
    );
}

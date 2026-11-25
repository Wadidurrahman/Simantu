import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Head, router } from '@inertiajs/react';
import { ChevronLeft, ChevronRight, RotateCcw, Search, Users, Briefcase, Layers, Wallet, X } from 'lucide-react';
import AuthenticatedLayout from '@/Components/Layout/AuthenticatedLayout';
import CustomSelect from '@/Components/CustomSelect';

const DAFTAR_BULAN = [
    { value: 'all', label: 'Semua Bulan' },
    { value: '01', label: '01 - Januari' },
    { value: '02', label: '02 - Februari' },
    { value: '03', label: '03 - Maret' },
    { value: '04', label: '04 - April' },
    { value: '05', label: '05 - Mei' },
    { value: '06', label: '06 - Juni' },
    { value: '07', label: '07 - Juli' },
    { value: '08', label: '08 - Agustus' },
    { value: '09', label: '09 - September' },
    { value: '10', label: '10 - Oktober' },
    { value: '11', label: '11 - November' },
    { value: '12', label: '12 - Desember' },
];

const TINGGI_HEADER = 36;
const TINGGI_BARIS = 40;

const formatRupiah = (nilai) => `Rp ${Number(nilai || 0).toLocaleString('id-ID')}`;

const buatHalaman = (aktif, total) => {
    if (total <= 5) return Array.from({ length: total }, (_, i) => i + 1);
    if (aktif <= 3) return [1, 2, 3, 4, '...', total];
    if (aktif >= total - 2) return [1, '...', total - 3, total - 2, total - 1, total];
    return [1, '...', aktif - 1, aktif, aktif + 1, '...', total];
};

export default function RekapHonor({ rekap = [], tahun, bulan = 'all' }) {
    const daftarRekap = Array.isArray(rekap) ? rekap : [];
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

    const ubahBulan = (nilaiBulan) => {
        setHalaman(1);
        router.get(
            route('laporan.rekap'),
            { bulan: nilaiBulan },
            { preserveState: true, preserveScroll: true }
        );
    };

    const tersaring = useMemo(() => {
        const kataKunci = cari.trim().toLowerCase();
        if (!kataKunci) return daftarRekap;
        return daftarRekap.filter((row) =>
            [row.nama, row.id_sobat]
                .filter(Boolean)
                .some((val) => String(val).toLowerCase().includes(kataKunci))
        );
    }, [daftarRekap, cari]);

    const ringkasan = useMemo(
        () =>
            tersaring.reduce(
                (acc, row) => ({
                    petugas: acc.petugas + 1,
                    kegiatan: acc.kegiatan + (Number(row.jumlah_kegiatan) || 0),
                    volume: acc.volume + (Number(row.total_vol) || 0),
                    honor: acc.honor + (Number(row.total_honor) || 0),
                }),
                { petugas: 0, kegiatan: 0, volume: 0, honor: 0 }
            ),
        [tersaring]
    );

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

    const resetFilter = () => {
        setCari('');
        setHalaman(1);
        if (bulan !== 'all') ubahBulan('all');
    };

    const sel = 'border-b border-r border-slate-200 last:border-r-0';
    const tombolHal =
        'inline-flex h-7 min-w-7 items-center justify-center rounded-md px-2 text-xs font-medium tabular-nums transition-colors';

    return (
        <AuthenticatedLayout>
            <Head title="Rekapitulasi Honorarium" />

            <div className="flex h-full min-h-0 w-full flex-col gap-3 overflow-hidden">
                <div className="flex shrink-0 flex-wrap items-center justify-between gap-2">
                    <div>
                        <div className="flex items-center gap-2">
                            <h1 className="text-lg font-semibold leading-none tracking-tight text-slate-900">
                                Rekapitulasi Honorarium Petugas & Mitra
                            </h1>
                            {tahun && (
                                <span className="rounded bg-blue-50 px-2 py-0.5 font-mono text-[11px] font-bold text-blue-700">
                                    TA {tahun}
                                </span>
                            )}
                        </div>
                        <p className="mt-1 text-xs text-slate-500">
                            Akumulasi volume pekerjaan dan penerimaan honorarium berdasarkan periode kegiatan
                        </p>
                    </div>
                </div>

                <div className="grid shrink-0 grid-cols-2 gap-3 lg:grid-cols-4">
                    <div className="relative overflow-hidden rounded-lg border border-slate-200/80 bg-white px-3.5 py-2.5 shadow-xs">
                        <div className="absolute left-0 top-0 h-full w-1 bg-blue-600" />
                        <div className="flex items-center justify-between">
                            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Total Petugas</span>
                            <Users className="h-3.5 w-3.5 text-blue-600" />
                        </div>
                        <p className="mt-1 text-lg font-extrabold text-slate-900 tabular-nums">
                            {ringkasan.petugas.toLocaleString('id-ID')}
                        </p>
                    </div>

                    <div className="relative overflow-hidden rounded-lg border border-slate-200/80 bg-white px-3.5 py-2.5 shadow-xs">
                        <div className="absolute left-0 top-0 h-full w-1 bg-indigo-600" />
                        <div className="flex items-center justify-between">
                            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Total Penugasan</span>
                            <Briefcase className="h-3.5 w-3.5 text-indigo-600" />
                        </div>
                        <p className="mt-1 text-lg font-extrabold text-slate-900 tabular-nums">
                            {ringkasan.kegiatan.toLocaleString('id-ID')} <span className="text-xs font-medium text-slate-400">giat</span>
                        </p>
                    </div>

                    <div className="relative overflow-hidden rounded-lg border border-slate-200/80 bg-white px-3.5 py-2.5 shadow-xs">
                        <div className="absolute left-0 top-0 h-full w-1 bg-amber-500" />
                        <div className="flex items-center justify-between">
                            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Akumulasi Volume</span>
                            <Layers className="h-3.5 w-3.5 text-amber-500" />
                        </div>
                        <p className="mt-1 text-lg font-extrabold text-slate-900 tabular-nums">
                            {ringkasan.volume.toLocaleString('id-ID')}
                        </p>
                    </div>

                    <div className="relative overflow-hidden rounded-lg border border-slate-200/80 bg-white px-3.5 py-2.5 shadow-xs">
                        <div className="absolute left-0 top-0 h-full w-1 bg-emerald-600" />
                        <div className="flex items-center justify-between">
                            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Total Honorarium</span>
                            <Wallet className="h-3.5 w-3.5 text-emerald-600" />
                        </div>
                        <p className="mt-1 text-lg font-extrabold text-emerald-700 tabular-nums">
                            {formatRupiah(ringkasan.honor)}
                        </p>
                    </div>
                </div>

                <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-lg border border-slate-200 bg-white shadow-xs">
                    <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-slate-200 px-3.5 py-2">
                        <div className="flex flex-wrap items-center gap-2">
                            <div className="w-44">
                                <CustomSelect
                                    value={String(bulan)}
                                    onChange={ubahBulan}
                                    options={DAFTAR_BULAN}
                                    placeholder="Pilih Bulan"
                                />
                            </div>

                            <div className="relative w-60 sm:w-72">
                                <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                                <input
                                    type="text"
                                    value={cari}
                                    onChange={(e) => {
                                        setCari(e.target.value);
                                        setHalaman(1);
                                    }}
                                    placeholder="Cari nama mitra atau ID Sobat..."
                                    className="h-9 w-full rounded-md border border-slate-300 bg-white pl-8 pr-7 text-xs text-slate-800 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-1 focus:ring-blue-600"
                                />
                                {cari && (
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setCari('');
                                            setHalaman(1);
                                        }}
                                        aria-label="Hapus pencarian"
                                        className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-0.5 text-slate-400 hover:text-slate-700"
                                    >
                                        <X className="h-3.5 w-3.5" />
                                    </button>
                                )}
                            </div>
                        </div>

                        {(cari || bulan !== 'all') && (
                            <button
                                type="button"
                                onClick={resetFilter}
                                className="inline-flex h-9 items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50"
                            >
                                <RotateCcw className="h-3.5 w-3.5" />
                                <span>Reset</span>
                            </button>
                        )}
                    </div>

                    <div ref={areaTabelRef} className="min-h-0 flex-1 overflow-x-auto overflow-y-hidden">
                        <table className="w-full min-w-[680px] border-collapse text-left text-xs text-slate-700">
                            <thead className="bg-slate-50">
                                <tr className="text-[11px] font-semibold uppercase tracking-wider text-slate-600" style={{ height: TINGGI_HEADER }}>
                                    <th className={`${sel} w-12 px-3 text-center`}>No</th>
                                    <th className={`${sel} w-36 px-3`}>ID Sobat / NIP</th>
                                    <th className={`${sel} px-3`}>Nama Mitra / Petugas</th>
                                    <th className={`${sel} w-32 px-3 text-center`}>Jml Kegiatan</th>
                                    <th className={`${sel} w-32 px-3 text-right`}>Total Volume</th>
                                    <th className={`${sel} w-44 px-3 text-right`}>Total Honor</th>
                                </tr>
                            </thead>
                            <tbody>
                                {total > 0 ? (
                                    <>
                                        {barisTampil.map((row, idx) => (
                                            <tr
                                                key={`${row.id_sobat}-${indeksAwal + idx}`}
                                                className="transition-colors odd:bg-white even:bg-slate-50/60 hover:bg-slate-100/80"
                                                style={{ height: TINGGI_BARIS }}
                                            >
                                                <td className={`${sel} px-3 text-center font-mono text-[11px] text-slate-500 tabular-nums`}>
                                                    {indeksAwal + idx + 1}
                                                </td>
                                                <td className={`${sel} px-3 font-mono text-[11px] text-slate-600`}>
                                                    {row.id_sobat || '-'}
                                                </td>
                                                <td className={`${sel} truncate px-3 font-medium text-slate-900`} title={row.nama}>
                                                    {row.nama}
                                                </td>
                                                <td className={`${sel} px-3 text-center tabular-nums text-slate-700`}>
                                                    {Number(row.jumlah_kegiatan || 0).toLocaleString('id-ID')}
                                                </td>
                                                <td className={`${sel} px-3 text-right tabular-nums text-slate-700`}>
                                                    {Number(row.total_vol || 0).toLocaleString('id-ID')}
                                                </td>
                                                <td className={`${sel} px-3 text-right font-semibold tabular-nums text-slate-900`}>
                                                    {formatRupiah(row.total_honor)}
                                                </td>
                                            </tr>
                                        ))}
                                        {Array.from({ length: barisKosong }).map((_, idx) => (
                                            <tr
                                                key={`kosong-${idx}`}
                                                className={(barisTampil.length + idx) % 2 === 0 ? 'bg-white' : 'bg-slate-50/60'}
                                                style={{ height: TINGGI_BARIS }}
                                            >
                                                <td className={sel} />
                                                <td className={sel} />
                                                <td className={sel} />
                                                <td className={sel} />
                                                <td className={sel} />
                                                <td className={sel} />
                                            </tr>
                                        ))}
                                    </>
                                ) : (
                                    <tr style={{ height: TINGGI_BARIS * Math.max(3, perHalaman) }}>
                                        <td colSpan={6} className="border-b border-slate-200 px-4 text-center text-xs text-slate-400">
                                            Belum ada data rekapitulasi honorarium untuk periode ini.
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>

                    <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 bg-white px-4 py-2">
                        <p className="text-xs font-medium text-slate-500 tabular-nums">
                            Menampilkan {total === 0 ? 0 : indeksAwal + 1} sampai {indeksAwal + barisTampil.length} dari {total} data
                        </p>

                        <div className="flex flex-wrap items-center gap-3">
                            <nav className="flex items-center gap-1" aria-label="Navigasi halaman">
                                <button
                                    type="button"
                                    onClick={() => setHalaman(Math.max(1, halamanAktif - 1))}
                                    disabled={halamanAktif === 1}
                                    aria-label="Halaman sebelumnya"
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
                                            aria-current={p === halamanAktif ? 'page' : undefined}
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
                                    aria-label="Halaman berikutnya"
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

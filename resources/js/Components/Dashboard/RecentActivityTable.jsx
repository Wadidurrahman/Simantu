import { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Search, X } from 'lucide-react';

const PER_HALAMAN = 6;

const buatHalaman = (aktif, total) => {
    if (total <= 5) return Array.from({ length: total }, (_, i) => i + 1);
    if (aktif <= 3) return [1, 2, 3, 4, '...', total];
    if (aktif >= total - 2) return [1, '...', total - 3, total - 2, total - 1, total];
    return [1, '...', aktif - 1, aktif, aktif + 1, '...', total];
};

const WARNA_STATUS = {
    emerald: 'bg-emerald-600',
    amber: 'bg-amber-500',
    blue: 'bg-blue-600',
};

export default function RecentActivityTable({ kegiatan = [] }) {
    const daftarKegiatan = Array.isArray(kegiatan) ? kegiatan : [];
    const [halaman, setHalaman] = useState(1);
    const [cari, setCari] = useState('');

    const tersaring = useMemo(() => {
        const kataKunci = cari.trim().toLowerCase();
        if (!kataKunci) return daftarKegiatan;
        return daftarKegiatan.filter((giat) =>
            [giat.nama, giat.tenggat, giat.status, giat.tim]
                .filter(Boolean)
                .some((val) => String(val).toLowerCase().includes(kataKunci))
        );
    }, [daftarKegiatan, cari]);

    const total = tersaring.length;
    const totalHalaman = Math.max(1, Math.ceil(total / PER_HALAMAN));
    const halamanAktif = Math.min(halaman, totalHalaman);
    const indeksAwal = (halamanAktif - 1) * PER_HALAMAN;
    const barisTampil = tersaring.slice(indeksAwal, indeksAwal + PER_HALAMAN);
    const barisKosong = total > 0 ? Math.max(0, PER_HALAMAN - barisTampil.length) : 0;

    const sel = 'border-b border-r border-slate-200 last:border-r-0';
    const tombolHal =
        'inline-flex h-7 min-w-7 items-center justify-center rounded-md px-2 text-xs font-medium tabular-nums transition-colors';

    return (
        <div className="flex h-full min-h-0 flex-col overflow-hidden rounded-lg border border-slate-200 bg-white shadow-xs">
            <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-4 py-3">
                <h2 className="text-sm font-semibold text-slate-900">Kegiatan Terkini</h2>
                <div className="relative w-full sm:w-64">
                    <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                    <input
                        type="text"
                        value={cari}
                        onChange={(e) => {
                            setCari(e.target.value);
                            setHalaman(1);
                        }}
                        placeholder="Cari kegiatan..."
                        aria-label="Cari kegiatan"
                        className="h-8 w-full rounded-md border border-slate-300 bg-white pl-8 pr-7 text-xs text-slate-800 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-1 focus:ring-blue-600"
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

            <div className="min-h-0 flex-1 overflow-x-auto">
                <table className="w-full min-w-[540px] border-collapse text-left text-xs text-slate-700">
                    <thead>
                        <tr className="h-9 bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-600">
                            <th className={`${sel} w-12 px-3 text-center`}>No</th>
                            <th className={`${sel} px-3`}>Nama Kegiatan</th>
                            <th className={`${sel} w-32 px-3 whitespace-nowrap`}>Tenggat</th>
                            <th className={`${sel} w-32 px-3 whitespace-nowrap`}>Status</th>
                        </tr>
                    </thead>
                    <tbody>
                        {total > 0 ? (
                            <>
                                {barisTampil.map((giat, i) => (
                                    <tr
                                        key={giat.id ?? indeksAwal + i}
                                        className="h-11 transition-colors odd:bg-white even:bg-slate-50/60 hover:bg-slate-100/80"
                                    >
                                        <td className={`${sel} px-3 text-center font-mono text-[11px] text-slate-500 tabular-nums`}>
                                            {indeksAwal + i + 1}
                                        </td>
                                        <td className={`${sel} max-w-[260px] truncate px-3 font-medium text-slate-900`} title={giat.nama}>
                                            {giat.nama || '-'}
                                        </td>
                                        <td className={`${sel} px-3 whitespace-nowrap tabular-nums text-slate-600`}>
                                            {giat.tenggat || '-'}
                                        </td>
                                        <td className={`${sel} px-3 whitespace-nowrap`}>
                                            <span className="inline-flex items-center font-medium text-slate-700">
                                                <span
                                                    className={`mr-2 h-1.5 w-1.5 rounded-full ${
                                                        WARNA_STATUS[giat.status_color] || WARNA_STATUS.blue
                                                    }`}
                                                />
                                                {giat.status || '-'}
                                            </span>
                                        </td>
                                    </tr>
                                ))}
                                {Array.from({ length: barisKosong }).map((_, i) => (
                                    <tr
                                        key={`kosong-${i}`}
                                        className={`h-11 ${(barisTampil.length + i) % 2 === 0 ? 'bg-white' : 'bg-slate-50/60'}`}
                                    >
                                        <td className={sel} />
                                        <td className={sel} />
                                        <td className={sel} />
                                        <td className={sel} />
                                    </tr>
                                ))}
                            </>
                        ) : (
                            <tr className="h-44">
                                <td colSpan={4} className="border-b border-slate-200 px-4 text-center text-xs text-slate-400">
                                    {cari ? 'Tidak ada kegiatan yang cocok dengan pencarian.' : 'Belum ada kegiatan operasional pada tahun anggaran ini.'}
                                </td>
                            </tr>
                        )}
                    </tbody>
                </table>
            </div>

            <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 bg-white px-4 py-2.5">
                <p className="text-xs font-medium text-slate-500 tabular-nums">
                    Menampilkan {total === 0 ? 0 : indeksAwal + 1} sampai {indeksAwal + barisTampil.length} dari {total} data
                </p>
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
            </div>
        </div>
    );
}

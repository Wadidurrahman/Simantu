import { useMemo, useState } from 'react';
import { Head } from '@inertiajs/react';
import { Search, RotateCcw, Star } from 'lucide-react';
import AuthenticatedLayout from '@/Components/Layout/AuthenticatedLayout';

const formatWaktu = (value) => {
    if (!value) return '-';
    const d = new Date(value);
    if (Number.isNaN(d.getTime())) return value;
    return new Intl.DateTimeFormat('id-ID', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
    }).format(d);
};

const statusBadge = (status) => {
    const val = String(status || '').toLowerCase();
    if (val.includes('belum')) return 'bg-rose-50 text-rose-700 ring-1 ring-inset ring-rose-200';
    if (val.includes('sebagian')) return 'bg-amber-50 text-amber-700 ring-1 ring-inset ring-amber-200';
    return 'bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-200';
};

const renderStars = (rating) => {
    const score = Math.max(0, Math.min(5, Number(rating) || 0));
    return (
        <div className="inline-flex items-center gap-0.5" title={`${score}/5`}>
            {[1, 2, 3, 4, 5].map((i) => (
                <Star
                    key={i}
                    className={`h-3.5 w-3.5 ${
                        i <= score ? 'fill-amber-400 text-amber-400' : 'fill-slate-100 text-slate-300'
                    }`}
                />
            ))}
            <span className="ml-1.5 font-mono text-xs font-semibold text-slate-700 tabular-nums">
                {score}
            </span>
        </div>
    );
};

export default function PenilaianAplikasi({ penilaian = [], statistik = null }) {
    const [search, setSearch] = useState('');
    const [ratingFilter, setRatingFilter] = useState('all');
    const [kesesuaianFilter, setKesesuaianFilter] = useState('all');

    const rows = useMemo(() => (Array.isArray(penilaian) ? penilaian : []), [penilaian]);

    const filteredRows = useMemo(() => {
        const q = search.trim().toLowerCase();
        return rows.filter((item) => {
            const rating = Number(item.rating ?? item.skor ?? 0);
            const kesesuaian = String(item.kesesuaian ?? '').toLowerCase();

            if (ratingFilter !== 'all' && rating !== Number(ratingFilter)) return false;
            if (kesesuaianFilter !== 'all' && !kesesuaian.includes(kesesuaianFilter)) return false;
            if (!q) return true;

            const text = [
                item.nama_pegawai,
                item.user?.name,
                item.role,
                item.user?.role,
                item.kritik_saran,
                item.saran,
                item.halaman,
            ]
                .filter(Boolean)
                .join(' ')
                .toLowerCase();

            return text.includes(q);
        });
    }, [rows, search, ratingFilter, kesesuaianFilter]);

    const summary = useMemo(() => {
        if (statistik) {
            return {
                total: statistik.total ?? rows.length,
                avg: Number(statistik.rata_rata ?? statistik.avg_rating ?? 0).toFixed(1),
                sesuaiPct: Math.round(Number(statistik.persen_sesuai ?? 0)),
                sesuaiCount: statistik.total_sesuai ?? 0,
            };
        }

        const total = rows.length;
        const avg = total
            ? (rows.reduce((acc, r) => acc + Number(r.rating ?? r.skor ?? 0), 0) / total).toFixed(1)
            : '0.0';
        const sesuaiCount = rows.filter((r) =>
            String(r.kesesuaian ?? '').toLowerCase().includes('sudah')
        ).length;
        const sesuaiPct = total ? Math.round((sesuaiCount / total) * 100) : 0;

        return { total, avg, sesuaiPct, sesuaiCount };
    }, [rows, statistik]);

    const hasFilter = search.trim() !== '' || ratingFilter !== 'all' || kesesuaianFilter !== 'all';

    const resetFilter = () => {
        setSearch('');
        setRatingFilter('all');
        setKesesuaianFilter('all');
    };

    return (
        <AuthenticatedLayout>
            <Head title="Penilaian Aplikasi" />

            <div className="flex h-[calc(100vh-5.75rem)] min-h-0 flex-col gap-3 overflow-hidden">
                <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-3">
                    <div>
                        <h1 className="text-lg font-bold tracking-tight text-slate-900">
                            Penilaian Aplikasi
                        </h1>
                        <p className="text-xs text-slate-500">
                            Rekap evaluasi dan kritik saran pengguna SIMANTU
                        </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-4 text-xs">
                        <div className="flex items-baseline gap-1.5 border-r border-slate-200 pr-4">
                            <span className="text-slate-500">Responden</span>
                            <span className="font-mono text-sm font-bold text-slate-900 tabular-nums">
                                {summary.total}
                            </span>
                        </div>
                        <div className="flex items-baseline gap-1.5 border-r border-slate-200 pr-4">
                            <span className="text-slate-500">Rata-rata</span>
                            <span className="font-mono text-sm font-bold text-slate-900 tabular-nums">
                                {summary.avg}
                            </span>
                            <span className="text-slate-400">/ 5</span>
                        </div>
                        <div className="flex items-baseline gap-1.5">
                            <span className="text-slate-500">Sesuai</span>
                            <span className="font-mono text-sm font-bold text-emerald-700 tabular-nums">
                                {summary.sesuaiPct}%
                            </span>
                            <span className="text-slate-400">({summary.sesuaiCount})</span>
                        </div>
                    </div>
                </div>

                <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-lg border border-slate-200 bg-white">
                    <div className="flex shrink-0 flex-wrap items-center gap-2 border-b border-slate-200 bg-slate-50/70 p-2.5">
                        <div className="relative min-w-[220px] flex-1">
                            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                            <input
                                type="text"
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                placeholder="Cari nama, peran, saran, atau halaman..."
                                className="w-full rounded-md border border-slate-200 bg-white py-1.5 pl-8 pr-3 text-xs text-slate-800 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                            />
                        </div>

                        <select
                            value={ratingFilter}
                            onChange={(e) => setRatingFilter(e.target.value)}
                            className="rounded-md border border-slate-200 bg-white py-1.5 pl-2.5 pr-7 text-xs text-slate-700 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                        >
                            <option value="all">Semua Rating</option>
                            <option value="5">Bintang 5</option>
                            <option value="4">Bintang 4</option>
                            <option value="3">Bintang 3</option>
                            <option value="2">Bintang 2</option>
                            <option value="1">Bintang 1</option>
                        </select>

                        <select
                            value={kesesuaianFilter}
                            onChange={(e) => setKesesuaianFilter(e.target.value)}
                            className="rounded-md border border-slate-200 bg-white py-1.5 pl-2.5 pr-7 text-xs text-slate-700 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                        >
                            <option value="all">Semua Kesesuaian</option>
                            <option value="sudah">Sudah Sesuai</option>
                            <option value="sebagian">Sebagian</option>
                            <option value="belum">Belum Sesuai</option>
                        </select>

                        {hasFilter && (
                            <button
                                type="button"
                                onClick={resetFilter}
                                className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-600 transition hover:bg-slate-100 hover:text-slate-900"
                            >
                                <RotateCcw className="h-3.5 w-3.5" />
                                Reset
                            </button>
                        )}
                    </div>

                    <div className="min-h-0 flex-1 overflow-auto">
                        <table className="w-full border-collapse text-left text-xs">
                            <thead className="sticky top-0 z-10 border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                                <tr>
                                    <th className="w-10 px-3 py-2.5 text-center">No</th>
                                    <th className="min-w-[180px] px-3 py-2.5">Pegawai</th>
                                    <th className="w-36 px-3 py-2.5">Rating</th>
                                    <th className="w-32 px-3 py-2.5">Kesesuaian</th>
                                    <th className="min-w-[260px] px-3 py-2.5">Kritik &amp; Saran</th>
                                    <th className="w-40 px-3 py-2.5">Halaman</th>
                                    <th className="w-36 px-3 py-2.5">Waktu</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                                {filteredRows.length > 0 ? (
                                    filteredRows.map((item, idx) => {
                                        const nama = item.nama_pegawai ?? item.user?.name ?? '-';
                                        const role = item.role ?? item.user?.role ?? '';
                                        const saran = item.kritik_saran ?? item.saran ?? '-';
                                        const kesesuaian = item.kesesuaian ?? '-';

                                        return (
                                            <tr key={item.id ?? idx} className="align-top transition-colors hover:bg-slate-50/80">
                                                <td className="px-3 py-2.5 text-center font-mono text-slate-400 tabular-nums">
                                                    {idx + 1}
                                                </td>
                                                <td className="px-3 py-2.5">
                                                    <div className="font-semibold text-slate-900">{nama}</div>
                                                    {role && (
                                                        <div className="mt-0.5 text-[11px] text-slate-500">
                                                            {role}
                                                   </div>
                                                    )}
                                                </td>
                                                <td className="px-3 py-2.5 whitespace-nowrap">
                                                    {renderStars(item.rating ?? item.skor)}
                                                </td>
                                                <td className="px-3 py-2.5 whitespace-nowrap">
                                                    <span className={`inline-flex rounded px-2 py-0.5 text-[11px] font-medium ${statusBadge(kesesuaian)}`}>
                                                        {kesesuaian}
                                                    </span>
                                                </td>
                                                <td className="px-3 py-2.5 leading-relaxed text-slate-700">
                                                    {saran}
                                                </td>
                                                <td className="px-3 py-2.5 font-mono text-[11px] text-slate-500">
                                                    {item.halaman || '/'}
                                                </td>
                                                <td className="px-3 py-2.5 whitespace-nowrap text-[11px] text-slate-500 tabular-nums">
                                                    {formatWaktu(item.created_at)}
                                                </td>
                                            </tr>
                                        );
                                    })
                                ) : (
                                    <tr>
                                        <td colSpan={7} className="px-4 py-12 text-center text-slate-500">
                                            Belum ada data penilaian yang sesuai filter.
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>

                    <div className="flex shrink-0 items-center justify-between border-t border-slate-200 bg-slate-50/70 px-3 py-2 text-[11px] text-slate-500">
                        <span>
                            Menampilkan <strong className="font-semibold text-slate-700">{filteredRows.length}</strong> dari{' '}
                            <strong className="font-semibold text-slate-700">{rows.length}</strong> data
                        </span>
                    </div>
                </div>
            </div>
        </AuthenticatedLayout>
    );
}

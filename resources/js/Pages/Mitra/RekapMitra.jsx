import { useEffect, useMemo, useRef, useState } from 'react';
import { Head, router } from '@inertiajs/react';
import AuthenticatedLayout from '@/Components/Layout/AuthenticatedLayout';
import { Columns3, Search, X } from 'lucide-react';

const formatRupiah = (v) =>
    new Intl.NumberFormat('id-ID', {
        style: 'currency',
        currency: 'IDR',
        maximumFractionDigits: 0,
    }).format(Number(v || 0));

export default function RekapMitra({ filters = {}, rekap = [], batasSbm = 3300000 }) {
    const SBM_LIMIT = Number(batasSbm || 3300000);

    const ALL_COLUMNS = useMemo(() => [
        { key: 'id_sobat', label: 'ID SOBAT', defaultVisible: true },
        { key: 'nama', label: 'Nama Mitra', defaultVisible: true },
        { key: 'asal_kecamatan', label: 'Asal Kecamatan', defaultVisible: true },
        { key: 'jml_kegiatan', label: 'Jml Kegiatan', defaultVisible: true },
        { key: 'total_honor', label: 'Total Honor', defaultVisible: true },
        { key: 'status_sbm', label: `Status SBM (Maks ${formatRupiah(SBM_LIMIT)})`, defaultVisible: true },
    ], [SBM_LIMIT]);

    const [search, setSearch] = useState('');
    const [colOpen, setColOpen] = useState(false);
    const toolbarRef = useRef(null);

    const [visibleCols, setVisibleCols] = useState(() =>
        Object.fromEntries(ALL_COLUMNS.map((c) => [c.key, c.defaultVisible]))
    );

    const tahun = filters.tahun || new Date().getFullYear();
    const bulan = filters.bulan || new Date().getMonth() + 1;
    const keyword = search.trim().toLowerCase();

    useEffect(() => {
        const handleClickOutside = (e) => {
            if (toolbarRef.current && !toolbarRef.current.contains(e.target)) {
                setColOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    const filtered = useMemo(() => {
        const list = keyword
            ? rekap.filter((r) =>
                [r.nama, r.id_sobat, r.asal_kecamatan]
                    .filter(Boolean)
                    .join(' ')
                    .toLowerCase()
                    .includes(keyword)
            )
            : [...rekap];

        return list.sort((a, b) => Number(b.total_honor || 0) - Number(a.total_honor || 0));
    }, [rekap, keyword]);

    const activeColumns = useMemo(
        () => ALL_COLUMNS.filter((c) => visibleCols[c.key]),
        [ALL_COLUMNS, visibleCols]
    );

    const isAllSelected = ALL_COLUMNS.every((c) => visibleCols[c.key]);

    const toggleAllColumns = () => {
        const nextVal = !isAllSelected;
        setVisibleCols(Object.fromEntries(ALL_COLUMNS.map((c) => [c.key, nextVal])));
    };

    const toggleColumn = (key) => {
        setVisibleCols((prev) => ({ ...prev, [key]: !prev[key] }));
    };

    const handleBulanChange = (e) => {
        router.get(
            route('mitra.rekap-mitra'),
            { tahun, bulan: e.target.value },
            { preserveState: true, replace: true }
        );
    };

    return (
        <AuthenticatedLayout>
            <Head title="Rekap Mitra" />

            <div className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
                <div ref={toolbarRef} className="mb-4 flex flex-wrap items-center justify-between gap-3">
                    <select
                        value={bulan}
                        onChange={handleBulanChange}
                        className="h-9 rounded-md border-slate-300 text-xs font-medium text-slate-700 focus:border-blue-600 focus:ring-blue-600"
                    >
                        {Array.from({ length: 12 }, (_, i) => i + 1).map((m) => (
                            <option key={m} value={m}>
                                Bulan {String(m).padStart(2, '0')}
                            </option>
                        ))}
                    </select>

                    <div className="flex flex-wrap items-center gap-2">
                        <div className="relative w-full sm:w-64">
                            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                            <input
                                type="search"
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                placeholder="Cari nama, ID SOBAT, kecamatan..."
                                className="h-9 w-full rounded-md border-slate-300 pl-8 pr-3 text-xs text-slate-800 focus:border-blue-600 focus:ring-blue-600"
                            />
                        </div>

                        <div className="relative">
                            <button
                                type="button"
                                onClick={() => setColOpen((prev) => !prev)}
                                className={`inline-flex h-9 items-center gap-1.5 rounded-md border px-3 text-xs font-medium transition ${
                                    colOpen
                                        ? 'border-slate-400 bg-slate-100 text-slate-900'
                                        : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                                }`}
                            >
                                <Columns3 className="h-3.5 w-3.5" />
                                <span>Kolom</span>
                            </button>

                            {colOpen && (
                                <div
                                    style={{ width: '230px' }}
                                    className="absolute right-0 z-40 mt-1.5 rounded-md border border-slate-200 bg-white p-3 shadow-lg"
                                >
                                    <div className="mb-2 flex items-center justify-between border-b border-slate-100 pb-1.5">
                                        <span className="text-[11px] font-semibold text-slate-700">Tampilkan Kolom</span>
                                        <button type="button" onClick={() => setColOpen(false)} className="text-slate-400 hover:text-slate-600">
                                            <X className="h-3.5 w-3.5" />
                                        </button>
                                    </div>

                                    <label className="mb-1 flex cursor-pointer items-center gap-2 rounded bg-slate-50 px-2 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-100">
                                        <input
                                            type="checkbox"
                                            checked={isAllSelected}
                                            onChange={toggleAllColumns}
                                            className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                                        />
                                        <span>All (Semua Kolom)</span>
                                    </label>

                                    <div className="space-y-0.5 pt-0.5">
                                        {ALL_COLUMNS.map((col) => (
                                            <label key={col.key} className="flex cursor-pointer items-center gap-2 rounded px-2 py-1 text-xs text-slate-700 hover:bg-slate-50">
                                                <input
                                                    type="checkbox"
                                                    checked={Boolean(visibleCols[col.key])}
                                                    onChange={() => toggleColumn(col.key)}
                                                    className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                                                />
                                                <span>{col.label}</span>
                                            </label>
                                        ))}
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>
                </div>

                <div className="overflow-x-auto rounded-md border border-slate-200">
                    <table className="w-full border-collapse text-left text-xs">
                        <thead>
                            <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-600">
                                {activeColumns.map((col) => (
                                    <th key={col.key} className="px-4 py-2.5 whitespace-nowrap">
                                        {col.label}
                                    </th>
                                ))}
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                            {filtered.map((row, idx) => {
                                const totalHonor = Number(row.total_honor || 0);
                                const persen = Math.round((totalHonor / SBM_LIMIT) * 100);
                                const isOver = totalHonor > SBM_LIMIT;
                                const isNearLimit = !isOver && persen >= 90;

                                const badgeClass = isOver
                                    ? 'bg-rose-100 text-rose-800'
                                    : isNearLimit
                                        ? 'bg-amber-100 text-amber-800'
                                        : 'bg-emerald-100 text-emerald-800';

                                return (
                                    <tr key={row.mitra_id ?? idx} className="transition-colors hover:bg-slate-50/80">
                                        {activeColumns.map((col) => {
                                            if (col.key === 'id_sobat') {
                                                return (
                                                    <td key={col.key} className="px-4 py-2.5 font-mono text-[11px] text-slate-700 whitespace-nowrap">
                                                        {row.id_sobat || '-'}
                                                    </td>
                                                );
                                            }
                                            if (col.key === 'nama') {
                                                return (
                                                    <td key={col.key} className="px-4 py-2.5 font-semibold text-slate-900">
                                                        {row.nama}
                                                    </td>
                                                );
                                            }
                                            if (col.key === 'asal_kecamatan') {
                                                return (
                                                    <td key={col.key} className="px-4 py-2.5 text-slate-600">
                                                        {row.asal_kecamatan || '-'}
                                                    </td>
                                                );
                                            }
                                            if (col.key === 'jml_kegiatan') {
                                                return (
                                                    <td key={col.key} className="px-4 py-2.5 font-semibold text-slate-800 whitespace-nowrap">
                                                        {row.jml_kegiatan ?? 0}
                                                    </td>
                                                );
                                            }
                                            if (col.key === 'total_honor') {
                                                return (
                                                    <td key={col.key} className="px-4 py-2.5 font-semibold text-blue-700 whitespace-nowrap">
                                                        {formatRupiah(totalHonor)}
                                                    </td>
                                                );
                                            }
                                            if (col.key === 'status_sbm') {
                                                return (
                                                    <td key={col.key} className="px-4 py-2.5 whitespace-nowrap">
                                                        <span className={`inline-flex items-center rounded px-2 py-0.5 text-[11px] font-semibold ${badgeClass}`}>
                                                            {persen}% SBM{isOver ? ' (Melebihi)' : ''}
                                                        </span>
                                                    </td>
                                                );
                                            }
                                            return null;
                                        })}
                                    </tr>
                                );
                            })}

                            {!filtered.length && (
                                <tr>
                                    <td colSpan={Math.max(1, activeColumns.length)} className="px-4 py-10 text-center text-xs text-slate-500">
                                        {keyword
                                            ? 'Tidak ada data mitra yang sesuai dengan kata kunci pencarian.'
                                            : 'Belum ada data rekap mitra pada bulan ini.'}
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
        </AuthenticatedLayout>
    );
}

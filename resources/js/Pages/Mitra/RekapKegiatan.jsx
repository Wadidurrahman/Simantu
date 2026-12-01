import { useEffect, useMemo, useRef, useState } from 'react';
import { Head, router } from '@inertiajs/react';
import AuthenticatedLayout from '@/Components/Layout/AuthenticatedLayout';
import { Columns3, Search, X } from 'lucide-react';

const ALL_COLUMNS = [
    { key: 'tim', label: 'Tim Kerja', defaultVisible: true },
    { key: 'kegiatan', label: 'Kegiatan', defaultVisible: true },
    { key: 'jml_petugas', label: 'Jml Petugas', defaultVisible: true },
    { key: 'total_honor', label: 'Total Honor', defaultVisible: true },
];

const formatRupiah = (v) =>
    new Intl.NumberFormat('id-ID', {
        style: 'currency',
        currency: 'IDR',
        maximumFractionDigits: 0,
    }).format(Number(v || 0));

export default function RekapKegiatan({ filters = {}, rekap = [] }) {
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
                [r.nama_tim, r.kd_giat, r.ur_giat]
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
        [visibleCols]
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
            route('mitra.rekap-kegiatan'),
            { tahun, bulan: e.target.value },
            { preserveState: true, replace: true }
        );
    };

    return (
        <AuthenticatedLayout>
            <Head title="Rekap Kegiatan" />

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
                                placeholder="Cari tim atau kegiatan..."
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
                                    style={{ width: '215px' }}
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
                            {filtered.map((row, idx) => (
                                <tr key={row.kegiatan_id ?? idx} className="transition-colors hover:bg-slate-50/80">
                                    {activeColumns.map((col) => {
                                        if (col.key === 'tim') {
                                            return (
                                                <td key={col.key} className="px-4 py-2.5 font-medium text-slate-700">
                                                    {row.nama_tim || '-'}
                                                </td>
                                            );
                                        }
                                        if (col.key === 'kegiatan') {
                                            return (
                                                <td key={col.key} className="px-4 py-2.5 font-semibold text-slate-900">
                                                    [{row.kd_giat}] {row.ur_giat}
                                                </td>
                                            );
                                        }
                                        if (col.key === 'jml_petugas') {
                                            return (
                                                <td key={col.key} className="px-4 py-2.5 font-semibold text-slate-800 whitespace-nowrap">
                                                    {row.jml_petugas ?? 0} Orang
                                                </td>
                                            );
                                        }
                                        if (col.key === 'total_honor') {
                                            return (
                                                <td key={col.key} className="px-4 py-2.5 font-semibold text-blue-700 whitespace-nowrap">
                                                    {formatRupiah(row.total_honor)}
                                                </td>
                                            );
                                        }
                                        return null;
                                    })}
                                </tr>
                            ))}

                            {!filtered.length && (
                                <tr>
                                    <td colSpan={Math.max(1, activeColumns.length)} className="px-4 py-10 text-center text-xs text-slate-500">
                                        {keyword
                                            ? 'Tidak ada kegiatan mitra yang sesuai dengan kata kunci pencarian.'
                                            : 'Belum ada kegiatan mitra pada bulan ini.'}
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

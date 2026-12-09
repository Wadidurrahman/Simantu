import { useEffect, useMemo, useRef, useState } from 'react';
import { Head, router } from '@inertiajs/react';
import AuthenticatedLayout from '@/Components/Layout/AuthenticatedLayout';
import {
    Search,
    Columns3,
    RotateCcw,
    X,
    Download,
    ChevronDown,
    FileSpreadsheet,
    FileText,
    Printer,
    ArrowUpDown,
} from 'lucide-react';

const months = [
    'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
    'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember',
];

const ALL_COLUMNS = [
    { key: 'nama', label: 'Nama', defaultVisible: true },
    { key: 'kegiatan', label: 'Kegiatan Translok', defaultVisible: true },
    { key: 'tanggal', label: 'Tanggal', defaultVisible: true },
];

const dateLabel = value => {
    if (!value) return '-';
    const raw = String(value).slice(0, 10);
    const parsed = new Date(`${raw}T00:00:00`);
    if (Number.isNaN(parsed.getTime())) return value;
    return parsed.toLocaleDateString('id-ID', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
    }).replace(/\//g, '-');
};

const fieldClass = 'w-full min-w-0 rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-800 outline-none transition focus:border-blue-600 focus:ring-1 focus:ring-blue-600';

export default function Index({ rows = [], details = [], items = [], tahun, bulan }) {
    const [search, setSearch] = useState('');
    const [sortBy, setSortBy] = useState('default');
    const [jumpNo, setJumpNo] = useState('');
    const [highlightedId, setHighlightedId] = useState(null);
    const [activePopover, setActivePopover] = useState(null);
    const toolbarRef = useRef(null);
    const rowRefs = useRef({});

    const [visibleCols, setVisibleCols] = useState(() =>
        Object.fromEntries(ALL_COLUMNS.map(c => [c.key, c.defaultVisible]))
    );

    useEffect(() => {
        const handleClickOutside = e => {
            if (toolbarRef.current && !toolbarRef.current.contains(e.target)) {
                setActivePopover(null);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    const sourceRows = useMemo(() => {
        if (Array.isArray(rows) && rows.length > 0) return rows;
        if (Array.isArray(details) && details.length > 0) return details;
        if (Array.isArray(items) && items.length > 0) return items;
        return [];
    }, [rows, details, items]);

    const filtered = useMemo(() => {
        const keyword = search.trim().toLowerCase();
        const base = !keyword
            ? [...sourceRows]
            : sourceRows.filter(item =>
                [
                    item.nama,
                    item.ur_translok,
                    item.uraian,
                    item.tanggal,
                    item.tgl,
                ].some(value => String(value ?? '').toLowerCase().includes(keyword))
            );

        if (sortBy === 'nama_asc') {
            return base.sort((a, b) => String(a.nama || '').localeCompare(String(b.nama || ''), 'id'));
        }
        if (sortBy === 'nama_desc') {
            return base.sort((a, b) => String(b.nama || '').localeCompare(String(a.nama || ''), 'id'));
        }
        if (sortBy === 'tgl_asc') {
            return base.sort((a, b) => String(a.tanggal || a.tgl || '').localeCompare(String(b.tanggal || b.tgl || '')));
        }
        if (sortBy === 'tgl_desc') {
            return base.sort((a, b) => String(b.tanggal || b.tgl || '').localeCompare(String(a.tanggal || a.tgl || '')));
        }
        return base;
    }, [sourceRows, search, sortBy]);

    const jumpToNumber = rawNo => {
        const targetNo = Number(rawNo);
        if (!targetNo || targetNo < 1 || targetNo > filtered.length) return;
        const targetItem = filtered[targetNo - 1];
        if (!targetItem) return;

        const key = targetItem.id ?? targetNo;
        setHighlightedId(key);
        const el = rowRefs.current[key];
        if (el) {
            el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
        window.clearTimeout(jumpToNumber._timer);
        jumpToNumber._timer = window.setTimeout(() => {
            setHighlightedId(prev => (prev === key ? null : prev));
        }, 1600);
    };

    const handleJumpChange = e => {
        const val = e.target.value.replace(/\D/g, '');
        setJumpNo(val);
        if (val) {
            jumpToNumber(val);
        }
    };

    const handleJumpSubmit = e => {
        e.preventDefault();
        if (!jumpNo || filtered.length === 0) return;
        const targetNo = Math.min(Math.max(1, Number(jumpNo)), filtered.length);
        setJumpNo(String(targetNo));
        jumpToNumber(targetNo);
    };

    const activeColumns = useMemo(
        () => ALL_COLUMNS.filter(c => visibleCols[c.key]),
        [visibleCols]
    );

    const isAllSelected = ALL_COLUMNS.every(c => visibleCols[c.key]);

    const toggleAllColumns = () => {
        const nextVal = !isAllSelected;
        setVisibleCols(Object.fromEntries(ALL_COLUMNS.map(c => [c.key, nextVal])));
    };

    const toggleColumn = key => {
        setVisibleCols(prev => ({ ...prev, [key]: !prev[key] }));
    };

    const getCellValue = (item, idx, key) => {
        if (key === 'no') return idx + 1;
        if (key === 'nama') return item.nama || '-';
        if (key === 'kegiatan') return item.ur_translok || item.uraian || '-';
        if (key === 'tanggal') return dateLabel(item.tanggal || item.tgl);
        return '';
    };

    const exportHeaders = useMemo(
        () => [{ key: 'no', label: 'No' }, ...activeColumns],
        [activeColumns]
    );

    const downloadFile = (content, mimeType, filename) => {
        const blob = new Blob([content], { type: mimeType });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = filename;
        link.click();
        URL.revokeObjectURL(url);
    };

    const handleExportCSV = () => {
        setActivePopover(null);
        if (!activeColumns.length) return;
        const headLine = exportHeaders.map(c => `"${String(c.label).replace(/"/g, '""')}"`).join(',');
        const bodyLines = filtered.map((item, idx) =>
            exportHeaders.map(c => `"${String(getCellValue(item, idx, c.key)).replace(/"/g, '""')}"`).join(',')
        );
        downloadFile('\uFEFF' + [headLine, ...bodyLines].join('\n'), 'text/csv;charset=utf-8;', `View_Translok_${tahun}_Bln${bulan}.csv`);
    };

    const handleExportExcel = () => {
        setActivePopover(null);
        if (!activeColumns.length) return;
        const headLine = exportHeaders.map(c => String(c.label).replace(/\t|\r?\n/g, ' ')).join('\t');
        const bodyLines = filtered.map((item, idx) =>
            exportHeaders.map(c => String(getCellValue(item, idx, c.key)).replace(/\t|\r?\n/g, ' ')).join('\t')
        );
        downloadFile('\uFEFF' + [headLine, ...bodyLines].join('\n'), 'application/vnd.ms-excel;charset=utf-8;', `View_Translok_${tahun}_Bln${bulan}.xls`);
    };

    const handlePrint = () => {
        setActivePopover(null);
        if (!activeColumns.length) return;
        window.print();
    };

    const changeMonth = value => {
        router.get(
            route('translok.view.index'),
            { bulan: value },
            { preserveState: true, preserveScroll: true, replace: true }
        );
    };

    return (
        <AuthenticatedLayout>
            <Head title={`View Translok ${tahun}`} />

            <div className="w-full max-w-full space-y-4 pb-6">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div className="min-w-0">
                        <h1 className="text-base font-semibold tracking-tight text-slate-900">
                            Daftar Translok Pegawai
                        </h1>
                        <p className="mt-0.5 text-xs text-slate-500">
                            Bulan {months[Number(bulan) - 1] || bulan} {tahun}
                        </p>
                    </div>
                </div>

                <div className="relative w-full rounded-lg border border-slate-200 bg-white shadow-sm print:border-slate-300 print:shadow-none">
                    <div ref={toolbarRef} className="flex flex-col gap-2.5 border-b border-slate-200 p-3 lg:flex-row lg:items-center lg:justify-between print:hidden">
                        <div className="grid min-w-0 flex-1 grid-cols-1 gap-2 sm:grid-cols-2 md:grid-cols-4">
                            <select
                                value={bulan}
                                onChange={event => changeMonth(event.target.value)}
                                className={fieldClass}
                            >
                                {months.map((month, index) => {
                                    const value = String(index + 1).padStart(2, '0');
                                    return (
                                        <option key={value} value={value}>
                                            {value} {month}
                                        </option>
                                    );
                                })}
                            </select>

                            <div className="relative sm:col-span-2">
                                <Search
                                    size={14}
                                    className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400"
                                />
                                <input
                                    value={search}
                                    onChange={event => setSearch(event.target.value)}
                                    placeholder="Cari nama pegawai, kegiatan, atau tanggal..."
                                    className={`${fieldClass} pl-8`}
                                />
                            </div>

                            <div className="relative flex items-center">
                                <ArrowUpDown
                                    size={13}
                                    className="pointer-events-none absolute left-2.5 text-slate-400"
                                />
                                <select
                                    value={sortBy}
                                    onChange={event => setSortBy(event.target.value)}
                                    className={`${fieldClass} pl-8`}
                                >
                                    <option value="default">Urutan Bawaan</option>
                                    <option value="nama_asc">Nama (A - Z)</option>
                                    <option value="nama_desc">Nama (Z - A)</option>
                                    <option value="tgl_asc">Tanggal (Terawal)</option>
                                    <option value="tgl_desc">Tanggal (Terakhir)</option>
                                </select>
                            </div>
                        </div>

                        <div className="flex flex-wrap items-center justify-end gap-2">
                            <div className="relative">
                                <button
                                    type="button"
                                    onClick={() => setActivePopover(prev => (prev === 'columns' ? null : 'columns'))}
                                    className={`inline-flex h-8 items-center gap-1.5 rounded-md border px-2.5 text-xs font-medium transition ${
                                        activePopover === 'columns'
                                            ? 'border-slate-400 bg-slate-100 text-slate-900'
                                            : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                                    }`}
                                >
                                    <Columns3 size={13} />
                                    <span>Kolom</span>
                                </button>

                                {activePopover === 'columns' && (
                                    <div className="absolute right-0 top-full z-50 mt-1.5 w-52 max-w-[calc(100vw-2rem)] rounded-md border border-slate-200 bg-white p-2.5 shadow-xl">
                                        <div className="mb-1.5 flex items-center justify-between border-b border-slate-100 pb-1.5">
                                            <span className="text-[11px] font-semibold text-slate-700">Tampilkan Kolom</span>
                                            <button type="button" onClick={() => setActivePopover(null)} className="rounded p-0.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600">
                                                <X size={13} />
                                            </button>
                                        </div>

                                        <label className="mb-1 flex cursor-pointer items-center gap-2 rounded bg-slate-50 px-2 py-1 text-xs font-semibold text-slate-800 hover:bg-slate-100">
                                            <input
                                                type="checkbox"
                                                checked={isAllSelected}
                                                onChange={toggleAllColumns}
                                                className="h-3.5 w-3.5 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                                            />
                                            <span>All (Semua Kolom)</span>
                                        </label>

                                        <div className="space-y-0.5">
                                            {ALL_COLUMNS.map(col => (
                                                <label key={col.key} className="flex cursor-pointer items-center gap-2 rounded px-2 py-1 text-xs text-slate-700 hover:bg-slate-50">
                                                    <input
                                                        type="checkbox"
                                                        checked={Boolean(visibleCols[col.key])}
                                                        onChange={() => toggleColumn(col.key)}
                                                        className="h-3.5 w-3.5 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                                                    />
                                                    <span>{col.label}</span>
                                                </label>
                                            ))}
                                        </div>
                                    </div>
                                )}
                            </div>

                            <div className="relative">
                                <button
                                    type="button"
                                    onClick={() => setActivePopover(prev => (prev === 'export' ? null : 'export'))}
                                    className={`inline-flex h-8 items-center gap-1 rounded-md border px-2.5 text-xs font-medium transition ${
                                        activePopover === 'export'
                                            ? 'border-slate-400 bg-slate-100 text-slate-900'
                                            : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                                    }`}
                                >
                                    <Download size={13} />
                                    <span>Export</span>
                                    <ChevronDown size={12} className="text-slate-400" />
                                </button>

                                {activePopover === 'export' && (
                                    <div className="absolute right-0 top-full z-50 mt-1.5 w-48 max-w-[calc(100vw-2rem)] rounded-md border border-slate-200 bg-white py-1 shadow-xl">
                                        <div className="px-3 py-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                                            Format ({activeColumns.length} Kolom)
                                        </div>
                                        <button
                                            type="button"
                                            onClick={handleExportExcel}
                                            className="flex w-full items-center gap-2 px-3 py-1.5 text-left text-xs font-medium text-slate-700 hover:bg-slate-50"
                                        >
                                            <FileSpreadsheet size={13} className="text-emerald-600" />
                                            <span>Excel (.xls)</span>
                                        </button>
                                        <button
                                            type="button"
                                            onClick={handleExportCSV}
                                            className="flex w-full items-center gap-2 px-3 py-1.5 text-left text-xs font-medium text-slate-700 hover:bg-slate-50"
                                        >
                                            <FileText size={13} className="text-slate-500" />
                                            <span>CSV (.csv)</span>
                                        </button>
                                        <button
                                            type="button"
                                            onClick={handlePrint}
                                            className="flex w-full items-center gap-2 px-3 py-1.5 text-left text-xs font-medium text-slate-700 hover:bg-slate-50"
                                        >
                                            <Printer size={13} className="text-blue-600" />
                                            <span>Print</span>
                                        </button>
                                    </div>
                                )}
                            </div>

                            <button
                                type="button"
                                onClick={() => { setSearch(''); setSortBy('default'); setJumpNo(''); }}
                                className="inline-flex h-8 items-center justify-center gap-1.5 rounded-md border border-slate-300 bg-white px-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                            >
                                <RotateCcw size={13} />
                                <span>Reset</span>
                            </button>
                        </div>
                    </div>

                    <div className="w-full overflow-x-auto">
                        <table className="w-full table-auto border-collapse text-left text-xs">
                            <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-600">
                                <tr>
                                    <th className="w-12 px-3 py-2.5 text-center whitespace-nowrap">No</th>
                                    {activeColumns.map(col => (
                                        <th
                                            key={col.key}
                                            className={`px-3 py-2.5 ${
                                                col.key === 'tanggal' ? 'text-center whitespace-nowrap' : ''
                                            }`}
                                        >
                                            {col.label}
                                        </th>
                                    ))}
                                </tr>
                            </thead>

                            <tbody className="divide-y divide-slate-100">
                                {filtered.length === 0 ? (
                                    <tr>
                                        <td colSpan={Math.max(1, activeColumns.length) + 1} className="px-4 py-12 text-center text-xs text-slate-500">
                                            No data available in table
                                        </td>
                                    </tr>
                                ) : filtered.map((item, idx) => {
                                    const rowKey = item.id ?? idx + 1;
                                    const isHighlighted = highlightedId === rowKey;
                                    const kegiatanText = item.ur_translok || item.uraian || '-';
                                    const tanggalVal = item.tanggal || item.tgl;

                                    return (
                                        <tr
                                            key={rowKey}
                                            ref={el => { rowRefs.current[rowKey] = el; }}
                                            className={`transition-colors ${isHighlighted ? 'bg-blue-50/90' : 'hover:bg-slate-50/80'}`}
                                        >
                                            <td className="px-3 py-2.5 text-center font-mono text-[11px] font-semibold text-slate-500 whitespace-nowrap">
                                                {idx + 1}
                                            </td>
                                            {activeColumns.map(col => {
                                                if (col.key === 'nama') {
                                                    return (
                                                        <td key={col.key} className="px-3 py-2.5 font-semibold text-slate-900">
                                                            {item.nama || '-'}
                                                        </td>
                                                    );
                                                }
                                                if (col.key === 'kegiatan') {
                                                    return (
                                                        <td key={col.key} className="max-w-xl px-3 py-2.5 text-slate-800">
                                                            {kegiatanText}
                                                        </td>
                                                    );
                                                }
                                                if (col.key === 'tanggal') {
                                                    return (
                                                        <td key={col.key} className="px-3 py-2.5 text-center font-mono text-[11px] font-medium text-slate-700 whitespace-nowrap">
                                                            {dateLabel(tanggalVal)}
                                                        </td>
                                                    );
                                                }
                                                return null;
                                            })}
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 rounded-b-lg border-t border-slate-200 bg-slate-50/50 px-3 py-2 text-xs text-slate-600">
                        <span>
                            Menampilkan {filtered.length} dari {sourceRows.length} data
                        </span>

                        <form onSubmit={handleJumpSubmit} className="flex items-center gap-1.5 print:hidden">
                            <label htmlFor="jump-no-view" className="text-[11px] font-medium text-slate-600">
                                Ke No:
                            </label>
                            <input
                                id="jump-no-view"
                                type="text"
                                inputMode="numeric"
                                value={jumpNo}
                                onChange={handleJumpChange}
                                placeholder={filtered.length > 0 ? `1-${filtered.length}` : '0'}
                                disabled={filtered.length === 0}
                                className="h-7 w-16 rounded border border-slate-300 bg-white px-2 text-center font-mono text-xs font-semibold text-slate-800 outline-none focus:border-blue-600 focus:ring-1 focus:ring-blue-600 disabled:bg-slate-100 disabled:text-slate-400"
                            />
                        </form>
                    </div>
                </div>
            </div>
        </AuthenticatedLayout>
    );
}

import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Head } from '@inertiajs/react';
import AuthenticatedLayout from '@/Components/Layout/AuthenticatedLayout';
import CustomSelect from '@/Components/CustomSelect';
import {
    Search,
    Image as ImageIcon,
    FileText,
    Download,
    Eye,
    X,
    MapPin,
    RotateCcw,
    FolderArchive,
    ExternalLink,
    Columns3,
    ChevronRight,
} from 'lucide-react';

const formatWaktuSingkat = (tgl) => {
    if (!tgl) return '-';
    const d = new Date(tgl);
    if (Number.isNaN(d.getTime())) return String(tgl);
    return d.toLocaleDateString('id-ID', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
    });
};

const formatJam = (tgl) => {
    if (!tgl) return '';
    const d = new Date(tgl);
    if (Number.isNaN(d.getTime())) return '';
    return d.toLocaleTimeString('id-ID', {
        hour: '2-digit',
        minute: '2-digit',
    });
};

const ALL_COLUMNS = [
    { key: 'waktu', label: 'Tanggal', defaultVisible: true },
    { key: 'jenis', label: 'Jenis', defaultVisible: true },
    { key: 'kegiatan', label: 'Kegiatan & Catatan', defaultVisible: true },
    { key: 'pelapor', label: 'Pelapor', defaultVisible: true },
    { key: 'lampiran', label: 'Lampiran', defaultVisible: true },
];

export default function DokumentasiAndroid({ auth, laporans = [], timOptions = [], tahunAktif }) {
    const [pencarian, setPencarian] = useState('');
    const [filterTim, setFilterTim] = useState('');
    const [filterJenis, setFilterJenis] = useState('semua');
    const [jumpNo, setJumpNo] = useState('');
    const [highlightedId, setHighlightedId] = useState(null);
    const [colOpen, setColOpen] = useState(false);
    const [selectedLaporan, setSelectedLaporan] = useState(null);
    const [previewMedia, setPreviewMedia] = useState(null);

    const toolbarRef = useRef(null);
    const rowRefs = useRef({});

    const [visibleCols, setVisibleCols] = useState(() =>
        Object.fromEntries(ALL_COLUMNS.map((c) => [c.key, c.defaultVisible]))
    );

    useEffect(() => {
        const handleClickOutside = (e) => {
            if (toolbarRef.current && !toolbarRef.current.contains(e.target)) {
                setColOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    useEffect(() => {
        const handleKeyDown = (e) => {
            if (e.key === 'Escape') {
                if (previewMedia) {
                    setPreviewMedia(null);
                } else if (selectedLaporan) {
                    setSelectedLaporan(null);
                }
            }
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [previewMedia, selectedLaporan]);

    const filterTimList = useMemo(
        () => [
            { value: '', label: 'Semua Tim' },
            ...timOptions.map((t) => ({
                value: String(t.id),
                label: t.nama_tim,
            })),
        ],
        [timOptions]
    );

    const counts = useMemo(() => {
        let translok = 0;
        let penugasan = 0;
        for (const item of laporans) {
            if (item.is_translok) translok += 1;
            else penugasan += 1;
        }
        return {
            semua: laporans.length,
            translok,
            non_translok: penugasan,
        };
    }, [laporans]);

    const daftar = useMemo(() => {
        const q = pencarian.trim().toLowerCase();
        return laporans.filter((item) => {
            const matchQ =
                !q ||
                [
                    item.nama_kegiatan,
                    item.nama_pelapor,
                    item.nip_pelapor,
                    item.lokasi,
                    item.catatan,
                    item.nama_tim,
                ].some((v) => String(v ?? '').toLowerCase().includes(q));

            const matchTim = !filterTim || String(item.tim_id ?? '') === String(filterTim);
            const isTranslok = Boolean(item.is_translok);
            const matchJenis =
                filterJenis === 'semua' ||
                (filterJenis === 'translok' && isTranslok) ||
                (filterJenis === 'non_translok' && !isTranslok);

            return matchQ && matchTim && matchJenis;
        });
    }, [laporans, pencarian, filterTim, filterJenis]);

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

    const jumpToNumber = (rawNo) => {
        const targetNo = Number(rawNo);
        if (!targetNo || targetNo < 1 || targetNo > daftar.length) return;
        const targetItem = daftar[targetNo - 1];
        if (!targetItem) return;

        setHighlightedId(targetItem.id);
        const el = rowRefs.current[targetItem.id];
        if (el) {
            el.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        }
        window.clearTimeout(jumpToNumber._timer);
        jumpToNumber._timer = window.setTimeout(() => {
            setHighlightedId((prev) => (prev === targetItem.id ? null : prev));
        }, 1500);
    };

    const handleJumpChange = (e) => {
        const val = e.target.value.replace(/\D/g, '');
        setJumpNo(val);
        if (val) jumpToNumber(val);
    };

    const handleJumpSubmit = (e) => {
        e.preventDefault();
        if (!jumpNo || daftar.length === 0) return;
        const targetNo = Math.min(Math.max(1, Number(jumpNo)), daftar.length);
        setJumpNo(String(targetNo));
        jumpToNumber(targetNo);
    };

    const hasActiveFilter = pencarian !== '' || filterTim !== '' || filterJenis !== 'semua';

    return (
        <AuthenticatedLayout user={auth?.user}>
            <Head title="Dokumentasi Pelaporan Android" />

            <div className="flex h-[calc(100vh-4.5rem)] w-full max-w-full flex-col gap-3">
                {/* Baris Judul Ringkas */}
                <div className="flex shrink-0 flex-wrap items-baseline justify-between gap-2">
                    <div className="flex items-baseline gap-2.5">
                        <h1 className="text-[15px] font-semibold tracking-tight text-slate-900">
                            Dokumentasi Pelaporan Android
                        </h1>
                        {tahunAktif && (
                            <span className="font-mono text-xs font-medium text-slate-500">
                                / {tahunAktif}
                            </span>
                        )}
                    </div>
                    <span className="text-[11px] text-slate-500">
                        Arsip bukti foto &amp; laporan lapangan dari aplikasi mobile
                    </span>
                </div>

                {/* Container Tabel Utama */}
                <section className="flex min-h-0 flex-1 flex-col rounded-md border border-slate-200 bg-white">
                    {/* Toolbar Kontrol */}
                    <div
                        ref={toolbarRef}
                        className="flex shrink-0 flex-col gap-2 border-b border-slate-200 px-3 py-2.5 lg:flex-row lg:items-center lg:justify-between"
                    >
                        {/* Kiri: Segmented Tab Jenis + Search + Tim */}
                        <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2">
                            {/* Segmented Control Jenis */}
                            <div className="inline-flex h-8 shrink-0 rounded-md border border-slate-200 bg-slate-100/80 p-0.5 text-xs">
                                {[
                                    { id: 'semua', label: 'Semua', count: counts.semua },
                                    { id: 'translok', label: 'Translok', count: counts.translok },
                                    { id: 'non_translok', label: 'Penugasan', count: counts.non_translok },
                                ].map((tab) => {
                                    const active = filterJenis === tab.id;
                                    return (
                                        <button
                                            key={tab.id}
                                            type="button"
                                            onClick={() => setFilterJenis(tab.id)}
                                            className={`inline-flex items-center gap-1.5 rounded-[5px] px-2.5 font-medium transition ${
                                                active
                                                    ? 'bg-white text-slate-900 shadow-2xs'
                                                    : 'text-slate-600 hover:text-slate-900'
                                            }`}
                                        >
                                            <span>{tab.label}</span>
                                            <span
                                                className={`font-mono text-[10px] ${
                                                    active ? 'text-slate-700' : 'text-slate-400'
                                                }`}
                                            >
                                                {tab.count}
                                            </span>
                                        </button>
                                    );
                                })}
                            </div>

                            {/* Input Cari */}
                            <div className="relative min-w-[200px] flex-1">
                                <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                                <input
                                    type="search"
                                    value={pencarian}
                                    onChange={(e) => setPencarian(e.target.value)}
                                    placeholder="Cari kegiatan, pelapor, NIP, lokasi..."
                                    className="h-8 w-full rounded-md border border-slate-300 bg-white pl-8 pr-2.5 text-xs text-slate-800 placeholder:text-slate-400 outline-none transition focus:border-slate-500 focus:ring-1 focus:ring-slate-500"
                                />
                            </div>

                            {/* Dropdown Tim */}
                            <CustomSelect
                                value={filterTim}
                                onChange={setFilterTim}
                                options={filterTimList}
                                placeholder="Semua Tim"
                                className="w-full sm:w-48 shrink-0"
                                searchable
                            />
                        </div>

                        {/* Kanan: Kolom & Reset */}
                        <div className="flex shrink-0 items-center justify-end gap-1.5">
                            <div className="relative">
                                <button
                                    type="button"
                                    onClick={() => setColOpen((prev) => !prev)}
                                    className={`inline-flex h-8 items-center gap-1.5 rounded-md border px-2.5 text-xs font-medium transition ${
                                        colOpen
                                            ? 'border-slate-400 bg-slate-100 text-slate-900'
                                            : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                                    }`}
                                >
                                    <Columns3 className="h-3.5 w-3.5 text-slate-500" />
                                    <span>Kolom</span>
                                </button>

                                {colOpen && (
                                    <div className="absolute right-0 top-full z-50 mt-1 w-48 rounded-md border border-slate-200 bg-white p-2 shadow-lg">
                                        <div className="mb-1 flex items-center justify-between border-b border-slate-100 pb-1">
                                            <span className="text-[11px] font-semibold text-slate-600">
                                                Kolom Tabel
                                            </span>
                                            <button
                                                type="button"
                                                onClick={() => setColOpen(false)}
                                                className="rounded p-0.5 text-slate-400 hover:text-slate-600"
                                            >
                                                <X className="h-3 w-3" />
                                            </button>
                                        </div>

                                        <label className="mb-1 flex cursor-pointer items-center gap-2 rounded px-1.5 py-1 text-xs font-medium text-slate-800 hover:bg-slate-50">
                                            <input
                                                type="checkbox"
                                                checked={isAllSelected}
                                                onChange={toggleAllColumns}
                                                className="h-3.5 w-3.5 rounded border-slate-300 text-slate-800 focus:ring-slate-500"
                                            />
                                            <span>Semua Kolom</span>
                                        </label>

                                        <div className="space-y-0.5">
                                            {ALL_COLUMNS.map((col) => (
                                                <label
                                                    key={col.key}
                                                    className="flex cursor-pointer items-center gap-2 rounded px-1.5 py-1 text-xs text-slate-700 hover:bg-slate-50"
                                                >
                                                    <input
                                                        type="checkbox"
                                                        checked={Boolean(visibleCols[col.key])}
                                                        onChange={() => toggleColumn(col.key)}
                                                        className="h-3.5 w-3.5 rounded border-slate-300 text-slate-800 focus:ring-slate-500"
                                                    />
                                                    <span>{col.label}</span>
                                                </label>
                                            ))}
                                        </div>
                                    </div>
                                )}
                            </div>

                            {hasActiveFilter && (
                                <button
                                    type="button"
                                    onClick={() => {
                                        setPencarian('');
                                        setFilterTim('');
                                        setFilterJenis('semua');
                                        setJumpNo('');
                                    }}
                                    className="inline-flex h-8 items-center gap-1 rounded-md border border-slate-300 bg-white px-2.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50"
                                >
                                    <RotateCcw className="h-3 w-3 text-slate-500" />
                                    <span>Reset</span>
                                </button>
                            )}
                        </div>
                    </div>

                    {/* List Mobile (< 640px) */}
                    <div className="min-h-0 flex-1 divide-y divide-slate-200 overflow-y-auto sm:hidden">
                        {daftar.length === 0 ? (
                            <div className="px-4 py-14 text-center text-xs text-slate-500">
                                Tidak ada data pelaporan yang sesuai filter.
                            </div>
                        ) : (
                            daftar.map((item, idx) => {
                                const dokumen = Array.isArray(item.dokumen) ? item.dokumen : [];
                                return (
                                    <div key={item.id} className="space-y-2 p-3 text-xs">
                                        <div className="flex items-center justify-between gap-2 text-[11px] text-slate-500">
                                            <div className="flex items-center gap-2">
                                                <span className="font-mono text-slate-400">#{idx + 1}</span>
                                                <span className="inline-flex items-center gap-1.5 font-medium text-slate-700">
                                                    <span
                                                        className={`h-1.5 w-1.5 rounded-full ${
                                                            item.is_translok ? 'bg-amber-500' : 'bg-blue-600'
                                                        }`}
                                                    />
                                                    {item.is_translok ? 'Translok' : 'Penugasan'}
                                                </span>
                                            </div>
                                            <span className="font-mono">
                                                {formatWaktuSingkat(item.tanggal_laporan)} {formatJam(item.tanggal_laporan)}
                                            </span>
                                        </div>

                                        <div>
                                            <div className="font-semibold text-slate-900">{item.nama_kegiatan}</div>
                                            <div className="mt-0.5 text-[11px] text-slate-600">
                                                {item.nama_pelapor || '-'}
                                                {item.nama_tim ? ` · ${item.nama_tim}` : ''}
                                            </div>
                                        </div>

                                        {item.catatan && (
                                            <p className="line-clamp-2 text-[11px] text-slate-600">{item.catatan}</p>
                                        )}

                                        <div className="flex flex-wrap items-center gap-1.5 pt-1">
                                            <button
                                                type="button"
                                                onClick={() => setSelectedLaporan(item)}
                                                className="inline-flex h-7 items-center gap-1 rounded border border-slate-300 bg-white px-2.5 text-[11px] font-medium text-slate-700 hover:bg-slate-50"
                                            >
                                                <Eye className="h-3 w-3" />
                                                <span>Detail ({dokumen.length})</span>
                                            </button>

                                            <a
                                                href={item.pdf_url}
                                                className="inline-flex h-7 items-center gap-1 rounded border border-slate-300 bg-white px-2.5 text-[11px] font-medium text-slate-700 hover:bg-slate-50"
                                            >
                                                <FileText className="h-3 w-3 text-rose-600" />
                                                <span>PDF</span>
                                            </a>

                                            {dokumen.length === 1 && (
                                                <a
                                                    href={dokumen[0].download_url}
                                                    className="inline-flex h-7 items-center gap-1 rounded border border-slate-300 bg-white px-2.5 text-[11px] font-medium text-slate-700 hover:bg-slate-50"
                                                >
                                                    <Download className="h-3 w-3 text-emerald-600" />
                                                    <span>Foto</span>
                                                </a>
                                            )}

                                            {dokumen.length > 1 && (
                                                <a
                                                    href={item.zip_url}
                                                    className="inline-flex h-7 items-center gap-1 rounded border border-slate-300 bg-white px-2.5 text-[11px] font-medium text-slate-700 hover:bg-slate-50"
                                                >
                                                    <FolderArchive className="h-3 w-3 text-emerald-600" />
                                                    <span>ZIP ({dokumen.length})</span>
                                                </a>
                                            )}
                                        </div>
                                    </div>
                                );
                            })
                        )}
                    </div>

                    {/* Tabel Desktop & Tablet (>= 640px) */}
                    <div className="hidden min-h-0 flex-1 overflow-auto sm:block">
                        <table className="w-full table-auto border-collapse text-left text-xs">
                            <thead className="sticky top-0 z-10 border-b border-slate-200 bg-slate-50 text-[11px] font-semibold text-slate-600">
                                <tr>
                                    <th className="w-11 px-3 py-2 text-center whitespace-nowrap">No</th>
                                    {activeColumns.map((col) => (
                                        <th
                                            key={col.key}
                                            className={`px-3 py-2 ${
                                                col.key === 'kegiatan' ? '' : 'whitespace-nowrap'
                                            }`}
                                        >
                                            {col.label}
                                        </th>
                                    ))}
                                    <th className="px-3 py-2 text-right whitespace-nowrap">Unduh / Detail</th>
                                </tr>
                            </thead>

                            <tbody className="divide-y divide-slate-100">
                                {daftar.length === 0 ? (
                                    <tr>
                                        <td
                                            colSpan={Math.max(1, activeColumns.length) + 2}
                                            className="px-4 py-16 text-center text-xs text-slate-500"
                                        >
                                            Tidak ada data pelaporan yang sesuai filter.
                                        </td>
                                    </tr>
                                ) : (
                                    daftar.map((item, idx) => {
                                        const dokumen = Array.isArray(item.dokumen) ? item.dokumen : [];
                                        const firstImage = dokumen.find((d) => !d.is_pdf);
                                        const isHighlighted = highlightedId === item.id;
                                        const isSelected = selectedLaporan?.id === item.id;

                                        return (
                                            <tr
                                                key={item.id}
                                                ref={(el) => {
                                                    rowRefs.current[item.id] = el;
                                                }}
                                                className={`transition-colors ${
                                                    isHighlighted || isSelected
                                                        ? 'bg-blue-50/70'
                                                        : 'hover:bg-slate-50'
                                                }`}
                                            >
                                                <td className="px-3 py-2 text-center font-mono text-[11px] text-slate-400 whitespace-nowrap">
                                                    {idx + 1}
                                                </td>

                                                {activeColumns.map((col) => {
                                                    if (col.key === 'waktu') {
                                                        return (
                                                            <td
                                                                key={col.key}
                                                                className="px-3 py-2 whitespace-nowrap text-[11px] text-slate-700"
                                                            >
                                                                <div className="font-medium">
                                                                    {formatWaktuSingkat(item.tanggal_laporan)}
                                                                </div>
                                                                <div className="font-mono text-[10px] text-slate-400">
                                                                    {formatJam(item.tanggal_laporan)}
                                                                </div>
                                                            </td>
                                                        );
                                                    }

                                                    if (col.key === 'jenis') {
                                                        return (
                                                            <td key={col.key} className="px-3 py-2 whitespace-nowrap">
                                                                <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-slate-700">
                                                                    <span
                                                                        className={`h-1.5 w-1.5 rounded-full ${
                                                                            item.is_translok
                                                                                ? 'bg-amber-500'
                                                                                : 'bg-blue-600'
                                                                        }`}
                                                                    />
                                                                    {item.is_translok ? 'Translok' : 'Penugasan'}
                                                                </span>
                                                            </td>
                                                        );
                                                    }

                                                    if (col.key === 'kegiatan') {
                                                        return (
                                                            <td key={col.key} className="px-3 py-2">
                                                                <button
                                                                    type="button"
                                                                    onClick={() => setSelectedLaporan(item)}
                                                                    className="text-left font-medium text-slate-900 hover:text-blue-700 hover:underline"
                                                                >
                                                                    {item.nama_kegiatan}
                                                                </button>

                                                                <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-slate-500">
                                                                    {item.nama_tim && <span>{item.nama_tim}</span>}
                                                                    {item.nama_tim && item.lokasi && <span>·</span>}
                                                                    {item.lokasi && (
                                                                        <span className="inline-flex items-center gap-0.5">
                                                                            <MapPin className="h-3 w-3 shrink-0 text-slate-400" />
                                                                            <span>{item.lokasi}</span>
                                                                        </span>
                                                                    )}
                                                                </div>

                                                                {item.catatan && (
                                                                    <p className="mt-0.5 line-clamp-1 max-w-xl text-[11px] text-slate-500">
                                                                        {item.catatan}
                                                                    </p>
                                                                )}
                                                            </td>
                                                        );
                                                    }

                                                    if (col.key === 'pelapor') {
                                                        return (
                                                            <td key={col.key} className="px-3 py-2 whitespace-nowrap">
                                                                <div className="font-medium text-slate-800">
                                                                    {item.nama_pelapor || '-'}
                                                                </div>
                                                                {item.nip_pelapor && (
                                                                    <div className="font-mono text-[10px] text-slate-400">
                                                                        {item.nip_pelapor}
                                                                    </div>
                                                                )}
                                                            </td>
                                                        );
                                                    }

                                                    if (col.key === 'lampiran') {
                                                        return (
                                                            <td key={col.key} className="px-3 py-2 whitespace-nowrap">
                                                                {dokumen.length === 0 ? (
                                                                    <span className="text-[11px] text-slate-400">-</span>
                                                                ) : (
                                                                    <button
                                                                        type="button"
                                                                        onClick={() => setSelectedLaporan(item)}
                                                                        className="group inline-flex items-center gap-2 rounded border border-slate-200 bg-slate-50/70 pr-2 text-[11px] font-medium text-slate-700 transition hover:border-slate-300 hover:bg-slate-100"
                                                                    >
                                                                        {firstImage ? (
                                                                            <img
                                                                                src={firstImage.preview_url}
                                                                                alt=""
                                                                                loading="lazy"
                                                                                className="h-6 w-6 rounded-l object-cover"
                                                                            />
                                                                        ) : (
                                                                            <span className="flex h-6 w-6 items-center justify-center rounded-l bg-slate-200/70 text-slate-500">
                                                                                <FileText className="h-3.5 w-3.5" />
                                                                            </span>
                                                                        )}
                                                                        <span>{dokumen.length} file</span>
                                                                    </button>
                                                                )}
                                                            </td>
                                                        );
                                                    }

                                                    return null;
                                                })}

                                                <td className="px-3 py-2 text-right whitespace-nowrap">
                                                    <div className="inline-flex items-center justify-end gap-1">
                                                        <button
                                                            type="button"
                                                            onClick={() => setSelectedLaporan(item)}
                                                            className="inline-flex h-7 items-center gap-1 rounded border border-slate-300 bg-white px-2 text-[11px] font-medium text-slate-700 transition hover:bg-slate-50"
                                                            title="Buka Detail Laporan"
                                                        >
                                                            <span>Detail</span>
                                                            <ChevronRight className="h-3 w-3 text-slate-400" />
                                                        </button>

                                                        <a
                                                            href={item.pdf_url}
                                                            className="inline-flex h-7 items-center gap-1 rounded border border-slate-300 bg-white px-2 text-[11px] font-medium text-slate-700 transition hover:bg-slate-50"
                                                            title="Unduh Laporan PDF"
                                                        >
                                                            <FileText className="h-3 w-3 text-rose-600" />
                                                            <span>PDF</span>
                                                        </a>

                                                        {dokumen.length === 1 && (
                                                            <a
                                                                href={dokumen[0].download_url}
                                                                className="inline-flex h-7 items-center gap-1 rounded border border-slate-300 bg-white px-2 text-[11px] font-medium text-slate-700 transition hover:bg-slate-50"
                                                                title="Unduh Foto"
                                                            >
                                                                <Download className="h-3 w-3 text-emerald-600" />
                                                                <span>Foto</span>
                                                            </a>
                                                        )}

                                                        {dokumen.length > 1 && (
                                                            <a
                                                                href={item.zip_url}
                                                                className="inline-flex h-7 items-center gap-1 rounded border border-slate-300 bg-white px-2 text-[11px] font-medium text-slate-700 transition hover:bg-slate-50"
                                                                title="Unduh Semua Lampiran (ZIP)"
                                                            >
                                                                <FolderArchive className="h-3 w-3 text-emerald-600" />
                                                                <span>ZIP</span>
                                                            </a>
                                                        )}
                                                    </div>
                                                </td>
                                            </tr>
                                        );
                                    })
                                )}
                            </tbody>
                        </table>
                    </div>

                    {/* Footer Status Bar */}
                    <div className="flex shrink-0 items-center justify-between gap-2 border-t border-slate-200 bg-slate-50 px-3 py-1.5 text-[11px] text-slate-600">
                        <div>
                            Menampilkan <span className="font-semibold text-slate-900">{daftar.length}</span> dari{' '}
                            <span className="font-semibold text-slate-900">{laporans.length}</span> laporan
                        </div>

                        <form onSubmit={handleJumpSubmit} className="hidden items-center gap-1.5 sm:flex">
                            <label htmlFor="jump-no-laporan" className="text-slate-500">
                                Ke baris:
                            </label>
                            <input
                                id="jump-no-laporan"
                                type="text"
                                inputMode="numeric"
                                value={jumpNo}
                                onChange={handleJumpChange}
                                placeholder={daftar.length > 0 ? `1–${daftar.length}` : '0'}
                                disabled={daftar.length === 0}
                                className="h-6 w-14 rounded border border-slate-300 bg-white px-1.5 text-center font-mono text-[11px] text-slate-800 outline-none focus:border-slate-500 disabled:bg-slate-100 disabled:text-slate-400"
                            />
                        </form>
                    </div>
                </section>
            </div>

            {/* Slide-Over Drawer Detail Laporan */}
            {selectedLaporan &&
                typeof document !== 'undefined' &&
                createPortal(
                    <div className="fixed inset-0 z-[9990] flex justify-end bg-slate-950/35">
                        <div
                            className="flex-1"
                            onClick={() => setSelectedLaporan(null)}
                            aria-hidden="true"
                        />
                        <aside className="flex h-full w-full max-w-2xl flex-col border-l border-slate-200 bg-white shadow-2xl">
                            {/* Header Drawer */}
                            <div className="flex shrink-0 items-start justify-between gap-3 border-b border-slate-200 px-4 py-3">
                                <div className="min-w-0">
                                    <div className="flex items-center gap-2 text-[11px] text-slate-500">
                                        <span className="inline-flex items-center gap-1.5 font-medium text-slate-700">
                                            <span
                                                className={`h-1.5 w-1.5 rounded-full ${
                                                    selectedLaporan.is_translok ? 'bg-amber-500' : 'bg-blue-600'
                                                }`}
                                            />
                                            {selectedLaporan.is_translok ? 'Translok' : 'Penugasan'}
                                        </span>
                                        <span>·</span>
                                        <span className="font-mono">ID #{selectedLaporan.id}</span>
                                    </div>
                                    <h2 className="mt-0.5 text-sm font-semibold text-slate-900">
                                        {selectedLaporan.nama_kegiatan}
                                    </h2>
                                </div>

                                <div className="flex shrink-0 items-center gap-1.5">
                                    <a
                                        href={`${selectedLaporan.pdf_url}?inline=1`}
                                        target="_blank"
                                        rel="noreferrer"
                                        className="inline-flex h-7 items-center gap-1 rounded border border-slate-300 bg-white px-2 text-[11px] font-medium text-slate-700 hover:bg-slate-50"
                                    >
                                        <ExternalLink className="h-3 w-3" />
                                        <span>Pratinjau PDF</span>
                                    </a>
                                    <a
                                        href={selectedLaporan.pdf_url}
                                        className="inline-flex h-7 items-center gap-1 rounded bg-slate-900 px-2.5 text-[11px] font-medium text-white hover:bg-slate-800"
                                    >
                                        <Download className="h-3 w-3" />
                                        <span>PDF</span>
                                    </a>
                                    <button
                                        type="button"
                                        onClick={() => setSelectedLaporan(null)}
                                        className="ml-1 rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                                    >
                                        <X className="h-4 w-4" />
                                    </button>
                                </div>
                            </div>

                            {/* Isi Drawer */}
                            <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-4 text-xs">
                                {/* Metadata Ringkas Key-Value */}
                                <dl className="grid grid-cols-1 gap-x-4 gap-y-2.5 rounded-md border border-slate-200 bg-slate-50/70 p-3 sm:grid-cols-2">
                                    <div>
                                        <dt className="text-[11px] text-slate-500">Pelapor</dt>
                                        <dd className="mt-0.5 font-medium text-slate-900">
                                            {selectedLaporan.nama_pelapor || '-'}
                                            {selectedLaporan.nip_pelapor && (
                                                <span className="ml-1.5 font-mono text-[11px] font-normal text-slate-500">
                                                    ({selectedLaporan.nip_pelapor})
                                                </span>
                                            )}
                                        </dd>
                                    </div>
                                    <div>
                                        <dt className="text-[11px] text-slate-500">Tim Kerja</dt>
                                        <dd className="mt-0.5 font-medium text-slate-900">
                                            {selectedLaporan.nama_tim || '-'}
                                        </dd>
                                    </div>
                                    <div>
                                        <dt className="text-[11px] text-slate-500">Waktu Lapor</dt>
                                        <dd className="mt-0.5 font-mono text-[11px] font-medium text-slate-900">
                                            {formatWaktuSingkat(selectedLaporan.tanggal_laporan)}{' '}
                                            {formatJam(selectedLaporan.tanggal_laporan)}
                                        </dd>
                                    </div>
                                    <div>
                                        <dt className="text-[11px] text-slate-500">Periode &amp; Lokasi</dt>
                                        <dd className="mt-0.5 font-medium text-slate-900">
                                            {selectedLaporan.tanggal_mulai || '-'} s.d.{' '}
                                            {selectedLaporan.tanggal_selesai || '-'}
                                            {selectedLaporan.lokasi ? ` · ${selectedLaporan.lokasi}` : ''}
                                        </dd>
                                    </div>
                                </dl>

                                {/* Catatan */}
                                <div>
                                    <div className="mb-1 text-[11px] font-semibold text-slate-700">
                                        Catatan Lapangan
                                    </div>
                                    <div className="whitespace-pre-line rounded-md border border-slate-200 bg-white p-3 leading-relaxed text-slate-800">
                                        {selectedLaporan.catatan || 'Tidak ada catatan.'}
                                    </div>
                                </div>

                                {/* Daftar Lampiran */}
                                <div>
                                    <div className="mb-2 flex items-center justify-between">
                                        <span className="text-[11px] font-semibold text-slate-700">
                                            Lampiran ({(selectedLaporan.dokumen || []).length})
                                        </span>
                                        {(selectedLaporan.dokumen || []).length > 1 && (
                                            <a
                                                href={selectedLaporan.zip_url}
                                                className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-700 hover:text-slate-900 hover:underline"
                                            >
                                                <FolderArchive className="h-3.5 w-3.5 text-emerald-600" />
                                                <span>Unduh Semua (ZIP)</span>
                                            </a>
                                        )}
                                    </div>

                                    {(selectedLaporan.dokumen || []).length === 0 ? (
                                        <div className="rounded-md border border-slate-200 py-8 text-center text-[11px] text-slate-400">
                                            Tidak ada lampiran foto atau dokumen.
                                        </div>
                                    ) : (
                                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                                            {selectedLaporan.dokumen.map((doc) => (
                                                <div
                                                    key={doc.id}
                                                    className="flex flex-col overflow-hidden rounded-md border border-slate-200 bg-white"
                                                >
                                                    <button
                                                        type="button"
                                                        onClick={() => setPreviewMedia(doc)}
                                                        className="relative flex h-40 w-full items-center justify-center overflow-hidden bg-slate-100"
                                                    >
                                                        {doc.is_pdf ? (
                                                            <div className="flex flex-col items-center gap-1 text-slate-600">
                                                                <FileText className="h-8 w-8 text-rose-600" />
                                                                <span className="text-[11px] font-medium">PDF</span>
                                                            </div>
                                                        ) : (
                                                            <img
                                                                src={doc.preview_url}
                                                                alt={doc.nama_file}
                                                                loading="lazy"
                                                                className="h-full w-full object-cover transition duration-150 hover:opacity-90"
                                                            />
                                                        )}
                                                    </button>

                                                    <div className="flex items-center justify-between gap-2 border-t border-slate-100 px-2.5 py-2">
                                                        <div className="min-w-0">
                                                            <p
                                                                className="truncate text-[11px] font-medium text-slate-800"
                                                                title={doc.nama_file}
                                                            >
                                                                {doc.nama_file}
                                                            </p>
                                                            {doc.latitude && doc.longitude && (
                                                                <a
                                                                    href={`https://www.google.com/maps?q=${doc.latitude},${doc.longitude}`}
                                                                    target="_blank"
                                                                    rel="noreferrer"
                                                                    className="inline-flex items-center gap-1 font-mono text-[10px] text-slate-500 hover:text-blue-600 hover:underline"
                                                                >
                                                                    <MapPin className="h-2.5 w-2.5" />
                                                                    <span>
                                                                        {Number(doc.latitude).toFixed(5)},{' '}
                                                                        {Number(doc.longitude).toFixed(5)}
                                                                    </span>
                                                                </a>
                                                            )}
                                                        </div>

                                                        <div className="flex shrink-0 items-center gap-1">
                                                            <button
                                                                type="button"
                                                                onClick={() => setPreviewMedia(doc)}
                                                                className="inline-flex h-6 w-6 items-center justify-center rounded border border-slate-200 text-slate-600 hover:bg-slate-50"
                                                                title="Perbesar"
                                                            >
                                                                <Eye className="h-3 w-3" />
                                                            </button>
                                                            <a
                                                                href={doc.download_url}
                                                                className="inline-flex h-6 w-6 items-center justify-center rounded border border-slate-200 text-slate-600 hover:bg-slate-50"
                                                                title="Unduh"
                                                            >
                                                                <Download className="h-3 w-3" />
                                                            </a>
                                                        </div>
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    )}
                                </div>
                            </div>
                        </aside>
                    </div>,
                    document.body
                )}

            {/* Lightbox Preview Fullscreen */}
            {previewMedia &&
                typeof document !== 'undefined' &&
                createPortal(
                    <div className="fixed inset-0 z-[9999] flex flex-col bg-slate-950/95 p-3">
                        <div className="flex shrink-0 items-center justify-between gap-3 border-b border-slate-800 pb-2 text-white">
                            <span className="truncate text-xs font-medium">{previewMedia.nama_file}</span>
                            <div className="flex shrink-0 items-center gap-2">
                                <a
                                    href={previewMedia.download_url}
                                    className="inline-flex h-7 items-center gap-1.5 rounded bg-white px-2.5 text-xs font-medium text-slate-900 hover:bg-slate-100"
                                >
                                    <Download className="h-3.5 w-3.5" />
                                    <span>Unduh</span>
                                </a>
                                <button
                                    type="button"
                                    onClick={() => setPreviewMedia(null)}
                                    className="rounded p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
                                >
                                    <X className="h-4 w-4" />
                                </button>
                            </div>
                        </div>
                        <div className="flex min-h-0 flex-1 items-center justify-center pt-3">
                            {previewMedia.is_pdf ? (
                                <iframe
                                    src={previewMedia.preview_url}
                                    title={previewMedia.nama_file}
                                    className="h-full w-full max-w-5xl rounded bg-white"
                                />
                            ) : (
                                <img
                                    src={previewMedia.preview_url}
                                    alt={previewMedia.nama_file}
                                    className="max-h-full max-w-full object-contain"
                                />
                            )}
                        </div>
                    </div>,
                    document.body
                )}
        </AuthenticatedLayout>
    );
}
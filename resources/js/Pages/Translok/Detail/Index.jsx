import { useEffect, useMemo, useRef, useState } from 'react';
import { Head, router, useForm } from '@inertiajs/react';
import AuthenticatedLayout from '@/Components/Layout/AuthenticatedLayout';
import {
    CalendarPlus,
    Search,
    Trash2,
    X,
    AlertTriangle,
    RefreshCcw,
    Columns3,
    Info,
} from 'lucide-react';

const months = [
    'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
    'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember',
];

const weekdays = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'];

const ALL_COLUMNS = [
    { key: 'pegawai', label: 'Pegawai', defaultVisible: true },
    { key: 'kegiatan', label: 'Kegiatan Translok', defaultVisible: true },
    { key: 'periode', label: 'Masa Berlaku', defaultVisible: true },
    { key: 'realisasi', label: 'Realisasi', defaultVisible: true },
];

const dateText = value => value
    ? new Date(`${value}T00:00:00`).toLocaleDateString('id-ID', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
    })
    : '-';

const dateIndoFull = value => value
    ? new Date(`${value}T00:00:00`).toLocaleDateString('id-ID', {
        weekday: 'long',
        day: '2-digit',
        month: 'long',
        year: 'numeric',
    })
    : '-';

const fieldClass = 'w-full min-w-0 rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-800 outline-none transition focus:border-blue-600 focus:ring-1 focus:ring-blue-600';

export default function Index({
    alokasi = [],
    liburNasional = [],
    tanggalOff = [],
    tahun,
    bulan,
}) {
    const [search, setSearch] = useState('');
    const [jumpNo, setJumpNo] = useState('');
    const [highlightedId, setHighlightedId] = useState(null);
    const [colOpen, setColOpen] = useState(false);
    const toolbarRef = useRef(null);
    const rowRefs = useRef({});
    const hoverTimerRef = useRef(null);

    const [visibleCols, setVisibleCols] = useState(() =>
        Object.fromEntries(ALL_COLUMNS.map(c => [c.key, c.defaultVisible]))
    );

    const [selectedId, setSelectedId] = useState(null);
    const [availability, setAvailability] = useState([]);
    const [loading, setLoading] = useState(false);
    const [loadError, setLoadError] = useState('');
    const [selectedDate, setSelectedDate] = useState('');
    const [hoveredDate, setHoveredDate] = useState(null);
    const [holidayPopup, setHolidayPopup] = useState(null);
    const [cancelItem, setCancelItem] = useState(null);
    const [cancelError, setCancelError] = useState('');
    const [cancelBusy, setCancelBusy] = useState(false);

    const { data, setData, post, processing, errors, clearErrors } = useForm({
        translok_alokasi_id: '',
        tanggal: '',
        catatan: '',
    });

    useEffect(() => {
        const handleClickOutside = e => {
            if (toolbarRef.current && !toolbarRef.current.contains(e.target)) {
                setColOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    useEffect(() => {
        return () => {
            if (hoverTimerRef.current) window.clearTimeout(hoverTimerRef.current);
        };
    }, []);

    const items = Array.isArray(alokasi) ? alokasi : [];
    const selected = items.find(item => item.id === selectedId) || null;

    const filtered = useMemo(() => {
        const keyword = search.trim().toLowerCase();

        return items.filter(item =>
            [item.nama, item.uraian, item.nip, item.kd_translok]
                .some(value => String(value || '').toLowerCase().includes(keyword))
        );
    }, [items, search]);

    const jumpToNumber = rawNo => {
        const targetNo = Number(rawNo);
        if (!targetNo || targetNo < 1 || targetNo > filtered.length) return;
        const targetItem = filtered[targetNo - 1];
        if (!targetItem) return;

        setHighlightedId(targetItem.id);
        const el = rowRefs.current[targetItem.id];
        if (el) {
            el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
        window.clearTimeout(jumpToNumber._timer);
        jumpToNumber._timer = window.setTimeout(() => {
            setHighlightedId(prev => (prev === targetItem.id ? null : prev));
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

    const dateLookup = useMemo(
        () => new Map(availability.map(item => [item.date, item])),
        [availability]
    );

    const liburMap = useMemo(() => {
        const map = new Map();
        liburNasional.forEach(item => {
            map.set(item.tanggal, {
                label: 'Libur Nasional',
                reason: item.keterangan,
            });
        });
        return map;
    }, [liburNasional]);

    const offMap = useMemo(() => {
        const map = new Map();
        tanggalOff.forEach(item => {
            map.set(item.tanggal, {
                label: 'Tanggal OFF (Kebijakan Internal)',
                reason: item.keterangan,
            });
        });
        return map;
    }, [tanggalOff]);

    const firstDay = new Date(Number(tahun), Number(bulan) - 1, 1);
    const offset = (firstDay.getDay() + 6) % 7;
    const countDays = new Date(Number(tahun), Number(bulan), 0).getDate();

    const days = [
        ...Array(offset).fill(null),
        ...Array.from({ length: countDays }, (_, index) => index + 1),
    ];

    const remaining = selected
        ? Number(selected.volume) - Number(selected.jumlah_detail)
        : 0;

    const refresh = async id => {
        setLoading(true);
        setLoadError('');

        try {
            const response = await window.axios.post(route('translok.detail.availability'), {
                translok_alokasi_id: id,
            });

            setAvailability(response.data?.dates || []);
        } catch (error) {
            setAvailability([]);
            setLoadError(error.response?.data?.message || 'Gagal memuat ketersediaan tanggal.');
        } finally {
            setLoading(false);
        }
    };

    const showModal = item => {
        setSelectedId(item.id);
        setSelectedDate('');
        setHolidayPopup(null);
        setHoveredDate(null);
        clearErrors();

        setData({
            translok_alokasi_id: item.id,
            tanggal: '',
            catatan: '',
        });

        refresh(item.id);
    };

    const closeModal = () => {
        if (processing) return;

        setSelectedId(null);
        setAvailability([]);
        setSelectedDate('');
        setHolidayPopup(null);
        setHoveredDate(null);
        clearErrors();
    };

    const handleDayHoverStart = (iso, holidayInfo) => {
        if (!holidayInfo) return;
        if (hoverTimerRef.current) window.clearTimeout(hoverTimerRef.current);
        setHoveredDate(iso);
        hoverTimerRef.current = window.setTimeout(() => {
            setHoveredDate(prev => (prev === iso ? null : prev));
        }, 2000);
    };

    const handleDayHoverEnd = iso => {
        if (hoverTimerRef.current) window.clearTimeout(hoverTimerRef.current);
        if (hoveredDate === iso) setHoveredDate(null);
    };

    const chooseDate = (date, holidayInfo) => {
        if (holidayInfo) {
            setHolidayPopup({ iso: date, ...holidayInfo });
            return;
        }

        setHolidayPopup(null);
        setSelectedDate(date);

        setData({
            translok_alokasi_id: selected.id,
            tanggal: date,
            catatan: selected.uraian || '',
        });
    };

    const book = event => {
        event.preventDefault();

        if (!selected || !selectedDate || remaining <= 0) {
            return;
        }

        post(route('translok.detail.store'), {
            preserveScroll: true,
            onSuccess: () => {
                setSelectedId(null);
                setAvailability([]);
                setSelectedDate('');
            },
            onError: () => refresh(selected.id),
        });
    };

    const cancel = () => {
        if (!cancelItem || cancelBusy) return;

        setCancelBusy(true);
        setCancelError('');

        router.delete(route('translok.detail.destroy', cancelItem.id), {
            preserveScroll: true,
            onSuccess: () => {
                setCancelItem(null);
                setSelectedId(null);
            },
            onError: response => {
                setCancelError(
                    Object.values(response || {}).join(' ') ||
                    'Gagal membatalkan detail.'
                );
            },
            onFinish: () => setCancelBusy(false),
        });
    };

    return (
        <AuthenticatedLayout>
            <Head title="Detail Perjalanan" />

            <div className="w-full max-w-full space-y-4 pb-6">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div className="min-w-0">
                        <h1 className="text-base font-semibold tracking-tight text-slate-900">
                            Detail Perjalanan
                        </h1>
                        <p className="mt-0.5 text-xs text-slate-500">
                            Pilih tanggal pelaksanaan perjalanan dinas pegawai tahun {tahun}
                        </p>
                    </div>

                    <select
                        value={bulan}
                        onChange={event => router.get(
                            route('translok.detail.index'),
                            { bulan: event.target.value },
                            { preserveScroll: true, preserveState: true, replace: true }
                        )}
                        className={`${fieldClass} h-8 w-full sm:w-44`}
                    >
                        {months.map((month, index) => (
                            <option key={month} value={String(index + 1).padStart(2, '0')}>
                                {month} {tahun}
                            </option>
                        ))}
                    </select>
                </div>

                <div className="relative w-full rounded-lg border border-slate-200 bg-white shadow-sm">
                    <div ref={toolbarRef} className="flex flex-col gap-2.5 border-b border-slate-200 p-3 sm:flex-row sm:items-center sm:justify-between">
                        <div className="relative min-w-0 flex-1">
                            <Search
                                size={14}
                                className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400"
                            />
                            <input
                                value={search}
                                onChange={event => setSearch(event.target.value)}
                                placeholder="Cari pegawai atau kegiatan Translok..."
                                className={`${fieldClass} pl-8`}
                            />
                        </div>

                        <div className="relative flex justify-end">
                            <button
                                type="button"
                                onClick={() => setColOpen(prev => !prev)}
                                className={`inline-flex h-8 items-center gap-1.5 rounded-md border px-2.5 text-xs font-medium transition ${
                                    colOpen
                                        ? 'border-slate-400 bg-slate-100 text-slate-900'
                                        : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                                }`}
                            >
                                <Columns3 size={13} />
                                <span>Kolom</span>
                            </button>

                            {colOpen && (
                                <div className="absolute right-0 top-full z-50 mt-1.5 w-52 max-w-[calc(100vw-2rem)] rounded-md border border-slate-200 bg-white p-2.5 shadow-xl">
                                    <div className="mb-1.5 flex items-center justify-between border-b border-slate-100 pb-1.5">
                                        <span className="text-[11px] font-semibold text-slate-700">Tampilkan Kolom</span>
                                        <button type="button" onClick={() => setColOpen(false)} className="rounded p-0.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600">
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
                                                col.key === 'realisasi'
                                                    ? 'text-center whitespace-nowrap'
                                                    : col.key === 'periode'
                                                        ? 'whitespace-nowrap'
                                                        : ''
                                            }`}
                                        >
                                            {col.label}
                                        </th>
                                    ))}
                                    <th className="px-3 py-2.5 text-right whitespace-nowrap">Aksi</th>
                                </tr>
                            </thead>

                            <tbody className="divide-y divide-slate-100">
                                {filtered.length === 0 ? (
                                    <tr>
                                        <td colSpan={Math.max(1, activeColumns.length) + 2} className="px-4 py-12 text-center text-xs text-slate-500">
                                            Belum ada alokasi pada bulan ini.
                                        </td>
                                    </tr>
                                ) : filtered.map((item, idx) => {
                                    const isHighlighted = highlightedId === item.id;

                                    return (
                                        <tr
                                            key={item.id}
                                            ref={el => { rowRefs.current[item.id] = el; }}
                                            className={`transition-colors ${isHighlighted ? 'bg-blue-50/90' : 'hover:bg-slate-50/80'}`}
                                        >
                                            <td className="px-3 py-2.5 text-center font-mono text-[11px] font-semibold text-slate-500 whitespace-nowrap">
                                                {idx + 1}
                                            </td>

                                            {activeColumns.map(col => {
                                                if (col.key === 'pegawai') {
                                                    return (
                                                        <td key={col.key} className="px-3 py-2.5">
                                                            <p className="font-semibold text-slate-900">{item.nama}</p>
                                                            <p className="mt-0.5 font-mono text-[11px] text-slate-500">{item.nip}</p>
                                                        </td>
                                                    );
                                                }
                                                if (col.key === 'kegiatan') {
                                                    return (
                                                        <td key={col.key} className="max-w-md px-3 py-2.5">
                                                            <p className="font-medium leading-snug text-slate-800">{item.uraian || '-'}</p>
                                                            <p className="mt-0.5 text-[11px] text-slate-500">Kode {item.kd_translok || '-'}</p>
                                                        </td>
                                                    );
                                                }
                                                if (col.key === 'periode') {
                                                    return (
                                                        <td key={col.key} className="px-3 py-2.5 whitespace-nowrap">
                                                            <p className="font-medium text-slate-700">{dateText(item.tanggal_mulai)}</p>
                                                            <p className="mt-0.5 text-[11px] text-slate-500">s.d. {dateText(item.tanggal_selesai)}</p>
                                                        </td>
                                                    );
                                                }
                                                if (col.key === 'realisasi') {
                                                    return (
                                                        <td key={col.key} className="px-3 py-2.5 text-center whitespace-nowrap">
                                                            <span className="inline-flex rounded bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-700">
                                                                {item.jumlah_detail} / {item.volume}
                                                            </span>
                                                        </td>
                                                    );
                                                }
                                                return null;
                                            })}

                                            <td className="px-3 py-2.5 text-right whitespace-nowrap">
                                                <button
                                                    type="button"
                                                    onClick={() => showModal(item)}
                                                    className="inline-flex h-8 items-center justify-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
                                                >
                                                    <CalendarPlus size={14} />
                                                    <span>Pilih Tanggal</span>
                                                </button>
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 rounded-b-lg border-t border-slate-200 bg-slate-50/50 px-3 py-2 text-xs text-slate-600">
                        <span>
                            Menampilkan {filtered.length} dari {items.length} alokasi
                        </span>

                        <form onSubmit={handleJumpSubmit} className="flex items-center gap-1.5">
                            <label htmlFor="jump-no-detail" className="text-[11px] font-medium text-slate-600">
                                Ke No:
                            </label>
                            <input
                                id="jump-no-detail"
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

            {selected && (
                <div className="fixed inset-0 z-[110] flex items-center justify-center bg-slate-950/55 p-3 backdrop-blur-sm">
                    <div className="flex max-h-[94vh] w-full max-w-[560px] flex-col overflow-hidden rounded-lg border border-slate-200 bg-white shadow-xl">
                        <div className="flex items-start justify-between border-b border-slate-200 px-4 py-3.5">
                            <div>
                                <h2 className="text-sm font-semibold text-slate-900">
                                    Pilih Tanggal Perjalanan Dinas
                                </h2>
                                <p className="mt-0.5 text-xs text-slate-500">
                                    {selected.nama} · Sisa kuota: {Math.max(0, remaining)} volume
                                </p>
                            </div>

                            <button
                                type="button"
                                disabled={processing}
                                onClick={closeModal}
                                className="rounded p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                            >
                                <X size={16} />
                            </button>
                        </div>

                        <div className="space-y-4 overflow-y-auto p-4">
                            <div className="flex items-center justify-between">
                                <h3 className="text-xs font-semibold text-slate-800">
                                    Kalender {months[Number(bulan) - 1]} {tahun}
                                </h3>

                                <button
                                    type="button"
                                    onClick={() => refresh(selected.id)}
                                    disabled={loading}
                                    className="inline-flex items-center gap-1 rounded border border-slate-200 bg-white px-2 py-1 text-[11px] font-medium text-slate-600 hover:bg-slate-50 disabled:opacity-50"
                                >
                                    <RefreshCcw size={12} className={loading ? 'animate-spin' : ''} />
                                    <span>Muat Ulang</span>
                                </button>
                            </div>

                            {loadError && (
                                <div className="rounded-md border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700">
                                    {loadError}
                                </div>
                            )}

                            <div className="rounded-lg border border-slate-200 p-3">
                                <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-semibold uppercase text-slate-500">
                                    {weekdays.map((dayName, idx) => (
                                        <div key={dayName} className={idx >= 5 ? 'text-rose-600' : ''}>
                                            {dayName}
                                        </div>
                                    ))}
                                </div>

                                <div className="mt-2 grid grid-cols-7 gap-1.5">
                                    {days.map((day, idx) => {
                                        if (!day) {
                                            return <div key={`empty-${idx}`} className="h-9" />;
                                        }

                                        const iso = `${tahun}-${String(bulan).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
                                        const dateObj = new Date(Number(tahun), Number(bulan) - 1, day);
                                        const dayOfWeek = dateObj.getDay();
                                        const isWeekend = dayOfWeek === 0 || dayOfWeek === 6;

                                        const avail = dateLookup.get(iso);
                                        const infoLibur = liburMap.get(iso);
                                        const infoOff = offMap.get(iso);

                                        let holidayInfo = null;
                                        if (infoLibur) {
                                            holidayInfo = infoLibur;
                                        } else if (infoOff) {
                                            holidayInfo = infoOff;
                                        } else if (isWeekend) {
                                            holidayInfo = {
                                                label: 'Akhir Pekan',
                                                reason: dayOfWeek === 0 ? 'Hari Minggu' : 'Hari Sabtu',
                                            };
                                        }

                                        const isRed = Boolean(holidayInfo);
                                        const inPeriod = iso >= selected.tanggal_mulai && iso <= selected.tanggal_selesai;
                                        const isTaken = Boolean(avail?.taken);
                                        const isSelected = selectedDate === iso;
                                        const isHovered = hoveredDate === iso && holidayInfo;

                                        const canSelect = !loading && inPeriod && !isRed && !isTaken && remaining > 0;

                                        let btnStyle = 'border-slate-200 bg-white text-slate-800 hover:border-blue-400 hover:bg-blue-50';
                                        if (isSelected) {
                                            btnStyle = 'border-blue-600 bg-blue-600 font-bold text-white shadow-sm';
                                        } else if (isRed) {
                                            btnStyle = 'border-rose-200 bg-rose-50/70 font-semibold text-rose-600 hover:bg-rose-100';
                                        } else if (!inPeriod) {
                                            btnStyle = 'cursor-not-allowed border-slate-100 bg-slate-50 text-slate-300';
                                        } else if (isTaken) {
                                            btnStyle = 'cursor-not-allowed border-slate-200 bg-slate-100 text-slate-400 line-through';
                                        }

                                        return (
                                            <div
                                                key={iso}
                                                className="relative"
                                                onMouseEnter={() => handleDayHoverStart(iso, holidayInfo)}
                                                onMouseLeave={() => handleDayHoverEnd(iso)}
                                            >
                                                <button
                                                    type="button"
                                                    disabled={!canSelect && !isRed}
                                                    onClick={() => chooseDate(iso, holidayInfo)}
                                                    className={`flex h-9 w-full items-center justify-center rounded-md border text-xs transition ${btnStyle}`}
                                                >
                                                    {day}
                                                </button>

                                                {isHovered && (
                                                    <div className="pointer-events-none absolute bottom-full left-1/2 z-50 mb-1.5 w-44 -translate-x-1/2 rounded-md bg-slate-900 px-2.5 py-1.5 text-[11px] leading-snug text-white shadow-lg">
                                                        <p className="font-semibold text-rose-300">{holidayInfo.label}</p>
                                                        <p className="mt-0.5 text-slate-100">{holidayInfo.reason}</p>
                                                    </div>
                                                )}
                                            </div>
                                        );
                                    })}
                                </div>

                                {holidayPopup && (
                                    <div className="mt-3 rounded-md border border-rose-200 bg-rose-50 p-2.5 text-xs text-rose-900">
                                        <div className="flex items-start justify-between gap-2">
                                            <div className="flex items-start gap-2">
                                                <Info size={15} className="mt-0.5 shrink-0 text-rose-600" />
                                                <div>
                                                    <p className="font-bold text-rose-800">{holidayPopup.label}</p>
                                                    <p className="mt-0.5 text-[11px] text-rose-700">{dateIndoFull(holidayPopup.iso)}</p>
                                                    <p className="mt-1 font-medium text-rose-950">{holidayPopup.reason}</p>
                                                </div>
                                            </div>
                                            <button
                                                type="button"
                                                onClick={() => setHolidayPopup(null)}
                                                className="rounded p-0.5 text-rose-500 hover:bg-rose-100"
                                            >
                                                <X size={13} />
                                            </button>
                                        </div>
                                    </div>
                                )}

                                <div className="mt-3 flex flex-wrap items-center gap-3 border-t border-slate-100 pt-2.5 text-[11px] text-slate-500">
                                    <span className="inline-flex items-center gap-1.5">
                                        <span className="h-2.5 w-2.5 rounded-sm border border-rose-300 bg-rose-100" />
                                        Libur Nasional / OFF
                                    </span>
                                    <span className="inline-flex items-center gap-1.5">
                                        <span className="h-2.5 w-2.5 rounded-sm border border-slate-300 bg-white" />
                                        Hari Kerja Tersedia
                                    </span>
                                    <span className="inline-flex items-center gap-1.5">
                                        <span className="h-2.5 w-2.5 rounded-sm bg-slate-200" />
                                        Terpakai / Bentrok
                                    </span>
                                </div>
                            </div>

                            {selectedDate && (
                                <form onSubmit={book} className="space-y-3 rounded-lg border border-blue-200 bg-blue-50/50 p-3.5">
                                    <div>
                                        <p className="text-xs font-semibold text-slate-900">
                                            Tanggal Dipilih: {dateIndoFull(selectedDate)}
                                        </p>
                                    </div>

                                    <div>
                                        <label className="mb-1 block text-xs font-semibold text-slate-700">
                                            Catatan / Tujuan Perjalanan
                                        </label>
                                        <input
                                            type="text"
                                            value={data.catatan}
                                            onChange={e => setData('catatan', e.target.value)}
                                            placeholder="Lokasi atau keterangan kegiatan..."
                                            className={fieldClass}
                                        />
                                        {errors.tanggal && (
                                            <p className="mt-1 text-xs text-rose-600">{errors.tanggal}</p>
                                        )}
                                    </div>

                                    <div className="flex justify-end gap-2">
                                        <button
                                            type="button"
                                            onClick={() => setSelectedDate('')}
                                            className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                                        >
                                            Batal
                                        </button>
                                        <button
                                            type="submit"
                                            disabled={processing}
                                            className="rounded-md bg-blue-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
                                        >
                                            {processing ? 'Menyimpan...' : 'Simpan Jadwal'}
                                        </button>
                                    </div>
                                </form>
                            )}

                            <div>
                                <h4 className="mb-2 text-xs font-semibold text-slate-800">
                                    Jadwal Tercatat ({selected.details?.length || 0} / {selected.volume})
                                </h4>

                                {(!selected.details || selected.details.length === 0) ? (
                                    <p className="rounded-md border border-slate-200 bg-slate-50 p-3 text-center text-xs text-slate-500">
                                        Belum ada tanggal perjalanan yang dipilih.
                                    </p>
                                ) : (
                                    <div className="divide-y divide-slate-100 rounded-md border border-slate-200">
                                        {selected.details.map(detail => (
                                            <div key={detail.id} className="flex items-center justify-between gap-2 px-3 py-2 text-xs">
                                                <div>
                                                    <p className="font-semibold text-slate-800">{dateText(detail.tanggal)}</p>
                                                    {detail.catatan && (
                                                        <p className="mt-0.5 text-[11px] text-slate-500">{detail.catatan}</p>
                                                    )}
                                                </div>

                                                <button
                                                    type="button"
                                                    onClick={() => {
                                                        setCancelError('');
                                                        setCancelItem(detail);
                                                    }}
                                                    className="rounded p-1 text-rose-600 hover:bg-rose-50"
                                                    title="Batalkan Jadwal"
                                                >
                                                    <Trash2 size={14} />
                                                </button>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {cancelItem && (
                <div className="fixed inset-0 z-[120] flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm">
                    <div className="w-full max-w-sm rounded-lg border border-slate-200 bg-white p-5 shadow-xl">
                        <div className="mb-2.5 flex items-center gap-2 text-rose-600">
                            <AlertTriangle size={18} />
                            <h2 className="text-sm font-semibold text-slate-900">Batalkan Jadwal?</h2>
                        </div>
                        <p className="text-xs leading-relaxed text-slate-600">
                            Jadwal perjalanan pada <strong>{dateText(cancelItem.tanggal)}</strong> akan dibatalkan dan kuota dikembalikan.
                        </p>
                        {cancelError && (
                            <p className="mt-3 rounded-md border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700">
                                {cancelError}
                            </p>
                        )}
                        <div className="mt-4 flex justify-end gap-2">
                            <button
                                type="button"
                                disabled={cancelBusy}
                                onClick={() => setCancelItem(null)}
                                className="rounded-md border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                            >
                                Kembali
                            </button>
                            <button
                                type="button"
                                disabled={cancelBusy}
                                onClick={cancel}
                                className="rounded-md bg-rose-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-rose-700 disabled:opacity-50"
                            >
                                {cancelBusy ? 'Memproses...' : 'Batalkan Jadwal'}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </AuthenticatedLayout>
    );
}

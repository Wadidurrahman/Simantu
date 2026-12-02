import { useEffect, useMemo, useRef, useState } from 'react';
import { CalendarDays, Info, X } from 'lucide-react';

const HARI_HEADER = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'];
const BULAN_NAMA = [
    'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
    'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember',
];

const formatDateIndo = iso => {
    if (!iso) return '-';
    return new Date(`${iso}T00:00:00`).toLocaleDateString('id-ID', {
        weekday: 'long',
        day: '2-digit',
        month: 'long',
        year: 'numeric',
    });
};

export default function KalenderTranslok({
    tahun,
    bulan,
    value = '',
    onChange,
    minDate = null,
    maxDate = null,
    liburNasional = [],
    tanggalOff = [],
    takenDates = [],
    allowSelectHoliday = false,
    placeholder = 'Pilih tanggal...',
    disabled = false,
}) {
    const [open, setOpen] = useState(false);
    const [hoveredDate, setHoveredDate] = useState(null);
    const [holidayPopup, setHolidayPopup] = useState(null);
    const containerRef = useRef(null);
    const hoverTimerRef = useRef(null);

    const yearNum = Number(tahun);
    const monthNum = Number(bulan);

    const liburMap = useMemo(() => {
        const map = new Map();
        liburNasional.forEach(item => {
            map.set(item.tanggal, {
                type: 'libur_nasional',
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
                type: 'tanggal_off',
                label: 'Tanggal OFF (Kebijakan Internal)',
                reason: item.keterangan,
            });
        });
        return map;
    }, [tanggalOff]);

    const takenSet = useMemo(() => new Set(takenDates), [takenDates]);

    useEffect(() => {
        const handleOutside = e => {
            if (containerRef.current && !containerRef.current.contains(e.target)) {
                setOpen(false);
                setHoveredDate(null);
                setHolidayPopup(null);
            }
        };
        document.addEventListener('mousedown', handleOutside);
        return () => document.removeEventListener('mousedown', handleOutside);
    }, []);

    useEffect(() => {
        return () => {
            if (hoverTimerRef.current) window.clearTimeout(hoverTimerRef.current);
        };
    }, []);

    const calendarCells = useMemo(() => {
        const firstDay = new Date(yearNum, monthNum - 1, 1);
        const daysInMonth = new Date(yearNum, monthNum, 0).getDate();
        const startOffset = (firstDay.getDay() + 6) % 7;

        const cells = [];
        for (let i = 0; i < startOffset; i += 1) {
            cells.push(null);
        }

        for (let day = 1; day <= daysInMonth; day += 1) {
            const iso = `${yearNum}-${String(monthNum).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
            const dateObj = new Date(yearNum, monthNum - 1, day);
            const dayOfWeek = dateObj.getDay();
            const isWeekend = dayOfWeek === 0 || dayOfWeek === 6;
            const infoLibur = liburMap.get(iso);
            const infoOff = offMap.get(iso);

            let holidayInfo = null;
            if (infoLibur) {
                holidayInfo = infoLibur;
            } else if (infoOff) {
                holidayInfo = infoOff;
            } else if (isWeekend) {
                holidayInfo = {
                    type: 'weekend',
                    label: 'Akhir Pekan',
                    reason: dayOfWeek === 0 ? 'Hari Minggu' : 'Hari Sabtu',
                };
            }

            const outOfRange = (minDate && iso < minDate) || (maxDate && iso > maxDate);
            const isTaken = takenSet.has(iso);

            cells.push({
                day,
                iso,
                holidayInfo,
                isRed: Boolean(holidayInfo),
                outOfRange: Boolean(outOfRange),
                isTaken,
            });
        }

        return cells;
    }, [yearNum, monthNum, liburMap, offMap, minDate, maxDate, takenSet]);

    const handleMouseEnter = cell => {
        if (!cell?.holidayInfo) return;
        if (hoverTimerRef.current) window.clearTimeout(hoverTimerRef.current);
        setHoveredDate(cell.iso);
        hoverTimerRef.current = window.setTimeout(() => {
            setHoveredDate(prev => (prev === cell.iso ? null : prev));
        }, 2000);
    };

    const handleMouseLeave = cell => {
        if (hoverTimerRef.current) window.clearTimeout(hoverTimerRef.current);
        if (hoveredDate === cell?.iso) {
            setHoveredDate(null);
        }
    };

    const handleDayClick = cell => {
        if (!cell || cell.outOfRange) return;

        if (cell.holidayInfo) {
            setHolidayPopup({
                iso: cell.iso,
                ...cell.holidayInfo,
            });
            if (!allowSelectHoliday) return;
        }

        if (cell.isTaken) return;

        onChange?.(cell.iso);
        setOpen(false);
    };

    return (
        <div ref={containerRef} className="relative">
            <button
                type="button"
                disabled={disabled}
                onClick={() => {
                    setHolidayPopup(null);
                    setOpen(prev => !prev);
                }}
                className="flex w-full items-center justify-between rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-left text-xs font-medium text-slate-800 outline-none transition hover:border-slate-400 focus:border-blue-600 focus:ring-1 focus:ring-blue-600 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-500"
            >
                <span className={value ? 'text-slate-800' : 'text-slate-400'}>
                    {value
                        ? new Date(`${value}T00:00:00`).toLocaleDateString('id-ID', {
                            day: '2-digit',
                            month: 'short',
                            year: 'numeric',
                        })
                        : placeholder}
                </span>
                <CalendarDays size={14} className="shrink-0 text-slate-400" />
            </button>

            {open && (
                <div className="absolute left-0 z-[130] mt-1.5 w-72 rounded-lg border border-slate-200 bg-white p-3 shadow-xl">
                    <div className="mb-2 flex items-center justify-between border-b border-slate-100 pb-2">
                        <span className="text-xs font-semibold text-slate-800">
                            {BULAN_NAMA[monthNum - 1]} {yearNum}
                        </span>
                        <button
                            type="button"
                            onClick={() => setOpen(false)}
                            className="rounded p-0.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
                        >
                            <X size={13} />
                        </button>
                    </div>

                    <div className="grid grid-cols-7 gap-1 text-center text-[10px] font-semibold uppercase text-slate-500">
                        {HARI_HEADER.map((hari, idx) => (
                            <div key={hari} className={idx >= 5 ? 'text-rose-600' : ''}>
                                {hari}
                            </div>
                        ))}
                    </div>

                    <div className="mt-1.5 grid grid-cols-7 gap-1">
                        {calendarCells.map((cell, index) => {
                            if (!cell) {
                                return <div key={`empty-${index}`} className="h-8" />;
                            }

                            const isSelected = value === cell.iso;
                            const isHovered = hoveredDate === cell.iso && cell.holidayInfo;

                            let buttonStyle = 'text-slate-800 hover:bg-blue-50';
                            if (cell.outOfRange) {
                                buttonStyle = 'cursor-not-allowed text-slate-300';
                            } else if (isSelected) {
                                buttonStyle = 'bg-blue-600 font-bold text-white shadow-sm';
                            } else if (cell.isRed) {
                                buttonStyle = 'bg-rose-50/70 font-semibold text-rose-600 hover:bg-rose-100';
                            } else if (cell.isTaken) {
                                buttonStyle = 'cursor-not-allowed bg-slate-100 text-slate-400 line-through';
                            }

                            return (
                                <div
                                    key={cell.iso}
                                    className="relative"
                                    onMouseEnter={() => handleMouseEnter(cell)}
                                    onMouseLeave={() => handleMouseLeave(cell)}
                                >
                                    <button
                                        type="button"
                                        disabled={cell.outOfRange || (cell.isTaken && !cell.isRed)}
                                        onClick={() => handleDayClick(cell)}
                                        className={`flex h-8 w-full items-center justify-center rounded-md text-xs transition ${buttonStyle}`}
                                    >
                                        {cell.day}
                                    </button>

                                    {isHovered && (
                                        <div className="pointer-events-none absolute bottom-full left-1/2 z-50 mb-1.5 w-44 -translate-x-1/2 rounded-md bg-slate-900 px-2.5 py-1.5 text-[11px] leading-snug text-white shadow-lg">
                                            <p className="font-semibold text-rose-300">{cell.holidayInfo.label}</p>
                                            <p className="mt-0.5 text-slate-100">{cell.holidayInfo.reason}</p>
                                        </div>
                                    )}
                                </div>
                            );
                        })}
                    </div>

                    {holidayPopup && (
                        <div className="mt-2.5 rounded-md border border-rose-200 bg-rose-50 p-2.5 text-[11px] text-rose-900">
                            <div className="flex items-start justify-between gap-2">
                                <div className="flex items-start gap-1.5">
                                    <Info size={14} className="mt-0.5 shrink-0 text-rose-600" />
                                    <div>
                                        <p className="font-bold text-rose-800">{holidayPopup.label}</p>
                                        <p className="mt-0.5 text-[10px] text-rose-700">{formatDateIndo(holidayPopup.iso)}</p>
                                        <p className="mt-1 font-medium text-rose-900">{holidayPopup.reason}</p>
                                    </div>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => setHolidayPopup(null)}
                                    className="rounded p-0.5 text-rose-500 hover:bg-rose-100"
                                >
                                    <X size={12} />
                                </button>
                            </div>
                        </div>
                    )}

                    <div className="mt-2.5 flex items-center justify-between border-t border-slate-100 pt-2 text-[10px] text-slate-500">
                        <span className="inline-flex items-center gap-1">
                            <span className="h-2 w-2 rounded-full bg-rose-500" />
                            Libur Nasional / OFF
                        </span>
                        <span className="inline-flex items-center gap-1">
                            <span className="h-2 w-2 rounded-full bg-slate-800" />
                            Hari Kerja
                        </span>
                    </div>
                </div>
            )}
        </div>
    );
}
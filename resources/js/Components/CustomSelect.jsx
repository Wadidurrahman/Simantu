import { useEffect, useMemo, useRef, useState } from 'react';
import { Check, ChevronDown } from 'lucide-react';

export default function CustomSelect({
    id,
    value,
    onChange,
    options = [],
    placeholder = 'Pilih opsi',
    icon: Icon = null,
    disabled = false,
    hasError = false,
    searchable = false,
    className = '',
}) {
    const [open, setOpen] = useState(false);
    const [query, setQuery] = useState('');
    const wrapperRef = useRef(null);

    useEffect(() => {
        const handleOutside = e => {
            if (wrapperRef.current && !wrapperRef.current.contains(e.target)) {
                setOpen(false);
                setQuery('');
            }
        };
        document.addEventListener('mousedown', handleOutside);
        return () => document.removeEventListener('mousedown', handleOutside);
    }, []);

    const selected = options.find(opt => String(opt.value) === String(value));

    const filtered = useMemo(() => {
        if (!searchable || !query.trim()) return options;
        const q = query.trim().toLowerCase();
        return options.filter(opt => String(opt.label).toLowerCase().includes(q));
    }, [options, searchable, query]);

    return (
        <div ref={wrapperRef} className={`relative ${className}`}>
            <button
                id={id}
                type="button"
                disabled={disabled}
                onClick={() => !disabled && setOpen(prev => !prev)}
                className={`flex h-8 w-full items-center justify-between rounded-md border bg-white px-2.5 text-left text-xs font-medium outline-none transition focus:ring-1 disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-500 ${
                    Icon ? 'pl-8' : ''
                } ${
                    hasError
                        ? 'border-rose-400 focus:border-rose-600 focus:ring-rose-600'
                        : open
                            ? 'border-blue-600 ring-1 ring-blue-600'
                            : 'border-slate-300 hover:border-slate-400 focus:border-blue-600 focus:ring-blue-600'
                }`}
            >
                {Icon && <Icon className="pointer-events-none absolute left-2.5 top-2 h-3.5 w-3.5 text-slate-400" />}
                <span className={`truncate ${selected ? 'text-slate-800' : 'text-slate-400'}`}>
                    {selected ? selected.label : placeholder}
                </span>
                <ChevronDown className={`ml-1.5 h-3.5 w-3.5 shrink-0 text-slate-400 transition-transform ${open ? 'rotate-180 text-blue-600' : ''}`} />
            </button>

            {open && (
                <div className="absolute left-0 right-0 top-full z-50 mt-1 overflow-hidden rounded-md border border-slate-200 bg-white shadow-xl">
                    {searchable && (
                        <div className="border-b border-slate-100 p-1.5">
                            <input
                                type="text"
                                value={query}
                                onChange={e => setQuery(e.target.value)}
                                placeholder="Cari..."
                                autoFocus
                                className="h-7 w-full rounded border border-slate-200 bg-slate-50 px-2 text-xs text-slate-800 outline-none focus:border-blue-500 focus:bg-white"
                            />
                        </div>
                    )}
                    <ul className="max-h-44 overflow-y-auto py-1">
                        {filtered.length === 0 ? (
                            <li className="px-3 py-2 text-center text-[11px] text-slate-400">Tidak ada pilihan cocok</li>
                        ) : (
                            filtered.map(opt => {
                                const active = String(opt.value) === String(value);
                                return (
                                    <li key={opt.value}>
                                        <button
                                            type="button"
                                            onClick={() => { onChange(opt.value); setOpen(false); setQuery(''); }}
                                            className={`flex w-full items-center justify-between gap-2 px-2.5 py-1.5 text-left text-xs transition ${
                                                active ? 'bg-blue-600 font-semibold text-white' : 'font-medium text-slate-700 hover:bg-blue-50 hover:text-blue-700'
                                            }`}
                                        >
                                            <span className="truncate">{opt.label}</span>
                                            {active && <Check className="h-3.5 w-3.5 shrink-0" />}
                                        </button>
                                    </li>
                                );
                            })
                        )}
                    </ul>
                </div>
            )}
        </div>
    );
}

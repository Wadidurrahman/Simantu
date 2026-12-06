import { useRef } from 'react';

export default function ApplicationFilter({
    query,
    onQueryChange,
    category,
    onCategoryChange,
    categories = [],
    totalCount = 0,
    filteredCount = 0,
}) {
    const inputRef = useRef(null);
    const hasFilter = query.trim() !== '' || category !== 'all';

    const resetAll = () => {
        onQueryChange('');
        onCategoryChange('all');
        inputRef.current?.focus();
    };

    return (
        <div
            role="search"
            aria-label="Filter dan pencarian aplikasi"
            className="flex flex-col gap-2 rounded-xl border border-slate-200 bg-white p-2 shadow-2xs sm:flex-row sm:items-center sm:justify-between"
        >
            <div className="relative min-w-0 flex-1">
                <label htmlFor="app-search-input" className="sr-only">
                    Cari aplikasi
                </label>
                <svg
                    className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.2"
                    aria-hidden="true"
                >
                    <circle cx="11" cy="11" r="7.5" />
                    <path d="m20.5 20.5-4.2-4.2" strokeLinecap="round" />
                </svg>
                <input
                    ref={inputRef}
                    id="app-search-input"
                    type="text"
                    value={query}
                    onChange={(e) => onQueryChange(e.target.value)}
                    onKeyDown={(e) => {
                        if (e.key === 'Escape' && query) onQueryChange('');
                    }}
                    placeholder="Cari nama aplikasi, fungsi, atau alamat..."
                    className="h-9 w-full rounded-lg border border-slate-200 bg-slate-50/80 pl-9 pr-8 text-xs font-medium text-slate-900 placeholder:text-slate-400 transition-colors focus:border-sky-700 focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-700/15 sm:text-sm"
                />
                {query && (
                    <button
                        type="button"
                        aria-label="Hapus pencarian"
                        onClick={() => {
                            onQueryChange('');
                            inputRef.current?.focus();
                        }}
                        className="absolute right-2 top-1/2 grid h-5 w-5 -translate-y-1/2 place-items-center rounded text-slate-400 hover:bg-slate-200 hover:text-slate-700"
                    >
                        <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" aria-hidden="true">
                            <path d="M18 6L6 18M6 6l12 12" strokeLinecap="round" />
                        </svg>
                    </button>
                )}
            </div>

            <div className="flex items-center justify-between gap-2 sm:justify-end">
                {categories.length > 0 && (
                    <div
                        role="tablist"
                        aria-label="Kategori aplikasi"
                        className="flex min-w-0 flex-1 items-center gap-1 overflow-x-auto rounded-lg border border-slate-200/80 bg-slate-100 p-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:flex-initial"
                    >
                        <button
                            type="button"
                            role="tab"
                            aria-selected={category === 'all'}
                            onClick={() => onCategoryChange('all')}
                            className={`inline-flex h-7 shrink-0 items-center gap-1.5 rounded-md px-2.5 text-xs font-bold transition-all ${
                                category === 'all'
                                    ? 'bg-[#09182d] text-white shadow-2xs'
                                    : 'text-slate-600 hover:text-slate-900'
                            }`}
                        >
                            <span>Semua</span>
                            <span
                                className={`rounded px-1.5 py-0.2 font-mono text-[10px] ${
                                    category === 'all'
                                        ? 'bg-orange-500 text-white'
                                        : 'bg-slate-200/90 text-slate-600'
                                }`}
                            >
                                {totalCount}
                            </span>
                        </button>

                        {categories.map((item) => {
                            const active = category === item.id;
                            return (
                                <button
                                    key={item.id}
                                    type="button"
                                    role="tab"
                                    aria-selected={active}
                                    onClick={() => onCategoryChange(item.id)}
                                    className={`inline-flex h-7 shrink-0 items-center rounded-md px-2.5 text-xs font-bold transition-all ${
                                        active
                                            ? 'bg-[#09182d] text-white shadow-2xs'
                                            : 'text-slate-600 hover:text-slate-900'
                                    }`}
                                >
                                    {item.label}
                                </button>
                            );
                        })}
                    </div>
                )}

                {hasFilter && (
                    <div className="flex shrink-0 items-center gap-1.5">
                        <span
                            role="status"
                            aria-live="polite"
                            className="inline-flex h-9 items-center rounded-lg border border-sky-200 bg-sky-50 px-2.5 font-mono text-xs font-bold text-sky-900"
                        >
                            {filteredCount}/{totalCount}
                        </span>
                        <button
                            type="button"
                            onClick={resetAll}
                            title="Reset filter"
                            className="inline-flex h-9 items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-bold text-slate-600 transition-colors hover:border-orange-300 hover:bg-orange-50 hover:text-orange-700"
                        >
                            <span>Reset</span>
                        </button>
                    </div>
                )}
            </div>
        </div>
    );
}

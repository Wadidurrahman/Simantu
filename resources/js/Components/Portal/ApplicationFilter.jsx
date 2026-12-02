export default function ApplicationFilter({
    query,
    onQueryChange,
    category,
    onCategoryChange,
    categories = [],
    totalCount = 0,
    filteredCount = 0,
}) {
    const hasFilter = query.trim() !== '' || category !== 'all';

    return (
        <div
            role="search"
            aria-label="Filter dan pencarian aplikasi"
            className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-3.5 shadow-2xs sm:p-4 lg:flex-row lg:items-center lg:justify-between"
        >
            <div className="relative min-w-0 flex-1">
                <label htmlFor="app-search-input" className="sr-only">
                    Cari aplikasi
                </label>
                <svg
                    className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    aria-hidden="true"
                >
                    <circle cx="11" cy="11" r="8" />
                    <path d="m21 21-4.3-4.3" strokeLinecap="round" />
                </svg>
                <input
                    id="app-search-input"
                    type="text"
                    value={query}
                    onChange={(e) => onQueryChange(e.target.value)}
                    placeholder="Cari nama aplikasi atau fungsi..."
                    className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50 pl-10 pr-9 text-sm text-slate-900 placeholder:text-slate-400 focus:border-sky-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-600/15"
                />
                {query && (
                    <button
                        type="button"
                        aria-label="Hapus pencarian"
                        onClick={() => onQueryChange('')}
                        className="absolute right-2.5 top-1/2 grid h-6 w-6 -translate-y-1/2 place-items-center rounded-md text-slate-400 hover:bg-slate-200/70 hover:text-slate-700"
                    >
                        ×
                    </button>
                )}
            </div>

            <div className="flex items-center justify-between gap-3">
                {categories.length > 0 && (
                    <div className="flex flex-1 items-center gap-1.5 overflow-x-auto pb-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                        <button
                            type="button"
                            onClick={() => onCategoryChange('all')}
                            className={`shrink-0 rounded-xl px-3.5 py-2 text-xs font-bold transition-colors ${
                                category === 'all'
                                    ? 'bg-sky-900 text-white'
                                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200/70 hover:text-slate-900'
                            }`}
                        >
                            Semua ({totalCount})
                        </button>

                        {categories.map((item) => {
                            const active = category === item.id;
                            return (
                                <button
                                    key={item.id}
                                    type="button"
                                    onClick={() => onCategoryChange(item.id)}
                                    className={`shrink-0 rounded-xl px-3.5 py-2 text-xs font-bold transition-colors ${
                                        active
                                            ? 'bg-sky-900 text-white'
                                            : 'bg-slate-100 text-slate-600 hover:bg-slate-200/70 hover:text-slate-900'
                                    }`}
                                >
                                    {item.label}
                                </button>
                            );
                        })}
                    </div>
                )}

                {hasFilter && (
                    <span
                        role="status"
                        aria-live="polite"
                        className="shrink-0 rounded-lg bg-sky-50 px-2.5 py-1.5 text-xs font-bold text-sky-900 ring-1 ring-inset ring-sky-200/80"
                    >
                        {filteredCount}/{totalCount}
                    </span>
                )}
            </div>
        </div>
    );
}
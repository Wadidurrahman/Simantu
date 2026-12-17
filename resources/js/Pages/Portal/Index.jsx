function CategoryCarouselRow({
    category,
    applications,
    categoryLabel,
    direction = 'next',
    intervalMs = 4500,
    onMaintenanceClick,
}) {
    const perSlide = 3;
    const slides = useMemo(() => {
        const chunks = [];
        for (let i = 0; i < applications.length; i += perSlide) {
            chunks.push(applications.slice(i, i + perSlide));
        }
        return chunks;
    }, [applications]);

    const totalSlides = slides.length;
    const [activeSlide, setActiveSlide] = useState(0);
    const [isPaused, setIsPaused] = useState(false);

    useEffect(() => {
        setActiveSlide(0);
    }, [totalSlides]);

    useEffect(() => {
        if (totalSlides <= 1 || isPaused) return;

        const timer = window.setInterval(() => {
            setActiveSlide((prev) => {
                if (direction === 'prev') {
                    return (prev - 1 + totalSlides) % totalSlides;
                }
                return (prev + 1) % totalSlides;
            });
        }, intervalMs);

        return () => window.clearInterval(timer);
    }, [totalSlides, isPaused, direction, intervalMs]);

    const goPrev = () => {
        setActiveSlide((prev) => (prev - 1 + totalSlides) % totalSlides);
    };

    const goNext = () => {
        setActiveSlide((prev) => (prev + 1) % totalSlides);
    };

    const currentItems = slides[activeSlide] || [];

    return (
        <div
            className="space-y-4 border-b border-slate-200/90 pb-8 last:border-b-0 last:pb-0"
            onMouseEnter={() => setIsPaused(true)}
            onMouseLeave={() => setIsPaused(false)}
        >
            <div className="flex items-center gap-3">
                <div className="flex shrink-0 items-center gap-2">
                    <span className="h-4 w-1 rounded-full bg-orange-500" />
                    <h3 className="text-sm font-extrabold uppercase tracking-wider text-slate-900 sm:text-base">
                        {category.label}
                    </h3>
                    <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-600">
                        {applications.length}
                    </span>
                </div>

                <div className="h-px flex-1 bg-slate-200" />

                {totalSlides > 1 && (
                    <div className="flex shrink-0 items-center gap-1.5">
                        <button
                            type="button"
                            onClick={goPrev}
                            aria-label={`Slide sebelumnya untuk ${category.label}`}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition hover:border-sky-300 hover:bg-sky-50 hover:text-sky-800"
                        >
                            <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                                <path d="M15 18l-6-6 6-6" strokeLinecap="round" strokeLinejoin="round" />
                            </svg>
                        </button>
                        <button
                            type="button"
                            onClick={goNext}
                            aria-label={`Slide berikutnya untuk ${category.label}`}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition hover:border-sky-300 hover:bg-sky-50 hover:text-sky-800"
                        >
                            <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                                <path d="M9 18l6-6-6-6" strokeLinecap="round" strokeLinejoin="round" />
                            </svg>
                        </button>
                    </div>
                )}
            </div>

            <div className="overflow-hidden">
                <ul className="grid grid-cols-1 gap-4 transition-all duration-300 sm:grid-cols-2 lg:grid-cols-3 lg:gap-5">
                    {currentItems.map((item, idx) => (
                        <li
                            key={item.id ?? `${category.id}-${activeSlide}-${idx}`}
                            onClickCapture={(e) => {
                                if (item.is_maintenance) {
                                    e.preventDefault();
                                    e.stopPropagation();
                                    onMaintenanceClick?.(item);
                                }
                            }}
                            className="h-full min-w-0"
                        >
                            <ApplicationCard
                                application={item}
                                categoryLabel={categoryLabel}
                                onMaintenanceClick={onMaintenanceClick}
                            />
                        </li>
                    ))}
                </ul>
            </div>

            {totalSlides > 1 && (
                <div className="flex items-center justify-center gap-1.5 pt-1">
                    {slides.map((_, slideIdx) => {
                        const isActive = slideIdx === activeSlide;
                        return (
                            <button
                                key={slideIdx}
                                type="button"
                                onClick={() => setActiveSlide(slideIdx)}
                                aria-label={`Ke slide ${slideIdx + 1} pada ${category.label}`}
                                className={`h-1.5 rounded-full transition-all duration-200 ${
                                    isActive
                                        ? 'w-6 bg-[#09182d]'
                                        : 'w-1.5 bg-slate-300 hover:bg-slate-400'
                                }`}
                            />
                        );
                    })}
                </div>
            )}
        </div>
    );
}

function ApplicationDirectory({ applications, categories }) {
    const [query, setQuery] = useState('');
    const [category, setCategory] = useState('all');
    const [devApp, setDevApp] = useState(null);

    const labels = useMemo(
        () => Object.fromEntries(categories.map((item) => [item.id, item.label])),
        [categories]
    );

    const sortedApplications = useMemo(() => {
        return [...applications].sort((a, b) => {
            const orderA = Number(a.sort_order ?? a.urutan ?? 9999);
            const orderB = Number(b.sort_order ?? b.urutan ?? 9999);
            if (orderA !== orderB) return orderA - orderB;
            return Number(a.id ?? 0) - Number(b.id ?? 0);
        });
    }, [applications]);

    const filtered = useMemo(() => {
        const search = query.trim().toLocaleLowerCase('id');
        return sortedApplications.filter((item) => {
            if (category !== 'all' && item.category !== category) return false;
            if (!search) return true;
            return [item.name, item.description, item.audience, item.url]
                .filter(Boolean)
                .join(' ')
                .toLocaleLowerCase('id')
                .includes(search);
        });
    }, [sortedApplications, category, query]);

    const groupedCategories = useMemo(() => {
        return categories
            .map((cat) => ({
                ...cat,
                items: filtered.filter((app) => app.category === cat.id),
            }))
            .filter((group) => group.items.length > 0);
    }, [categories, filtered]);

    useEffect(() => {
        if (!devApp) return;
        const onKeyDown = (e) => {
            if (e.key === 'Escape') setDevApp(null);
        };
        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, [devApp]);

    const hasFilters = query.trim() !== '' || category !== 'all';

    const reset = () => {
        setQuery('');
        setCategory('all');
    };

    return (
        <section
            id="applications"
            aria-labelledby="applications-heading"
            className={`${container} scroll-mt-24 py-10 sm:py-12 lg:py-14`}
        >
            <SectionHeading
                id="applications-heading"
                label="Direktori Aplikasi & Layanan"
                title="Pilih Aplikasi Kerja Anda"
                description="Akses cepat sistem operasional internal dan layanan resmi BPS Kota Probolinggo."
            />

            <ApplicationFilter
                query={query}
                onQueryChange={setQuery}
                category={category}
                onCategoryChange={setCategory}
                categories={categories}
                totalCount={applications.length}
                filteredCount={filtered.length}
            />

            {groupedCategories.length > 0 ? (
                <div className="mt-7 space-y-8">
                    {groupedCategories.map((group, idx) => (
                        <CategoryCarouselRow
                            key={group.id}
                            category={group}
                            applications={group.items}
                            categoryLabel={labels[group.id] ?? group.label}
                            direction={idx % 2 === 0 ? 'next' : 'prev'}
                            intervalMs={4500}
                            onMaintenanceClick={setDevApp}
                        />
                    ))}
                </div>
            ) : (
                <div className="mt-5 rounded-xl border border-dashed border-slate-300 bg-white px-6 py-10 text-center">
                    <h3 className="text-base font-bold text-slate-900">
                        {applications.length ? 'Aplikasi tidak ditemukan' : 'Daftar aplikasi belum tersedia'}
                    </h3>
                    <p className="mt-1 text-sm text-slate-600">
                        {applications.length
                            ? 'Tidak ada hasil yang cocok dengan kata kunci atau kategori yang dipilih.'
                            : 'Silakan kunjungi kembali halaman ini nanti.'}
                    </p>
                    {hasFilters && (
                        <button
                            type="button"
                            onClick={reset}
                            className="mt-4 rounded-lg bg-[#09182d] px-4 py-2 text-xs font-bold text-white transition-colors hover:bg-orange-600"
                        >
                            Reset Filter
                        </button>
                    )}
                </div>
            )}

            {devApp && (
                <div
                    role="dialog"
                    aria-modal="true"
                    aria-labelledby="dev-modal-title"
                    onClick={() => setDevApp(null)}
                    className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 p-4 backdrop-blur-xs"
                >
                    <div
                        onClick={(e) => e.stopPropagation()}
                        className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 text-center shadow-2xl"
                    >
                        <span className="inline-block rounded-md bg-amber-100 px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider text-amber-900">
                            Dalam Pengembangan
                        </span>
                        <h3 id="dev-modal-title" className="mt-3 text-lg font-extrabold text-slate-900">
                            {devApp.name}
                        </h3>
                        <p className="mt-2 text-sm leading-relaxed text-slate-600">
                            {devApp.maintenance_note ||
                                'Aplikasi atau sistem ini sedang dalam tahap pengembangan dan penyempurnaan oleh tim IT BPS Kota Probolinggo.'}
                        </p>
                        <button
                            type="button"
                            onClick={() => setDevApp(null)}
                            className="mt-5 w-full rounded-lg bg-[#09182d] px-5 py-2.5 text-sm font-bold text-white transition-colors hover:bg-orange-600 sm:w-auto"
                        >
                            Mengerti
                        </button>
                    </div>
                </div>
            )}
        </section>
    );
}

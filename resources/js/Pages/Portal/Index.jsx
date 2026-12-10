import { useEffect, useMemo, useRef, useState } from 'react';
import { Head } from '@inertiajs/react';
import PortalHeader from '../../Components/Portal/PortalHeader';
import PortalHero from '../../Components/Portal/PortalHero';
import InformationBanner from '../../Components/Portal/InformationBanner';
import ApplicationFilter from '../../Components/Portal/ApplicationFilter';
import ApplicationCard from '../../Components/Portal/ApplicationCard';
import PortalFooter from '../../Components/Portal/PortalFooter';
import PromotionPopup from '../../Components/Portal/PromotionPopup';

const container = 'mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8';
const formatAngka = (val) => new Intl.NumberFormat('id-ID').format(Number(val) || 0);

function AnimatedCounter({ value }) {
    const target = Math.max(0, Number(value) || 0);
    const [display, setDisplay] = useState(0);
    const ref = useRef(null);

    useEffect(() => {
        if (target === 0) {
            setDisplay(0);
            return;
        }

        let frameId;
        let started = false;

        const runAnimation = () => {
            if (started) return;
            started = true;
            const duration = 900;
            const start = performance.now();

            const step = (now) => {
                const progress = Math.min(1, (now - start) / duration);
                const eased = 1 - Math.pow(1 - progress, 3);
                setDisplay(Math.round(target * eased));
                if (progress < 1) {
                    frameId = requestAnimationFrame(step);
                }
            };

            frameId = requestAnimationFrame(step);
        };

        const observer = new IntersectionObserver(
            (entries) => {
                if (entries[0]?.isIntersecting) {
                    runAnimation();
                    observer.disconnect();
                }
            },
            { threshold: 0.2 }
        );

        if (ref.current) observer.observe(ref.current);

        return () => {
            observer.disconnect();
            if (frameId) cancelAnimationFrame(frameId);
        };
    }, [target]);

    return <span ref={ref}>{formatAngka(display)}</span>;
}

function VisitorStatsStrip({ stats = {} }) {
    const items = [
        {
            label: 'Kunjungan Hari Ini',
            sublabel: 'Trafik Harian',
            value: stats.hari_ini,
            topBar: 'bg-sky-600',
            valueColor: 'text-slate-950',
            badgeBg: 'bg-sky-50 text-sky-800 border-sky-200/80',
            strokeColor: '#0284c7',
            variant: 'wave',
        },
        {
            label: 'Kunjungan Bulan Ini',
            sublabel: 'Akumulasi Bulanan',
            value: stats.bulan_ini,
            topBar: 'bg-blue-700',
            valueColor: 'text-slate-950',
            badgeBg: 'bg-blue-50 text-blue-800 border-blue-200/80',
            strokeColor: '#1d4ed8',
            variant: 'grid',
        },
        {
            label: 'Total Pengunjung',
            sublabel: 'Pengunjung Unik',
            value: stats.total_kunjungan,
            topBar: 'bg-orange-500',
            valueColor: 'text-orange-600',
            badgeBg: 'bg-orange-50 text-orange-800 border-orange-200/80',
            strokeColor: '#ea580c',
            variant: 'rings',
        },
        {
            label: 'Total Akses Portal',
            sublabel: 'Seluruh Permintaan',
            value: stats.total_akses,
            topBar: 'bg-[#09182d]',
            valueColor: 'text-slate-950',
            badgeBg: 'bg-slate-100 text-slate-800 border-slate-200',
            strokeColor: '#0f172a',
            variant: 'bars',
        },
    ];

    return (
        <section aria-label="Statistik Kunjungan Portal" className="border-b border-slate-200/90 bg-white">
            <div className={`${container} py-5 sm:py-6`}>
                <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
                    {items.map((item) => (
                        <div
                            key={item.label}
                            className="group relative overflow-hidden rounded-2xl border border-slate-200/90 bg-gradient-to-br from-white via-white to-slate-50/90 p-4 shadow-2xs transition-all duration-200 hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-md sm:p-5"
                        >
                            <div className={`absolute inset-x-0 top-0 h-1 ${item.topBar}`} />

                            <svg
                                aria-hidden="true"
                                viewBox="0 0 120 120"
                                className="pointer-events-none absolute -bottom-3 -right-3 h-24 w-24 opacity-[0.07] transition-transform duration-300 group-hover:scale-110 group-hover:opacity-[0.12] sm:h-28 sm:w-28"
                            >
                                {item.variant === 'wave' && (
                                    <g fill="none" stroke={item.strokeColor} strokeWidth="6">
                                        <path d="M0 40 Q30 15 60 40 T120 40" />
                                        <path d="M0 68 Q30 43 60 68 T120 68" />
                                        <path d="M0 96 Q30 71 60 96 T120 96" />
                                    </g>
                                )}
                                {item.variant === 'grid' && (
                                    <g fill="none" stroke={item.strokeColor} strokeWidth="5">
                                        <rect x="18" y="18" width="36" height="36" rx="6" />
                                        <rect x="66" y="18" width="36" height="36" rx="6" />
                                        <rect x="18" y="66" width="36" height="36" rx="6" />
                                        <rect x="66" y="66" width="36" height="36" rx="6" />
                                    </g>
                                )}
                                {item.variant === 'rings' && (
                                    <g fill="none" stroke={item.strokeColor} strokeWidth="6">
                                        <circle cx="84" cy="84" r="22" />
                                        <circle cx="84" cy="84" r="42" />
                                        <circle cx="84" cy="84" r="62" />
                                    </g>
                                )}
                                {item.variant === 'bars' && (
                                    <g fill={item.strokeColor}>
                                        <rect x="20" y="68" width="14" height="36" rx="4" />
                                        <rect x="44" y="46" width="14" height="58" rx="4" />
                                        <rect x="68" y="28" width="14" height="76" rx="4" />
                                        <rect x="92" y="14" width="14" height="90" rx="4" />
                                    </g>
                                )}
                            </svg>

                            <div className="relative z-10 flex items-center justify-between gap-2">
                                <p className="text-[11px] font-extrabold uppercase tracking-wider text-slate-600">
                                    {item.label}
                                </p>
                                <span className={`hidden rounded-md border px-1.5 py-0.5 text-[10px] font-bold sm:inline-block ${item.badgeBg}`}>
                                    {item.sublabel}
                                </span>
                            </div>

                            <p className={`relative z-10 mt-2.5 font-mono text-3xl font-black tracking-tight tabular-nums sm:text-4xl ${item.valueColor}`}>
                                <AnimatedCounter value={item.value} />
                            </p>
                        </div>
                    ))}
                </div>
            </div>
        </section>
    );
}

function SectionHeading({ id, label, title, description }) {
    return (
        <div className="mb-5 flex flex-col gap-1.5 sm:mb-6 lg:flex-row lg:items-end lg:justify-between lg:gap-6">
            <div className="min-w-0">
                <span className="border-l-4 border-orange-500 pl-2.5 text-[11px] font-bold uppercase tracking-[0.18em] text-sky-900">
                    {label}
                </span>
                <h2
                    id={id}
                    className="mt-1.5 text-2xl font-extrabold leading-tight tracking-tight text-slate-900 sm:text-3xl"
                >
                    {title}
                </h2>
            </div>
            {description && (
                <p className="max-w-xl text-xs leading-relaxed text-slate-600 sm:text-sm">
                    {description}
                </p>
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

    const filtered = useMemo(() => {
        const search = query.trim().toLocaleLowerCase('id');
        return applications.filter((item) => {
            if (category !== 'all' && item.category !== category) return false;
            if (!search) return true;
            return [item.name, item.description, item.audience, item.url]
                .filter(Boolean)
                .join(' ')
                .toLocaleLowerCase('id')
                .includes(search);
        });
    }, [applications, category, query]);

    useEffect(() => {
        if (!devApp) return;
        const onKeyDown = (e) => {
            if (e.key === 'Escape') setDevApp(null);
        };
        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, [devApp]);

    const hasFilters = query.trim() !== '' || category !== 'all';
    const isFiveItems = filtered.length === 5;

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

            {filtered.length > 0 ? (
                <ul className="mt-4 grid grid-cols-1 gap-4 sm:mt-5 sm:grid-cols-2 lg:grid-cols-6 lg:gap-5">
                    {filtered.map((item, idx) => {
                        const spanClass = isFiveItems
                            ? idx < 3
                                ? 'lg:col-span-2'
                                : 'lg:col-span-3'
                            : 'lg:col-span-2';

                        return (
                            <li
                                key={item.id ?? idx}
                                onClickCapture={(e) => {
                                    if (item.is_maintenance) {
                                        e.preventDefault();
                                        e.stopPropagation();
                                        setDevApp(item);
                                    }
                                }}
                                className={`h-full min-w-0 ${spanClass}`}
                            >
                                <ApplicationCard
                                    application={item}
                                    categoryLabel={labels[item.category] ?? 'Aplikasi'}
                                    onMaintenanceClick={setDevApp}
                                />
                            </li>
                        );
                    })}
                </ul>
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

export default function Index({
    portal = {},
    applications = [],
    categories = [],
    banners = [],
    promotions = [],
    visitorStats = {},
    year,
}) {
    const { contact = {} } = portal || {};

    return (
        <div className="min-h-screen bg-slate-50 font-sans text-slate-900 antialiased [&_a:focus-visible]:outline [&_a:focus-visible]:outline-2 [&_a:focus-visible]:outline-offset-4 [&_a:focus-visible]:outline-sky-500 [&_button:focus-visible]:outline [&_button:focus-visible]:outline-2 [&_button:focus-visible]:outline-offset-4 [&_button:focus-visible]:outline-sky-500">
            <Head title={portal.title}>
                <meta name="description" content={portal.description} />
                <link rel="preload" as="image" href="/gedung-cutout.webp" />
                <link rel="preload" as="image" href="/logoBPS.webp" />
            </Head>

            <a
                href="#main-content"
                className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:rounded-xl focus:bg-sky-900 focus:px-5 focus:py-3 focus:text-white"
            >
                Lewati ke konten utama
            </a>

            <PromotionPopup promotions={promotions} />

            <PortalHeader portal={portal} />

            <main id="main-content" tabIndex={-1} className="outline-none">
                <PortalHero portal={portal} />

                <VisitorStatsStrip stats={visitorStats} />

                <ApplicationDirectory applications={applications} categories={categories} />

                {banners.length > 0 && (
                    <div className={`${container} pb-12 sm:pb-16`}>
                        <InformationBanner banners={banners} />
                    </div>
                )}
            </main>

            <PortalFooter institution={portal.institution} year={year} contact={contact} />
        </div>
    );
}

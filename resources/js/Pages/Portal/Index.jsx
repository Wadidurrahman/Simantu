import { useMemo, useState } from 'react';
import { Head } from '@inertiajs/react';
import PortalHeader from '../../Components/Portal/PortalHeader';
import PortalHero from '../../Components/Portal/PortalHero';
import InformationBanner from '../../Components/Portal/InformationBanner';
import ApplicationFilter from '../../Components/Portal/ApplicationFilter';
import ApplicationCard from '../../Components/Portal/ApplicationCard';
import PortalFooter from '../../Components/Portal/PortalFooter';

const container = 'mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8';

function SectionHeading({ id, label, title, description }) {
    return (
        <div className="mb-7 max-w-2xl">
            <div className="inline-flex items-center gap-2">
                <span className="h-1.5 w-1.5 rounded-full bg-orange-500" />
                <p className="text-xs font-bold uppercase tracking-[0.16em] text-sky-800">{label}</p>
            </div>
            <h2 id={id} className="mt-1.5 text-2xl font-extrabold leading-tight tracking-tight text-slate-900 sm:text-3xl">
                {title}
            </h2>
            {description && <p className="mt-2 text-sm leading-6 text-slate-600 sm:text-base">{description}</p>}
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

    const hasFilters = query.trim() !== '' || category !== 'all';
    const reset = () => {
        setQuery('');
        setCategory('all');
    };

    return (
        <section id="applications" aria-labelledby="applications-heading" className={`${container} scroll-mt-24 py-12 sm:py-16 lg:py-20`}>
            <SectionHeading
                id="applications-heading"
                label="DIREKTORI TOOLS INTERNAL & MITRA"
                title="Pilih Aplikasi Kerja Anda"
                description="Akses cepat aplikasi operasional internal dan layanan resmi Badan Pusat Statistik."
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
                <ul className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-5 lg:grid-cols-3 lg:gap-6">
                    {filtered.map((item) => (
                        <li
                            key={item.id}
                            onClickCapture={(e) => {
                                if (item.is_maintenance) {
                                    e.preventDefault();
                                    e.stopPropagation();
                                    setDevApp(item);
                                }
                            }}
                            className="h-full"
                        >
                            <ApplicationCard
                                application={item}
                                categoryLabel={labels[item.category] ?? 'Aplikasi'}
                                onMaintenanceClick={setDevApp}
                            />
                        </li>
                    ))}
                </ul>
            ) : (
                <div className="mt-6 rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center">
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
                            className="mt-4 rounded-xl bg-slate-900 px-4 py-2 text-xs font-bold text-white transition-colors hover:bg-sky-800"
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
                    onClick={() => setDevApp(null)}
                    className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
                >
                    <div
                        onClick={(e) => e.stopPropagation()}
                        className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 text-center shadow-2xl"
                    >
                        <span className="inline-block rounded-full bg-amber-100 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-amber-800">
                            Dalam Pengembangan
                        </span>
                        <h3 className="mt-3 text-lg font-extrabold text-slate-900">{devApp.name}</h3>
                        <p className="mt-2 text-sm leading-6 text-slate-600">
                            {devApp.maintenance_note ||
                                'Aplikasi atau sistem ini sedang dalam tahap pengembangan dan penyempurnaan oleh tim IT BPS Kota Probolinggo.'}
                        </p>
                        <button
                            type="button"
                            onClick={() => setDevApp(null)}
                            className="mt-6 w-full rounded-xl bg-sky-900 px-6 py-2.5 text-sm font-bold text-white transition hover:bg-sky-800 sm:w-auto"
                        >
                            Mengerti
                        </button>
                    </div>
                </div>
            )}
        </section>
    );
}

export default function Index({ portal = {}, applications = [], categories = [], banners = [], year }) {
    const { services = [], contact = {} } = portal || {};

    return (
        <div className="min-h-screen bg-slate-50 font-sans text-slate-900 antialiased [&_a:focus-visible]:outline [&_a:focus-visible]:outline-2 [&_a:focus-visible]:outline-offset-4 [&_a:focus-visible]:outline-sky-500 [&_button:focus-visible]:outline [&_button:focus-visible]:outline-2 [&_button:focus-visible]:outline-offset-4 [&_button:focus-visible]:outline-sky-500">
            <Head title={portal.title}>
                <meta name="description" content={portal.description} />
                <link rel="preload" as="image" href="/gedung-cutout.webp" />
                <link rel="preload" as="image" href="/Baliho.webp" />
                <link rel="preload" as="image" href="/logoBPS.webp" />
            </Head>

            <a
                href="#main-content"
                className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:rounded-xl focus:bg-sky-900 focus:px-5 focus:py-3 focus:text-white"
            >
                Lewati ke konten utama
            </a>

            <PortalHeader portal={portal} />

            <main id="main-content" tabIndex={-1} className="outline-none">
                <PortalHero portal={portal} />

                <ApplicationDirectory applications={applications} categories={categories} />

                {services.length > 0 && (
                    <section id="services" aria-labelledby="services-heading" className="scroll-mt-24 border-y border-slate-200/90 bg-white py-12 sm:py-16 lg:py-20">
                        <div className={container}>
                            <SectionHeading
                                id="services-heading"
                                label="PUSAT BANTUAN & HELPDESK"
                                title="Dukungan Teknis & Administrasi"
                                description="Saluran bantuan resmi bagi pegawai dan mitra terkait akses akun, administrasi kontrak, maupun kendala aplikasi."
                            />
                            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-5 lg:grid-cols-3 lg:gap-6">
                                {services.map((service, index) => (
                                    <article
                                        key={service.id}
                                        className="group flex flex-col justify-between rounded-2xl border border-slate-200 bg-slate-50/60 p-5 transition-all duration-200 hover:-translate-y-0.5 hover:border-sky-300 hover:bg-white hover:shadow-md sm:p-6"
                                    >
                                        <div>
                                            <span aria-hidden="true" className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-sky-900 text-xs font-extrabold text-white">
                                                {String(index + 1).padStart(2, '0')}
                                            </span>
                                            <h3 className="mt-4 text-base font-extrabold text-slate-900 sm:text-lg">{service.title}</h3>
                                            <p className="mt-1.5 text-sm leading-6 text-slate-600">{service.description}</p>
                                        </div>
                                        {service.url && (
                                            <a
                                                href={service.url}
                                                className="mt-5 inline-flex items-center justify-between border-t border-slate-200/80 pt-3.5 text-xs font-bold text-sky-800 transition-colors group-hover:text-sky-600 sm:text-sm"
                                            >
                                                <span>{service.action || 'Hubungi Tim'}</span>
                                                <span aria-hidden="true">↗</span>
                                            </a>
                                        )}
                                    </article>
                                ))}
                            </div>
                        </div>
                    </section>
                )}

                {banners.length > 0 && (
                    <div className={`${container} py-12 sm:py-16 lg:py-20`}>
                        <InformationBanner banners={banners} />
                    </div>
                )}
            </main>

            <PortalFooter institution={portal.institution} year={year} contact={contact} />
        </div>
    );
}
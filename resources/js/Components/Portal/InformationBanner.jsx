import { useState } from 'react';
import { Link } from '@inertiajs/react';

export default function InformationBanner({ banners = [] }) {
    const [index, setIndex] = useState(0);
    const [failedImage, setFailedImage] = useState(null);

    if (!banners.length) return null;

    const total = banners.length;
    const active = index % total;
    const banner = banners[active];

    const badgeText = banner.label || banner.badge || 'INFORMASI RESMI';
    const actionUrl = banner.url || banner.actionUrl || '';
    const actionLabel = banner.button || banner.actionLabel || 'Selengkapnya';
    const hasImage = Boolean(banner.image) && failedImage !== banner.image;
    const isExternal = /^https?:\/\//i.test(actionUrl);
    const isPlayStore = /play\.google\.com/i.test(actionUrl) || /play\s*store/i.test(actionLabel);
    const isDeviceMockup =
        Boolean(banner.is_mockup) ||
        /mockup|koproda/i.test(String(banner.image || ''));

    const prevSlide = () => setIndex((active - 1 + total) % total);
    const nextSlide = () => setIndex((active + 1) % total);

    const handleKeyDown = (e) => {
        if (total <= 1) return;
        if (e.key === 'ArrowLeft') prevSlide();
        if (e.key === 'ArrowRight') nextSlide();
    };

    const actionClass =
        'mt-6 inline-flex w-full items-center justify-center gap-2.5 rounded-xl bg-white px-5 py-3 text-xs font-bold tracking-wide text-slate-900 shadow-md transition-all duration-150 hover:-translate-y-0.5 hover:bg-orange-500 hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-400 active:scale-[0.98] sm:w-auto sm:text-sm';

    const playStoreClass =
        'mt-6 inline-flex w-full items-center justify-center gap-3 rounded-2xl bg-white px-5 py-3 text-slate-950 shadow-lg transition-all duration-200 hover:-translate-y-0.5 hover:bg-orange-500 hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-400 active:scale-[0.98] sm:w-auto';

    return (
        <section
            id="information"
            aria-label="Informasi dan Pengumuman"
            onKeyDown={handleKeyDown}
            tabIndex={total > 1 ? 0 : undefined}
            className="relative scroll-mt-24 overflow-hidden rounded-2xl border border-slate-800 bg-[#09182d] text-white shadow-lg focus:outline-none sm:rounded-3xl"
        >
            <div className="pointer-events-none absolute -right-16 -top-16 h-64 w-64 rounded-full bg-sky-500/15 blur-3xl" />
            <div className="pointer-events-none absolute -bottom-20 right-1/4 h-56 w-56 rounded-full bg-orange-500/15 blur-3xl" />

            <div
                aria-live="polite"
                aria-atomic="true"
                className={`relative grid items-center ${
                    hasImage ? 'lg:grid-cols-[1.2fr_0.8fr]' : ''
                }`}
            >
                <div className="flex flex-col justify-between p-6 text-center sm:p-8 lg:p-10 lg:text-left">
                    <div>
                        <div className="flex flex-wrap items-center justify-center gap-3 lg:justify-between">
                            <span className="border-l-4 border-orange-500 pl-3 text-[11px] font-bold uppercase tracking-[0.18em] text-orange-400">
                                {badgeText}
                            </span>

                            {total > 1 && (
                                <span className="font-mono text-xs font-semibold tracking-wider text-slate-400">
                                    {String(active + 1).padStart(2, '0')} / {String(total).padStart(2, '0')}
                                </span>
                            )}
                        </div>

                        <h2 className="mt-4 text-xl font-extrabold leading-snug tracking-tight text-white sm:text-2xl lg:text-[28px]">
                            {banner.title}
                        </h2>

                        <p className="mx-auto mt-3 max-w-2xl text-sm leading-relaxed text-slate-300 sm:text-[15px] lg:mx-0">
                            {banner.description}
                        </p>
                    </div>

                    {actionUrl && (
                        <div className="flex justify-center lg:justify-start">
                            {isPlayStore ? (
                                <a
                                    href={actionUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className={playStoreClass}
                                >
                                    <svg className="h-6 w-6 shrink-0" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                                        <path d="M3.609 1.814L13.792 12 3.61 22.186a1.75 1.75 0 0 1-.61-1.33V3.144c0-.535.235-1.015.609-1.33zm10.89 10.893l2.302 2.302-10.937 6.333 8.635-8.635zm3.199-3.198l2.807 1.626a1.5 1.5 0 0 1 0 2.598l-2.808 1.626L15.206 12l2.492-2.491zM5.864 2.658L16.802 8.99l-2.303 2.303-8.635-8.635z" />
                                    </svg>
                                    <div className="text-left leading-tight">
                                        <span className="block text-[10px] font-semibold uppercase tracking-wider opacity-75">
                                            Unduh Resmi di
                                        </span>
                                        <span className="block text-sm font-extrabold tracking-tight">
                                            {actionLabel}
                                        </span>
                                    </div>
                                </a>
                            ) : isExternal ? (
                                <a
                                    href={actionUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className={actionClass}
                                >
                                    <span>{actionLabel}</span>
                                    <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true">
                                        <path d="M7 17L17 7M17 7H7M17 7V17" strokeLinecap="round" strokeLinejoin="round" />
                                    </svg>
                                </a>
                            ) : (
                                <Link href={actionUrl} className={actionClass}>
                                    <span>{actionLabel}</span>
                                    <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true">
                                        <path d="M5 12h14M13 5l7 7-7 7" strokeLinecap="round" strokeLinejoin="round" />
                                    </svg>
                                </Link>
                            )}
                        </div>
                    )}
                </div>

                {hasImage &&
                    (isDeviceMockup ? (
                        <div className="relative flex items-center justify-center px-6 pb-8 pt-2 sm:px-8 lg:justify-end lg:py-6 lg:pr-10">
                            <img
                                key={banner.image}
                                src={banner.image}
                                alt={banner.image_alt || banner.title || ''}
                                loading="lazy"
                                decoding="async"
                                onError={() => setFailedImage(banner.image)}
                                className="h-auto max-h-60 w-auto max-w-[250px] object-contain drop-shadow-[0_20px_32px_rgba(0,0,0,0.65)] transition-transform duration-300 hover:scale-105 sm:max-h-72 sm:max-w-[300px] lg:max-h-80 lg:max-w-[340px]"
                            />
                        </div>
                    ) : (
                        <div className="relative aspect-[16/10] w-full overflow-hidden border-t border-slate-800 bg-slate-950 lg:aspect-auto lg:h-full lg:min-h-[260px] lg:border-l lg:border-t-0">
                            <img
                                key={banner.image}
                                src={banner.image}
                                alt={banner.image_alt || banner.title || ''}
                                width="800"
                                height="500"
                                loading="lazy"
                                decoding="async"
                                onError={() => setFailedImage(banner.image)}
                                className="h-full w-full object-cover"
                            />
                        </div>
                    ))}
            </div>

            {total > 1 && (
                <div className="relative flex items-center justify-between gap-4 border-t border-slate-800 bg-[#06101f] px-6 py-3 sm:px-8 lg:px-10">
                    <div className="flex items-center gap-1.5" role="tablist" aria-label="Pilih informasi">
                        {banners.map((item, idx) => {
                            const isCurrent = idx === active;
                            return (
                                <button
                                    key={item.id ?? idx}
                                    type="button"
                                    role="tab"
                                    aria-selected={isCurrent}
                                    aria-label={`Informasi ${idx + 1}: ${item.title || ''}`}
                                    onClick={() => setIndex(idx)}
                                    className={`h-1.5 rounded-sm transition-all duration-200 ${
                                        isCurrent
                                            ? 'w-8 bg-orange-500'
                                            : 'w-3 bg-slate-700 hover:bg-slate-500'
                                    }`}
                                />
                            );
                        })}
                    </div>

                    <div className="flex items-center gap-2">
                        <button
                            type="button"
                            aria-label="Informasi sebelumnya"
                            onClick={prevSlide}
                            className="grid h-9 w-9 place-items-center rounded-lg border border-slate-700 bg-slate-900/80 text-slate-200 transition-colors hover:border-slate-500 hover:bg-slate-800 hover:text-white active:scale-95"
                        >
                            <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true">
                                <path d="M15 18l-6-6 6-6" strokeLinecap="round" strokeLinejoin="round" />
                            </svg>
                        </button>
                        <button
                            type="button"
                            aria-label="Informasi berikutnya"
                            onClick={nextSlide}
                            className="grid h-9 w-9 place-items-center rounded-lg border border-slate-700 bg-slate-900/80 text-slate-200 transition-colors hover:border-slate-500 hover:bg-slate-800 hover:text-white active:scale-95"
                        >
                            <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true">
                                <path d="M9 18l6-6-6-6" strokeLinecap="round" strokeLinejoin="round" />
                            </svg>
                        </button>
                    </div>
                </div>
            )}
        </section>
    );
}

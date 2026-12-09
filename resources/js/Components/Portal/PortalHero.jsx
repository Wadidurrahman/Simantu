import { useEffect, useState } from 'react';
import { Link } from '@inertiajs/react';

function DummyBuilding() {
    return (
        <svg
            viewBox="0 0 1200 650"
            preserveAspectRatio="xMidYMax slice"
            className="h-full w-full object-cover"
            aria-hidden="true"
        >
            <defs>
                <linearGradient id="portal-sky" x2="0" y2="1">
                    <stop offset="0%" stopColor="#0f172a" />
                    <stop offset="100%" stopColor="#0369a1" />
                </linearGradient>
                <linearGradient id="portal-wall" x2="0" y2="1">
                    <stop offset="0%" stopColor="#e2e8f0" />
                    <stop offset="100%" stopColor="#cbd5e1" />
                </linearGradient>
                <pattern id="portal-windows" width="60" height="70" patternUnits="userSpaceOnUse">
                    <rect x="12" y="10" width="36" height="50" rx="4" fill="#0284c7" opacity="0.35" />
                </pattern>
            </defs>
            <rect width="1200" height="650" fill="url(#portal-sky)" />
            <circle cx="1000" cy="150" r="140" fill="#fb923c" opacity="0.12" />
            <circle cx="220" cy="180" r="160" fill="#38bdf8" opacity="0.12" />
            <rect x="250" y="280" width="700" height="370" rx="8" fill="url(#portal-wall)" />
            <rect x="290" y="320" width="620" height="330" fill="url(#portal-windows)" />
        </svg>
    );
}

export default function PortalHero({ portal }) {
    const hero = portal?.hero ?? {};
    const heroImage = hero.image || '/gedung-cutout.webp';
    const [backgroundFailed, setBackgroundFailed] = useState(false);

    useEffect(() => {
        setBackgroundFailed(false);
    }, [heroImage]);

    return (
        <section
            id="portal-hero"
            className="relative w-full overflow-hidden bg-[#08101e] text-white"
            aria-labelledby="portal-heading"
        >
            <div className="relative flex min-h-[340px] w-full flex-col items-center justify-center overflow-hidden pb-16 pt-28 sm:min-h-[400px] sm:pb-20 sm:pt-32 lg:min-h-[440px]">
                <div className="pointer-events-none absolute inset-0 z-[1] h-full w-full">
                    {heroImage && !backgroundFailed ? (
                        <img
                            src={heroImage}
                            alt={hero.alt || 'Gedung BPS Kota Probolinggo'}
                            className="h-full w-full object-cover object-[center_22%]"
                            fetchPriority="high"
                            loading="eager"
                            decoding="async"
                            onError={() => setBackgroundFailed(true)}
                        />
                    ) : (
                        <DummyBuilding />
                    )}

                    <div className="absolute inset-0 bg-gradient-to-b from-[#08101e]/75 via-[#08101e]/60 to-[#08101e]" />
                </div>

                <div className="relative z-[2] flex w-full max-w-5xl flex-col items-center px-4 text-center sm:px-6">
                    <span className="mb-3 inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/10 px-3.5 py-1 text-[10px] font-bold uppercase tracking-[0.24em] text-orange-300 backdrop-blur-md sm:px-4 sm:py-1.5 sm:text-xs">
                        <span className="h-2 w-2 rounded-full bg-orange-400 shadow-[0_0_8px_#fb923c]" />
                        BADAN PUSAT STATISTIK
                    </span>
                    <h1
                        id="portal-heading"
                        className="m-0 bg-gradient-to-b from-white via-white to-sky-100 bg-clip-text text-[clamp(1.75rem,4.5vw,3.75rem)] font-black leading-tight tracking-[0.04em] text-transparent drop-shadow-[0_4px_20px_rgba(8,16,30,0.8)]"
                    >
                        KOTA PROBOLINGGO
                    </h1>
                </div>
            </div>

            <div className="relative z-[3] mx-auto -mt-10 max-w-7xl px-4 pb-10 sm:-mt-12 sm:px-6 sm:pb-12 lg:px-8">
                <div className="flex flex-col justify-between gap-5 rounded-2xl border border-white/10 bg-[#0f172a]/95 p-5 shadow-[0_20px_50px_rgba(0,0,0,0.5)] backdrop-blur-md sm:rounded-3xl sm:p-6 lg:flex-row lg:items-center lg:gap-8 lg:px-8 lg:py-6">
                    <div className="max-w-2xl">
                        <span className="mb-1.5 inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.18em] text-orange-400 sm:text-xs">
                            <span className="h-1.5 w-1.5 rounded-full bg-orange-400 shadow-[0_0_8px_#fb923c]" />
                            PORTAL APLIKASI &amp; LAYANAN
                        </span>
                        <h2 className="m-0 mb-1.5 text-[clamp(1.25rem,2.4vw,1.8rem)] font-bold leading-tight text-white">
                            Terhubung lebih mudah, dalam satu tempat.
                        </h2>
                        <p className="m-0 text-xs leading-relaxed text-slate-300 sm:text-sm">
                            {portal?.description}
                        </p>
                    </div>

                    <div className="flex flex-col gap-2.5 sm:flex-row sm:flex-wrap sm:items-center">
                        <Link
                            href="/login"
                            className="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-full bg-gradient-to-r from-orange-500 to-amber-500 px-5 py-3 text-sm font-bold text-white shadow-[0_10px_25px_rgba(249,115,22,0.35)] transition-all duration-200 hover:-translate-y-0.5 hover:brightness-110 active:scale-95 sm:px-6 sm:py-3.5"
                        >
                            <span>Masuk SIMANTU</span>
                            <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                                <path d="M5 12h14M13 5l7 7-7 7" strokeLinecap="round" strokeLinejoin="round" />
                            </svg>
                        </Link>

                        <a
                            href="#applications"
                            className="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-full border border-sky-400/30 bg-sky-500/15 px-5 py-3 text-sm font-semibold text-sky-100 transition-all duration-200 hover:-translate-y-0.5 hover:bg-sky-500/25 hover:text-white active:scale-95 sm:px-6 sm:py-3.5"
                        >
                            <span>Jelajahi Aplikasi</span>
                            <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                                <path d="M7 17L17 7M17 7H7M17 7V17" strokeLinecap="round" strokeLinejoin="round" />
                            </svg>
                        </a>
                    </div>
                </div>
            </div>
        </section>
    );
}

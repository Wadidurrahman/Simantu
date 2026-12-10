import { useEffect, useRef, useState } from 'react';

const links = [
    ['applications', 'Aplikasi & Tools'],
    ['information', 'Informasi'],
    ['contact', 'Kontak'],
];

export default function PortalHeader({ portal }) {
    const headerRef = useRef(null);
    const buttonRef = useRef(null);
    const [scrolled, setScrolled] = useState(false);
    const [activeSection, setActiveSection] = useState('profile');
    const [open, setOpen] = useState(false);
    const [failedLogo, setFailedLogo] = useState(null);

    const isExpanded = scrolled || open;
    const logoSrc = portal?.logo || '/portal-logos/logoBPS.webp';

    useEffect(() => {
        let frame = 0;

        const update = () => {
            frame = 0;
            const y = window.scrollY;
            setScrolled(y > 24);

            for (const [id] of [...links].reverse()) {
                const el = document.getElementById(id);
                if (el && el.getBoundingClientRect().top <= 180) {
                    setActiveSection(id);
                    break;
                }
            }
        };

        const schedule = () => {
            if (!frame) frame = requestAnimationFrame(update);
        };

        const resize = () => {
            if (window.innerWidth >= 1024) setOpen(false);
            schedule();
        };

        const outside = (event) => {
            if (!headerRef.current?.contains(event.target)) setOpen(false);
        };

        window.addEventListener('scroll', schedule, { passive: true });
        window.addEventListener('resize', resize);
        if (open) document.addEventListener('pointerdown', outside);
        update();

        return () => {
            cancelAnimationFrame(frame);
            window.removeEventListener('scroll', schedule);
            window.removeEventListener('resize', resize);
            document.removeEventListener('pointerdown', outside);
        };
    }, [open]);

    const closeOnEscape = (event) => {
        if (event.key === 'Escape' && open) {
            setOpen(false);
            buttonRef.current?.focus();
        }
    };

    return (
        <header
            ref={headerRef}
            onKeyDown={closeOnEscape}
            onBlur={(event) => {
                if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false);
            }}
            className="pointer-events-none fixed inset-x-0 top-0 z-50"
        >
            <div className="mx-auto max-w-7xl px-3 pt-3.5 sm:px-6 sm:pt-4 lg:px-8">
                <div
                    className={`pointer-events-auto relative flex items-center justify-between transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                        isExpanded
                            ? 'h-14 rounded-tl-[2rem] rounded-tr-2xl rounded-b-2xl border border-sky-400/25 bg-gradient-to-r from-[#0284c7]/95 via-[#0369a1]/95 to-[#0f172a]/95 px-4 shadow-[0_14px_34px_rgba(2,132,199,0.28)] backdrop-blur-sm sm:h-[68px] sm:px-7'
                            : 'h-16 border border-transparent bg-transparent px-1'
                    }`}
                >
                    <a
                        href="#portal-hero"
                        onClick={() => setOpen(false)}
                        className={`group flex items-center gap-3 transition-all duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                            isExpanded
                                ? 'relative left-0 translate-x-0 flex-row text-left'
                                : 'absolute left-1/2 top-1 -translate-x-1/2 flex-col'
                        }`}
                    >
                        <div
                            className={`relative flex items-center justify-center rounded-2xl p-[2.5px] transition-all duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                                isExpanded
                                    ? 'h-9 w-9 sm:h-11 sm:w-11 shadow-md'
                                    : 'h-12 w-12 sm:h-14 sm:w-14 lg:h-16 lg:w-16 shadow-[0_0_30px_rgba(251,146,60,0.35)]'
                            }`}
                        >
                            <span
                                aria-hidden="true"
                                className={`absolute inset-0 rounded-2xl animate-spin-slow transition-opacity duration-500 ${
                                    isExpanded ? 'opacity-75' : 'opacity-100'
                                }`}
                                style={{
                                    background: 'conic-gradient(from 0deg, transparent 0%, #fb923c 25%, #ffffff 50%, #38bdf8 75%, transparent 100%)',
                                }}
                            />

                            {!isExpanded && (
                                <span
                                    aria-hidden="true"
                                    className="absolute -inset-2 -z-10 animate-pulse rounded-3xl bg-gradient-to-tr from-sky-400/30 via-orange-400/25 to-cyan-300/30 blur-md"
                                />
                            )}

                            <div className="relative z-10 flex h-full w-full items-center justify-center overflow-hidden rounded-[13px] bg-white">
                                {logoSrc && failedLogo !== logoSrc ? (
                                    <img
                                        src={logoSrc}
                                        alt="Logo BPS"
                                        onError={() => setFailedLogo(logoSrc)}
                                        className="h-full w-full object-contain p-1"
                                    />
                                ) : (
                                    <span
                                        aria-hidden="true"
                                        className={`bg-gradient-to-br from-sky-700 to-blue-900 bg-clip-text font-black tracking-tight text-transparent transition-all duration-500 ${
                                            isExpanded ? 'text-xs sm:text-sm' : 'text-base sm:text-lg'
                                        }`}
                                    >
                                        BPS
                                    </span>
                                )}
                            </div>
                        </div>

                        <div
                            className={`overflow-hidden transition-all duration-500 ${
                                isExpanded
                                    ? 'max-w-[210px] opacity-100'
                                    : 'pointer-events-none max-w-0 opacity-0'
                            }`}
                        >
                            <strong className="block truncate text-xs font-bold leading-tight text-white sm:text-sm">
                                {portal?.institution || 'BPS Kota Probolinggo'}
                            </strong>
                            <span className="block truncate text-[10px] font-medium text-orange-200 sm:text-[11px]">
                                Portal Data &amp; Layanan
                            </span>
                        </div>
                    </a>

                    <nav
                        id="portal-navigation"
                        aria-label="Navigasi utama"
                        className={`ml-auto transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                            open
                                ? 'visible absolute inset-x-0 top-[calc(100%+0.5rem)] flex flex-col gap-1.5 rounded-2xl border border-sky-400/30 bg-[#0f172a] p-3.5 opacity-100 shadow-[0_20px_50px_rgba(0,0,0,0.8)] lg:static lg:flex-row lg:border-0 lg:bg-transparent lg:p-0 lg:shadow-none'
                                : isExpanded
                                ? 'invisible pointer-events-none opacity-0 lg:visible lg:pointer-events-auto lg:flex lg:translate-x-0 lg:items-center lg:gap-1.5 lg:opacity-100'
                                : 'invisible pointer-events-none translate-x-4 opacity-0'
                        }`}
                    >
                        {links.map(([id, label]) => {
                            const active = activeSection === id;
                            return (
                                <a
                                    key={id}
                                    href={`#${id}`}
                                    onClick={() => {
                                        setActiveSection(id);
                                        setOpen(false);
                                    }}
                                    className={`group relative rounded-xl px-3.5 py-2.5 text-sm font-semibold transition-all duration-200 lg:py-2 ${
                                        active
                                            ? 'bg-white/10 text-white lg:bg-transparent'
                                            : 'text-slate-200 hover:bg-white/10 hover:text-white'
                                    }`}
                                >
                                    {label}
                                    <span
                                        className={`absolute bottom-1 left-3.5 right-3.5 h-[2.5px] rounded-full bg-gradient-to-r from-orange-400 to-amber-300 transition-transform duration-300 ${
                                            active ? 'scale-x-100' : 'scale-x-0 group-hover:scale-x-75'
                                        }`}
                                    />
                                </a>
                            );
                        })}
                    </nav>

                    <button
                        ref={buttonRef}
                        type="button"
                        aria-expanded={open}
                        aria-controls="portal-navigation"
                        aria-label={open ? 'Tutup menu navigasi' : 'Buka menu navigasi'}
                        onClick={() => setOpen(!open)}
                        className={`ml-auto grid h-10 w-10 shrink-0 place-items-center rounded-xl transition-all lg:hidden ${
                            isExpanded
                                ? 'border border-white/25 bg-white/15 text-white hover:bg-white/25 active:scale-95'
                                : 'border border-white/25 bg-slate-950/65 text-white shadow-md backdrop-blur-sm active:scale-95'
                        }`}
                    >
                        {open ? (
                            <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true">
                                <path d="M18 6L6 18M6 6l12 12" strokeLinecap="round" strokeLinejoin="round" />
                            </svg>
                        ) : (
                            <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true">
                                <path d="M4 7h16M4 12h16M4 17h16" strokeLinecap="round" strokeLinejoin="round" />
                            </svg>
                        )}
                    </button>
                </div>
            </div>

            <style>{`
                @keyframes spin-slow {
                    0% { transform: rotate(0deg); }
                    100% { transform: rotate(360deg); }
                }
                .animate-spin-slow {
                    animation: spin-slow 3.5s linear infinite;
                }
            `}</style>
        </header>
    );
}

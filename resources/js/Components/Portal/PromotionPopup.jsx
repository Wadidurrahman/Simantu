import { useEffect, useMemo, useState } from 'react';

const STORAGE_KEY = 'simantu_portal_promo_dismissed_v1';

const readDismissedIds = () => {
    if (typeof window === 'undefined') return [];
    try {
        const raw = window.sessionStorage.getItem(STORAGE_KEY);
        const parsed = raw ? JSON.parse(raw) : [];
        return Array.isArray(parsed) ? parsed : [];
    } catch {
        return [];
    }
};

const writeDismissedIds = (ids) => {
    if (typeof window === 'undefined') return;
    try {
        window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(ids));
    } catch {
    }
};

const resolveImageSrc = (gambar, version) => {
    const raw = (gambar || '').trim();
    if (!raw) return '';
    if (!version) return raw;
    const sep = raw.includes('?') ? '&' : '?';
    return `${raw}${sep}v=${encodeURIComponent(version)}`;
};

export default function PromotionPopup({ promotions = [] }) {
    const [dismissedIds, setDismissedIds] = useState(() => readDismissedIds());
    const [failedIds, setFailedIds] = useState([]);

    const queue = useMemo(() => {
        if (!Array.isArray(promotions) || promotions.length === 0) return [];
        return promotions.filter(
            (item) =>
                item &&
                item.gambar &&
                !dismissedIds.includes(item.id) &&
                !failedIds.includes(item.id)
        );
    }, [promotions, dismissedIds, failedIds]);

    const current = queue[0] || null;

    const dismissCurrent = () => {
        if (!current) return;
        setDismissedIds((prev) => {
            const next = prev.includes(current.id) ? prev : [...prev, current.id];
            writeDismissedIds(next);
            return next;
        });
    };

    useEffect(() => {
        if (!current) return;

        const prevOverflow = document.body.style.overflow;
        document.body.style.overflow = 'hidden';

        const handleKeyDown = (e) => {
            if (e.key === 'Escape') {
                dismissCurrent();
            }
        };

        window.addEventListener('keydown', handleKeyDown);
        return () => {
            document.body.style.overflow = prevOverflow;
            window.removeEventListener('keydown', handleKeyDown);
        };
    }, [current?.id]);

    if (!current) return null;

    const totalAll = promotions.length;
    const currentNumber = Math.min(
        totalAll,
        promotions.findIndex((p) => p.id === current.id) + 1
    );
    const hasLink = Boolean(current.tautan);
    const isExternal = /^https?:\/\//i.test(current.tautan || '');

    return (
        <div
            role="dialog"
            aria-modal="true"
            aria-label={current.judul || 'Informasi Promosi Portal'}
            onClick={dismissCurrent}
            className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-xs transition-opacity duration-200 sm:p-6"
        >
            <div
                onClick={(e) => e.stopPropagation()}
                className="relative flex w-full max-w-[440px] flex-col items-center sm:max-w-[480px]"
            >
                <button
                    type="button"
                    aria-label="Tutup poster promosi"
                    onClick={dismissCurrent}
                    className="absolute -right-2.5 -top-2.5 z-20 grid h-9 w-9 place-items-center rounded-full border border-slate-200 bg-white text-slate-900 shadow-lg transition-all duration-150 hover:scale-105 hover:border-orange-500 hover:bg-orange-500 hover:text-white active:scale-95 sm:-right-3.5 sm:-top-3.5 sm:h-10 sm:w-10"
                >
                    <svg
                        className="h-4 w-4 sm:h-5 sm:w-5"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2.4"
                        aria-hidden="true"
                    >
                        <path d="M18 6L6 18M6 6l12 12" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                </button>

                <div className="w-full overflow-hidden rounded-2xl border border-white/15 bg-slate-900 shadow-[0_24px_60px_rgba(0,0,0,0.65)]">
                    {hasLink ? (
                        <a
                            href={current.tautan}
                            target={isExternal ? '_blank' : undefined}
                            rel={isExternal ? 'noopener noreferrer' : undefined}
                            onClick={dismissCurrent}
                            title={current.judul}
                            className="group block focus:outline-none"
                        >
                            <img
                                src={resolveImageSrc(current.gambar, current.updated_at)}
                                alt={current.judul || 'Poster Promosi'}
                                onError={() => setFailedIds((prev) => [...prev, current.id])}
                                className="mx-auto block max-h-[78dvh] w-full object-contain transition-transform duration-300 group-hover:scale-[1.01]"
                            />
                        </a>
                    ) : (
                        <img
                            src={resolveImageSrc(current.gambar, current.updated_at)}
                            alt={current.judul || 'Poster Promosi'}
                            onError={() => setFailedIds((prev) => [...prev, current.id])}
                            className="mx-auto block max-h-[78dvh] w-full object-contain"
                        />
                    )}
                </div>

                {totalAll > 1 && (
                    <div className="mt-3 flex items-center justify-center">
                        <span className="rounded-full bg-slate-900/90 px-3 py-1 font-mono text-[11px] font-semibold text-slate-200 ring-1 ring-white/15">
                            {currentNumber} / {totalAll}
                        </span>
                    </div>
                )}
            </div>
        </div>
    );
}

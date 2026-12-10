import { useState } from 'react';

const resolveLogoSrc = (logo, version) => {
    const raw = (logo || '').trim();
    if (!raw) return '';
    if (raw.startsWith('blob:') || raw.startsWith('data:')) return raw;
    const normalized = /^https?:\/\//i.test(raw) || raw.startsWith('/') ? raw : `/${raw}`;
    if (!version) return normalized;
    const separator = normalized.includes('?') ? '&' : '?';
    return `${normalized}${separator}v=${encodeURIComponent(version)}`;
};

export default function ApplicationCard({ application, categoryLabel, onMaintenanceClick }) {
    const [failedSrc, setFailedSrc] = useState(null);
    const isMaintenance = Boolean(application.is_maintenance);
    const isAvailable = Boolean(application.url) && !isMaintenance;
    const logoSrc = resolveLogoSrc(application.logo, application.updated_at);

    return (
        <article className="group flex h-full min-w-0 flex-col justify-between overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-2xs transition-all duration-200 hover:-translate-y-0.5 hover:border-sky-300 hover:shadow-lg hover:shadow-slate-200/60">
            <div>
                <div className="relative flex h-28 w-full items-center justify-center border-b border-slate-100 bg-gradient-to-b from-sky-50/75 via-slate-50/50 to-white px-4 pb-3 pt-7">
                    <span className="absolute left-3 top-2.5 rounded-md bg-white/90 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-slate-600 ring-1 ring-inset ring-slate-200/80 transition-colors group-hover:text-sky-800 group-hover:ring-sky-200">
                        {categoryLabel}
                    </span>

                    {isMaintenance && (
                        <span className="absolute right-3 top-2.5 inline-flex items-center gap-1 rounded-md bg-amber-100 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-amber-900">
                            <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
                            Develop
                        </span>
                    )}

                    <div
                        aria-hidden="true"
                        className="flex h-16 w-full max-w-[140px] items-center justify-center text-lg font-black text-[#09182d] transition-transform duration-200 group-hover:scale-110"
                    >
                        {logoSrc && failedSrc !== logoSrc ? (
                            <img
                                key={logoSrc}
                                src={logoSrc}
                                alt=""
                                width="128"
                                height="64"
                                loading="lazy"
                                decoding="async"
                                onError={() => setFailedSrc(logoSrc)}
                                className="max-h-full max-w-full object-contain drop-shadow-[0_2px_6px_rgba(15,23,42,0.08)]"
                            />
                        ) : (
                            <span className="grid h-14 w-14 place-items-center rounded-xl bg-[#09182d] text-base text-white">
                                {application.name.slice(0, 2).toUpperCase()}
                            </span>
                        )}
                    </div>
                </div>

                <div className="px-4 pt-3.5 text-center">
                    <h3 className="truncate text-base font-extrabold tracking-tight text-slate-900 transition-colors group-hover:text-sky-900">
                        {application.name}
                    </h3>
                </div>
            </div>

            <div className="p-4 pt-3">
                {isMaintenance ? (
                    <button
                        type="button"
                        onClick={() => onMaintenanceClick?.(application)}
                        className="inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-xl border border-amber-300 bg-amber-50 px-3.5 text-xs font-bold text-amber-950 transition-colors duration-150 hover:border-amber-500 hover:bg-amber-500 hover:text-white active:scale-[0.98]"
                    >
                        <span className="truncate">Status {application.name}</span>
                        <svg className="h-3.5 w-3.5 shrink-0 transition-transform duration-150 group-hover:translate-x-0.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" aria-hidden="true">
                            <path d="M5 12h14M13 6l6 6-6 6" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                    </button>
                ) : isAvailable ? (
                    <a
                        href={application.url}
                        target={application.external ? '_blank' : undefined}
                        rel={application.external ? 'noopener noreferrer' : undefined}
                        aria-label={`Buka ${application.name}`}
                        className="inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-xl bg-[#09182d] px-3.5 text-xs font-bold text-white transition-colors duration-150 hover:bg-orange-600 active:scale-[0.98]"
                    >
                        <span className="truncate">Buka {application.name}</span>
                        {application.external ? (
                            <svg className="h-3.5 w-3.5 shrink-0 transition-transform duration-150 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" aria-hidden="true">
                                <path d="M7 17L17 7M17 7H8M17 7V16" strokeLinecap="round" strokeLinejoin="round" />
                            </svg>
                        ) : (
                            <svg className="h-3.5 w-3.5 shrink-0 transition-transform duration-150 group-hover:translate-x-0.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" aria-hidden="true">
                                <path d="M5 12h14M13 6l6 6-6 6" strokeLinecap="round" strokeLinejoin="round" />
                            </svg>
                        )}
                    </a>
                ) : (
                    <div className="inline-flex h-9 w-full items-center justify-center rounded-xl border border-slate-200 bg-slate-50 px-3.5 text-xs font-semibold text-slate-400">
                        Segera Hadir
                    </div>
                )}
            </div>
        </article>
    );
}

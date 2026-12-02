import { useState } from 'react';

const formatHost = (url) => {
    if (!url) return '';
    return url.replace(/^https?:\/\//i, '').replace(/\/.*$/, '');
};

export default function ApplicationCard({ application, categoryLabel, onMaintenanceClick }) {
    const [failedLogo, setFailedLogo] = useState(null);
    const isMaintenance = Boolean(application.is_maintenance);
    const isAvailable = Boolean(application.url) && !isMaintenance;
    const host = formatHost(application.url);

    return (
        <article className="group flex h-full min-w-0 flex-col justify-between rounded-2xl border border-slate-200/90 bg-white p-5 transition-all duration-200 hover:-translate-y-0.5 hover:border-sky-300 hover:shadow-lg hover:shadow-slate-200/60">
            <div>
                <div className="flex items-center gap-3.5">
                    <div
                        aria-hidden="true"
                        className="grid h-12 w-12 shrink-0 place-items-center overflow-hidden rounded-xl border border-slate-200/80 bg-slate-50 text-sm font-black text-sky-900 transition-colors group-hover:border-sky-200 group-hover:bg-sky-50/40"
                    >
                        {application.logo && failedLogo !== application.logo ? (
                            <img
                                src={application.logo}
                                alt=""
                                width="48"
                                height="48"
                                loading="eager"
                                decoding="async"
                                onError={() => setFailedLogo(application.logo)}
                                className="h-full w-full object-contain p-1.5"
                            />
                        ) : (
                            application.name.slice(0, 2).toUpperCase()
                        )}
                    </div>

                    <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                            <span className="rounded-md bg-sky-50 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-sky-800 ring-1 ring-inset ring-sky-200/80">
                                {categoryLabel}
                            </span>
                            {isMaintenance && (
                                <span className="rounded-md bg-amber-50 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-amber-800 ring-1 ring-inset ring-amber-200">
                                    Pengembangan
                                </span>
                            )}
                        </div>
                        <h3 className="mt-1 truncate text-base font-extrabold tracking-tight text-slate-900 group-hover:text-sky-900">
                            {application.name}
                        </h3>
                    </div>
                </div>

                <p className="mt-3.5 line-clamp-2 text-sm leading-6 text-slate-600">
                    {application.description}
                </p>

                <dl className="mt-4 space-y-1.5 border-t border-slate-100 pt-3.5 text-xs">
                    {host && (
                        <div className="flex items-center justify-between gap-2 text-slate-500">
                            <dt className="shrink-0 font-medium">Alamat</dt>
                            <dd className="truncate font-mono text-[11px] font-semibold text-slate-700">
                                {host}
                            </dd>
                        </div>
                    )}

                    <div className="flex items-center justify-between gap-2 text-slate-500">
                        <dt className="shrink-0 font-medium">Akses</dt>
                        <dd className="truncate font-semibold text-slate-700">
                            {application.audience ||
                                (application.external ? 'Portal Eksternal (Tab Baru)' : 'Sistem Internal')}
                        </dd>
                    </div>
                </dl>
            </div>

            <div className="mt-5">
                {isMaintenance ? (
                    <button
                        type="button"
                        onClick={() => onMaintenanceClick?.(application)}
                        className="flex h-10 w-full items-center justify-between rounded-xl border border-amber-200 bg-amber-50 px-4 text-xs font-bold text-amber-900 transition-colors hover:bg-amber-100"
                    >
                        <span>Lihat Status Pengembangan</span>
                        <span aria-hidden="true">→</span>
                    </button>
                ) : isAvailable ? (
                    <a
                        href={application.url}
                        target={application.external ? '_blank' : undefined}
                        rel={application.external ? 'noopener noreferrer' : undefined}
                        aria-label={`Buka ${application.name}`}
                        className="flex h-10 items-center justify-between rounded-xl bg-slate-900 px-4 text-xs font-bold text-white transition-colors hover:bg-sky-800"
                    >
                        <span>Buka Aplikasi</span>
                        <span aria-hidden="true" className="transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5">
                            {application.external ? '↗' : '→'}
                        </span>
                    </a>
                ) : (
                    <div className="flex h-10 items-center justify-center rounded-xl border border-slate-200 bg-slate-100 px-4 text-xs font-semibold text-slate-500">
                        Segera Hadir
                    </div>
                )}
            </div>
        </article>
    );
}
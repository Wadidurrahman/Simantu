const navLinks = [
    { label: 'Beranda', href: '#portal-hero' },
    { label: 'Aplikasi & Tools', href: '#applications' },
    { label: 'Informasi', href: '#information' },
    { label: 'Kontak', href: '#contact' },
];

export default function PortalFooter({ institution, year, contact = {} }) {
    const label = institution || 'BPS Kota Probolinggo';

    return (
        <footer id="contact" className="border-t border-slate-200/90 bg-gradient-to-b from-white via-slate-50 to-slate-200/80 text-slate-700">
            <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
                <div className="rounded-2xl border border-slate-200/90 bg-white/95 px-5 py-6 shadow-xs sm:px-7 sm:py-7">
                    <div className="grid grid-cols-1 gap-7 md:grid-cols-[1.15fr_0.85fr_1fr] md:items-start md:gap-8">
                        <div className="flex flex-col items-start">
                            <div className="flex items-center gap-2">
                                <span className="h-4 w-1 rounded-full bg-orange-500" />
                                <span className="text-xs font-extrabold uppercase tracking-widest text-slate-900">
                                    {label}
                                </span>
                            </div>

                            <p className="mt-2.5 max-w-sm text-xs leading-relaxed text-slate-600 sm:text-[13px]">
                                Portal akses aplikasi kerja, layanan statistik, dan informasi resmi {label}.
                            </p>

                            <a
                                href="#portal-hero"
                                className="mt-4 inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-slate-50 px-3.5 py-2 text-[11px] font-bold uppercase tracking-wider text-slate-800 transition-colors hover:border-orange-500 hover:bg-orange-500 hover:text-white"
                            >
                                <span aria-hidden="true">↑</span>
                                <span>Kembali ke Atas</span>
                            </a>
                        </div>

                        <nav aria-label="Navigasi footer">
                            <h2 className="text-xs font-bold tracking-tight text-slate-900">
                                Navigasi
                            </h2>
                            <ul className="mt-2.5 space-y-1.5 text-xs sm:text-[13px]">
                                {navLinks.map((item) => (
                                    <li key={item.href}>
                                        <a
                                            href={item.href}
                                            className="text-slate-600 transition-colors hover:text-orange-600 hover:underline hover:underline-offset-4"
                                        >
                                            {item.label}
                                        </a>
                                    </li>
                                ))}
                            </ul>
                        </nav>

                        <address className="not-italic">
                            <h2 className="text-xs font-bold tracking-tight text-slate-900">
                                Kontak &amp; Layanan
                            </h2>
                            <div className="mt-2.5 space-y-2 text-xs sm:text-[13px]">
                                {contact.address && (
                                    <p className="leading-snug text-slate-600">
                                        {contact.address}
                                    </p>
                                )}
                                {contact.hours && (
                                    <p className="leading-snug text-slate-600">
                                        {contact.hours}
                                    </p>
                                )}
                                {contact.email && (
                                    <p className="break-all">
                                        <a
                                            href={`mailto:${contact.email}`}
                                            className="font-medium text-slate-700 transition-colors hover:text-orange-600"
                                        >
                                            {contact.email}
                                        </a>
                                    </p>
                                )}
                                {contact.phone && (
                                    <p>
                                        {contact.phone_href ? (
                                            <a
                                                href={contact.phone_href}
                                                className="font-medium text-slate-700 transition-colors hover:text-orange-600"
                                            >
                                                {contact.phone}
                                            </a>
                                        ) : (
                                            <span className="font-medium text-slate-700">
                                                {contact.phone}
                                            </span>
                                        )}
                                    </p>
                                )}
                            </div>
                        </address>
                    </div>
                </div>
            </div>

            <div className="border-t-2 border-orange-500/80 bg-slate-100/90 px-4 py-3 text-center">
                <p className="text-[11px] font-medium text-slate-600 sm:text-xs">
                    © {year} {label}. Seluruh hak cipta dilindungi.
                </p>
            </div>
        </footer>
    );
}

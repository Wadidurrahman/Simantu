export default function PortalFooter({ institution, year, contact = {} }) {
    const contactItems = [
        {
            title: 'Email Resmi',
            value: contact.email,
            href: contact.email ? `mailto:${contact.email}` : null,
        },
        {
            title: 'Telepon / WhatsApp',
            value: contact.phone,
            href: contact.phone_href || null,
        },
    ].filter((item) => item.value);

    return (
        <footer className="border-t border-slate-800 bg-[#081529] text-slate-200">
            <section
                id="contact"
                aria-labelledby="contact-heading"
                className="mx-auto grid max-w-7xl gap-8 px-4 py-12 sm:px-6 sm:py-14 lg:grid-cols-[0.85fr_1.4fr] lg:gap-14 lg:px-8"
            >
                <div className="flex flex-col items-start">
                    <span className="border-l-4 border-orange-500 pl-3 text-[11px] font-bold uppercase tracking-[0.18em] text-orange-400">
                        Kontak &amp; Layanan
                    </span>

                    <h2
                        id="contact-heading"
                        className="mt-3 max-w-md text-xl font-extrabold leading-snug tracking-tight text-white sm:text-2xl"
                    >
                        Butuh bantuan atau informasi data?
                    </h2>

                    <p className="mt-2.5 max-w-md text-xs leading-6 text-slate-400 sm:text-sm">
                        Hubungi {institution} atau kunjungi Pelayanan Statistik Terpadu (PST) pada jam operasional kantor.
                    </p>

                    <a
                        href="#portal-hero"
                        className="mt-6 inline-flex items-center gap-2 rounded-lg border border-slate-700 bg-slate-900/80 px-4 py-2.5 text-xs font-bold text-white transition-colors duration-150 hover:border-orange-500 hover:bg-orange-600 active:scale-95"
                    >
                        <span>Kembali ke atas</span>
                        <span aria-hidden="true">↑</span>
                    </a>
                </div>

                <address className="grid content-start gap-3 not-italic sm:grid-cols-2">
                    {contact.address && (
                        <div className="rounded-xl border border-slate-800 bg-[#09182d] p-4 transition-colors duration-150 hover:border-slate-700 sm:col-span-2">
                            <h3 className="text-[10px] font-bold uppercase tracking-[0.16em] text-sky-400">
                                Alamat Kantor
                            </h3>
                            <p className="mt-1.5 text-xs leading-5 text-slate-200 sm:text-sm">
                                {contact.address}
                            </p>

                            {contact.maps_url && (
                                <a
                                    href={contact.maps_url}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="mt-2 inline-flex items-center gap-1.5 text-xs font-bold text-orange-400 transition-colors hover:text-orange-300"
                                >
                                    <span>Buka petunjuk arah</span>
                                    <span aria-hidden="true">↗</span>
                                </a>
                            )}
                        </div>
                    )}

                    {contact.hours && (
                        <div className="rounded-xl border border-slate-800 bg-[#09182d] p-4 transition-colors duration-150 hover:border-slate-700 sm:col-span-2">
                            <h3 className="text-[10px] font-bold uppercase tracking-[0.16em] text-sky-400">
                                Jam Pelayanan
                            </h3>
                            <p className="mt-1.5 text-xs leading-5 text-slate-200 sm:text-sm">
                                {contact.hours}
                            </p>
                        </div>
                    )}

                    {contactItems.map((item) => (
                        <div
                            key={item.title}
                            className="min-w-0 rounded-xl border border-slate-800 bg-[#09182d] p-4 transition-colors duration-150 hover:border-slate-700"
                        >
                            <h3 className="text-[10px] font-bold uppercase tracking-[0.16em] text-sky-400">
                                {item.title}
                            </h3>

                            {item.href ? (
                                <a
                                    href={item.href}
                                    className="mt-1.5 block break-all text-xs font-semibold text-white transition-colors hover:text-orange-300 sm:text-sm"
                                >
                                    {item.value}
                                </a>
                            ) : (
                                <p className="mt-1.5 break-words text-xs text-slate-200 sm:text-sm">
                                    {item.value}
                                </p>
                            )}
                        </div>
                    ))}
                </address>
            </section>

            <div className="border-t border-slate-800 bg-[#050e1c] px-4 py-4">
                <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-1.5 text-center sm:flex-row sm:text-left">
                    <p className="text-[11px] text-slate-400 sm:text-xs">
                        © {year} {institution}. Seluruh hak cipta dilindungi.
                    </p>
                    <p className="text-[10px] font-bold uppercase tracking-widest text-slate-500">
                        PORTAL APLIKASI &amp; LAYANAN
                    </p>
                </div>
            </div>
        </footer>
    );
}

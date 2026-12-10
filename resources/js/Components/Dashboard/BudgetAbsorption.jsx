const WARNA_BAR = {
    blue: 'bg-blue-600',
    amber: 'bg-amber-500',
    emerald: 'bg-emerald-600',
};

export default function BudgetAbsorption({ anggaran = [] }) {
    const daftar = Array.isArray(anggaran) ? anggaran : [];

    return (
        <div className="shrink-0 rounded-lg border border-slate-200 bg-white p-3.5 shadow-xs">
            <h2 className="text-xs font-semibold text-slate-900">Serapan Anggaran</h2>

            <div className="mt-2.5 space-y-2.5">
                {daftar.map((item) => {
                    const persen = Math.min(100, Math.max(0, Number(item.persentase) || 0));
                    return (
                        <div key={item.id ?? item.label}>
                            <div className="mb-1 flex items-center justify-between gap-2 text-xs">
                                <span className="truncate font-medium text-slate-700" title={item.label}>
                                    {item.label}
                                </span>
                                <span className="shrink-0 font-mono font-bold text-slate-900 tabular-nums">
                                    {persen}%
                                </span>
                            </div>
                            <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                                <div
                                    style={{ width: `${persen}%` }}
                                    className={`h-full rounded-full transition-all duration-300 ${
                                        WARNA_BAR[item.color] || WARNA_BAR.blue
                                    }`}
                                />
                            </div>
                        </div>
                    );
                })}
            </div>

            <p className="mt-2.5 border-t border-slate-100 pt-2 text-[11px] leading-snug text-slate-500">
                Data diperbarui otomatis berdasarkan input transaksi operasional terakhir.
            </p>
        </div>
    );
}

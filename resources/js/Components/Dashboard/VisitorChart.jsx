import { useState } from 'react';
import { BarChart3 } from 'lucide-react';

const formatAngka = (val) => new Intl.NumberFormat('id-ID').format(Number(val) || 0);

export default function VisitorChart({ data }) {
    const [hoveredIdx, setHoveredIdx] = useState(null);

    if (!data || !Array.isArray(data.series)) return null;

    const series = data.series;
    const maxVal = Math.max(1, ...series.map((d) => Math.max(d.pengunjung || 0, d.akses || 0)));

    const getTooltipAlign = (idx, total) => {
        if (idx <= 3) return 'left-0';
        if (idx >= total - 4) return 'right-0';
        return 'left-1/2 -translate-x-1/2';
    };

    return (
        <div className="flex min-h-0 flex-1 flex-col justify-between rounded-lg border border-slate-200 bg-white p-3.5 shadow-xs">
            <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2">
                <div className="flex items-center gap-2">
                    <div className="flex h-6 w-6 items-center justify-center rounded-md bg-blue-50 text-blue-600">
                        <BarChart3 className="h-3.5 w-3.5" />
                    </div>
                    <div>
                        <h2 className="text-xs font-semibold text-slate-900">Grafik Kunjungan Portal</h2>
                        <p className="text-[10px] text-slate-500">14 hari terakhir</p>
                    </div>
                </div>

                <div className="flex items-center gap-2 text-right">
                    <div>
                        <p className="text-[9px] font-medium uppercase tracking-wider text-slate-400">Hari Ini</p>
                        <p className="font-mono text-xs font-bold text-blue-700">{formatAngka(data.hari_ini)}</p>
                    </div>
                    <div className="h-5 w-px bg-slate-200" />
                    <div>
                        <p className="text-[9px] font-medium uppercase tracking-wider text-slate-400">Bulan Ini</p>
                        <p className="font-mono text-xs font-bold text-slate-800">{formatAngka(data.bulan_ini)}</p>
                    </div>
                    <div className="h-5 w-px bg-slate-200" />
                    <div>
                        <p className="text-[9px] font-medium uppercase tracking-wider text-slate-400">Total</p>
                        <p className="font-mono text-xs font-bold text-emerald-700">{formatAngka(data.total)}</p>
                    </div>
                </div>
            </div>

            <div className="mt-2 flex min-h-0 flex-1 flex-col justify-end">
                <div className="relative flex h-full min-h-[56px] items-end gap-1.5 pt-5">
                    {series.map((item, idx) => {
                        const tinggiPct = item.pengunjung > 0
                            ? Math.max(14, Math.round((item.pengunjung / maxVal) * 100))
                            : 6;
                        const isHovered = hoveredIdx === idx;

                        return (
                            <div
                                key={item.tanggal}
                                onMouseEnter={() => setHoveredIdx(idx)}
                                onMouseLeave={() => setHoveredIdx(null)}
                                className="relative flex h-full flex-1 flex-col items-center justify-end"
                            >
                                {isHovered && (
                                    <div
                                        className={`pointer-events-none absolute -top-1 z-30 whitespace-nowrap rounded bg-slate-900 px-2 py-0.5 text-[10px] font-medium text-white shadow-md ${getTooltipAlign(idx, series.length)}`}
                                    >
                                        {item.label}: <span className="font-bold">{formatAngka(item.pengunjung)}</span> pengunjung ({formatAngka(item.akses)} akses)
                                    </div>
                                )}

                                <div
                                    style={{ height: `${tinggiPct}%` }}
                                    className={`w-full rounded-t transition-all duration-150 ${
                                        item.pengunjung > 0
                                            ? isHovered
                                                ? 'bg-blue-700'
                                                : 'bg-blue-500'
                                            : isHovered
                                                ? 'bg-slate-300'
                                                : 'bg-slate-100'
                                    }`}
                                />
                            </div>
                        );
                    })}
                </div>

                <div className="mt-1 flex shrink-0 items-center justify-between text-[10px] font-medium text-slate-400 tabular-nums">
                    <span>{series[0]?.label}</span>
                    <span>{series[Math.floor(series.length / 2)]?.label}</span>
                    <span>{series[series.length - 1]?.label}</span>
                </div>
            </div>
        </div>
    );
}

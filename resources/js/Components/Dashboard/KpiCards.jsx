import { useEffect, useState } from 'react';
import { Activity, Wallet, Map, Users, ArrowUpRight, AlertCircle } from 'lucide-react';

const useAnimatedNumber = (target, duration = 800) => {
    const [nilai, setNilai] = useState(0);

    useEffect(() => {
        const akhir = Number(target) || 0;
        let frameId;
        let mulai = null;

        const langkah = (waktu) => {
            if (!mulai) mulai = waktu;
            const progres = Math.min((waktu - mulai) / duration, 1);
            setNilai(Math.floor(progres * akhir));
            if (progres < 1) frameId = window.requestAnimationFrame(langkah);
        };

        frameId = window.requestAnimationFrame(langkah);
        return () => window.cancelAnimationFrame(frameId);
    }, [target, duration]);

    return nilai;
};

export default function KpiCards({ kpi = {} }) {
    const aktif = useAnimatedNumber(kpi?.kegiatan_aktif ?? 0);
    const baru = useAnimatedNumber(kpi?.kegiatan_baru_bulan_ini ?? 0);
    const translok = useAnimatedNumber(kpi?.translok_berjalan ?? 0);
    const pending = useAnimatedNumber(kpi?.translok_pending ?? 0);
    const honor = Math.min(100, Math.max(0, useAnimatedNumber(kpi?.realisasi_honor ?? 0)));
    const mitra = useAnimatedNumber(kpi?.mitra_terlibat ?? 0);

    return (
        <div className="grid shrink-0 grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
            <div className="group relative overflow-hidden rounded-lg border border-slate-200/80 bg-white p-4 shadow-xs transition-all hover:border-blue-300 hover:shadow-md">
                <div className="absolute left-0 top-0 h-full w-1 bg-blue-600" />
                <div className="mb-2 flex items-center justify-between">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Kegiatan Aktif</span>
                    <div className="rounded-md bg-blue-50 p-1.5 text-blue-600 transition-colors group-hover:bg-blue-600 group-hover:text-white">
                        <Activity className="h-4 w-4" strokeWidth={2.2} />
                    </div>
                </div>
                <div className="flex items-baseline justify-between gap-2">
                    <h3 className="text-2xl font-extrabold tracking-tight text-slate-900 tabular-nums">{aktif}</h3>
                    <span className="inline-flex items-center rounded-md bg-emerald-50 px-2 py-0.5 text-[11px] font-bold text-emerald-700">
                        <ArrowUpRight className="mr-0.5 h-3 w-3" />+{baru} bln ini
                    </span>
                </div>
            </div>

            <div className="group relative overflow-hidden rounded-lg border border-slate-200/80 bg-white p-4 shadow-xs transition-all hover:border-amber-300 hover:shadow-md">
                <div className="absolute left-0 top-0 h-full w-1 bg-amber-500" />
                <div className="mb-2 flex items-center justify-between">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Translok Berjalan</span>
                    <div className="rounded-md bg-amber-50 p-1.5 text-amber-600 transition-colors group-hover:bg-amber-500 group-hover:text-white">
                    </div>
                </div>
                <div className="flex items-baseline justify-between gap-2">
                    <h3 className="text-2xl font-extrabold tracking-tight text-slate-900 tabular-nums">{translok}</h3>
                    <span className="inline-flex items-center rounded-md bg-amber-50 px-2 py-0.5 text-[11px] font-bold text-amber-700">
                        <AlertCircle className="mr-1 h-3 w-3" />{pending} pending
                    </span>
                </div>
            </div>

            <div className="group relative overflow-hidden rounded-lg border border-slate-200/80 bg-white p-4 shadow-xs transition-all hover:border-emerald-300 hover:shadow-md">
                <div className="absolute left-0 top-0 h-full w-1 bg-emerald-600" />
                <div className="mb-2 flex items-center justify-between">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Realisasi Honor</span>
                    <div className="rounded-md bg-emerald-50 p-1.5 text-emerald-600 transition-colors group-hover:bg-emerald-600 group-hover:text-white">
                        <Wallet className="h-4 w-4" strokeWidth={2.2} />
                    </div>
                </div>
                <div className="mb-2 flex items-baseline justify-between">
                    <h3 className="text-2xl font-extrabold tracking-tight text-slate-900 tabular-nums">{honor}%</h3>
                    <span className="text-[10px] font-bold uppercase text-slate-400">Pagu</span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                    <div className="h-1.5 rounded-full bg-emerald-500 transition-all duration-700 ease-out" style={{ width: `${honor}%` }} />
                </div>
            </div>

            <div className="group relative overflow-hidden rounded-lg border border-slate-200/80 bg-white p-4 shadow-xs transition-all hover:border-indigo-300 hover:shadow-md">
                <div className="absolute left-0 top-0 h-full w-1 bg-indigo-600" />
                <div className="mb-2 flex items-center justify-between">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Mitra Terlibat</span>
                    <div className="rounded-md bg-indigo-50 p-1.5 text-indigo-600 transition-colors group-hover:bg-indigo-600 group-hover:text-white">
                        <Users className="h-4 w-4" strokeWidth={2.2} />
                    </div>
                </div>
                <div className="flex items-baseline justify-between gap-2">
                    <h3 className="text-2xl font-extrabold tracking-tight text-slate-900 tabular-nums">{mitra}</h3>
                    <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">
                        Aktif Total
                    </span>
                </div>
            </div>
        </div>
    );
}

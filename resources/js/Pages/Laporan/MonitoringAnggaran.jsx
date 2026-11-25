import { useMemo } from 'react';
import { Head } from '@inertiajs/react';
import { Wallet, TrendingUp, PiggyBank, PieChart } from 'lucide-react';
import AuthenticatedLayout from '@/Components/Layout/AuthenticatedLayout';

const formatRupiah = (nilai) => `Rp ${Number(nilai || 0).toLocaleString('id-ID')}`;

const gayaSerapan = (persen) => {
    if (persen >= 85) {
        return {
            bar: 'bg-emerald-600',
            badge: 'bg-emerald-50 text-emerald-700 border-emerald-200',
        };
    }
    if (persen >= 50) {
        return {
            bar: 'bg-blue-600',
            badge: 'bg-blue-50 text-blue-700 border-blue-200',
        };
    }
    return {
        bar: 'bg-amber-500',
        badge: 'bg-amber-50 text-amber-700 border-amber-200',
    };
};

export default function MonitoringAnggaran({ anggaran = [], tahun }) {
    const daftarAnggaran = Array.isArray(anggaran) ? anggaran : [];

    const totalKeseluruhan = useMemo(() => {
        const hasil = daftarAnggaran.reduce(
            (acc, item) => ({
                pagu: acc.pagu + (Number(item.pagu) || 0),
                realisasi: acc.realisasi + (Number(item.realisasi) || 0),
                sisa: acc.sisa + (Number(item.sisa) || 0),
            }),
            { pagu: 0, realisasi: 0, sisa: 0 }
        );
        const persentase = hasil.pagu > 0 ? Number(((hasil.realisasi / hasil.pagu) * 100).toFixed(2)) : 0;
        return { ...hasil, persentase };
    }, [daftarAnggaran]);

    return (
        <AuthenticatedLayout>
            <Head title="Monitoring Anggaran" />

            <div className="w-full max-w-full space-y-4 pb-6">
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                        <div className="flex items-center gap-2">
                            <h1 className="text-lg font-semibold leading-none tracking-tight text-slate-900">
                                Monitoring Serapan Anggaran
                            </h1>
                            {tahun && (
                                <span className="rounded bg-blue-50 px-2 py-0.5 font-mono text-[11px] font-bold text-blue-700">
                                    TA {tahun}
                                </span>
                            )}
                        </div>
                        <p className="mt-1.5 text-xs text-slate-500">
                            Ringkasan pagu, realisasi penyerapan, dan sisa anggaran operasional kegiatan
                        </p>
                    </div>
                </div>

                <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
                    <div className="relative overflow-hidden rounded-lg border border-slate-200/80 bg-white p-4 shadow-xs">
                        <div className="absolute left-0 top-0 h-full w-1 bg-slate-700" />
                        <div className="flex items-center justify-between">
                            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Total Pagu</span>
                            <Wallet className="h-4 w-4 text-slate-600" />
                        </div>
                        <p className="mt-2 text-lg font-extrabold text-slate-900 tabular-nums">
                            {formatRupiah(totalKeseluruhan.pagu)}
                        </p>
                    </div>

                    <div className="relative overflow-hidden rounded-lg border border-slate-200/80 bg-white p-4 shadow-xs">
                        <div className="absolute left-0 top-0 h-full w-1 bg-blue-600" />
                        <div className="flex items-center justify-between">
                            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Total Realisasi</span>
                            <TrendingUp className="h-4 w-4 text-blue-600" />
                        </div>
                        <p className="mt-2 text-lg font-extrabold text-blue-700 tabular-nums">
                            {formatRupiah(totalKeseluruhan.realisasi)}
                        </p>
                    </div>

                    <div className="relative overflow-hidden rounded-lg border border-slate-200/80 bg-white p-4 shadow-xs">
                        <div className="absolute left-0 top-0 h-full w-1 bg-emerald-600" />
                        <div className="flex items-center justify-between">
                            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Sisa Anggaran</span>
                            <PiggyBank className="h-4 w-4 text-emerald-600" />
                        </div>
                        <p className="mt-2 text-lg font-extrabold text-emerald-700 tabular-nums">
                            {formatRupiah(totalKeseluruhan.sisa)}
                        </p>
                    </div>

                    <div className="relative overflow-hidden rounded-lg border border-slate-200/80 bg-white p-4 shadow-xs">
                        <div className="absolute left-0 top-0 h-full w-1 bg-indigo-600" />
                        <div className="flex items-center justify-between">
                            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Serapan Total</span>
                            <PieChart className="h-4 w-4 text-indigo-600" />
                        </div>
                        <p className="mt-2 text-lg font-extrabold text-slate-900 tabular-nums">
                            {totalKeseluruhan.persentase}%
                        </p>
                    </div>
                </div>

                {daftarAnggaran.length > 0 ? (
                    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                        {daftarAnggaran.map((item, idx) => {
                            const persen = Math.min(100, Math.max(0, Number(item.persentase) || 0));
                            const gaya = gayaSerapan(persen);

                            return (
                                <div
                                    key={item.id ?? idx}
                                    className="flex flex-col justify-between space-y-4 rounded-lg border border-slate-200 bg-white p-5 shadow-xs"
                                >
                                    <div className="flex items-start justify-between gap-3">
                                        <div>
                                            <h2 className="text-sm font-semibold text-slate-900">{item.label}</h2>
                                            <p className="mt-0.5 text-xs text-slate-500">
                                                Status penyerapan tahun anggaran {tahun}
                                            </p>
                                        </div>
                                        <span
                                            className={`shrink-0 rounded-md border px-2.5 py-1 text-xs font-semibold tabular-nums ${gaya.badge}`}
                                        >
                                            {persen}% Terserap
                                        </span>
                                    </div>

                                    <div className="space-y-1.5">
                                        <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                                            <div
                                                className={`h-2.5 rounded-full transition-all duration-700 ease-out ${gaya.bar}`}
                                                style={{ width: `${persen}%` }}
                                            />
                                        </div>
                                    </div>

                                    <div className="grid grid-cols-1 gap-3 border-t border-slate-100 pt-3.5 text-xs sm:grid-cols-3">
                                        <div className="rounded-md bg-slate-50 px-3 py-2">
                                            <span className="block text-[11px] font-medium text-slate-500">Pagu Anggaran</span>
                                            <span className="mt-0.5 block font-bold text-slate-900 tabular-nums">
                                                {formatRupiah(item.pagu)}
                                            </span>
                                        </div>
                                        <div className="rounded-md bg-blue-50/60 px-3 py-2">
                                            <span className="block text-[11px] font-medium text-blue-600">Realisasi</span>
                                            <span className="mt-0.5 block font-bold text-blue-700 tabular-nums">
                                                {formatRupiah(item.realisasi)}
                                            </span>
                                        </div>
                                        <div className="rounded-md bg-emerald-50/60 px-3 py-2">
                                            <span className="block text-[11px] font-medium text-emerald-600">Sisa Anggaran</span>
                                            <span className="mt-0.5 block font-bold text-emerald-700 tabular-nums">
                                                {formatRupiah(item.sisa)}
                                            </span>
                                        </div>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                ) : (
                    <div className="rounded-lg border border-slate-200 bg-white p-10 text-center text-xs text-slate-400">
                        Belum ada data anggaran operasional pada tahun anggaran ini.
                    </div>
                )}
            </div>
        </AuthenticatedLayout>
    );
}

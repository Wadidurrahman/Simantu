import { Plus } from 'lucide-react';
import { Link, usePage } from '@inertiajs/react';

export default function DashboardHeader({ tahun }) {
    const { auth } = usePage().props;
    const role = (auth?.user?.role || '').toLowerCase();
    const bolehKelola = ['super_admin', 'admin', 'operator', 'ketua_tim'].includes(role);

    return (
        <div className="flex w-full shrink-0 flex-wrap items-center justify-between gap-3">
            <div>
                <div className="flex items-center gap-2">
                    <h1 className="text-lg font-semibold leading-none tracking-tight text-slate-900">
                        Ringkasan Operasional
                    </h1>
                    {tahun && (
                        <span className="rounded bg-blue-50 px-2 py-0.5 font-mono text-[11px] font-bold text-blue-700">
                            TA {tahun}
                        </span>
                    )}
                </div>
                <p className="mt-1.5 text-xs text-slate-500">
                    Monitoring kegiatan, perjalanan dinas, kemitraan, dan serapan anggaran
                </p>
            </div>

            {bolehKelola && (
                <div className="flex items-center gap-2">
                    <Link
                        href={route('kegiatan.index')}
                        className="inline-flex h-9 items-center justify-center gap-1.5 rounded-md border border-slate-300 bg-white px-3.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50"
                    >
                        <Plus className="h-3.5 w-3.5" />
                        <span>Kegiatan Baru</span>
                    </Link>
                    <Link
                        href={route('translok.alokasi.index')}
                        className="inline-flex h-9 items-center justify-center gap-1.5 rounded-md bg-blue-600 px-3.5 text-xs font-semibold text-white transition-colors hover:bg-blue-700"
                    >
                        <Plus className="h-3.5 w-3.5" />
                        <span>Alokasi Translok</span>
                    </Link>
                </div>
            )}
        </div>
    );
}

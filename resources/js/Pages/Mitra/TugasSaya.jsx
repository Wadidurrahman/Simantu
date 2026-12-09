import { useMemo, useState } from 'react';
import { Head, router } from '@inertiajs/react';
import AuthenticatedLayout from '@/Components/Layout/AuthenticatedLayout';
import { Briefcase, Calendar, CheckCircle2, Clock, Search } from 'lucide-react';

const BULAN_OPTIONS = [
    { value: '', label: 'Semua Bulan' },
    { value: 1, label: '01 - Januari' },
    { value: 2, label: '02 - Februari' },
    { value: 3, label: '03 - Maret' },
    { value: 4, label: '04 - April' },
    { value: 5, label: '05 - Mei' },
    { value: 6, label: '06 - Juni' },
    { value: 7, label: '07 - Juli' },
    { value: 8, label: '08 - Agustus' },
    { value: 9, label: '09 - September' },
    { value: 10, label: '10 - Oktober' },
    { value: 11, label: '11 - November' },
    { value: 12, label: '12 - Desember' },
];

export default function TugasSaya({ filters = {}, mitra = null, items = [] }) {
    const [search, setSearch] = useState('');
    const tahun = filters.tahun || new Date().getFullYear();
    const bulan = filters.bulan || '';

    const filtered = useMemo(() => {
        const q = search.trim().toLowerCase();
        if (!q) return items;
        return items.filter((r) =>
            [r.kd_giat, r.ur_giat, r.nama_tim, r.sebagai]
                .filter(Boolean)
                .join(' ')
                .toLowerCase()
                .includes(q)
        );
    }, [items, search]);

    const handleBulanChange = (val) => {
        router.get(
            route('mitra.tugas'),
            { tahun, bulan: val || undefined },
            { preserveState: true, replace: true }
        );
    };

    return (
        <AuthenticatedLayout>
            <Head title="Daftar Tugas Saya" />

            <div className="rounded-lg border border-slate-200 bg-white shadow-sm">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-4 py-3.5">
                    <div>
                        <h1 className="text-sm font-semibold text-slate-900">Daftar Tugas Saya</h1>
                        <p className="mt-0.5 text-xs text-slate-500">
                            {mitra ? `${mitra.nama} (${mitra.id_sobat || 'Mitra Statistik'})` : 'Akun Mitra'} • Tahun {tahun}
                        </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                        <select
                            value={bulan}
                            onChange={(e) => handleBulanChange(e.target.value)}
                            className="h-8 rounded-md border-slate-300 text-xs font-medium text-slate-700 focus:border-blue-600 focus:ring-blue-600"
                        >
                            {BULAN_OPTIONS.map((b) => (
                                <option key={b.value} value={b.value}>{b.label}</option>
                            ))}
                        </select>

                        <div className="relative w-56">
                            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                            <input
                                type="text"
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                placeholder="Cari kegiatan / tim..."
                                className="h-8 w-full rounded-md border-slate-300 pl-8 pr-3 text-xs text-slate-800 focus:border-blue-600 focus:ring-blue-600"
                            />
                        </div>
                    </div>
                </div>

                <div className="overflow-x-auto">
                    <table className="w-full border-collapse text-left text-xs">
                        <thead>
                            <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-600">
                                <th className="px-4 py-2.5">No</th>
                                <th className="px-4 py-2.5">Bulan</th>
                                <th className="px-4 py-2.5">Kegiatan</th>
                                <th className="px-4 py-2.5">Tim Kerja</th>
                                <th className="px-4 py-2.5">Peran</th>
                                <th className="px-4 py-2.5">Target Volume</th>
                                <th className="px-4 py-2.5">Status</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                            {filtered.length > 0 ? (
                                filtered.map((row, idx) => (
                                    <tr key={row.id} className="hover:bg-slate-50/80">
                                        <td className="px-4 py-3 text-slate-400">{idx + 1}</td>
                                        <td className="px-4 py-3 font-medium text-slate-700">
                                            {String(row.bulan).padStart(2, '0')}/{row.tahun}
                                        </td>
                                        <td className="px-4 py-3">
                                            <span className="font-mono text-[11px] font-semibold text-blue-700">[{row.kd_giat}]</span>{' '}
                                            <span className="font-medium text-slate-900">{row.ur_giat}</span>
                                        </td>
                                        <td className="px-4 py-3 text-slate-600">{row.nama_tim || '-'}</td>
                                        <td className="px-4 py-3 text-slate-600">{row.sebagai || 'Petugas Pendataan'}</td>
                                        <td className="px-4 py-3 font-semibold text-slate-800">
                                            {row.vol} {row.satuan}
                                        </td>
                                        <td className="px-4 py-3">
                                            {row.status === 'dibayar' ? (
                                                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700">
                                                    <CheckCircle2 className="h-3 w-3" /> Selesai &amp; Dibayar
                                                </span>
                                            ) : row.no_bast ? (
                                                <span className="inline-flex items-center gap-1 rounded-full bg-blue-50 px-2.5 py-0.5 text-[11px] font-semibold text-blue-700">
                                                    <Briefcase className="h-3 w-3" /> BAST Terbit
                                                </span>
                                            ) : (
                                                <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-700">
                                                    <Clock className="h-3 w-3" /> Dalam Pelaksanaan
                                                </span>
                                            )}
                                        </td>
                                    </tr>
                                ))
                            ) : (
                                <tr>
                                    <td colSpan={7} className="px-4 py-12 text-center text-xs text-slate-500">
                                        {mitra
                                            ? 'Belum ada penugasan kegiatan pada periode yang dipilih.'
                                            : 'Akun login Anda belum ditautkan dengan data Master Mitra. Hubungi Admin BPS Kota Probolinggo.'}
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
        </AuthenticatedLayout>
    );
}

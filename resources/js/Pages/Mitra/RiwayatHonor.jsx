import { useMemo } from 'react';
import { Head, router } from '@inertiajs/react';
import AuthenticatedLayout from '@/Components/Layout/AuthenticatedLayout';
import { CheckCircle2, Clock, FileCheck2, Wallet } from 'lucide-react';

const BULAN_OPTIONS = [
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

const formatRupiah = (val) =>
    new Intl.NumberFormat('id-ID', {
        style: 'currency',
        currency: 'IDR',
        maximumFractionDigits: 0,
    }).format(Number(val || 0));

export default function RiwayatHonor({ filters = {}, batasSbm = 3300000, mitra = null, items = [] }) {
    const tahun = filters.tahun || new Date().getFullYear();
    const bulan = Number(filters.bulan || new Date().getMonth() + 1);
    const sbmLimit = Number(batasSbm || 3300000);

    const totalHonor = useMemo(
        () => items.reduce((acc, r) => acc + Number(r.jml_hr || 0), 0),
        [items]
    );
    const honorDibayar = useMemo(
        () => items.filter((r) => r.status === 'dibayar').reduce((acc, r) => acc + Number(r.jml_hr || 0), 0),
        [items]
    );
    const persenSbm = Math.round((totalHonor / sbmLimit) * 100);

    const handleBulanChange = (val) => {
        router.get(
            route('mitra.honor'),
            { tahun, bulan: val },
            { preserveState: true, replace: true }
        );
    };

    return (
        <AuthenticatedLayout>
            <Head title="Riwayat Honorarium Saya" />

            <div className="space-y-4">
                <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
                    <div className="rounded-lg border border-slate-200 bg-white p-4 shadow-xs">
                        <div className="flex items-center justify-between">
                            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Total Honor Bulan Ini</span>
                            <Wallet className="h-4 w-4 text-blue-600" />
                        </div>
                        <p className="mt-2 text-xl font-extrabold text-slate-900">{formatRupiah(totalHonor)}</p>
                        <p className="mt-1 text-[11px] text-slate-500">{items.length} kegiatan terdata</p>
                    </div>

                    <div className="rounded-lg border border-slate-200 bg-white p-4 shadow-xs">
                        <div className="flex items-center justify-between">
                            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Sudah Dibayarkan</span>
                            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                        </div>
                        <p className="mt-2 text-xl font-extrabold text-emerald-700">{formatRupiah(honorDibayar)}</p>
                        <p className="mt-1 text-[11px] text-slate-500">Sisa proses: {formatRupiah(Math.max(0, totalHonor - honorDibayar))}</p>
                    </div>

                    <div className="rounded-lg border border-slate-200 bg-white p-4 shadow-xs">
                        <div className="flex items-center justify-between">
                            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Kuota SBM Bulanan</span>
                            <FileCheck2 className="h-4 w-4 text-amber-600" />
                        </div>
                        <p className="mt-2 text-xl font-extrabold text-slate-900">{persenSbm}%</p>
                        <p className="mt-1 text-[11px] text-slate-500">Batas Maksimal {formatRupiah(sbmLimit)}</p>
                    </div>
                </div>

                <div className="rounded-lg border border-slate-200 bg-white shadow-sm">
                    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-4 py-3.5">
                        <div>
                            <h1 className="text-sm font-semibold text-slate-900">Rincian Honorarium &amp; Dokumen</h1>
                            <p className="mt-0.5 text-xs text-slate-500">
                                {mitra ? `${mitra.nama} • ID SOBAT: ${mitra.id_sobat || '-'}` : 'Akun Mitra'} • Tahun {tahun}
                            </p>
                        </div>

                        <select
                            value={bulan}
                            onChange={(e) => handleBulanChange(e.target.value)}
                            className="h-8 rounded-md border-slate-300 text-xs font-medium text-slate-700 focus:border-blue-600 focus:ring-blue-600"
                        >
                            {BULAN_OPTIONS.map((b) => (
                                <option key={b.value} value={b.value}>{b.label}</option>
                            ))}
                        </select>
                    </div>

                    <div className="overflow-x-auto">
                        <table className="w-full border-collapse text-left text-xs">
                            <thead>
                                <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-600">
                                    <th className="px-4 py-2.5">No</th>
                                    <th className="px-4 py-2.5">Kegiatan</th>
                                    <th className="px-4 py-2.5">Tim Kerja</th>
                                    <th className="px-4 py-2.5">Vol</th>
                                    <th className="px-4 py-2.5">Tarif Satuan</th>
                                    <th className="px-4 py-2.5">Jumlah Honor</th>
                                    <th className="px-4 py-2.5">Dokumen Kontrak / BAST</th>
                                    <th className="px-4 py-2.5">Status</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                                {items.length > 0 ? (
                                    items.map((row, idx) => (
                                        <tr key={row.id} className="hover:bg-slate-50/80">
                                            <td className="px-4 py-3 text-slate-400">{idx + 1}</td>
                                            <td className="px-4 py-3">
                                                <span className="font-mono text-[11px] font-semibold text-blue-700">[{row.kd_giat}]</span>{' '}
                                                <span className="font-medium text-slate-900">{row.ur_giat}</span>
                                            </td>
                                            <td className="px-4 py-3 text-slate-600">{row.nama_tim || '-'}</td>
                                            <td className="px-4 py-3 font-semibold text-slate-800">{row.vol} {row.satuan}</td>
                                            <td className="px-4 py-3 text-slate-600 whitespace-nowrap">{formatRupiah(row.hr_satuan)}</td>
                                            <td className="px-4 py-3 font-semibold text-blue-700 whitespace-nowrap">{formatRupiah(row.jml_hr)}</td>
                                            <td className="px-4 py-3 text-[11px] text-slate-600">
                                                <div>Kontrak/SPT: <strong>{row.no_spt || '-'}</strong></div>
                                                <div>BAST: <strong>{row.no_bast || 'Belum terbit'}</strong></div>
                                            </td>
                                            <td className="px-4 py-3 whitespace-nowrap">
                                                {row.status === 'dibayar' ? (
                                                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700">
                                                        <CheckCircle2 className="h-3 w-3" /> Dibayar
                                                    </span>
                                                ) : (
                                                    <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-700">
                                                        <Clock className="h-3 w-3" /> Proses Administrasi
                                                    </span>
                                                )}
                                            </td>
                                        </tr>
                                    ))
                                ) : (
                                    <tr>
                                        <td colSpan={8} className="px-4 py-12 text-center text-xs text-slate-500">
                                            Belum ada rincian honorarium pada bulan ini.
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>
        </AuthenticatedLayout>
    );
}

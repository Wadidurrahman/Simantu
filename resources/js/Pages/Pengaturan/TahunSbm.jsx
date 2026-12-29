import { useState } from 'react';
import { Head, useForm, usePage } from '@inertiajs/react';
import AuthenticatedLayout from '@/Components/Layout/AuthenticatedLayout';
import { CalendarDays, Pencil, Plus, Save, X } from 'lucide-react';

const formatRupiah = (angka) =>
    new Intl.NumberFormat('id-ID', {
        style: 'currency',
        currency: 'IDR',
        maximumFractionDigits: 0,
    }).format(Number(angka || 0));

export default function TahunSbm({ tahunList = [], tahunAktif }) {
    const { flash } = usePage().props;
    const [showForm, setShowForm] = useState(false);
    const [editingTahun, setEditingTahun] = useState(null);

    const form = useForm({
        tahun: '',
        batas_sbm: '3300000',
        status: 'aktif',
        keterangan: '',
    });

    const openTambah = () => {
        setEditingTahun(null);
        form.reset();
        form.clearErrors();
        form.setData({
            tahun: String((Number(tahunAktif) || 2026) + 1),
            batas_sbm: '3300000',
            status: 'aktif',
            keterangan: '',
        });
        setShowForm(true);
    };

    const openEdit = (item) => {
        setEditingTahun(item.tahun);
        form.clearErrors();
        form.setData({
            tahun: item.tahun,
            batas_sbm: String(Math.round(Number(item.batas_sbm || 0))),
            status: item.status || 'aktif',
            keterangan: item.keterangan || '',
        });
        setShowForm(true);
    };

    const closeModal = () => {
        setShowForm(false);
        setEditingTahun(null);
        form.reset();
        form.clearErrors();
    };

    const submit = (e) => {
        e.preventDefault();
        if (editingTahun) {
            form.put(route('pengaturan.tahun-sbm.update', editingTahun), {
                preserveScroll: true,
                onSuccess: closeModal,
            });
        } else {
            form.post(route('pengaturan.tahun-sbm.store'), {
                preserveScroll: true,
                onSuccess: closeModal,
            });
        }
    };

    return (
        <AuthenticatedLayout>
            <Head title="Pengaturan Tahun & Batas SBM" />

            <div className="flex flex-col gap-3 min-h-0 lg:h-[calc(100vh-6.75rem)]">
                {/* Header */}
                <div className="shrink-0 flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                        <h1 className="text-lg font-bold tracking-tight text-slate-900">
                            Tahun &amp; Batas SBM
                        </h1>
                        <p className="text-xs text-slate-500">
                            Kelola tahun anggaran dan batas maksimal honor mitra per bulan (SBM).
                        </p>
                    </div>
                    <button
                        type="button"
                        onClick={openTambah}
                        className="inline-flex items-center justify-center gap-1.5 rounded-md bg-blue-600 px-3.5 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-blue-700"
                    >
                        <Plus className="h-3.5 w-3.5" />
                        Tambah Tahun
                    </button>
                </div>

                {/* Flash Message */}
                {flash?.success && (
                    <div className="shrink-0 rounded-md border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs font-medium text-emerald-800">
                        {flash.success}
                    </div>
                )}

                {/* Panel Tabel */}
                <div className="flex flex-1 flex-col min-h-0 overflow-hidden rounded-lg border border-slate-200 bg-white shadow-sm">
                    <div className="flex-1 min-h-0 overflow-auto max-h-[65vh] lg:max-h-none">
                        <table className="min-w-full divide-y divide-slate-200 text-left text-[13px]">
                            <thead className="sticky top-0 z-10 bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-600 shadow-[0_1px_0_0_#e2e8f0]">
                                <tr>
                                    <th className="w-48 px-4 py-2.5">Tahun</th>
                                    <th className="w-48 px-4 py-2.5">Batas SBM / Bulan</th>
                                    <th className="w-28 px-4 py-2.5 text-center">Status</th>
                                    <th className="min-w-[220px] px-4 py-2.5">Keterangan</th>
                                    <th className="w-32 px-4 py-2.5 text-right">Aksi</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-200 bg-white">
                                {tahunList.length === 0 ? (
                                    <tr>
                                        <td
                                            colSpan={5}
                                            className="px-4 py-12 text-center text-xs text-slate-500"
                                        >
                                            Belum ada data tahun anggaran.
                                        </td>
                                    </tr>
                                ) : (
                                    tahunList.map((item) => {
                                        const isActiveSession = Number(item.tahun) === Number(tahunAktif);
                                        return (
                                            <tr
                                                key={item.tahun}
                                                className={`transition-colors hover:bg-slate-50 ${
                                                    isActiveSession ? 'bg-blue-50/30' : ''
                                                }`}
                                            >
                                                <td className="px-4 py-2.5 font-semibold text-slate-900 whitespace-nowrap">
                                                    <span className="inline-flex items-center gap-2">
                                                        <CalendarDays className="h-3.5 w-3.5 text-blue-600 shrink-0" />
                                                        <span>{item.tahun}</span>
                                                        {isActiveSession && (
                                                            <span className="rounded border border-blue-200 bg-blue-50 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-blue-700">
                                                                Sesi Aktif
                                                            </span>
                                                        )}
                                                    </span>
                                                </td>
                                                <td className="px-4 py-2.5 font-mono text-xs font-semibold text-slate-800 whitespace-nowrap">
                                                    {formatRupiah(item.batas_sbm)}
                                                </td>
                                                <td className="px-4 py-2.5 text-center">
                                                    <span
                                                        className={`inline-block rounded border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${
                                                            item.status === 'aktif'
                                                                ? 'border-emerald-300 bg-emerald-50 text-emerald-800'
                                                                : 'border-slate-300 bg-slate-100 text-slate-600'
                                                        }`}
                                                    >
                                                        {item.status}
                                                    </span>
                                                </td>
                                                <td className="px-4 py-2.5 text-xs text-slate-600">
                                                    {item.keterangan || '-'}
                                                </td>
                                                <td className="px-4 py-2.5 text-right whitespace-nowrap">
                                                    <button
                                                        type="button"
                                                        onClick={() => openEdit(item)}
                                                        className="inline-flex items-center gap-1 rounded border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 transition-colors hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700"
                                                    >
                                                        <Pencil className="h-3 w-3" />
                                                        Ubah SBM
                                                    </button>
                                                </td>
                                            </tr>
                                        );
                                    })
                                )}
                            </tbody>
                        </table>
                    </div>

                    {/* Footer */}
                    <div className="shrink-0 flex items-center justify-between border-t border-slate-200 bg-slate-50/60 px-4 py-2.5 text-xs text-slate-600">
                        <span>
                            Total <strong className="text-slate-800">{tahunList.length}</strong> tahun anggaran
                        </span>
                        {tahunAktif && (
                            <span>
                                Sesi login: <strong className="text-slate-800">TA {tahunAktif}</strong>
                            </span>
                        )}
                    </div>
                </div>
            </div>

            {/* Modal Tambah / Edit */}
            {showForm && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
                    <div className="w-full max-w-md overflow-hidden rounded-lg border border-slate-300 bg-white shadow-xl">
                        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3.5">
                            <h2 className="text-sm font-bold text-slate-900">
                                {editingTahun ? `Ubah Batas SBM TA ${editingTahun}` : 'Tambah Tahun Anggaran'}
                            </h2>
                            <button
                                type="button"
                                onClick={closeModal}
                                className="text-slate-400 hover:text-slate-700"
                            >
                                <X className="h-4 w-4" />
                            </button>
                        </div>

                        <form onSubmit={submit} className="space-y-3 p-5 text-sm">
                            <div>
                                <label className="mb-1 block text-xs font-semibold text-slate-700">
                                    Tahun
                                </label>
                                <input
                                    type="number"
                                    disabled={Boolean(editingTahun)}
                                    value={form.data.tahun}
                                    onChange={(e) => form.setData('tahun', e.target.value)}
                                    className="w-full rounded border border-slate-300 px-3 py-1.5 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500 disabled:bg-slate-100 disabled:text-slate-500"
                                    required
                                />
                                {form.errors.tahun && (
                                    <p className="mt-1 text-xs text-red-600">{form.errors.tahun}</p>
                                )}
                            </div>

                            <div>
                                <label className="mb-1 block text-xs font-semibold text-slate-700">
                                    Batas SBM per Bulan (Rp)
                                </label>
                                <input
                                    type="number"
                                    min="0"
                                    step="1000"
                                    value={form.data.batas_sbm}
                                    onChange={(e) => form.setData('batas_sbm', e.target.value)}
                                    className="w-full rounded border border-slate-300 px-3 py-1.5 font-mono text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                                    required
                                />
                                <p className="mt-1 text-[11px] text-slate-500">
                                    Pratinjau: <strong className="text-slate-700">{formatRupiah(form.data.batas_sbm)}</strong>
                                </p>
                                {form.errors.batas_sbm && (
                                    <p className="mt-1 text-xs text-red-600">{form.errors.batas_sbm}</p>
                                )}
                            </div>

                            <div>
                                <label className="mb-1 block text-xs font-semibold text-slate-700">
                                    Status
                                </label>
                                <select
                                    value={form.data.status}
                                    onChange={(e) => form.setData('status', e.target.value)}
                                    className="w-full rounded border border-slate-300 py-1.5 pl-3 pr-8 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                                >
                                    <option value="aktif">Aktif</option>
                                    <option value="nonaktif">Nonaktif</option>
                                </select>
                                {form.errors.status && (
                                    <p className="mt-1 text-xs text-red-600">{form.errors.status}</p>
                                )}
                            </div>

                            <div>
                                <label className="mb-1 block text-xs font-semibold text-slate-700">
                                    Keterangan (opsional)
                                </label>
                                <input
                                    type="text"
                                    value={form.data.keterangan}
                                    onChange={(e) => form.setData('keterangan', e.target.value)}
                                    placeholder="Contoh: Sesuai PMK SBM 2027"
                                    className="w-full rounded border border-slate-300 px-3 py-1.5 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                                />
                                {form.errors.keterangan && (
                                    <p className="mt-1 text-xs text-red-600">{form.errors.keterangan}</p>
                                )}
                            </div>

                            <div className="flex justify-end gap-2 border-t border-slate-200 pt-3">
                                <button
                                    type="button"
                                    onClick={closeModal}
                                    className="rounded border border-slate-300 px-3.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                                >
                                    Batal
                                </button>
                                <button
                                    type="submit"
                                    disabled={form.processing}
                                    className="inline-flex items-center gap-1.5 rounded bg-blue-600 px-4 py-1.5 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
                                >
                                    <Save className="h-3.5 w-3.5" />
                                    {form.processing ? 'Menyimpan...' : 'Simpan'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </AuthenticatedLayout>
    );
}

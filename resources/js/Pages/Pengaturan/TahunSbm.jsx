import AuthenticatedLayout from '@/Components/Layout/AuthenticatedLayout';
import { Head, useForm } from '@inertiajs/react';
import { useState } from 'react';
import { CalendarDays, Pencil, Plus, Save, X } from 'lucide-react';

const formatRupiah = (angka) =>
    new Intl.NumberFormat('id-ID', {
        style: 'currency',
        currency: 'IDR',
        maximumFractionDigits: 0,
    }).format(Number(angka || 0));

export default function TahunSbm({ tahunList = [], tahunAktif }) {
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
                onSuccess: closeModal,
            });
        } else {
            form.post(route('pengaturan.tahun-sbm.store'), {
                onSuccess: closeModal,
            });
        }
    };

    return (
        <AuthenticatedLayout>
            <Head title="Pengaturan Tahun & Batas SBM" />

            <div className="space-y-6 p-6">
                <div className="flex flex-wrap items-center justify-between gap-4">
                    <div>
                        <h1 className="text-xl font-bold text-slate-800">
                            Pengaturan Tahun & Batas SBM
                        </h1>
                        <p className="text-sm text-slate-500">
                            Kelola tahun anggaran dan batas maksimal honor mitra per bulan (SBM).
                        </p>
                    </div>
                    <button
                        type="button"
                        onClick={openTambah}
                        className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
                    >
                        <Plus className="h-4 w-4" />
                        Tambah Tahun
                    </button>
                </div>

                <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
                    <table className="min-w-full divide-y divide-slate-200 text-sm">
                        <thead className="bg-slate-50 text-left text-xs font-semibold uppercase text-slate-600">
                            <tr>
                                <th className="px-5 py-3">Tahun</th>
                                <th className="px-5 py-3">Batas SBM / Bulan</th>
                                <th className="px-5 py-3">Status</th>
                                <th className="px-5 py-3">Keterangan</th>
                                <th className="px-5 py-3 text-right">Aksi</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                            {tahunList.map((item) => (
                                <tr key={item.tahun} className="hover:bg-slate-50">
                                    <td className="px-5 py-3 font-semibold text-slate-800">
                                        <span className="inline-flex items-center gap-2">
                                            <CalendarDays className="h-4 w-4 text-blue-600" />
                                            {item.tahun}
                                            {Number(item.tahun) === Number(tahunAktif) && (
                                                <span className="rounded bg-blue-50 px-2 py-0.5 text-[11px] font-medium text-blue-700">
                                                    Sesi Aktif
                                                </span>
                                            )}
                                        </span>
                                    </td>
                                    <td className="px-5 py-3 font-mono font-medium text-slate-800">
                                        {formatRupiah(item.batas_sbm)}
                                    </td>
                                    <td className="px-5 py-3">
                                        <span
                                            className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                                                item.status === 'aktif'
                                                    ? 'bg-emerald-50 text-emerald-700'
                                                    : 'bg-slate-100 text-slate-600'
                                            }`}
                                        >
                                            {item.status}
                                        </span>
                                    </td>
                                    <td className="px-5 py-3 text-slate-600">
                                        {item.keterangan || '-'}
                                    </td>
                                    <td className="px-5 py-3 text-right">
                                        <button
                                            type="button"
                                            onClick={() => openEdit(item)}
                                            className="inline-flex items-center gap-1 rounded-md border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100"
                                        >
                                            <Pencil className="h-3.5 w-3.5" />
                                            Ubah SBM
                                        </button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>

            {showForm && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
                    <div className="w-full max-w-md rounded-xl bg-white p-6 shadow-xl">
                        <div className="mb-4 flex items-center justify-between">
                            <h2 className="text-lg font-bold text-slate-800">
                                {editingTahun ? `Ubah Batas SBM TA ${editingTahun}` : 'Tambah Tahun Anggaran'}
                            </h2>
                            <button type="button" onClick={closeModal} className="text-slate-400 hover:text-slate-600">
                                <X className="h-5 w-5" />
                            </button>
                        </div>

                        <form onSubmit={submit} className="space-y-4">
                            <div>
                                <label className="mb-1 block text-xs font-medium text-slate-700">Tahun</label>
                                <input
                                    type="number"
                                    disabled={Boolean(editingTahun)}
                                    value={form.data.tahun}
                                    onChange={(e) => form.setData('tahun', e.target.value)}
                                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm disabled:bg-slate-100"
                                    required
                                />
                                {form.errors.tahun && <p className="mt-1 text-xs text-red-600">{form.errors.tahun}</p>}
                            </div>

                            <div>
                                <label className="mb-1 block text-xs font-medium text-slate-700">
                                    Batas SBM per Bulan (Rp)
                                </label>
                                <input
                                    type="number"
                                    min="0"
                                    step="1000"
                                    value={form.data.batas_sbm}
                                    onChange={(e) => form.setData('batas_sbm', e.target.value)}
                                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono"
                                    required
                                />
                                <p className="mt-1 text-xs text-slate-500">
                                    Pratinjau: {formatRupiah(form.data.batas_sbm)}
                                </p>
                                {form.errors.batas_sbm && <p className="mt-1 text-xs text-red-600">{form.errors.batas_sbm}</p>}
                            </div>

                            <div>
                                <label className="mb-1 block text-xs font-medium text-slate-700">Status</label>
                                <select
                                    value={form.data.status}
                                    onChange={(e) => form.setData('status', e.target.value)}
                                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                                >
                                    <option value="aktif">Aktif</option>
                                    <option value="nonaktif">Nonaktif</option>
                                </select>
                            </div>

                            <div>
                                <label className="mb-1 block text-xs font-medium text-slate-700">Keterangan (opsional)</label>
                                <input
                                    type="text"
                                    value={form.data.keterangan}
                                    onChange={(e) => form.setData('keterangan', e.target.value)}
                                    placeholder="Contoh: Sesuai PMK SBM 2027"
                                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                                />
                            </div>

                            <div className="flex justify-end gap-2 pt-2">
                                <button
                                    type="button"
                                    onClick={closeModal}
                                    className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                                >
                                    Batal
                                </button>
                                <button
                                    type="submit"
                                    disabled={form.processing}
                                    className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
                                >
                                    <Save className="h-4 w-4" />
                                    Simpan
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </AuthenticatedLayout>
    );
}

import { useMemo, useState } from 'react';
import { Head, router, useForm, usePage } from '@inertiajs/react';
import AuthenticatedLayout from '@/Components/Layout/AuthenticatedLayout';
import { AlertTriangle, CalendarDays, Pencil, Plus, Save, Trash2, X } from 'lucide-react';

const formatRupiah = (angka) =>
    new Intl.NumberFormat('id-ID', {
        style: 'currency',
        currency: 'IDR',
        maximumFractionDigits: 0,
    }).format(Number(angka || 0));

const INITIAL_DELETE_MODAL = {
    open: false,
    mode: 'single',
    tahuns: [],
    step: 1,
    confirmText: '',
    processing: false,
};

export default function TahunSbm({ tahunList = [], tahunAktif }) {
    const { flash, errors: pageErrors } = usePage().props;
    const [showForm, setShowForm] = useState(false);
    const [editingTahun, setEditingTahun] = useState(null);
    const [selectedTahuns, setSelectedTahuns] = useState([]);
    const [deleteModal, setDeleteModal] = useState(INITIAL_DELETE_MODAL);

    const isSessionYear = (tahun) => Number(tahun) === Number(tahunAktif);

    const deletableTahuns = useMemo(
        () => tahunList.filter((item) => !isSessionYear(item.tahun)).map((item) => item.tahun),
        [tahunList, tahunAktif]
    );

    const allChecked =
        deletableTahuns.length > 0 && deletableTahuns.every((tahun) => selectedTahuns.includes(tahun));

    const toggleAll = () => {
        setSelectedTahuns(allChecked ? [] : deletableTahuns);
    };

    const toggleOne = (tahun) => {
        if (isSessionYear(tahun)) return;
        setSelectedTahuns((prev) =>
            prev.includes(tahun) ? prev.filter((item) => item !== tahun) : [...prev, tahun]
        );
    };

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
            return;
        }
        form.post(route('pengaturan.tahun-sbm.store'), {
            preserveScroll: true,
            onSuccess: closeModal,
        });
    };

    const openSingleDelete = (tahun) => {
        setDeleteModal({
            open: true,
            mode: 'single',
            tahuns: [tahun],
            step: 1,
            confirmText: '',
            processing: false,
        });
    };

    const openBulkDelete = () => {
        if (selectedTahuns.length === 0) return;
        setDeleteModal({
            open: true,
            mode: 'bulk',
            tahuns: selectedTahuns,
            step: 1,
            confirmText: '',
            processing: false,
        });
    };

    const closeDeleteModal = () => {
        setDeleteModal(INITIAL_DELETE_MODAL);
    };

    const executeDelete = () => {
        setDeleteModal((prev) => ({ ...prev, processing: true }));

        if (deleteModal.mode === 'single') {
            const target = deleteModal.tahuns[0];
            router.delete(route('pengaturan.tahun-sbm.destroy', target), {
                preserveScroll: true,
                onSuccess: () => setSelectedTahuns((prev) => prev.filter((item) => item !== target)),
                onFinish: closeDeleteModal,
            });
            return;
        }

        router.post(
            route('pengaturan.tahun-sbm.bulk-destroy'),
            { tahuns: deleteModal.tahuns },
            {
                preserveScroll: true,
                onSuccess: () => setSelectedTahuns([]),
                onFinish: closeDeleteModal,
            }
        );
    };

    const canConfirmDelete = deleteModal.confirmText.trim().toUpperCase() === 'HAPUS';

    return (
        <AuthenticatedLayout>
            <Head title="Pengaturan Tahun & Batas SBM" />

            <div className="flex min-h-0 flex-col gap-3 lg:h-[calc(100vh-6.75rem)]">
                <div className="flex shrink-0 flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                        <h1 className="text-lg font-bold tracking-tight text-slate-900">
                            Tahun &amp; Batas SBM
                        </h1>
                        <p className="text-xs text-slate-500">
                            Kelola tahun anggaran dan batas maksimal honor mitra per bulan (SBM).
                        </p>
                    </div>
                    <div className="flex items-center gap-2">
                        {selectedTahuns.length > 0 && (
                            <button
                                type="button"
                                onClick={openBulkDelete}
                                className="inline-flex items-center justify-center gap-1.5 rounded-md border border-red-300 bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-700 transition-colors hover:bg-red-100"
                            >
                                <Trash2 className="h-3.5 w-3.5" />
                                Hapus Terpilih ({selectedTahuns.length})
                            </button>
                        )}
                        <button
                            type="button"
                            onClick={openTambah}
                            className="inline-flex items-center justify-center gap-1.5 rounded-md bg-blue-600 px-3.5 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-blue-700"
                        >
                            <Plus className="h-3.5 w-3.5" />
                            Tambah Tahun
                        </button>
                    </div>
                </div>

                {flash?.success && (
                    <div className="shrink-0 rounded-md border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs font-medium text-emerald-800">
                        {flash.success}
                    </div>
                )}

                {pageErrors?.delete && (
                    <div className="shrink-0 rounded-md border border-red-200 bg-red-50 px-3.5 py-2 text-xs font-medium text-red-800">
                        {pageErrors.delete}
                    </div>
                )}

                <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-lg border border-slate-200 bg-white shadow-sm">
                    <div className="max-h-[65vh] min-h-0 flex-1 overflow-auto lg:max-h-none">
                        <table className="min-w-full divide-y divide-slate-200 text-left text-[13px]">
                            <thead className="sticky top-0 z-10 bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-600 shadow-[0_1px_0_0_#e2e8f0]">
                                <tr>
                                    <th className="w-10 px-3 py-2.5 text-center">
                                        <input
                                            type="checkbox"
                                            checked={allChecked}
                                            disabled={deletableTahuns.length === 0}
                                            onChange={toggleAll}
                                            title="Pilih semua tahun (kecuali sesi aktif)"
                                            className="rounded border-slate-300 text-blue-600 focus:ring-blue-500 disabled:cursor-not-allowed disabled:opacity-40"
                                        />
                                    </th>
                                    <th className="w-48 px-4 py-2.5">Tahun</th>
                                    <th className="w-48 px-4 py-2.5">Batas SBM / Bulan</th>
                                    <th className="w-28 px-4 py-2.5 text-center">Status</th>
                                    <th className="min-w-[220px] px-4 py-2.5">Keterangan</th>
                                    <th className="w-40 px-4 py-2.5 text-right">Aksi</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-200 bg-white">
                                {tahunList.length === 0 ? (
                                    <tr>
                                        <td
                                            colSpan={6}
                                            className="px-4 py-12 text-center text-xs text-slate-500"
                                        >
                                            Belum ada data tahun anggaran.
                                        </td>
                                    </tr>
                                ) : (
                                    tahunList.map((item) => {
                                        const isActiveSession = isSessionYear(item.tahun);
                                        const isChecked = selectedTahuns.includes(item.tahun);
                                        const rowClass = isChecked
                                            ? 'bg-blue-50/40'
                                            : isActiveSession
                                            ? 'bg-blue-50/20'
                                            : '';

                                        return (
                                            <tr
                                                key={item.tahun}
                                                className={`transition-colors hover:bg-slate-50 ${rowClass}`}
                                            >
                                                <td className="px-3 py-2.5 text-center">
                                                    <input
                                                        type="checkbox"
                                                        checked={isChecked}
                                                        disabled={isActiveSession}
                                                        onChange={() => toggleOne(item.tahun)}
                                                        title={
                                                            isActiveSession
                                                                ? 'Sesi aktif tidak dapat dihapus'
                                                                : `Pilih TA ${item.tahun}`
                                                        }
                                                        className="rounded border-slate-300 text-blue-600 focus:ring-blue-500 disabled:cursor-not-allowed disabled:opacity-35"
                                                    />
                                                </td>
                                                <td className="whitespace-nowrap px-4 py-2.5 font-semibold text-slate-900">
                                                    <span className="inline-flex items-center gap-2">
                                                        <CalendarDays className="h-3.5 w-3.5 shrink-0 text-blue-600" />
                                                        <span>{item.tahun}</span>
                                                        {isActiveSession && (
                                                            <span className="rounded border border-blue-200 bg-blue-50 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-blue-700">
                                                                Sesi Aktif
                                                            </span>
                                                        )}
                                                    </span>
                                                </td>
                                                <td className="whitespace-nowrap px-4 py-2.5 font-mono text-xs font-semibold text-slate-800">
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
                                                <td className="whitespace-nowrap px-4 py-2.5 text-right">
                                                    <div className="inline-flex items-center gap-1.5">
                                                        <button
                                                            type="button"
                                                            onClick={() => openEdit(item)}
                                                            className="inline-flex items-center gap-1 rounded border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 transition-colors hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700"
                                                        >
                                                            <Pencil className="h-3 w-3" />
                                                            Ubah SBM
                                                        </button>
                                                        <button
                                                            type="button"
                                                            disabled={isActiveSession}
                                                            onClick={() => openSingleDelete(item.tahun)}
                                                            title={
                                                                isActiveSession
                                                                    ? 'Sesi aktif tidak dapat dihapus'
                                                                    : `Hapus TA ${item.tahun}`
                                                            }
                                                            className="rounded border border-slate-300 bg-white p-1.5 text-slate-600 transition-colors hover:border-red-300 hover:bg-red-50 hover:text-red-700 disabled:cursor-not-allowed disabled:opacity-35"
                                                        >
                                                            <Trash2 className="h-3.5 w-3.5" />
                                                        </button>
                                                    </div>
                                                </td>
                                            </tr>
                                        );
                                    })
                                )}
                            </tbody>
                        </table>
                    </div>

                    <div className="flex shrink-0 items-center justify-between border-t border-slate-200 bg-slate-50/60 px-4 py-2.5 text-xs text-slate-600">
                        <span>
                            Total <strong className="text-slate-800">{tahunList.length}</strong> tahun anggaran
                            {selectedTahuns.length > 0 && (
                                <span className="ml-2 text-blue-700">
                                    • <strong>{selectedTahuns.length}</strong> dipilih
                                </span>
                            )}
                        </span>
                        {tahunAktif && (
                            <span>
                                Sesi login: <strong className="text-slate-800">TA {tahunAktif}</strong>
                            </span>
                        )}
                    </div>
                </div>
            </div>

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

            {deleteModal.open && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
                    <div className="w-full max-w-md rounded-lg border border-slate-300 bg-white p-5 shadow-xl">
                        <div className="flex items-center gap-2 text-slate-900">
                            <AlertTriangle className="h-4 w-4 text-red-600" />
                            <h3 className="text-sm font-bold">
                                Hapus Tahun Anggaran ({deleteModal.tahuns.length})
                            </h3>
                        </div>

                        {deleteModal.step === 1 ? (
                            <div className="mt-3 space-y-3 text-xs text-slate-700">
                                <p>
                                    Tahun yang dipilih:{' '}
                                    <strong className="text-slate-900">
                                        {deleteModal.tahuns.map((tahun) => `TA ${tahun}`).join(', ')}
                                    </strong>
                                </p>
                                <div className="rounded border border-red-200 bg-red-50 p-3 text-red-800">
                                    Penghapusan bersifat permanen dan tidak bisa dibatalkan. Pastikan tidak ada
                                    data aktif yang terhubung ke tahun ini.
                                </div>

                                <div className="flex justify-end gap-2 pt-2">
                                    <button
                                        type="button"
                                        onClick={closeDeleteModal}
                                        className="rounded border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                                    >
                                        Batal
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setDeleteModal((prev) => ({ ...prev, step: 2 }))}
                                        className="rounded bg-red-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-red-700"
                                    >
                                        Lanjutkan
                                    </button>
                                </div>
                            </div>
                        ) : (
                            <div className="mt-3 space-y-3 text-xs text-slate-700">
                                <p>
                                    Ketik{' '}
                                    <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono font-bold text-slate-900">
                                        HAPUS
                                    </span>{' '}
                                    untuk mengonfirmasi penghapusan permanen.
                                </p>
                                <input
                                    type="text"
                                    value={deleteModal.confirmText}
                                    onChange={(e) =>
                                        setDeleteModal((prev) => ({ ...prev, confirmText: e.target.value }))
                                    }
                                    placeholder="Ketik HAPUS"
                                    autoFocus
                                    className="w-full rounded border border-slate-300 px-3 py-1.5 text-sm focus:border-red-500 focus:outline-none"
                                />

                                <div className="flex justify-end gap-2 pt-2">
                                    <button
                                        type="button"
                                        onClick={() => setDeleteModal((prev) => ({ ...prev, step: 1 }))}
                                        disabled={deleteModal.processing}
                                        className="rounded border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                                    >
                                        Kembali
                                    </button>
                                    <button
                                        type="button"
                                        onClick={executeDelete}
                                        disabled={!canConfirmDelete || deleteModal.processing}
                                        className="rounded bg-red-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-40"
                                    >
                                        {deleteModal.processing ? 'Menghapus...' : 'Hapus Permanen'}
                                    </button>
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            )}
        </AuthenticatedLayout>
    );
}

import React, { useState } from 'react';
import AuthenticatedLayout from '@/Components/Layout/AuthenticatedLayout';
import { Head, router, useForm, usePage } from '@inertiajs/react';
import { FileSpreadsheet, Download, Upload, X, Loader2, AlertCircle } from 'lucide-react';

export default function MasterMitra({ auth, mitras = [], filters = {} }) {
    const { flash } = usePage().props;
    const [search, setSearch] = useState(filters.search || '');
    const [statusFilter, setStatusFilter] = useState(filters.status || '');
    const [modalOpen, setModalOpen] = useState(false);
    const [importOpen, setImportOpen] = useState(false);
    const [editingItem, setEditingItem] = useState(null);

    const { data, setData, post, put, processing, errors, reset, clearErrors } = useForm({
        id_sobat: '',
        nama: '',
        email: '',
        no_hp: '',
        jenis_kelamin: '',
        status: 'aktif',
    });

    const importForm = useForm({ file: null });

    const handleSearch = (e) => {
        e.preventDefault();
        router.get(route('mitra.index'), { search, status: statusFilter }, { preserveState: true });
    };

    const openCreate = () => {
        setEditingItem(null);
        clearErrors();
        reset();
        setData({
            id_sobat: '',
            nama: '',
            email: '',
            no_hp: '',
            jenis_kelamin: '',
            status: 'aktif',
        });
        setModalOpen(true);
    };

    const openEdit = (item) => {
        setEditingItem(item);
        clearErrors();
        setData({
            id_sobat: item.id_sobat || '',
            nama: item.nama || '',
            email: item.email || '',
            no_hp: item.no_hp || '',
            jenis_kelamin: item.jenis_kelamin || '',
            status: item.status || 'aktif',
        });
        setModalOpen(true);
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        if (editingItem) {
            put(route('mitra.update', editingItem.id), {
                onSuccess: () => setModalOpen(false),
            });
        } else {
            post(route('mitra.store'), {
                onSuccess: () => setModalOpen(false),
            });
        }
    };

    const handleImportSubmit = (e) => {
        e.preventDefault();
        if (!importForm.data.file || importForm.processing) return;
        importForm.post(route('mitra.import'), {
            forceFormData: true,
            preserveScroll: true,
            onSuccess: () => {
                importForm.reset();
                setImportOpen(false);
            },
        });
    };

    const handleDelete = (item) => {
        if (confirm(`Hapus data mitra "${item.nama}" beserta akun loginnya?`)) {
            router.delete(route('mitra.destroy', item.id));
        }
    };

    return (
        <AuthenticatedLayout user={auth?.user}>
            <Head title="Master Mitra" />

            <div className="p-6 space-y-4">
                {flash?.success && (
                    <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-medium text-emerald-800">
                        {flash.success}
                    </div>
                )}

                {errors?.error && (
                    <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-800">
                        {errors.error}
                    </div>
                )}

                <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5">
                    <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3 mb-4">
                        <div>
                            <h1 className="text-lg font-semibold text-slate-800">Master Data Mitra</h1>
                            <p className="text-xs text-slate-500">Total {mitras.length} mitra statistik terdaftar</p>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                            <form onSubmit={handleSearch} className="flex items-center gap-2">
                                <input
                                    type="text"
                                    value={search}
                                    onChange={(e) => setSearch(e.target.value)}
                                    placeholder="Cari nama / ID Sobat / HP..."
                                    className="text-sm border-slate-300 rounded-lg focus:border-blue-500 focus:ring-blue-500"
                                />
                                <select
                                    value={statusFilter}
                                    onChange={(e) => {
                                        setStatusFilter(e.target.value);
                                        router.get(route('mitra.index'), { search, status: e.target.value }, { preserveState: true });
                                    }}
                                    className="text-sm border-slate-300 rounded-lg focus:border-blue-500 focus:ring-blue-500"
                                >
                                    <option value="">Semua Status</option>
                                    <option value="aktif">Aktif</option>
                                    <option value="nonaktif">Nonaktif</option>
                                </select>
                                <button
                                    type="submit"
                                    className="px-3 py-2 text-sm bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg border border-slate-300"
                                >
                                    Cari
                                </button>
                            </form>

                            <button
                                type="button"
                                onClick={() => { importForm.reset(); importForm.clearErrors(); setImportOpen(true); }}
                                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-medium bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-300 rounded-lg"
                            >
                                <FileSpreadsheet className="h-4 w-4" />
                                <span>Import Excel</span>
                            </button>

                            <button
                                type="button"
                                onClick={openCreate}
                                className="px-4 py-2 text-sm font-medium bg-blue-600 hover:bg-blue-700 text-white rounded-lg shadow-sm"
                            >
                                + Tambah Mitra
                            </button>
                        </div>
                    </div>

                    <div className="overflow-x-auto border border-slate-200 rounded-lg">
                        <table className="min-w-full divide-y divide-slate-200 text-sm">
                            <thead className="bg-slate-50 text-slate-600 text-xs uppercase">
                                <tr>
                                    <th className="px-4 py-3 text-left">No</th>
                                    <th className="px-4 py-3 text-left">ID Sobat</th>
                                    <th className="px-4 py-3 text-left">Nama Lengkap</th>
                                    <th className="px-4 py-3 text-left">L/P</th>
                                    <th className="px-4 py-3 text-left">Email &amp; No. HP</th>
                                    <th className="px-4 py-3 text-left">Akun Login</th>
                                    <th className="px-4 py-3 text-center">Status</th>
                                    <th className="px-4 py-3 text-right">Aksi</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100 bg-white">
                                {mitras.length === 0 ? (
                                    <tr>
                                        <td colSpan="8" className="px-4 py-8 text-center text-slate-400">
                                            Belum ada data mitra yang ditemukan.
                                        </td>
                                    </tr>
                                ) : (
                                    mitras.map((m, i) => (
                                        <tr key={m.id} className="hover:bg-slate-50">
                                            <td className="px-4 py-2.5 text-slate-500">{i + 1}</td>
                                            <td className="px-4 py-2.5 font-mono text-xs text-slate-700">{m.id_sobat || '-'}</td>
                                            <td className="px-4 py-2.5 font-medium text-slate-800">{m.nama}</td>
                                            <td className="px-4 py-2.5 text-slate-600 capitalize">{m.jenis_kelamin || '-'}</td>
                                            <td className="px-4 py-2.5 text-xs text-slate-600">
                                                <div>{m.email || '-'}</div>
                                                <div className="text-slate-400">{m.no_hp || '-'}</div>
                                            </td>
                                            <td className="px-4 py-2.5 text-xs text-slate-600">
                                                {m.akun_username ? (
                                                    <span className="px-2 py-0.5 bg-blue-50 text-blue-700 rounded font-mono">
                                                        {m.akun_username}
                                                    </span>
                                                ) : (
                                                    <span className="text-slate-400">-</span>
                                                )}
                                            </td>
                                            <td className="px-4 py-2.5 text-center">
                                                <span
                                                    className={`px-2.5 py-0.5 rounded-full text-xs font-medium ${
                                                        m.status === 'aktif'
                                                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                                            : 'bg-slate-100 text-slate-600 border border-slate-200'
                                                    }`}
                                                >
                                                    {m.status}
                                                </span>
                                            </td>
                                            <td className="px-4 py-2.5 text-right space-x-2">
                                                <button
                                                    type="button"
                                                    onClick={() => openEdit(m)}
                                                    className="text-xs font-medium text-blue-600 hover:text-blue-800"
                                                >
                                                    Edit
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => handleDelete(m)}
                                                    className="text-xs font-medium text-red-600 hover:text-red-800"
                                                >
                                                    Hapus
                                                </button>
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>

            {modalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
                    <div className="bg-white rounded-xl shadow-xl border border-slate-200 w-full max-w-lg p-6">
                        <h2 className="text-base font-semibold text-slate-800 mb-4">
                            {editingItem ? 'Edit Data Mitra' : 'Tambah Data Mitra Baru'}
                        </h2>
                        <form onSubmit={handleSubmit} className="space-y-3 text-sm">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                <div>
                                    <label className="block text-xs font-medium text-slate-600 mb-1">ID Sobat</label>
                                    <input
                                        type="text"
                                        value={data.id_sobat}
                                        onChange={(e) => setData('id_sobat', e.target.value)}
                                        className="w-full border-slate-300 rounded-lg text-sm"
                                        placeholder="Contoh: 357423010001"
                                    />
                                    {errors.id_sobat && <p className="text-xs text-red-600 mt-1">{errors.id_sobat}</p>}
                                </div>
                                <div>
                                    <label className="block text-xs font-medium text-slate-600 mb-1">Status</label>
                                    <select
                                        value={data.status}
                                        onChange={(e) => setData('status', e.target.value)}
                                        className="w-full border-slate-300 rounded-lg text-sm"
                                    >
                                        <option value="aktif">Aktif</option>
                                        <option value="nonaktif">Nonaktif</option>
                                    </select>
                                </div>
                            </div>

                            <div>
                                <label className="block text-xs font-medium text-slate-600 mb-1">Nama Lengkap *</label>
                                <input
                                    type="text"
                                    required
                                    value={data.nama}
                                    onChange={(e) => setData('nama', e.target.value)}
                                    className="w-full border-slate-300 rounded-lg text-sm"
                                />
                                {errors.nama && <p className="text-xs text-red-600 mt-1">{errors.nama}</p>}
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                <div>
                                    <label className="block text-xs font-medium text-slate-600 mb-1">Jenis Kelamin</label>
                                    <select
                                        value={data.jenis_kelamin}
                                        onChange={(e) => setData('jenis_kelamin', e.target.value)}
                                        className="w-full border-slate-300 rounded-lg text-sm"
                                    >
                                        <option value="">-- Pilih --</option>
                                        <option value="laki-laki">Laki-laki</option>
                                        <option value="perempuan">Perempuan</option>
                                    </select>
                                </div>
                                <div>
                                    <label className="block text-xs font-medium text-slate-600 mb-1">No. HP / WhatsApp</label>
                                    <input
                                        type="text"
                                        value={data.no_hp}
                                        onChange={(e) => setData('no_hp', e.target.value)}
                                        className="w-full border-slate-300 rounded-lg text-sm"
                                    />
                                </div>
                            </div>

                            <div>
                                <label className="block text-xs font-medium text-slate-600 mb-1">Email</label>
                                <input
                                    type="email"
                                    value={data.email}
                                    onChange={(e) => setData('email', e.target.value)}
                                    className="w-full border-slate-300 rounded-lg text-sm"
                                    placeholder="Opsional (digunakan sebagai kontak & identitas akun)"
                                />
                                {errors.email && <p className="text-xs text-red-600 mt-1">{errors.email}</p>}
                            </div>

                            <div className="rounded-lg border border-blue-100 bg-blue-50/70 px-3 py-2 text-xs text-blue-800">
                                {editingItem?.akun_username ? (
                                    <span>
                                        Akun login tertaut: <strong className="font-mono">{editingItem.akun_username}</strong>
                                    </span>
                                ) : (
                                    <span>
                                        Akun login mitra akan dibuat otomatis saat disimpan menggunakan <strong>ID Sobat</strong> (atau email/nama) sebagai username dengan password awal <strong className="font-mono">12345678</strong>.
                                    </span>
                                )}
                            </div>

                            <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                                <button
                                    type="button"
                                    onClick={() => setModalOpen(false)}
                                    className="px-4 py-2 text-sm text-slate-600 hover:bg-slate-100 rounded-lg"
                                >
                                    Batal
                                </button>
                                <button
                                    type="submit"
                                    disabled={processing}
                                    className="px-4 py-2 text-sm font-medium bg-blue-600 hover:bg-blue-700 text-white rounded-lg disabled:opacity-50"
                                >
                                    {processing ? 'Menyimpan...' : 'Simpan'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {importOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
                    <div className="bg-white rounded-xl shadow-xl border border-slate-200 w-full max-w-lg p-6">
                        <div className="flex items-center justify-between mb-4">
                            <div className="flex items-center gap-2">
                                <FileSpreadsheet className="h-5 w-5 text-emerald-600" />
                                <div>
                                    <h2 className="text-base font-semibold text-slate-800">Import Master Data Mitra</h2>
                                    <p className="text-xs text-slate-500">Akun login otomatis dibuat untuk mitra baru (password: 12345678)</p>
                                </div>
                            </div>
                            <button
                                type="button"
                                onClick={() => !importForm.processing && setImportOpen(false)}
                                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
                            >
                                <X className="h-4 w-4" />
                            </button>
                        </div>

                        <form onSubmit={handleImportSubmit} className="space-y-4 text-sm">
                            <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-blue-100 bg-blue-50/70 px-3.5 py-2.5">
                                <div className="text-xs text-blue-900">
                                    <p className="font-semibold">Template Excel (.xlsx):</p>
                                    <p className="text-blue-700">ID Sobat &amp; No. HP otomatis terformat teks</p>
                                </div>
                                <a
                                    href={route('mitra.template')}
                                    className="inline-flex items-center gap-1.5 rounded-lg border border-blue-200 bg-white px-3 py-1.5 text-xs font-semibold text-blue-700 hover:bg-blue-50"
                                >
                                    <Download className="h-3.5 w-3.5" />
                                    <span>Download Template</span>
                                </a>
                            </div>

                            <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-300 bg-slate-50/60 px-4 py-7 text-center hover:border-blue-400">
                                <input
                                    type="file"
                                    accept=".xlsx,.xls,.csv"
                                    className="hidden"
                                    disabled={importForm.processing}
                                    onChange={(e) => importForm.setData('file', e.target.files?.[0] || null)}
                                />
                                <Upload className="h-6 w-6 text-slate-400" />
                                <p className="mt-2 text-xs font-semibold text-slate-700">
                                    {importForm.data.file ? importForm.data.file.name : 'Klik untuk memilih file .xlsx / .csv'}
                                </p>
                                <p className="mt-0.5 text-[11px] text-slate-400">
                                    Otomatis tercatat atas nama: <strong>{auth?.user?.name}</strong>
                                </p>
                            </label>

                            {importForm.errors.file && (
                                <p className="flex items-start gap-1.5 text-xs font-medium text-rose-600">
                                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                                    <span>{importForm.errors.file}</span>
                                </p>
                            )}

                            <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                                <button
                                    type="button"
                                    onClick={() => setImportOpen(false)}
                                    disabled={importForm.processing}
                                    className="px-4 py-2 text-sm text-slate-600 hover:bg-slate-100 rounded-lg"
                                >
                                    Batal
                                </button>
                                <button
                                    type="submit"
                                    disabled={!importForm.data.file || importForm.processing}
                                    className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg disabled:opacity-50"
                                >
                                    {importForm.processing ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
                                    <span>{importForm.processing ? 'Mengimpor...' : 'Mulai Import'}</span>
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </AuthenticatedLayout>
    );
}

import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Head, router, useForm, usePage } from '@inertiajs/react';
import AuthenticatedLayout from '@/Components/Layout/AuthenticatedLayout';
import CustomSelect from '@/Components/CustomSelect';
import ConfirmModal from '@/Components/ConfirmModal';
import {
    Search, Plus, Pencil, Trash2, Users, BriefcaseBusiness,
    FileText, Tag, Wallet, X, Save, Loader2, RotateCcw,
    AlertCircle, Columns3, FileSpreadsheet, Upload, Download, CheckCircle2,
} from 'lucide-react';

const DATA_AWAL = {
    tim_id: '',
    ur_giat: '',
    satuan: '',
    hr_satuan: '',
    is_active: true,
};

const COLUMNS = [
    { key: 'tim', label: 'Tim Kerja', defaultVisible: true },
    { key: 'kode', label: 'Kode', defaultVisible: true },
    { key: 'ur_giat', label: 'Uraian Kegiatan', defaultVisible: true },
    { key: 'satuan', label: 'Satuan', defaultVisible: true },
    { key: 'hr_satuan', label: 'Honor / Satuan', defaultVisible: true },
    { key: 'status', label: 'Status', defaultVisible: true },
];

const STATUS_OPTIONS = [
    { value: 'semua', label: 'Semua Status' },
    { value: 'aktif', label: 'Aktif' },
    { value: 'nonaktif', label: 'Nonaktif' },
];

const rupiah = v => new Intl.NumberFormat('id-ID', { maximumFractionDigits: 0 }).format(Number(v) || 0);

export default function Index({ auth, giats = [], timOptions = [], tahunAktif, permissions = {} }) {
    const { flash, errors: pageErrors = {} } = usePage().props;
    const [pencarian, setPencarian] = useState('');
    const [filterTim, setFilterTim] = useState('');
    const [filterStatus, setFilterStatus] = useState('semua');
    const [jumpNo, setJumpNo] = useState('');
    const [highlightedId, setHighlightedId] = useState(null);
    const [colOpen, setColOpen] = useState(false);
    const [modalOpen, setModalOpen] = useState(false);
    const [importOpen, setImportOpen] = useState(false);
    const [editItem, setEditItem] = useState(null);
    const [targetHapus, setTargetHapus] = useState(null);
    const [menghapus, setMenghapus] = useState(false);
    const [visibleCols, setVisibleCols] = useState(() => Object.fromEntries(COLUMNS.map(c => [c.key, c.defaultVisible])));

    const toolbarRef = useRef(null);
    const rowRefs = useRef({});
    const { data, setData, post, put, processing, errors, reset, clearErrors } = useForm(DATA_AWAL);
    const importForm = useForm({ file: null });

    useEffect(() => {
        const close = e => toolbarRef.current && !toolbarRef.current.contains(e.target) && setColOpen(false);
        document.addEventListener('mousedown', close);
        return () => document.removeEventListener('mousedown', close);
    }, []);

    const timList = useMemo(() => timOptions.map(t => ({ value: t.id, label: `${t.kd_tim}. ${t.nama_tim}` })), [timOptions]);
    const filterTimList = useMemo(() => [{ value: '', label: 'Semua Tim Kerja' }, ...timList], [timList]);

    const daftar = useMemo(() => {
        const q = pencarian.trim().toLowerCase();
        return giats.filter(item => {
            const matchQ = !q || [item.kd_tim, item.nama_tim, item.kd_giat, item.ur_giat, item.satuan].some(v => String(v ?? '').toLowerCase().includes(q));
            const matchTim = !filterTim || String(item.tim_id) === String(filterTim);
            const matchStatus = filterStatus === 'semua' || (filterStatus === 'aktif' ? item.is_active : !item.is_active);
            return matchQ && matchTim && matchStatus;
        });
    }, [giats, pencarian, filterTim, filterStatus]);

    const activeCols = useMemo(() => COLUMNS.filter(c => visibleCols[c.key]), [visibleCols]);
    const allSelected = COLUMNS.every(c => visibleCols[c.key]);

    const jumpTo = raw => {
        const no = Number(raw);
        if (!no || no < 1 || no > daftar.length) return;
        const target = daftar[no - 1];
        setHighlightedId(target.id);
        rowRefs.current[target.id]?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        setTimeout(() => setHighlightedId(prev => (prev === target.id ? null : prev)), 1600);
    };

    const bukaTambah = () => {
        reset();
        clearErrors();
        setData({ ...DATA_AWAL, tim_id: timOptions.length === 1 ? timOptions[0].id : '' });
        setEditItem(null);
        setModalOpen(true);
    };

    const bukaEdit = item => {
        clearErrors();
        setData({
            tim_id: item.tim_id ?? '',
            ur_giat: item.ur_giat ?? '',
            satuan: item.satuan ?? '',
            hr_satuan: item.hr_satuan ?? '',
            is_active: Boolean(item.is_active),
        });
        setEditItem(item);
        setModalOpen(true);
    };

    const tutupForm = () => {
        if (processing) return;
        setModalOpen(false);
        setEditItem(null);
        clearErrors();
        reset();
    };

    const simpan = e => {
        e.preventDefault();
        const opts = { preserveScroll: true, onSuccess: tutupForm };
        editItem ? put(route('kegiatan.update', editItem.id), opts) : post(route('kegiatan.store'), opts);
    };

    const submitImport = e => {
        e.preventDefault();
        if (!importForm.data.file || importForm.processing) return;
        importForm.post(route('kegiatan.import'), {
            forceFormData: true,
            preserveScroll: true,
            onSuccess: () => {
                importForm.reset();
                setImportOpen(false);
            },
        });
    };

    const hapusData = () => {
        if (!targetHapus || menghapus) return;
        setMenghapus(true);
        router.delete(route('kegiatan.destroy', targetHapus.id), {
            preserveScroll: true,
            onSuccess: () => setTargetHapus(null),
            onFinish: () => setMenghapus(false),
        });
    };

    const inputCls = name => `h-8 w-full min-w-0 rounded-md border bg-white px-2.5 text-xs font-medium text-slate-800 outline-none transition focus:ring-1 ${errors[name] ? 'border-rose-400 focus:border-rose-600 focus:ring-rose-600' : 'border-slate-300 focus:border-blue-600 focus:ring-blue-600'}`;
    const errMsg = name => errors[name] && <p className="mt-0.5 flex items-center gap-1 text-[11px] font-medium text-rose-600"><AlertCircle className="h-3 w-3 shrink-0" /><span>{errors[name]}</span></p>;

    return (
        <AuthenticatedLayout user={auth?.user}>
            <Head title="Master Honor Kegiatan" />

            <div className="flex h-[calc(100vh-5.75rem)] min-h-[420px] w-full max-w-full flex-col gap-3">
                <div className="flex shrink-0 flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                        <div className="flex items-center gap-2">
                            <h1 className="text-base font-semibold tracking-tight text-slate-900">Master Honor Kegiatan</h1>
                            {tahunAktif && <span className="rounded bg-blue-50 px-2 py-0.5 font-mono text-[11px] font-bold text-blue-700">TA {tahunAktif}</span>}
                        </div>
                        <p className="mt-0.5 text-xs text-slate-500">Kelola daftar kegiatan, satuan, dan rate standar honorarium per tim kerja</p>
                    </div>
                    {permissions.canCreate && (
                        <div className="flex items-center gap-2">
                            <button
                                type="button"
                                onClick={() => { importForm.reset(); importForm.clearErrors(); setImportOpen(true); }}
                                className="inline-flex h-8 items-center justify-center gap-1.5 rounded-md border border-emerald-300 bg-emerald-50 px-3 text-xs font-semibold text-emerald-700 transition hover:bg-emerald-100"
                            >
                                <FileSpreadsheet className="h-3.5 w-3.5" />
                                <span>Import Excel</span>
                            </button>
                            <button type="button" onClick={bukaTambah} className="inline-flex h-8 items-center justify-center gap-1.5 rounded-md bg-blue-600 px-3.5 text-xs font-semibold text-white transition hover:bg-blue-700">
                                <Plus className="h-3.5 w-3.5" />
                                <span>Tambah Kegiatan</span>
                            </button>
                        </div>
                    )}
                </div>

                {flash?.success && (
                    <div className="flex shrink-0 items-center gap-2 rounded-md border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs font-medium text-emerald-800">
                        <CheckCircle2 className="h-4 w-4 shrink-0" />
                        <span>{flash.success}</span>
                    </div>
                )}

                {pageErrors.hapus && (
                    <div className="flex shrink-0 items-center gap-2 rounded-md border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-medium text-rose-700">
                        <AlertCircle className="h-4 w-4 shrink-0" />
                        <span>{pageErrors.hapus}</span>
                    </div>
                )}

                {modalOpen && typeof document !== 'undefined' && createPortal(
                    <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-slate-950/50 p-3 backdrop-blur-xs">
                        <section className="flex w-full max-w-2xl flex-col rounded-lg border border-slate-200 bg-white shadow-xl">
                            <div className="flex items-center justify-between border-b border-slate-200 px-4 py-2.5">
                                <div>
                                    <h2 className="text-sm font-semibold text-slate-900">{editItem ? 'Ubah Master Honor Kegiatan' : 'Tambah Master Honor Kegiatan'}</h2>
                                    <p className="text-[11px] text-slate-500">{editItem ? `Kode Kegiatan: ${editItem.kd_tim}.${editItem.kd_giat}` : 'Kode kegiatan dibuat otomatis berurutan sesuai tim kerja'}</p>
                                </div>
                                <button type="button" onClick={tutupForm} disabled={processing} className="rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"><X className="h-4 w-4" /></button>
                            </div>

                            <form onSubmit={simpan} className="p-4">
                                <div className="grid grid-cols-1 gap-x-3 gap-y-2.5 sm:grid-cols-2">
                                    <div className="space-y-1 sm:col-span-2">
                                        <label className="text-[11px] font-semibold text-slate-700">Tim Kerja <span className="text-rose-600">*</span></label>
                                        <CustomSelect value={data.tim_id} onChange={v => setData('tim_id', v)} options={timList} placeholder="Pilih tim kerja" icon={BriefcaseBusiness} disabled={processing} hasError={Boolean(errors.tim_id)} searchable />
                                        {errMsg('tim_id')}
                                    </div>

                                    <div className="space-y-1 sm:col-span-2">
                                        <label className="text-[11px] font-semibold text-slate-700">Uraian Kegiatan <span className="text-rose-600">*</span></label>
                                        <div className="relative">
                                            <FileText className="pointer-events-none absolute left-2.5 top-2 h-3.5 w-3.5 text-slate-400" />
                                            <input type="text" value={data.ur_giat} onChange={e => setData('ur_giat', e.target.value)} placeholder="Contoh: Honor petugas pencacahan lapangan (PCL)" className={`${inputCls('ur_giat')} pl-8`} disabled={processing} required />
                                        </div>
                                        {errMsg('ur_giat')}
                                    </div>

                                    <div className="space-y-1">
                                        <label className="text-[11px] font-semibold text-slate-700">Satuan <span className="text-rose-600">*</span></label>
                                        <div className="relative">
                                            <Tag className="pointer-events-none absolute left-2.5 top-2 h-3.5 w-3.5 text-slate-400" />
                                            <input type="text" value={data.satuan} onChange={e => setData('satuan', e.target.value)} placeholder="Contoh: O-B, O-K, Dokumen" className={`${inputCls('satuan')} pl-8`} disabled={processing} required />
                                        </div>
                                        {errMsg('satuan')}
                                    </div>

                                    <div className="space-y-1">
                                        <label className="text-[11px] font-semibold text-slate-700">Rate Honor per Satuan (Rp) <span className="text-rose-600">*</span></label>
                                        <div className="relative">
                                            <Wallet className="pointer-events-none absolute left-2.5 top-2 h-3.5 w-3.5 text-slate-400" />
                                            <input type="number" min="0" step="1" value={data.hr_satuan} onChange={e => setData('hr_satuan', e.target.value)} placeholder="0" className={`${inputCls('hr_satuan')} pl-8 text-right font-mono`} disabled={processing} required />
                                        </div>
                                        {errMsg('hr_satuan')}
                                    </div>

                                    <div className="flex items-end sm:col-span-2">
                                        <label className="flex h-9 w-full cursor-pointer items-center justify-between rounded-md border border-slate-200 bg-slate-50 px-3">
                                            <div className="flex items-center gap-2">
                                                <span className="text-xs font-semibold text-slate-800">Status Kegiatan:</span>
                                                <span className="text-[11px] text-slate-500">{data.is_active ? 'Aktif (tersedia untuk penugasan & anggaran)' : 'Nonaktif (disembunyikan)'}</span>
                                            </div>
                                            <input type="checkbox" checked={data.is_active} onChange={e => setData('is_active', e.target.checked)} disabled={processing} className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500" />
                                        </label>
                                    </div>
                                </div>

                                <div className="mt-3.5 flex flex-col-reverse gap-2 border-t border-slate-200 pt-3 sm:flex-row sm:justify-end">
                                    <button type="button" onClick={tutupForm} disabled={processing} className="inline-flex h-8 items-center justify-center gap-1.5 rounded-md border border-slate-300 bg-white px-3.5 text-xs font-semibold text-slate-700 hover:bg-slate-50">
                                        <X className="h-3.5 w-3.5" />
                                        <span>Batal</span>
                                    </button>
                                    <button type="submit" disabled={processing} className="inline-flex h-8 items-center justify-center gap-1.5 rounded-md bg-blue-600 px-4 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-50">
                                        {processing ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
                                        <span>{processing ? 'Menyimpan...' : editItem ? 'Simpan Perubahan' : 'Simpan Kegiatan'}</span>
                                    </button>
                                </div>
                            </form>
                        </section>
                    </div>,
                    document.body
                )}

                {importOpen && typeof document !== 'undefined' && createPortal(
                    <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-slate-950/50 p-3 backdrop-blur-xs">
                        <section className="flex w-full max-w-xl flex-col rounded-lg border border-slate-200 bg-white shadow-xl">
                            <div className="flex items-center justify-between border-b border-slate-200 px-4 py-2.5">
                                <div className="flex items-center gap-2">
                                    <FileSpreadsheet className="h-4 w-4 text-emerald-600" />
                                    <div>
                                        <h2 className="text-sm font-semibold text-slate-900">Import Master Honor Kegiatan</h2>
                                        <p className="text-[11px] text-slate-500">Tahun Anggaran {tahunAktif}</p>
                                    </div>
                                </div>
                                <button type="button" onClick={() => !importForm.processing && setImportOpen(false)} className="rounded-md p-1 text-slate-400 hover:bg-slate-100">
                                    <X className="h-4 w-4" />
                                </button>
                            </div>

                            <form onSubmit={submitImport} className="space-y-3 p-4 text-xs">
                                <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-blue-100 bg-blue-50/70 px-3 py-2">
                                    <div className="text-[11px] text-blue-900">
                                        <p className="font-semibold">Template Excel (.xlsx) 2 Sheet:</p>
                                        <p className="text-blue-700">Lengkap dengan sheet Referensi Tim Kerja aktif TA {tahunAktif}</p>
                                    </div>
                                    <a href={route('kegiatan.template')} className="inline-flex h-7 items-center gap-1.5 rounded-md border border-blue-200 bg-white px-2.5 text-xs font-semibold text-blue-700 hover:bg-blue-50">
                                        <Download className="h-3.5 w-3.5" />
                                        <span>Download Template</span>
                                    </a>
                                </div>

                                <label className="flex cursor-pointer flex-col items-center justify-center rounded-lg border-2 border-dashed border-slate-300 bg-slate-50/50 px-4 py-6 text-center hover:border-blue-400">
                                    <input
                                        type="file"
                                        accept=".xlsx,.xls,.csv"
                                        className="hidden"
                                        disabled={importForm.processing}
                                        onChange={e => importForm.setData('file', e.target.files?.[0] || null)}
                                    />
                                    <Upload className="h-6 w-6 text-slate-400" />
                                    <p className="mt-1.5 font-semibold text-slate-700">
                                        {importForm.data.file ? importForm.data.file.name : 'Klik untuk memilih file .xlsx / .csv'}
                                    </p>
                                    <p className="mt-0.5 text-[11px] text-slate-400">Otomatis tercatat atas nama: <strong>{auth?.user?.name}</strong></p>
                                </label>

                                {importForm.errors.file && (
                                    <p className="flex items-start gap-1 text-[11px] font-medium text-rose-600">
                                        <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                                        <span>{importForm.errors.file}</span>
                                    </p>
                                )}

                                <div className="flex justify-end gap-2 border-t border-slate-200 pt-3">
                                    <button type="button" onClick={() => setImportOpen(false)} disabled={importForm.processing} className="inline-flex h-8 items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3.5 font-semibold text-slate-700 hover:bg-slate-50">
                                        <X className="h-3.5 w-3.5" /><span>Batal</span>
                                    </button>
                                    <button type="submit" disabled={!importForm.data.file || importForm.processing} className="inline-flex h-8 items-center gap-1.5 rounded-md bg-emerald-600 px-4 font-semibold text-white hover:bg-emerald-700 disabled:opacity-50">
                                        {importForm.processing ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Upload className="h-3.5 w-3.5" />}
                                        <span>{importForm.processing ? 'Mengimpor...' : 'Mulai Import'}</span>
                                    </button>
                                </div>
                            </form>
                        </section>
                    </div>,
                    document.body
                )}

                <ConfirmModal
                    show={Boolean(targetHapus)}
                    title="Konfirmasi Hapus Kegiatan"
                    description="Apakah Anda yakin ingin menghapus kegiatan berikut? Kegiatan yang sudah digunakan pada data petugas atau translok tidak dapat dihapus."
                    details={targetHapus ? [
                        { label: 'Tim Kerja', value: `${targetHapus.kd_tim}. ${targetHapus.nama_tim || '-'}` },
                        { label: 'Kode Kegiatan', value: targetHapus.kd_giat, mono: true },
                        { label: 'Uraian', value: targetHapus.ur_giat },
                        { label: 'Rate Honor', value: `Rp ${rupiah(targetHapus.hr_satuan)} / ${targetHapus.satuan || '-'}`, mono: true },
                    ] : []}
                    confirmLabel="Ya, Hapus"
                    processingLabel="Menghapus..."
                    processing={menghapus}
                    onClose={() => setTargetHapus(null)}
                    onConfirm={hapusData}
                />

                <section className="relative flex min-h-0 w-full flex-1 flex-col overflow-hidden rounded-lg border border-slate-200 bg-white shadow-sm">
                    <div ref={toolbarRef} className="flex shrink-0 flex-col gap-2.5 border-b border-slate-200 p-3 sm:flex-row sm:items-center sm:justify-between">
                        <div className="flex min-w-0 flex-1 flex-col gap-2 sm:flex-row sm:items-center">
                            <div className="relative min-w-0 flex-1">
                                <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                                <input type="search" value={pencarian} onChange={e => setPencarian(e.target.value)} placeholder="Cari kode, uraian kegiatan, tim kerja, atau satuan..." className={`${inputCls('pencarian')} pl-8`} />
                            </div>
                            <CustomSelect value={filterTim} onChange={setFilterTim} options={filterTimList} placeholder="Semua Tim Kerja" className="sm:w-52" searchable />
                            <CustomSelect value={filterStatus} onChange={setFilterStatus} options={STATUS_OPTIONS} placeholder="Semua Status" className="sm:w-36" />
                        </div>

                        <div className="flex flex-wrap items-center justify-end gap-2">
                            <div className="relative">
                                <button type="button" onClick={() => setColOpen(p => !p)} className={`inline-flex h-8 items-center gap-1.5 rounded-md border px-2.5 text-xs font-medium transition ${colOpen ? 'border-slate-400 bg-slate-100 text-slate-900' : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'}`}>
                                    <Columns3 className="h-3.5 w-3.5" />
                                    <span>Kolom</span>
                                </button>
                                {colOpen && (
                                    <div className="absolute right-0 top-full z-50 mt-1.5 w-52 rounded-md border border-slate-200 bg-white p-2.5 shadow-xl">
                                        <div className="mb-1.5 flex items-center justify-between border-b border-slate-100 pb-1.5">
                                            <span className="text-[11px] font-semibold text-slate-700">Tampilkan Kolom</span>
                                            <button type="button" onClick={() => setColOpen(false)} className="rounded p-0.5 text-slate-400 hover:bg-slate-100"><X className="h-3.5 w-3.5" /></button>
                                        </div>
                                        <label className="mb-1 flex cursor-pointer items-center gap-2 rounded-md bg-slate-50 px-2 py-1 text-xs font-semibold text-slate-800 hover:bg-slate-100">
                                            <input type="checkbox" checked={allSelected} onChange={() => setVisibleCols(Object.fromEntries(COLUMNS.map(c => [c.key, !allSelected])))} className="h-3.5 w-3.5 rounded border-slate-300 text-blue-600" />
                                            <span>All (Semua Kolom)</span>
                                        </label>
                                        <div className="space-y-0.5">
                                            {COLUMNS.map(col => (
                                                <label key={col.key} className="flex cursor-pointer items-center gap-2 rounded-md px-2 py-1 text-xs text-slate-700 hover:bg-slate-50">
                                                    <input type="checkbox" checked={Boolean(visibleCols[col.key])} onChange={() => setVisibleCols(p => ({ ...p, [col.key]: !p[col.key] }))} className="h-3.5 w-3.5 rounded border-slate-300 text-blue-600" />
                                                    <span>{col.label}</span>
                                                </label>
                                            ))}
                                        </div>
                                    </div>
                                )}
                            </div>
                            <button type="button" onClick={() => { setPencarian(''); setFilterTim(''); setFilterStatus('semua'); setJumpNo(''); }} className="inline-flex h-8 items-center gap-1.5 rounded-md border border-slate-300 bg-white px-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50">
                                <RotateCcw className="h-3.5 w-3.5" />
                                <span>Reset</span>
                            </button>
                        </div>
                    </div>

                    <div className="min-h-0 w-full flex-1 overflow-auto">
                        <table className="w-full table-auto border-collapse text-left text-xs">
                            <thead className="sticky top-0 z-10 border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-600">
                                <tr>
                                    <th className="w-12 px-3 py-2.5 text-center whitespace-nowrap">No</th>
                                    {activeCols.map(col => (
                                        <th key={col.key} className={`px-3 py-2.5 ${['kode', 'satuan', 'status'].includes(col.key) ? 'text-center whitespace-nowrap' : col.key === 'hr_satuan' ? 'text-right whitespace-nowrap' : ''}`}>
                                            {col.label}
                                        </th>
                                    ))}
                                    <th className="px-3 py-2.5 text-right whitespace-nowrap">Tindakan</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                                {daftar.length === 0 ? (
                                    <tr>
                                        <td colSpan={activeCols.length + 2} className="px-4 py-16 text-center">
                                            <Users className="mx-auto h-8 w-8 text-slate-300" />
                                            <p className="mt-2 text-xs font-semibold text-slate-600">Tidak ada kegiatan ditemukan</p>
                                            <p className="mt-0.5 text-[11px] text-slate-400">Periksa kata kunci pencarian, tim kerja, atau filter status.</p>
                                        </td>
                                    </tr>
                                ) : daftar.map((item, idx) => (
                                    <tr key={item.id} ref={el => { rowRefs.current[item.id] = el; }} className={`transition-colors ${highlightedId === item.id ? 'bg-blue-50/90' : 'hover:bg-slate-50/80'}`}>
                                        <td className="px-3 py-2.5 text-center font-mono text-[11px] font-semibold text-slate-500 whitespace-nowrap">{idx + 1}</td>
                                        {activeCols.map(col => {
                                            if (col.key === 'tim') return (
                                                <td key={col.key} className="px-3 py-2.5 whitespace-nowrap">
                                                    <span className="mr-2 rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[11px] font-bold text-slate-700">{item.kd_tim}</span>
                                                    <span className="font-medium text-slate-800">{item.nama_tim || '-'}</span>
                                                </td>
                                            );
                                            if (col.key === 'kode') return <td key={col.key} className="px-3 py-2.5 text-center font-mono text-[11px] font-bold text-blue-700 whitespace-nowrap">{item.kd_giat}</td>;
                                            if (col.key === 'ur_giat') return <td key={col.key} className="px-3 py-2.5 font-medium text-slate-800">{item.ur_giat}</td>;
                                            if (col.key === 'satuan') return <td key={col.key} className="px-3 py-2.5 text-center whitespace-nowrap"><span className="rounded bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-700">{item.satuan || '-'}</span></td>;
                                            if (col.key === 'hr_satuan') return <td key={col.key} className="px-3 py-2.5 text-right font-mono text-xs font-semibold text-slate-900 whitespace-nowrap">Rp {rupiah(item.hr_satuan)}</td>;
                                            if (col.key === 'status') return <td key={col.key} className="px-3 py-2.5 text-center whitespace-nowrap"><span className={`rounded-md px-2 py-0.5 text-[11px] font-semibold ${item.is_active ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-600'}`}>{item.is_active ? 'Aktif' : 'Nonaktif'}</span></td>;
                                            return null;
                                        })}
                                        <td className="px-3 py-2.5 text-right whitespace-nowrap">
                                            <div className="inline-flex items-center justify-end gap-1.5">
                                                {permissions.canUpdate && (
                                                    <button type="button" onClick={() => bukaEdit(item)} className="inline-flex h-7 items-center gap-1 rounded-md border border-slate-300 bg-white px-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50">
                                                        <Pencil className="h-3 w-3" /><span>Edit</span>
                                                    </button>
                                                )}
                                                {permissions.canDelete && (
                                                    <button type="button" onClick={() => setTargetHapus(item)} className="inline-flex h-7 items-center gap-1 rounded-md border border-rose-200 bg-white px-2.5 text-xs font-semibold text-rose-600 hover:bg-rose-50">
                                                        <Trash2 className="h-3 w-3" /><span>Hapus</span>
                                                    </button>
                                                )}
                                                {!permissions.canUpdate && !permissions.canDelete && <span className="text-[11px] text-slate-400">Lihat saja</span>}
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>

                    <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 rounded-b-lg border-t border-slate-200 bg-slate-50/50 px-3 py-2 text-xs text-slate-600">
                        <span>Menampilkan {daftar.length} dari {giats.length} data</span>
                        <form onSubmit={e => { e.preventDefault(); jumpTo(jumpNo); }} className="flex items-center gap-1.5">
                            <label htmlFor="jump-no-kegiatan" className="text-[11px] font-medium text-slate-600">Ke No:</label>
                            <input
                                id="jump-no-kegiatan"
                                type="text"
                                inputMode="numeric"
                                value={jumpNo}
                                onChange={e => { const v = e.target.value.replace(/\D/g, ''); setJumpNo(v); if (v) jumpTo(v); }}
                                placeholder={daftar.length > 0 ? `1-${daftar.length}` : '0'}
                                disabled={daftar.length === 0}
                                className="h-7 w-16 rounded-md border border-slate-300 bg-white px-2 text-center font-mono text-xs font-semibold text-slate-800 outline-none focus:border-blue-600 focus:ring-1 focus:ring-blue-600 disabled:bg-slate-100"
                            />
                        </form>
                    </div>
                </section>
            </div>
        </AuthenticatedLayout>
    );
}

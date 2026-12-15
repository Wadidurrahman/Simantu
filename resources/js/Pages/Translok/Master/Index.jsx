import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Head, router, useForm, usePage } from '@inertiajs/react';
import AuthenticatedLayout from '@/Components/Layout/AuthenticatedLayout';
import CustomSelect from '@/Components/CustomSelect';
import ConfirmModal from '@/Components/ConfirmModal';
import {
    Search, Plus, Pencil, Trash2, MapPin, BriefcaseBusiness,
    FileText, Tag, Wallet, Layers, Calculator, X, Save,
    Loader2, RotateCcw, AlertCircle, Columns3, CheckCircle2,
    FileSpreadsheet, Upload, Download,
} from 'lucide-react';

const DATA_AWAL = {
    tim_id: '',
    kegiatan_id: '',
    uraian: '',
    vol_a: '',
    satuan: 'O-K',
    rate: '',
    status: 'aktif',
};

const COLUMNS = [
    { key: 'uraian', label: 'Uraian Translok', defaultVisible: true },
    { key: 'vol_a', label: 'Vol Awal', defaultVisible: true },
    { key: 'satuan', label: 'Satuan', defaultVisible: true },
    { key: 'rate', label: 'Rate', defaultVisible: true },
    { key: 'pagu', label: 'Pagu Anggaran', defaultVisible: true },
    { key: 'teralokasi', label: 'Teralokasi', defaultVisible: true },
    { key: 'sisa_vol', label: 'Sisa Vol', defaultVisible: true },
    { key: 'sisa_anggaran', label: 'Sisa Anggaran', defaultVisible: true },
    { key: 'status', label: 'Status', defaultVisible: false },
];

const STATUS_OPTIONS = [
    { value: 'semua', label: 'Semua Status' },
    { value: 'aktif', label: 'Aktif' },
    { value: 'draft', label: 'Draft' },
    { value: 'ditutup', label: 'Ditutup' },
];

const FORM_STATUS_OPTIONS = [
    { value: 'aktif', label: 'Aktif' },
    { value: 'draft', label: 'Draft' },
    { value: 'ditutup', label: 'Ditutup' },
];

const angka = v => new Intl.NumberFormat('id-ID', { maximumFractionDigits: 2 }).format(Number(v) || 0);
const rupiah = v => `Rp ${new Intl.NumberFormat('id-ID', { maximumFractionDigits: 0 }).format(Number(v) || 0)}`;

export default function Index({
    auth,
    giat = [],
    masterKegiatan = [],
    timOptions = [],
    tahun,
    canManage = false,
}) {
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

    const masters = useMemo(() => (Array.isArray(giat) ? giat : []), [giat]);

    const timList = useMemo(
        () => timOptions.map(t => ({ value: t.id, label: t.kd_tim ? `${t.kd_tim}. ${t.nama_tim}` : t.nama_tim })),
        [timOptions]
    );
    const filterTimList = useMemo(() => [{ value: '', label: 'Semua Tim Kerja' }, ...timList], [timList]);

    const kegiatanList = useMemo(() => {
        const filtered = masterKegiatan.filter(k => !data.tim_id || String(k.tim_id) === String(data.tim_id));
        return [
            { value: '', label: 'Tidak terikat kegiatan khusus' },
            ...filtered.map(k => ({ value: k.id, label: k.ur_giat })),
        ];
    }, [masterKegiatan, data.tim_id]);

    const daftar = useMemo(() => {
        const q = pencarian.trim().toLowerCase();
        return masters.filter(item => {
            const matchTim = !filterTim || String(item.tim_id) === String(filterTim);
            const matchStatus = filterStatus === 'semua' || item.status === filterStatus;
            const matchQ = !q || [item.uraian, item.nama_tim, item.kegiatan?.ur_giat, item.satuan, item.created_by_name]
                .some(v => String(v ?? '').toLowerCase().includes(q));
            return matchTim && matchStatus && matchQ;
        });
    }, [masters, pencarian, filterTim, filterStatus]);

    const stats = useMemo(() => ({
        total: daftar.length,
        pagu: daftar.reduce((s, i) => s + Number(i.pagu_anggaran || 0), 0),
        sisaAnggaran: daftar.reduce((s, i) => s + Number(i.sisa_anggaran || 0), 0),
        teralokasi: daftar.reduce((s, i) => s + Number(i.volume_teralokasi || 0), 0),
    }), [daftar]);

    const kalkulasi = useMemo(() => {
        const vol = Number(data.vol_a) || 0;
        const rate = Number(data.rate) || 0;
        const allocated = Number(editItem?.volume_teralokasi) || 0;
        const sisaVol = vol - allocated;
        return {
            pagu: vol * rate,
            allocated,
            sisaVol,
            sisaAnggaran: sisaVol * rate,
        };
    }, [data.vol_a, data.rate, editItem]);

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
            kegiatan_id: item.kegiatan_id ?? '',
            uraian: item.uraian ?? '',
            vol_a: item.vol_a ?? '',
            satuan: item.satuan ?? 'O-K',
            rate: item.rate ?? '',
            status: item.status ?? 'aktif',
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
        editItem ? put(route('translok.master.update', editItem.id), opts) : post(route('translok.master.store'), opts);
    };

    const submitImport = e => {
        e.preventDefault();
        if (!importForm.data.file || importForm.processing) return;
        importForm.post(route('translok.master.import'), {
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
        router.delete(route('translok.master.destroy', targetHapus.id), {
            preserveScroll: true,
            onSuccess: () => setTargetHapus(null),
            onFinish: () => setMenghapus(false),
        });
    };

    const getNamaTim = timId => {
        const found = timOptions.find(t => String(t.id) === String(timId));
        return found ? found.nama_tim : '-';
    };

    const inputCls = name => `h-8 w-full min-w-0 rounded-md border bg-white px-2.5 text-xs font-medium text-slate-800 outline-none transition focus:ring-1 ${errors[name] ? 'border-rose-400 focus:border-rose-600 focus:ring-rose-600' : 'border-slate-300 focus:border-blue-600 focus:ring-blue-600'}`;
    const errMsg = name => errors[name] && <p className="mt-0.5 flex items-center gap-1 text-[11px] font-medium text-rose-600"><AlertCircle className="h-3 w-3 shrink-0" /><span>{errors[name]}</span></p>;

    return (
        <AuthenticatedLayout user={auth?.user}>
            <Head title="Master Translok" />

            <div className="flex h-[calc(100vh-5.75rem)] min-h-[440px] w-full max-w-full flex-col gap-3">
                <div className="flex shrink-0 flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                        <div className="flex items-center gap-2">
                            <h1 className="text-base font-semibold tracking-tight text-slate-900">Master Translok</h1>
                            {tahun && <span className="rounded bg-blue-50 px-2 py-0.5 font-mono text-[11px] font-bold text-blue-700">TA {tahun}</span>}
                        </div>
                        <p className="mt-0.5 text-xs text-slate-500">Pengelolaan pagu volume dan rate standar perjalanan dinas per tim kerja</p>
                    </div>
                    {canManage && (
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
                                <span>Tambah Translok</span>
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

                <div className="grid shrink-0 grid-cols-2 gap-2.5 lg:grid-cols-4">
                    {[
                        { label: 'Total Master', value: angka(stats.total), icon: Layers, tone: 'text-slate-900' },
                        { label: 'Total Pagu Anggaran', value: rupiah(stats.pagu), icon: Wallet, tone: 'text-blue-700' },
                        { label: 'Sisa Anggaran', value: rupiah(stats.sisaAnggaran), icon: Calculator, tone: 'text-emerald-700' },
                        { label: 'Volume Teralokasi', value: angka(stats.teralokasi), icon: CheckCircle2, tone: 'text-slate-900' },
                    ].map(card => {
                        const Icon = card.icon;
                        return (
                            <div key={card.label} className="flex items-center justify-between rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 shadow-xs">
                                <div className="min-w-0">
                                    <p className="truncate text-[11px] font-medium text-slate-500">{card.label}</p>
                                    <p className={`mt-0.5 truncate font-mono text-sm font-bold ${card.tone}`}>{card.value}</p>
                                </div>
                                <Icon className="h-4 w-4 shrink-0 text-slate-400" />
                            </div>
                        );
                    })}
                </div>

                {pageErrors.translok && (
                    <div className="flex shrink-0 items-center gap-2 rounded-md border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-medium text-rose-700">
                        <AlertCircle className="h-4 w-4 shrink-0" />
                        <span>{pageErrors.translok}</span>
                    </div>
                )}

                {modalOpen && typeof document !== 'undefined' && createPortal(
                    <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-slate-950/50 p-3 backdrop-blur-xs">
                        <section className="flex w-full max-w-2xl flex-col rounded-lg border border-slate-200 bg-white shadow-xl">
                            <div className="flex items-center justify-between border-b border-slate-200 px-4 py-2.5">
                                <div>
                                    <h2 className="text-sm font-semibold text-slate-900">{editItem ? 'Ubah Master Translok' : 'Tambah Master Translok'}</h2>
                                    <p className="text-[11px] text-slate-500">Tahun Anggaran {tahun}</p>
                                </div>
                                <button type="button" onClick={tutupForm} disabled={processing} className="rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"><X className="h-4 w-4" /></button>
                            </div>

                            <form onSubmit={simpan} className="p-4">
                                <div className="grid grid-cols-1 gap-x-3 gap-y-2.5 sm:grid-cols-2">
                                    <div className="space-y-1">
                                        <label className="text-[11px] font-semibold text-slate-700">Tim Kerja <span className="text-rose-600">*</span></label>
                                        <CustomSelect
                                            value={data.tim_id}
                                            onChange={v => setData(prev => ({ ...prev, tim_id: v, kegiatan_id: '' }))}
                                            options={timList}
                                            placeholder="Pilih tim kerja"
                                            icon={BriefcaseBusiness}
                                            disabled={processing}
                                            hasError={Boolean(errors.tim_id)}
                                            searchable
                                        />
                                        {errMsg('tim_id')}
                                    </div>

                                    <div className="space-y-1">
                                        <label className="text-[11px] font-semibold text-slate-700">Kegiatan Induk (Opsional)</label>
                                        <CustomSelect
                                            value={data.kegiatan_id}
                                            onChange={v => setData('kegiatan_id', v)}
                                            options={kegiatanList}
                                            placeholder="Tidak terikat kegiatan"
                                            disabled={processing}
                                            hasError={Boolean(errors.kegiatan_id)}
                                            searchable
                                        />
                                        {errMsg('kegiatan_id')}
                                    </div>

                                    <div className="space-y-1 sm:col-span-2">
                                        <label className="text-[11px] font-semibold text-slate-700">Uraian Perjalanan Dinas <span className="text-rose-600">*</span></label>
                                        <div className="relative">
                                            <FileText className="pointer-events-none absolute left-2.5 top-2 h-3.5 w-3.5 text-slate-400" />
                                            <input type="text" value={data.uraian} onChange={e => setData('uraian', e.target.value)} placeholder="Contoh: Perjalanan dinas pengawasan lapangan Survei Industri" className={`${inputCls('uraian')} pl-8`} disabled={processing} required />
                                        </div>
                                        {errMsg('uraian')}
                                    </div>

                                    <div className="space-y-1">
                                        <label className="text-[11px] font-semibold text-slate-700">Volume Awal <span className="text-rose-600">*</span></label>
                                        <input type="number" min="1" step="1" value={data.vol_a} onChange={e => setData('vol_a', e.target.value)} placeholder="0" className={`${inputCls('vol_a')} text-right font-mono`} disabled={processing} required />
                                        {errMsg('vol_a')}
                                    </div>

                                    <div className="space-y-1">
                                        <label className="text-[11px] font-semibold text-slate-700">Rate per Satuan (Rp) <span className="text-rose-600">*</span></label>
                                        <div className="relative">
                                            <Wallet className="pointer-events-none absolute left-2.5 top-2 h-3.5 w-3.5 text-slate-400" />
                                            <input type="number" min="0" step="1" value={data.rate} onChange={e => setData('rate', e.target.value)} placeholder="0" className={`${inputCls('rate')} pl-8 text-right font-mono`} disabled={processing} required />
                                        </div>
                                        {errMsg('rate')}
                                    </div>

                                    <div className="space-y-1">
                                        <label className="text-[11px] font-semibold text-slate-700">Satuan <span className="text-rose-600">*</span></label>
                                        <div className="relative">
                                            <Tag className="pointer-events-none absolute left-2.5 top-2 h-3.5 w-3.5 text-slate-400" />
                                            <input type="text" maxLength={30} value={data.satuan} onChange={e => setData('satuan', e.target.value)} placeholder="O-K" className={`${inputCls('satuan')} pl-8`} disabled={processing} required />
                                        </div>
                                        {errMsg('satuan')}
                                    </div>

                                    <div className="space-y-1">
                                        <label className="text-[11px] font-semibold text-slate-700">Status</label>
                                        <CustomSelect
                                            value={data.status}
                                            onChange={v => setData('status', v)}
                                            options={FORM_STATUS_OPTIONS}
                                            disabled={processing}
                                            hasError={Boolean(errors.status)}
                                        />
                                        {errMsg('status')}
                                    </div>

                                    <div className="rounded-md border border-slate-200 bg-slate-50 px-3 py-2 sm:col-span-2">
                                        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                                            <div>
                                                <p className="text-[10px] font-medium text-slate-500">Total Pagu</p>
                                                <p className="font-mono text-xs font-bold text-blue-700">{rupiah(kalkulasi.pagu)}</p>
                                            </div>
                                            <div>
                                                <p className="text-[10px] font-medium text-slate-500">Sudah Dialokasi</p>
                                                <p className="font-mono text-xs font-bold text-slate-800">{angka(kalkulasi.allocated)}</p>
                                            </div>
                                            <div>
                                                <p className="text-[10px] font-medium text-slate-500">Sisa Volume</p>
                                                <p className={`font-mono text-xs font-bold ${kalkulasi.sisaVol < 0 ? 'text-rose-600' : 'text-slate-800'}`}>{angka(kalkulasi.sisaVol)}</p>
                                            </div>
                                            <div>
                                                <p className="text-[10px] font-medium text-slate-500">Sisa Anggaran</p>
                                                <p className={`font-mono text-xs font-bold ${kalkulasi.sisaVol < 0 ? 'text-rose-600' : 'text-emerald-700'}`}>{rupiah(kalkulasi.sisaAnggaran)}</p>
                                            </div>
                                        </div>
                                    </div>
                                </div>

                                <div className="mt-3.5 flex flex-col-reverse gap-2 border-t border-slate-200 pt-3 sm:flex-row sm:justify-end">
                                    <button type="button" onClick={tutupForm} disabled={processing} className="inline-flex h-8 items-center justify-center gap-1.5 rounded-md border border-slate-300 bg-white px-3.5 text-xs font-semibold text-slate-700 hover:bg-slate-50">
                                        <X className="h-3.5 w-3.5" />
                                        <span>Batal</span>
                                    </button>
                                    <button type="submit" disabled={processing || kalkulasi.sisaVol < 0} className="inline-flex h-8 items-center justify-center gap-1.5 rounded-md bg-blue-600 px-4 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-50">
                                        {processing ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
                                        <span>{processing ? 'Menyimpan...' : editItem ? 'Simpan Perubahan' : 'Simpan Translok'}</span>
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
                                        <h2 className="text-sm font-semibold text-slate-900">Import Master Translok</h2>
                                        <p className="text-[11px] text-slate-500">Tahun Anggaran {tahun}</p>
                                    </div>
                                </div>
                                <button type="button" onClick={() => !importForm.processing && setImportOpen(false)} className="rounded-md p-1 text-slate-400 hover:bg-slate-100">
                                    <X className="h-4 w-4" />
                                </button>
                            </div>

                            <form onSubmit={submitImport} className="space-y-3 p-4 text-xs">
                                <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-blue-100 bg-blue-50/70 px-3 py-2">
                                    <div className="text-[11px] text-blue-900">
                                        <p className="font-semibold">Format Kolom Template:</p>
                                        <p className="font-mono text-blue-700">tim_kerja; uraian; vol_awal; satuan; rate; status</p>
                                    </div>
                                    <a href={route('translok.master.template')} className="inline-flex h-7 items-center gap-1.5 rounded-md border border-blue-200 bg-white px-2.5 text-xs font-semibold text-blue-700 hover:bg-blue-50">
                                        <Download className="h-3.5 w-3.5" />
                                        <span>Download Template</span>
                                    </a>
                                </div>

                                <label className="flex cursor-pointer flex-col items-center justify-center rounded-lg border-2 border-dashed border-slate-300 bg-slate-50/50 px-4 py-6 text-center hover:border-blue-400">
                                    <input
                                        type="file"
                                        accept=".csv,.xlsx,.xls"
                                        className="hidden"
                                        disabled={importForm.processing}
                                        onChange={e => importForm.setData('file', e.target.files?.[0] || null)}
                                    />
                                    <Upload className="h-6 w-6 text-slate-400" />
                                    <p className="mt-1.5 font-semibold text-slate-700">
                                        {importForm.data.file ? importForm.data.file.name : 'Klik untuk memilih file .csv / .xlsx'}
                                    </p>
                                    <p className="mt-0.5 text-[11px] text-slate-400">Otomatis tercatat atas nama: <strong>{auth?.user?.name}</strong></p>
                                </label>

                                {importForm.errors.file && (
                                    <p className="flex items-center gap-1 text-[11px] font-medium text-rose-600">
                                        <AlertCircle className="h-3.5 w-3.5" />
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
                    title="Konfirmasi Hapus Master Translok"
                    description="Apakah Anda yakin ingin menghapus data Master Translok berikut? Data yang sudah memiliki alokasi perjalanan tidak dapat dihapus."
                    details={targetHapus ? [
                        { label: 'Tim Kerja', value: targetHapus.nama_tim || getNamaTim(targetHapus.tim_id) },
                        { label: 'Uraian', value: targetHapus.uraian },
                        { label: 'Pagu Anggaran', value: rupiah(targetHapus.pagu_anggaran), mono: true },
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
                                <input type="search" value={pencarian} onChange={e => setPencarian(e.target.value)} placeholder="Cari uraian translok, kegiatan, atau tim kerja..." className={`${inputCls('pencarian')} pl-8`} />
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
                                        <th key={col.key} className={`px-3 py-2.5 ${['satuan', 'status'].includes(col.key) ? 'text-center whitespace-nowrap' : ['vol_a', 'rate', 'pagu', 'teralokasi', 'sisa_vol', 'sisa_anggaran'].includes(col.key) ? 'text-right whitespace-nowrap' : ''}`}>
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
                                            <MapPin className="mx-auto h-8 w-8 text-slate-300" />
                                            <p className="mt-2 text-xs font-semibold text-slate-600">Tidak ada data Master Translok ditemukan</p>
                                            <p className="mt-0.5 text-[11px] text-slate-400">Periksa kata kunci pencarian, tim kerja, atau filter status.</p>
                                        </td>
                                    </tr>
                                ) : daftar.map((item, idx) => (
                                    <tr key={item.id} ref={el => { rowRefs.current[item.id] = el; }} className={`transition-colors ${highlightedId === item.id ? 'bg-blue-50/90' : 'hover:bg-slate-50/80'}`}>
                                        <td className="px-3 py-2.5 text-center font-mono text-[11px] font-semibold text-slate-500 whitespace-nowrap">{idx + 1}</td>
                                        {activeCols.map(col => {
                                            if (col.key === 'uraian') return (
                                                <td key={col.key} className="min-w-[240px] px-3 py-2.5">
                                                    <p className="font-medium text-slate-800">{item.uraian || '-'}</p>
                                                    <p className="mt-0.5 text-[11px] text-slate-400">
                                                        {item.nama_tim || getNamaTim(item.tim_id)}
                                                        {item.kegiatan ? ` · ${item.kegiatan.ur_giat}` : ''}
                                                        {item.created_by_name ? ` · Oleh ${item.created_by_name}` : ''}
                                                    </p>
                                                </td>
                                            );
                                            if (col.key === 'vol_a') return <td key={col.key} className="px-3 py-2.5 text-right font-mono font-medium text-slate-800 whitespace-nowrap">{angka(item.vol_a)}</td>;
                                            if (col.key === 'satuan') return <td key={col.key} className="px-3 py-2.5 text-center whitespace-nowrap"><span className="rounded bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-700">{item.satuan || '-'}</span></td>;
                                            if (col.key === 'rate') return <td key={col.key} className="px-3 py-2.5 text-right font-mono text-slate-700 whitespace-nowrap">Rp {angka(item.rate)}</td>;
                                            if (col.key === 'pagu') return <td key={col.key} className="px-3 py-2.5 text-right font-mono font-semibold text-slate-900 whitespace-nowrap">Rp {angka(item.pagu_anggaran)}</td>;
                                            if (col.key === 'teralokasi') return <td key={col.key} className="px-3 py-2.5 text-right font-mono text-slate-700 whitespace-nowrap">{angka(item.volume_teralokasi)}</td>;
                                            if (col.key === 'sisa_vol') return <td key={col.key} className="px-3 py-2.5 text-right font-mono font-semibold text-blue-700 whitespace-nowrap">{angka(item.sisa_volume)}</td>;
                                            if (col.key === 'sisa_anggaran') return <td key={col.key} className="px-3 py-2.5 text-right font-mono font-semibold text-emerald-700 whitespace-nowrap">Rp {angka(item.sisa_anggaran)}</td>;
                                            if (col.key === 'status') return (
                                                <td key={col.key} className="px-3 py-2.5 text-center whitespace-nowrap">
                                                    <span className={`rounded-md px-2 py-0.5 text-[11px] font-semibold capitalize ${
                                                        item.status === 'aktif' ? 'bg-emerald-100 text-emerald-800' : item.status === 'draft' ? 'bg-amber-100 text-amber-800' : 'bg-slate-100 text-slate-600'
                                                    }`}>
                                                        {item.status || '-'}
                                                    </span>
                                                </td>
                                            );
                                            return null;
                                        })}
                                        <td className="px-3 py-2.5 text-right whitespace-nowrap">
                                            <div className="inline-flex items-center justify-end gap-1.5">
                                                {canManage ? (
                                                    <>
                                                        <button type="button" onClick={() => bukaEdit(item)} className="inline-flex h-7 items-center gap-1 rounded-md border border-slate-300 bg-white px-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50">
                                                            <Pencil className="h-3 w-3" /><span>Edit</span>
                                                        </button>
                                                        <button type="button" onClick={() => setTargetHapus(item)} className="inline-flex h-7 items-center gap-1 rounded-md border border-rose-200 bg-white px-2.5 text-xs font-semibold text-rose-600 hover:bg-rose-50">
                                                            <Trash2 className="h-3 w-3" /><span>Hapus</span>
                                                        </button>
                                                    </>
                                                ) : (
                                                    <span className="text-[11px] text-slate-400">Lihat saja</span>
                                                )}
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>

                    <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 rounded-b-lg border-t border-slate-200 bg-slate-50/50 px-3 py-2 text-xs text-slate-600">
                        <span>Menampilkan {daftar.length} dari {masters.length} data</span>
                        <form onSubmit={e => { e.preventDefault(); jumpTo(jumpNo); }} className="flex items-center gap-1.5">
                            <label htmlFor="jump-no-translok" className="text-[11px] font-medium text-slate-600">Ke No:</label>
                            <input
                                id="jump-no-translok"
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

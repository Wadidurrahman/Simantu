import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Head, router, useForm, usePage } from '@inertiajs/react';
import AuthenticatedLayout from '@/Components/Layout/AuthenticatedLayout';
import {
    Search,
    Plus,
    Pencil,
    Trash2,
    UserRound,
    Users,
    Mail,
    Phone,
    IdCard,
    X,
    Save,
    Loader2,
    RotateCcw,
    AlertCircle,
    ChevronDown,
    Columns3,
    FileSpreadsheet,
    Download,
    Upload,
    Check,
    ShieldAlert,
    CheckCircle2,
} from 'lucide-react';

const dataAwal = {
    id_sobat: '',
    nama: '',
    email: '',
    no_hp: '',
    jenis_kelamin: '',
    status: 'aktif',
};

const ALL_COLUMNS = [
    { key: 'mitra', label: 'Mitra & Akun', defaultVisible: true },
    { key: 'id_sobat', label: 'ID Sobat', defaultVisible: true },
    { key: 'jenis_kelamin', label: 'Jenis Kelamin', defaultVisible: true },
    { key: 'kontak', label: 'Kontak', defaultVisible: true },
    { key: 'status', label: 'Status', defaultVisible: true },
];

const GENDER_OPTIONS = [
    { value: '', label: '-- Pilih Jenis Kelamin --' },
    { value: 'laki-laki', label: 'Laki-laki' },
    { value: 'perempuan', label: 'Perempuan' },
];

const STATUS_OPTIONS = [
    { value: 'aktif', label: 'Aktif' },
    { value: 'nonaktif', label: 'Nonaktif' },
];

function CustomSelect({
    id,
    value,
    onChange,
    options = [],
    placeholder = 'Pilih opsi',
    icon: Icon = null,
    disabled = false,
    hasError = false,
}) {
    const [open, setOpen] = useState(false);
    const wrapperRef = useRef(null);

    useEffect(() => {
        const handleOutside = e => {
            if (wrapperRef.current && !wrapperRef.current.contains(e.target)) {
                setOpen(false);
            }
        };
        document.addEventListener('mousedown', handleOutside);
        return () => document.removeEventListener('mousedown', handleOutside);
    }, []);

    const selectedOption = options.find(opt => String(opt.value) === String(value));

    return (
        <div ref={wrapperRef} className="relative">
            <button
                id={id}
                type="button"
                disabled={disabled}
                onClick={() => !disabled && setOpen(prev => !prev)}
                className={`flex h-8 w-full items-center justify-between rounded-md border bg-white px-2.5 text-left text-xs font-medium outline-none transition focus:ring-1 disabled:cursor-not-allowed disabled:bg-slate-100 ${
                    Icon ? 'pl-8' : ''
                } ${
                    hasError
                        ? 'border-rose-400 focus:border-rose-600 focus:ring-rose-600'
                        : open
                            ? 'border-blue-600 ring-1 ring-blue-600'
                            : 'border-slate-300 hover:border-slate-400 focus:border-blue-600 focus:ring-blue-600'
                }`}
            >
                {Icon && (
                    <Icon className="pointer-events-none absolute left-2.5 top-2 h-3.5 w-3.5 text-slate-400" />
                )}
                <span className={`truncate ${selectedOption ? 'text-slate-800' : 'text-slate-400'}`}>
                    {selectedOption ? selectedOption.label : placeholder}
                </span>
                <ChevronDown
                    className={`ml-1.5 h-3.5 w-3.5 shrink-0 text-slate-400 transition-transform duration-150 ${
                        open ? 'rotate-180 text-blue-600' : ''
                    }`}
                />
            </button>

            {open && (
                <div className="absolute left-0 right-0 top-full z-50 mt-1 overflow-hidden rounded-md border border-slate-200 bg-white shadow-xl">
                    <ul className="max-h-44 overflow-y-auto py-1">
                        {options.map(opt => {
                            const isSelected = String(opt.value) === String(value);
                            return (
                                <li key={opt.value}>
                                    <button
                                        type="button"
                                        onClick={() => {
                                            onChange(opt.value);
                                            setOpen(false);
                                        }}
                                        className={`flex w-full items-center justify-between gap-2 px-2.5 py-1.5 text-left text-xs transition ${
                                            isSelected
                                                ? 'bg-blue-600 font-semibold text-white'
                                                : 'font-medium text-slate-700 hover:bg-blue-50 hover:text-blue-700'
                                        }`}
                                    >
                                        <span className="truncate">{opt.label}</span>
                                        {isSelected && <Check className="h-3.5 w-3.5 shrink-0" />}
                                    </button>
                                </li>
                            );
                        })}
                    </ul>
                </div>
            )}
        </div>
    );
}

export default function MasterMitra({ auth, mitras = [], filters = {} }) {
    const { flash } = usePage().props;

    const [pencarian, setPencarian] = useState(filters.search || '');
    const [filterStatus, setFilterStatus] = useState(filters.status || 'semua');
    const [jumpNo, setJumpNo] = useState('');
    const [highlightedId, setHighlightedId] = useState(null);
    const [colOpen, setColOpen] = useState(false);

    const [formTerbuka, setFormTerbuka] = useState(false);
    const [importOpen, setImportOpen] = useState(false);
    const [mitraEdit, setMitraEdit] = useState(null);
    const [targetHapus, setTargetHapus] = useState(null);
    const [sedangMenghapus, setSedangMenghapus] = useState(false);

    const toolbarRef = useRef(null);
    const rowRefs = useRef({});

    const [visibleCols, setVisibleCols] = useState(() =>
        Object.fromEntries(ALL_COLUMNS.map(c => [c.key, c.defaultVisible]))
    );

    const {
        data,
        setData,
        post,
        put,
        processing,
        errors,
        reset,
        clearErrors,
    } = useForm(dataAwal);

    const importForm = useForm({ file: null });

    useEffect(() => {
        const handleClickOutside = e => {
            if (toolbarRef.current && !toolbarRef.current.contains(e.target)) {
                setColOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    const daftarMitra = useMemo(() => {
        const kataKunci = pencarian.trim().toLowerCase();

        return mitras.filter(item => {
            const cocokPencarian = !kataKunci || [
                item.nama,
                item.id_sobat,
                item.akun_username,
                item.email,
                item.no_hp,
            ].some(value =>
                String(value ?? '').toLowerCase().includes(kataKunci)
            );

            const cocokStatus =
                filterStatus === 'semua' ||
                (filterStatus === 'aktif' && item.status === 'aktif') ||
                (filterStatus === 'nonaktif' && item.status !== 'aktif');

            return cocokPencarian && cocokStatus;
        });
    }, [mitras, pencarian, filterStatus]);

    const activeColumns = useMemo(
        () => ALL_COLUMNS.filter(c => visibleCols[c.key]),
        [visibleCols]
    );

    const isAllSelected = ALL_COLUMNS.every(c => visibleCols[c.key]);

    const toggleAllColumns = () => {
        const nextVal = !isAllSelected;
        setVisibleCols(Object.fromEntries(ALL_COLUMNS.map(c => [c.key, nextVal])));
    };

    const toggleColumn = key => {
        setVisibleCols(prev => ({ ...prev, [key]: !prev[key] }));
    };

    const jumpToNumber = rawNo => {
        const targetNo = Number(rawNo);
        if (!targetNo || targetNo < 1 || targetNo > daftarMitra.length) return;
        const targetItem = daftarMitra[targetNo - 1];
        if (!targetItem) return;

        setHighlightedId(targetItem.id);
        const el = rowRefs.current[targetItem.id];
        if (el) {
            el.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        }
        window.clearTimeout(jumpToNumber._timer);
        jumpToNumber._timer = window.setTimeout(() => {
            setHighlightedId(prev => (prev === targetItem.id ? null : prev));
        }, 1600);
    };

    const handleJumpChange = e => {
        const val = e.target.value.replace(/\D/g, '');
        setJumpNo(val);
        if (val) {
            jumpToNumber(val);
        }
    };

    const handleJumpSubmit = e => {
        e.preventDefault();
        if (!jumpNo || daftarMitra.length === 0) return;
        const targetNo = Math.min(Math.max(1, Number(jumpNo)), daftarMitra.length);
        setJumpNo(String(targetNo));
        jumpToNumber(targetNo);
    };

    const bukaTambah = () => {
        reset();
        clearErrors();
        setMitraEdit(null);
        setData(dataAwal);
        setFormTerbuka(true);
    };

    const bukaEdit = item => {
        clearErrors();
        setData({
            id_sobat: item.id_sobat ?? '',
            nama: item.nama ?? '',
            email: item.email ?? '',
            no_hp: item.no_hp ?? '',
            jenis_kelamin: item.jenis_kelamin ?? '',
            status: item.status ?? 'aktif',
        });
        setMitraEdit(item);
        setFormTerbuka(true);
    };

    const tutupForm = () => {
        if (processing) return;
        setFormTerbuka(false);
        setMitraEdit(null);
        clearErrors();
        reset();
    };

    const simpanMitra = e => {
        e.preventDefault();

        const opsi = {
            preserveScroll: true,
            onSuccess: () => {
                setFormTerbuka(false);
                setMitraEdit(null);
                clearErrors();
                reset();
            },
        };

        if (mitraEdit !== null) {
            put(route('mitra.update', mitraEdit.id), opsi);
            return;
        }

        post(route('mitra.store'), opsi);
    };

    const handleImportSubmit = e => {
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

    const konfirmasiHapus = () => {
        if (!targetHapus || sedangMenghapus) return;

        setSedangMenghapus(true);

        router.delete(route('mitra.destroy', targetHapus.id), {
            preserveScroll: true,
            onSuccess: () => setTargetHapus(null),
            onFinish: () => setSedangMenghapus(false),
        });
    };

    const kelasInput = nama =>
        `h-8 w-full min-w-0 rounded-md border bg-white px-2.5 text-xs font-medium text-slate-800 outline-none transition focus:ring-1 ${
            errors[nama]
                ? 'border-rose-400 focus:border-rose-600 focus:ring-rose-600'
                : 'border-slate-300 focus:border-blue-600 focus:ring-blue-600'
        }`;

    const pesanError = nama =>
        errors[nama] ? (
            <p className="mt-0.5 flex items-center gap-1 text-[11px] font-medium text-rose-600">
                <AlertCircle className="h-3 w-3 shrink-0" />
                <span>{errors[nama]}</span>
            </p>
        ) : null;

    return (
        <AuthenticatedLayout user={auth?.user}>
            <Head title="Master Mitra" />

            <div className="w-full max-w-full space-y-4">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div className="min-w-0">
                        <h1 className="text-base font-semibold tracking-tight text-slate-900">
                            Master Data Mitra
                        </h1>
                        <p className="mt-0.5 text-xs text-slate-500">
                            Kelola identitas mitra statistik, kontak, dan akun login portal kemitraan
                        </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                        <button
                            type="button"
                            onClick={() => {
                                importForm.reset();
                                importForm.clearErrors();
                                setImportOpen(true);
                            }}
                            className="inline-flex h-8 items-center justify-center gap-1.5 rounded-md border border-emerald-300 bg-emerald-50 px-3 text-xs font-semibold text-emerald-700 transition hover:bg-emerald-100"
                        >
                            <FileSpreadsheet className="h-3.5 w-3.5" />
                            <span>Import Excel</span>
                        </button>

                        <button
                            type="button"
                            onClick={bukaTambah}
                            className="inline-flex h-8 items-center justify-center gap-1.5 rounded-md bg-blue-600 px-3.5 text-xs font-semibold text-white transition hover:bg-blue-700"
                        >
                            <Plus className="h-3.5 w-3.5" />
                            <span>Tambah Mitra</span>
                        </button>
                    </div>
                </div>

                {flash?.success && (
                    <div className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-medium text-emerald-800">
                        <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                        <span>{flash.success}</span>
                    </div>
                )}

                {errors?.error && (
                    <div className="flex items-center gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-800">
                        <AlertCircle className="h-4 w-4 shrink-0 text-rose-600" />
                        <span>{errors.error}</span>
                    </div>
                )}

                {formTerbuka && typeof document !== 'undefined' && createPortal(
                    <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-slate-950/50 p-3 backdrop-blur-xs">
                        <section className="flex w-full max-w-2xl flex-col rounded-lg border border-slate-200 bg-white shadow-xl">
                            <div className="flex items-center justify-between border-b border-slate-200 px-4 py-2.5">
                                <div>
                                    <h2 className="text-sm font-semibold text-slate-900">
                                        {mitraEdit !== null
                                            ? 'Ubah Data Mitra'
                                            : 'Tambah Mitra Baru'}
                                    </h2>
                                    <p className="text-[11px] text-slate-500">
                                        Lengkapi identitas mitra statistik dan status keaktifan akun
                                    </p>
                                </div>

                                <button
                                    type="button"
                                    onClick={tutupForm}
                                    disabled={processing}
                                    className="rounded-md p-1 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 disabled:opacity-50"
                                    aria-label="Tutup formulir"
                                >
                                    <X className="h-4 w-4" />
                                </button>
                            </div>

                            <form onSubmit={simpanMitra} className="p-4">
                                <div className="grid grid-cols-1 gap-x-3 gap-y-2.5 sm:grid-cols-2">
                                    <div className="space-y-1">
                                        <label htmlFor="id_sobat" className="text-[11px] font-semibold text-slate-700">
                                            ID Sobat
                                        </label>

                                        <div className="relative">
                                            <IdCard className="pointer-events-none absolute left-2.5 top-2 h-3.5 w-3.5 text-slate-400" />
                                            <input
                                                id="id_sobat"
                                                type="text"
                                                value={data.id_sobat}
                                                onChange={e => setData('id_sobat', e.target.value)}
                                                placeholder="Contoh: 357423010001"
                                                className={`${kelasInput('id_sobat')} pl-8 font-mono`}
                                                disabled={processing}
                                            />
                                        </div>

                                        {pesanError('id_sobat')}
                                    </div>

                                    <div className="space-y-1">
                                        <label htmlFor="status" className="text-[11px] font-semibold text-slate-700">
                                            Status Mitra <span className="text-rose-600">*</span>
                                        </label>

                                        <CustomSelect
                                            id="status"
                                            value={data.status}
                                            onChange={val => setData('status', val)}
                                            options={STATUS_OPTIONS}
                                            disabled={processing}
                                            hasError={Boolean(errors.status)}
                                        />

                                        {pesanError('status')}
                                    </div>

                                    <div className="space-y-1 sm:col-span-2">
                                        <label htmlFor="nama" className="text-[11px] font-semibold text-slate-700">
                                            Nama Lengkap <span className="text-rose-600">*</span>
                                        </label>

                                        <div className="relative">
                                            <UserRound className="pointer-events-none absolute left-2.5 top-2 h-3.5 w-3.5 text-slate-400" />
                                            <input
                                                id="nama"
                                                type="text"
                                                value={data.nama}
                                                onChange={e => setData('nama', e.target.value)}
                                                placeholder="Nama lengkap mitra statistik"
                                                className={`${kelasInput('nama')} pl-8`}
                                                disabled={processing}
                                                required
                                            />
                                        </div>

                                        {pesanError('nama')}
                                    </div>

                                    <div className="space-y-1">
                                        <label htmlFor="jenis_kelamin" className="text-[11px] font-semibold text-slate-700">
                                            Jenis Kelamin
                                        </label>

                                        <CustomSelect
                                            id="jenis_kelamin"
                                            value={data.jenis_kelamin}
                                            onChange={val => setData('jenis_kelamin', val)}
                                            options={GENDER_OPTIONS}
                                            placeholder="Pilih jenis kelamin"
                                            disabled={processing}
                                            hasError={Boolean(errors.jenis_kelamin)}
                                        />

                                        {pesanError('jenis_kelamin')}
                                    </div>

                                    <div className="space-y-1">
                                        <label htmlFor="no_hp" className="text-[11px] font-semibold text-slate-700">
                                            No. HP / WhatsApp
                                        </label>

                                        <div className="relative">
                                            <Phone className="pointer-events-none absolute left-2.5 top-2 h-3.5 w-3.5 text-slate-400" />
                                            <input
                                                id="no_hp"
                                                type="tel"
                                                value={data.no_hp}
                                                onChange={e => setData('no_hp', e.target.value)}
                                                placeholder="08xxxxxxxxxx"
                                                className={`${kelasInput('no_hp')} pl-8 font-mono`}
                                                disabled={processing}
                                            />
                                        </div>

                                        {pesanError('no_hp')}
                                    </div>

                                    <div className="space-y-1 sm:col-span-2">
                                        <label htmlFor="email" className="text-[11px] font-semibold text-slate-700">
                                            Email
                                        </label>

                                        <div className="relative">
                                            <Mail className="pointer-events-none absolute left-2.5 top-2 h-3.5 w-3.5 text-slate-400" />
                                            <input
                                                id="email"
                                                type="email"
                                                value={data.email}
                                                onChange={e => setData('email', e.target.value)}
                                                placeholder="Opsional (digunakan sebagai kontak & identitas akun)"
                                                className={`${kelasInput('email')} pl-8`}
                                                disabled={processing}
                                            />
                                        </div>

                                        {pesanError('email')}
                                    </div>

                                    <div className="rounded-md border border-blue-100 bg-blue-50/70 px-3 py-2 text-[11px] text-blue-800 sm:col-span-2">
                                        {mitraEdit?.akun_username ? (
                                            <span>
                                                Akun login tertaut: <strong className="font-mono">@{mitraEdit.akun_username}</strong>
                                            </span>
                                        ) : (
                                            <span>
                                                Akun login mitra akan dibuat otomatis saat disimpan menggunakan <strong>ID Sobat</strong> (atau email/nama) sebagai username dengan password awal <strong className="font-mono">12345678</strong>.
                                            </span>
                                        )}
                                    </div>
                                </div>

                                <div className="mt-3.5 flex flex-col-reverse gap-2 border-t border-slate-200 pt-3 sm:flex-row sm:justify-end">
                                    <button
                                        type="button"
                                        onClick={tutupForm}
                                        disabled={processing}
                                        className="inline-flex h-8 items-center justify-center gap-1.5 rounded-md border border-slate-300 bg-white px-3.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
                                    >
                                        <X className="h-3.5 w-3.5" />
                                        <span>Batal</span>
                                    </button>

                                    <button
                                        type="submit"
                                        disabled={processing}
                                        className="inline-flex h-8 items-center justify-center gap-1.5 rounded-md bg-blue-600 px-4 text-xs font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                                    >
                                        {processing
                                            ? <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                            : <Save className="h-3.5 w-3.5" />}

                                        <span>
                                            {processing
                                                ? 'Menyimpan...'
                                                : mitraEdit !== null
                                                    ? 'Simpan Perubahan'
                                                    : 'Simpan Mitra'}
                                        </span>
                                    </button>
                                </div>
                            </form>
                        </section>
                    </div>,
                    document.body
                )}

                {importOpen && typeof document !== 'undefined' && createPortal(
                    <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-slate-950/50 p-3 backdrop-blur-xs">
                        <section className="flex w-full max-w-lg flex-col rounded-lg border border-slate-200 bg-white shadow-xl">
                            <div className="flex items-center justify-between border-b border-slate-200 px-4 py-2.5">
                                <div className="flex items-center gap-2">
                                    <FileSpreadsheet className="h-4 w-4 text-emerald-600" />
                                    <div>
                                        <h2 className="text-sm font-semibold text-slate-900">
                                            Import Master Data Mitra
                                        </h2>
                                        <p className="text-[11px] text-slate-500">
                                            Akun login otomatis dibuat untuk mitra baru (password: 12345678)
                                        </p>
                                    </div>
                                </div>

                                <button
                                    type="button"
                                    onClick={() => !importForm.processing && setImportOpen(false)}
                                    disabled={importForm.processing}
                                    className="rounded-md p-1 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 disabled:opacity-50"
                                >
                                    <X className="h-4 w-4" />
                                </button>
                            </div>

                            <form onSubmit={handleImportSubmit} className="space-y-3 p-4 text-xs">
                                <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-blue-100 bg-blue-50/70 px-3 py-2.5">
                                    <div className="text-blue-900">
                                        <p className="font-semibold">Template Excel (.xlsx):</p>
                                        <p className="text-[11px] text-blue-700">
                                            ID Sobat &amp; No. HP otomatis terformat teks
                                        </p>
                                    </div>
                                    <a
                                        href={route('mitra.template')}
                                        className="inline-flex h-7 items-center gap-1.5 rounded-md border border-blue-200 bg-white px-2.5 text-xs font-semibold text-blue-700 transition hover:bg-blue-50"
                                    >
                                        <Download className="h-3.5 w-3.5" />
                                        <span>Download Template</span>
                                    </a>
                                </div>

                                <label className="flex cursor-pointer flex-col items-center justify-center rounded-lg border-2 border-dashed border-slate-300 bg-slate-50/60 px-4 py-6 text-center transition hover:border-blue-400">
                                    <input
                                        type="file"
                                        accept=".xlsx,.xls,.csv"
                                        className="hidden"
                                        disabled={importForm.processing}
                                        onChange={e => importForm.setData('file', e.target.files?.[0] || null)}
                                    />
                                    <Upload className="h-6 w-6 text-slate-400" />
                                    <p className="mt-2 text-xs font-semibold text-slate-700">
                                        {importForm.data.file
                                            ? importForm.data.file.name
                                            : 'Klik untuk memilih file .xlsx / .csv'}
                                    </p>
                                    <p className="mt-0.5 text-[11px] text-slate-400">
                                        Otomatis tercatat atas nama: <strong>{auth?.user?.name}</strong>
                                    </p>
                                </label>

                                {importForm.errors.file && (
                                    <p className="flex items-start gap-1.5 text-[11px] font-medium text-rose-600">
                                        <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                                        <span>{importForm.errors.file}</span>
                                    </p>
                                )}

                                <div className="flex flex-col-reverse gap-2 border-t border-slate-200 pt-3 sm:flex-row sm:justify-end">
                                    <button
                                        type="button"
                                        onClick={() => setImportOpen(false)}
                                        disabled={importForm.processing}
                                        className="inline-flex h-8 items-center justify-center gap-1.5 rounded-md border border-slate-300 bg-white px-3.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
                                    >
                                        <X className="h-3.5 w-3.5" />
                                        <span>Batal</span>
                                    </button>
                                    <button
                                        type="submit"
                                        disabled={!importForm.data.file || importForm.processing}
                                        className="inline-flex h-8 items-center justify-center gap-1.5 rounded-md bg-emerald-600 px-4 text-xs font-semibold text-white transition hover:bg-emerald-700 disabled:opacity-50"
                                    >
                                        {importForm.processing
                                            ? <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                            : <Upload className="h-3.5 w-3.5" />}
                                        <span>{importForm.processing ? 'Mengimpor...' : 'Mulai Import'}</span>
                                    </button>
                                </div>
                            </form>
                        </section>
                    </div>,
                    document.body
                )}

                {targetHapus && typeof document !== 'undefined' && createPortal(
                    <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-xs">
                        <div className="w-full max-w-md overflow-hidden rounded-lg border border-slate-200 bg-white shadow-xl">
                            <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3">
                                <div className="flex items-center gap-2">
                                    <ShieldAlert className="h-4 w-4 text-rose-600" />
                                    <h3 className="text-sm font-semibold text-slate-900">
                                        Konfirmasi Penghapusan Data Mitra
                                    </h3>
                                </div>

                                <button
                                    type="button"
                                    onClick={() => !sedangMenghapus && setTargetHapus(null)}
                                    disabled={sedangMenghapus}
                                    className="rounded-md p-1 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 disabled:opacity-50"
                                >
                                    <X className="h-4 w-4" />
                                </button>
                            </div>

                            <div className="space-y-3 p-4 text-xs text-slate-600">
                                <p className="leading-relaxed">
                                    Apakah Anda yakin ingin menghapus data mitra berikut beserta akun login yang tertaut? Tindakan ini tidak dapat dibatalkan.
                                </p>

                                <div className="space-y-1.5 rounded-md border border-slate-200 bg-slate-50 p-3">
                                    <div className="flex justify-between gap-2">
                                        <span className="text-slate-500">Nama Mitra:</span>
                                        <span className="font-semibold text-slate-900">{targetHapus.nama}</span>
                                    </div>
                                    <div className="flex justify-between gap-2">
                                        <span className="text-slate-500">ID Sobat:</span>
                                        <span className="font-mono font-semibold text-slate-900">{targetHapus.id_sobat || '-'}</span>
                                    </div>
                                    <div className="flex justify-between gap-2">
                                        <span className="text-slate-500">Akun Login:</span>
                                        <span className="font-mono font-semibold text-slate-900">
                                            {targetHapus.akun_username ? `@${targetHapus.akun_username}` : '-'}
                                        </span>
                                    </div>
                                </div>

                                <div className="flex flex-col-reverse gap-2 border-t border-slate-200 pt-3 sm:flex-row sm:justify-end">
                                    <button
                                        type="button"
                                        onClick={() => setTargetHapus(null)}
                                        disabled={sedangMenghapus}
                                        className="inline-flex h-8 items-center justify-center gap-1.5 rounded-md border border-slate-300 bg-white px-3.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
                                    >
                                        <X className="h-3.5 w-3.5" />
                                        <span>Batal</span>
                                    </button>

                                    <button
                                        type="button"
                                        onClick={konfirmasiHapus}
                                        disabled={sedangMenghapus}
                                        className="inline-flex h-8 items-center justify-center gap-1.5 rounded-md bg-rose-600 px-3.5 text-xs font-semibold text-white transition hover:bg-rose-700 disabled:opacity-50"
                                    >
                                        {sedangMenghapus ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Trash2 className="h-3.5 w-3.5" />}
                                        <span>{sedangMenghapus ? 'Memproses...' : 'Ya, Hapus Mitra'}</span>
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>,
                    document.body
                )}

                <section className="relative flex w-full flex-col rounded-lg border border-slate-200 bg-white shadow-sm">
                    <div ref={toolbarRef} className="flex flex-col gap-2.5 border-b border-slate-200 p-3 sm:flex-row sm:items-center sm:justify-between">
                        <div className="flex min-w-0 flex-1 flex-col gap-2 sm:flex-row sm:items-center">
                            <div className="relative min-w-0 flex-1">
                                <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                                <input
                                    type="search"
                                    value={pencarian}
                                    onChange={e => setPencarian(e.target.value)}
                                    placeholder="Cari nama mitra, ID Sobat, username, email, atau nomor HP..."
                                    className={`${kelasInput('pencarian')} h-8 pl-8`}
                                />
                            </div>

                            <select
                                value={filterStatus}
                                onChange={e => setFilterStatus(e.target.value)}
                                className={`${kelasInput('status')} h-8 sm:w-40`}
                            >
                                <option value="semua">Semua Status</option>
                                <option value="aktif">Aktif</option>
                                <option value="nonaktif">Nonaktif</option>
                            </select>
                        </div>

                        <div className="flex flex-wrap items-center justify-end gap-2">
                            <div className="relative">
                                <button
                                    type="button"
                                    onClick={() => setColOpen(prev => !prev)}
                                    className={`inline-flex h-8 items-center gap-1.5 rounded-md border px-2.5 text-xs font-medium transition ${
                                        colOpen
                                            ? 'border-slate-400 bg-slate-100 text-slate-900'
                                            : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                                    }`}
                                >
                                    <Columns3 className="h-3.5 w-3.5" />
                                    <span>Kolom</span>
                                </button>

                                {colOpen && (
                                    <div className="absolute right-0 top-full z-50 mt-1.5 w-52 max-w-[calc(100vw-2rem)] rounded-md border border-slate-200 bg-white p-2.5 shadow-xl">
                                        <div className="mb-1.5 flex items-center justify-between border-b border-slate-100 pb-1.5">
                                            <span className="text-[11px] font-semibold text-slate-700">Tampilkan Kolom</span>
                                            <button type="button" onClick={() => setColOpen(false)} className="rounded p-0.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600">
                                                <X className="h-3.5 w-3.5" />
                                            </button>
                                        </div>

                                        <label className="mb-1 flex cursor-pointer items-center gap-2 rounded-md bg-slate-50 px-2 py-1 text-xs font-semibold text-slate-800 hover:bg-slate-100">
                                            <input
                                                type="checkbox"
                                                checked={isAllSelected}
                                                onChange={toggleAllColumns}
                                                className="h-3.5 w-3.5 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                                            />
                                            <span>All (Semua Kolom)</span>
                                        </label>

                                        <div className="space-y-0.5">
                                            {ALL_COLUMNS.map(col => (
                                                <label key={col.key} className="flex cursor-pointer items-center gap-2 rounded-md px-2 py-1 text-xs text-slate-700 hover:bg-slate-50">
                                                    <input
                                                        type="checkbox"
                                                        checked={Boolean(visibleCols[col.key])}
                                                        onChange={() => toggleColumn(col.key)}
                                                        className="h-3.5 w-3.5 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                                                    />
                                                    <span>{col.label}</span>
                                                </label>
                                            ))}
                                        </div>
                                    </div>
                                )}
                            </div>

                            <button
                                type="button"
                                onClick={() => { setPencarian(''); setFilterStatus('semua'); setJumpNo(''); }}
                                className="inline-flex h-8 items-center justify-center gap-1.5 rounded-md border border-slate-300 bg-white px-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                            >
                                <RotateCcw className="h-3.5 w-3.5" />
                                <span>Reset</span>
                            </button>
                        </div>
                    </div>

                    <div className="max-h-[calc(100vh-17rem)] min-h-[320px] w-full overflow-auto">
                        <table className="w-full table-auto border-collapse text-left text-xs">
                            <thead className="sticky top-0 z-10 border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-600">
                                <tr>
                                    <th className="w-12 px-3 py-2.5 text-center whitespace-nowrap">No</th>
                                    {activeColumns.map(col => (
                                        <th
                                            key={col.key}
                                            className={`px-3 py-2.5 ${
                                                ['status', 'jenis_kelamin'].includes(col.key)
                                                    ? 'text-center whitespace-nowrap'
                                                    : ''
                                            }`}
                                        >
                                            {col.label}
                                        </th>
                                    ))}
                                    <th className="px-3 py-2.5 text-right whitespace-nowrap">Tindakan</th>
                                </tr>
                            </thead>

                            <tbody className="divide-y divide-slate-100">
                                {daftarMitra.length === 0 ? (
                                    <tr>
                                        <td colSpan={Math.max(1, activeColumns.length) + 2} className="px-4 py-12 text-center">
                                            <Users className="mx-auto h-8 w-8 text-slate-300" />
                                            <p className="mt-2 text-xs font-semibold text-slate-600">
                                                Tidak ada mitra ditemukan
                                            </p>
                                            <p className="mt-0.5 text-[11px] text-slate-400">
                                                Periksa pencarian atau filter status.
                                            </p>
                                        </td>
                                    </tr>
                                ) : daftarMitra.map((item, index) => {
                                    const isHighlighted = highlightedId === item.id;

                                    return (
                                        <tr
                                            key={item.id}
                                            ref={el => { rowRefs.current[item.id] = el; }}
                                            className={`transition-colors ${isHighlighted ? 'bg-blue-50/90' : 'hover:bg-slate-50/80'}`}
                                        >
                                            <td className="px-3 py-2.5 text-center font-mono text-[11px] font-semibold text-slate-500 whitespace-nowrap">
                                                {index + 1}
                                            </td>

                                            {activeColumns.map(col => {
                                                if (col.key === 'mitra') {
                                                    return (
                                                        <td key={col.key} className="px-3 py-2.5">
                                                            <div className="flex items-center gap-2.5">
                                                                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-blue-50 text-blue-600">
                                                                    <UserRound className="h-4 w-4" />
                                                                </div>
                                                                <div className="min-w-0">
                                                                    <p className="truncate font-semibold text-slate-900">
                                                                        {item.nama}
                                                                    </p>
                                                                    <p className="truncate font-mono text-[11px] text-slate-500">
                                                                        {item.akun_username ? `@${item.akun_username}` : 'Belum ada akun'}
                                                                    </p>
                                                                </div>
                                                            </div>
                                                        </td>
                                                    );
                                                }
                                                if (col.key === 'id_sobat') {
                                                    return (
                                                        <td key={col.key} className="px-3 py-2.5 font-mono text-[11px] text-slate-700 whitespace-nowrap">
                                                            {item.id_sobat || '-'}
                                                        </td>
                                                    );
                                                }
                                                if (col.key === 'jenis_kelamin') {
                                                    return (
                                                        <td key={col.key} className="px-3 py-2.5 text-center text-slate-700 whitespace-nowrap">
                                                            {item.jenis_kelamin === 'laki-laki'
                                                                ? 'Laki-laki'
                                                                : item.jenis_kelamin === 'perempuan'
                                                                    ? 'Perempuan'
                                                                    : '-'}
                                                        </td>
                                                    );
                                                }
                                                if (col.key === 'kontak') {
                                                    return (
                                                        <td key={col.key} className="px-3 py-2.5">
                                                            <p className="truncate text-slate-700">
                                                                {item.email || '-'}
                                                            </p>
                                                            <p className="mt-0.5 text-[11px] text-slate-500">
                                                                {item.no_hp || '-'}
                                                            </p>
                                                        </td>
                                                    );
                                                }
                                                if (col.key === 'status') {
                                                    return (
                                                        <td key={col.key} className="px-3 py-2.5 text-center whitespace-nowrap">
                                                            <span
                                                                className={`inline-flex items-center rounded-md px-2 py-0.5 text-[11px] font-semibold ${
                                                                    item.status === 'aktif'
                                                                        ? 'bg-emerald-100 text-emerald-800'
                                                                        : 'bg-slate-100 text-slate-600'
                                                                }`}
                                                            >
                                                                {item.status === 'aktif' ? 'Aktif' : 'Nonaktif'}
                                                            </span>
                                                        </td>
                                                    );
                                                }
                                                return null;
                                            })}

                                            <td className="px-3 py-2.5 text-right whitespace-nowrap">
                                                <div className="inline-flex items-center justify-end gap-1.5">
                                                    <button
                                                        type="button"
                                                        onClick={() => bukaEdit(item)}
                                                        className="inline-flex h-7 items-center gap-1 rounded-md border border-slate-300 bg-white px-2.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
                                                    >
                                                        <Pencil className="h-3 w-3" />
                                                        <span>Edit</span>
                                                    </button>

                                                    <button
                                                        type="button"
                                                        onClick={() => setTargetHapus(item)}
                                                        disabled={sedangMenghapus}
                                                        className="inline-flex h-7 items-center gap-1 rounded-md border border-rose-200 bg-white px-2.5 text-xs font-semibold text-rose-600 transition hover:bg-rose-50 disabled:opacity-50"
                                                    >
                                                        <Trash2 className="h-3 w-3" />
                                                        <span>Hapus</span>
                                                    </button>
                                                </div>
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 rounded-b-lg border-t border-slate-200 bg-slate-50/50 px-3 py-2 text-xs text-slate-600">
                        <span>
                            Menampilkan {daftarMitra.length} dari {mitras.length} data
                        </span>

                        <form onSubmit={handleJumpSubmit} className="flex items-center gap-1.5">
                            <label htmlFor="jump-no-mitra" className="text-[11px] font-medium text-slate-600">
                                Ke No:
                            </label>
                            <input
                                id="jump-no-mitra"
                                type="text"
                                inputMode="numeric"
                                value={jumpNo}
                                onChange={handleJumpChange}
                                placeholder={daftarMitra.length > 0 ? `1-${daftarMitra.length}` : '0'}
                                disabled={daftarMitra.length === 0}
                                className="h-7 w-16 rounded-md border border-slate-300 bg-white px-2 text-center font-mono text-xs font-semibold text-slate-800 outline-none focus:border-blue-600 focus:ring-1 focus:ring-blue-600 disabled:bg-slate-100 disabled:text-slate-400"
                            />
                        </form>
                    </div>
                </section>
            </div>
        </AuthenticatedLayout>
    );
}
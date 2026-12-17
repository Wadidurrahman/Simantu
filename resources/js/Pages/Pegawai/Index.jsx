import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Head, router, useForm } from '@inertiajs/react';
import AuthenticatedLayout from '@/Components/Layout/AuthenticatedLayout';
import {
    Search,
    Plus,
    Pencil,
    UserRound,
    Users,
    UserX,
    Mail,
    Phone,
    BriefcaseBusiness,
    IdCard,
    LockKeyhole,
    Eye,
    EyeOff,
    X,
    Save,
    Loader2,
    RotateCcw,
    AlertCircle,
    ChevronDown,
    Columns3,
    Award,
    ShieldCheck,
    Sparkles,
    Check,
    ShieldAlert,
} from 'lucide-react';

const dataAwal = {
    nip: '',
    nama_lengkap: '',
    username: '',
    jabatan: '',
    golongan: '',
    jenis_kelamin: '',
    role: 'pegawai',
    extra_roles: [],
    nomor_hp: '',
    email: '',
    password: '',
    is_active: true,
};

const ALL_COLUMNS = [
    { key: 'pegawai', label: 'Pegawai', defaultVisible: true },
    { key: 'nip', label: 'NIP', defaultVisible: true },
    { key: 'jabatan', label: 'Jabatan', defaultVisible: true },
    { key: 'golongan', label: 'Golongan', defaultVisible: true },
    { key: 'jenis_kelamin', label: 'Jenis Kelamin', defaultVisible: true },
    { key: 'role', label: 'Hak Akses', defaultVisible: true },
    { key: 'kontak', label: 'Kontak', defaultVisible: true },
    { key: 'status', label: 'Status', defaultVisible: true },
];

const ROLE_LABELS = {
    super_admin: 'Super Admin',
    pimpinan: 'Pimpinan',
    operator: 'Operator',
    ketua_tim: 'Ketua Tim',
    pegawai: 'Pegawai',
};

const FILTER_OPTIONS = [
    { value: 'semua', label: 'Semua Filter' },
    { value: 'aktif', label: 'Aktif' },
    { value: 'nonaktif', label: 'Nonaktif' },
    { value: 'ketua_tim', label: 'Ketua Tim' },
    { value: 'pegawai', label: 'Pegawai' },
];

const GENDER_OPTIONS = [
    { value: 'laki-laki', label: 'Laki-laki' },
    { value: 'perempuan', label: 'Perempuan' },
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
    searchable = false,
}) {
    const [open, setOpen] = useState(false);
    const [query, setQuery] = useState('');
    const wrapperRef = useRef(null);

    useEffect(() => {
        const handleOutside = e => {
            if (wrapperRef.current && !wrapperRef.current.contains(e.target)) {
                setOpen(false);
                setQuery('');
            }
        };
        document.addEventListener('mousedown', handleOutside);
        return () => document.removeEventListener('mousedown', handleOutside);
    }, []);

    const selectedOption = options.find(opt => String(opt.value) === String(value));

    const filteredOptions = useMemo(() => {
        if (!searchable || !query.trim()) return options;
        const q = query.trim().toLowerCase();
        return options.filter(opt => String(opt.label).toLowerCase().includes(q));
    }, [options, searchable, query]);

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
                    {searchable && (
                        <div className="border-b border-slate-100 p-1.5">
                            <input
                                type="text"
                                value={query}
                                onChange={e => setQuery(e.target.value)}
                                placeholder="Cari..."
                                autoFocus
                                className="h-7 w-full rounded border border-slate-200 bg-slate-50 px-2 text-xs text-slate-800 outline-none focus:border-blue-500 focus:bg-white"
                            />
                        </div>
                    )}

                    <ul className="max-h-44 overflow-y-auto py-1">
                        {filteredOptions.length === 0 ? (
                            <li className="px-3 py-2 text-center text-[11px] text-slate-400">
                                Tidak ada pilihan cocok
                            </li>
                        ) : (
                            filteredOptions.map(opt => {
                                const isSelected = String(opt.value) === String(value);
                                return (
                                    <li key={opt.value}>
                                        <button
                                            type="button"
                                            onClick={() => {
                                                onChange(opt.value);
                                                setOpen(false);
                                                setQuery('');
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
                            })
                        )}
                    </ul>
                </div>
            )}
        </div>
    );
}

export default function Index({
    auth,
    pegawai = [],
    jabatanOptions = [],
    golonganOptions = [],
    roleOptions = [],
    permissions = {},
}) {
    const [pencarian, setPencarian] = useState('');
    const [filterPegawai, setFilterPegawai] = useState('semua');
    const [jumpNo, setJumpNo] = useState('');
    const [highlightedId, setHighlightedId] = useState(null);
    const [colOpen, setColOpen] = useState(false);
    const [formTerbuka, setFormTerbuka] = useState(false);
    const [pegawaiEdit, setPegawaiEdit] = useState(null);
    const [tampilkanPassword, setTampilkanPassword] = useState(false);
    const [targetNonaktif, setTargetNonaktif] = useState(null);
    const [sedangMenonaktifkan, setSedangMenonaktifkan] = useState(false);

    const [nipSuggestions, setNipSuggestions] = useState([]);
    const [nipDropdownOpen, setNipDropdownOpen] = useState(false);
    const [loadingNip, setLoadingNip] = useState(false);

    const toolbarRef = useRef(null);
    const nipWrapperRef = useRef(null);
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

    const formattedGolonganOptions = useMemo(
        () => golonganOptions.map(g => ({ value: g, label: g })),
        [golonganOptions]
    );

    useEffect(() => {
        const handleClickOutside = e => {
            if (toolbarRef.current && !toolbarRef.current.contains(e.target)) {
                setColOpen(false);
            }
            if (nipWrapperRef.current && !nipWrapperRef.current.contains(e.target)) {
                setNipDropdownOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    useEffect(() => {
        if (!formTerbuka) {
            setNipSuggestions([]);
            setNipDropdownOpen(false);
            return;
        }

        const query = String(data.nip || '').trim();
        if (query.length < 2 || query.length === 18) {
            setNipSuggestions([]);
            setNipDropdownOpen(false);
            return;
        }

        const controller = new AbortController();
        const timer = setTimeout(async () => {
            try {
                setLoadingNip(true);
                const url = `${route('pegawai.search-nip')}?q=${encodeURIComponent(query)}`;
                const response = await fetch(url, {
                    headers: { Accept: 'application/json' },
                    signal: controller.signal,
                });
                if (!response.ok) return;
                const items = await response.json();
                setNipSuggestions(Array.isArray(items) ? items : []);
                setNipDropdownOpen(Array.isArray(items) && items.length > 0);
            } catch (err) {
                if (err.name !== 'AbortError') {
                    setNipSuggestions([]);
                }
            } finally {
                setLoadingNip(false);
            }
        }, 180);

        return () => {
            clearTimeout(timer);
            controller.abort();
        };
    }, [data.nip, formTerbuka]);

    const bolehTambah = Boolean(permissions.canCreate);
    const bolehUbah = Boolean(permissions.canUpdate);
    const bolehNonaktifkan = Boolean(permissions.canDelete);
    const bolehAturRole = Boolean(permissions.canManageRoles);

    const daftarPegawai = useMemo(() => {
        const kataKunci = pencarian.trim().toLowerCase();

        return pegawai.filter(item => {
            const extraRolesText = Array.isArray(item.extra_roles)
                ? item.extra_roles.map(r => ROLE_LABELS[r] || r).join(' ')
                : '';

            const cocokPencarian = !kataKunci || [
                item.nama_lengkap,
                item.nip,
                item.username,
                item.email,
                item.jabatan,
                item.golongan,
                ROLE_LABELS[item.role] || item.role,
                extraRolesText,
            ].some(value =>
                String(value ?? '').toLowerCase().includes(kataKunci)
            );

            const cocokFilter =
                filterPegawai === 'semua' ||
                (filterPegawai === 'aktif' && Boolean(item.is_active)) ||
                (filterPegawai === 'nonaktif' && !item.is_active) ||
                (filterPegawai === 'ketua_tim' && (String(item.role) === 'ketua_tim' || item.extra_roles?.includes('ketua_tim'))) ||
                (filterPegawai === 'pegawai' && (String(item.role) === 'pegawai' || item.extra_roles?.includes('pegawai')));

            return cocokPencarian && cocokFilter;
        });
    }, [pegawai, pencarian, filterPegawai]);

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

    const toggleExtraRole = roleValue => {
        setData(prev => {
            const current = Array.isArray(prev.extra_roles) ? prev.extra_roles : [];
            const exists = current.includes(roleValue);
            return {
                ...prev,
                extra_roles: exists
                    ? current.filter(r => r !== roleValue)
                    : [...current, roleValue],
            };
        });
    };

    const jumpToNumber = rawNo => {
        const targetNo = Number(rawNo);
        if (!targetNo || targetNo < 1 || targetNo > daftarPegawai.length) return;
        const targetItem = daftarPegawai[targetNo - 1];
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
        if (!jumpNo || daftarPegawai.length === 0) return;
        const targetNo = Math.min(Math.max(1, Number(jumpNo)), daftarPegawai.length);
        setJumpNo(String(targetNo));
        jumpToNumber(targetNo);
    };

    const pilihRekomendasiNip = item => {
        setData(prev => ({
            ...prev,
            nip: item.nip ?? prev.nip,
            nama_lengkap: item.nama_lengkap ?? prev.nama_lengkap,
            username: item.username ?? prev.username,
            jabatan: item.jabatan ?? prev.jabatan,
            golongan: item.golongan ?? prev.golongan,
            jenis_kelamin: item.jenis_kelamin ?? prev.jenis_kelamin,
            role: item.role ?? prev.role,
            nomor_hp: item.nomor_hp ?? prev.nomor_hp,
            email: item.email ?? prev.email,
        }));
        setNipDropdownOpen(false);
    };

    const bukaTambah = () => {
        reset();
        clearErrors();
        setPegawaiEdit(null);
        setTampilkanPassword(false);
        setNipSuggestions([]);
        setNipDropdownOpen(false);
        setFormTerbuka(true);
    };

    const bukaEdit = item => {
        clearErrors();

        setData({
            nip: item.nip ?? '',
            nama_lengkap: item.nama_lengkap ?? '',
            username: item.username ?? '',
            jabatan: item.jabatan ?? '',
            golongan: item.golongan ?? '',
            jenis_kelamin: item.jenis_kelamin ?? '',
            role: item.role ?? 'pegawai',
            extra_roles: Array.isArray(item.extra_roles) ? item.extra_roles : [],
            nomor_hp: item.nomor_hp ?? '',
            email: item.email ?? '',
            password: '',
            is_active: Boolean(item.is_active),
        });

        setPegawaiEdit(item.id);
        setTampilkanPassword(false);
        setNipSuggestions([]);
        setNipDropdownOpen(false);
        setFormTerbuka(true);
    };

    const tutupForm = () => {
        if (processing) return;

        setFormTerbuka(false);
        setPegawaiEdit(null);
        setTampilkanPassword(false);
        setNipSuggestions([]);
        setNipDropdownOpen(false);
        clearErrors();
        reset();
    };

    const simpanPegawai = e => {
        e.preventDefault();

        const opsi = {
            preserveScroll: true,
            onSuccess: () => {
                setFormTerbuka(false);
                setPegawaiEdit(null);
                setTampilkanPassword(false);
                clearErrors();
                reset();
            },
        };

        if (pegawaiEdit !== null) {
            put(route('pegawai.update', pegawaiEdit), opsi);
            return;
        }

        post(route('pegawai.store'), opsi);
    };

    const konfirmasiNonaktif = () => {
        if (!targetNonaktif || sedangMenonaktifkan) return;

        setSedangMenonaktifkan(true);

        router.delete(route('pegawai.destroy', targetNonaktif.id), {
            preserveScroll: true,
            onSuccess: () => setTargetNonaktif(null),
            onFinish: () => setSedangMenonaktifkan(false),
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
            <Head title="Master Pegawai" />

            <div className="w-full max-w-full space-y-4">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div className="min-w-0">
                        <h1 className="text-base font-semibold tracking-tight text-slate-900">
                            Master Pegawai
                        </h1>
                        <p className="mt-0.5 text-xs text-slate-500">
                            Kelola identitas, jabatan, golongan, dan hak akses akun pegawai
                        </p>
                    </div>

                    {bolehTambah && (
                        <button
                            type="button"
                            onClick={bukaTambah}
                            className="inline-flex h-8 items-center justify-center gap-1.5 rounded-md bg-blue-600 px-3.5 text-xs font-semibold text-white transition hover:bg-blue-700"
                        >
                            <Plus className="h-3.5 w-3.5" />
                            <span>Tambah Pegawai</span>
                        </button>
                    )}
                </div>

                {formTerbuka && typeof document !== 'undefined' && createPortal(
                    <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-slate-950/50 p-3 backdrop-blur-xs">
                        <section className="flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-lg border border-slate-200 bg-white shadow-xl">
                            <div className="flex shrink-0 items-center justify-between border-b border-slate-200 px-4 py-2.5">
                                <div>
                                    <h2 className="text-sm font-semibold text-slate-900">
                                        {pegawaiEdit !== null
                                            ? 'Ubah Data Pegawai'
                                            : 'Tambah Pegawai Baru'}
                                    </h2>
                                    <p className="text-[11px] text-slate-500">
                                        Ketik minimal 2 digit NIP untuk rekomendasi otomatis dari database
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

                            <form onSubmit={simpanPegawai} className="overflow-y-auto p-4">
                                <div className="grid grid-cols-1 gap-x-3 gap-y-2.5 sm:grid-cols-2 lg:grid-cols-3">
                                    <div ref={nipWrapperRef} className="relative space-y-1">
                                        <label htmlFor="nip" className="text-[11px] font-semibold text-slate-700">
                                            NIP <span className="text-rose-600">*</span>
                                        </label>

                                        <div className="relative">
                                            <IdCard className="pointer-events-none absolute left-2.5 top-2 h-3.5 w-3.5 text-slate-400" />
                                            <input
                                                id="nip"
                                                type="text"
                                                inputMode="numeric"
                                                maxLength={18}
                                                value={data.nip}
                                                onFocus={() => nipSuggestions.length > 0 && setNipDropdownOpen(true)}
                                                onChange={e =>
                                                    setData('nip', e.target.value.replace(/\D/g, '').slice(0, 18))
                                                }
                                                placeholder="18 digit NIP"
                                                autoComplete="off"
                                                className={`${kelasInput('nip')} pl-8 pr-7 font-mono`}
                                                disabled={processing}
                                                required
                                            />
                                            {loadingNip && (
                                                <Loader2 className="absolute right-2 top-2 h-3.5 w-3.5 animate-spin text-blue-600" />
                                            )}
                                        </div>

                                        {nipDropdownOpen && nipSuggestions.length > 0 && (
                                            <div className="absolute left-0 right-0 top-full z-50 mt-1 max-h-44 overflow-y-auto rounded-md border border-slate-200 bg-white py-1 shadow-xl">
                                                <div className="flex items-center gap-1 border-b border-slate-100 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-blue-600">
                                                    <Sparkles className="h-3 w-3" />
                                                    <span>Rekomendasi ({nipSuggestions.length})</span>
                                                </div>
                                                {nipSuggestions.map(item => (
                                                    <button
                                                        key={item.id}
                                                        type="button"
                                                        onClick={() => pilihRekomendasiNip(item)}
                                                        className="flex w-full flex-col gap-0.5 px-2.5 py-1.5 text-left transition hover:bg-blue-50"
                                                    >
                                                        <div className="flex items-center justify-between gap-2">
                                                            <span className="font-mono text-[11px] font-bold text-blue-700">
                                                                {item.nip}
                                                            </span>
                                                            {item.golongan && (
                                                                <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-slate-600">
                                                                    {item.golongan}
                                                                </span>
                                                            )}
                                                        </div>
                                                        <span className="truncate text-xs font-semibold text-slate-800">
                                                            {item.nama_lengkap}
                                                        </span>
                                                    </button>
                                                ))}
                                            </div>
                                        )}

                                        {pesanError('nip')}
                                    </div>

                                    <div className="space-y-1 sm:col-span-2">
                                        <label htmlFor="nama_lengkap" className="text-[11px] font-semibold text-slate-700">
                                            Nama Lengkap & Gelar <span className="text-rose-600">*</span>
                                        </label>

                                        <div className="relative">
                                            <UserRound className="pointer-events-none absolute left-2.5 top-2 h-3.5 w-3.5 text-slate-400" />
                                            <input
                                                id="nama_lengkap"
                                                type="text"
                                                value={data.nama_lengkap}
                                                onChange={e => setData('nama_lengkap', e.target.value)}
                                                placeholder="Nama lengkap beserta gelar"
                                                className={`${kelasInput('nama_lengkap')} pl-8`}
                                                disabled={processing}
                                                required
                                            />
                                        </div>

                                        {pesanError('nama_lengkap')}
                                    </div>

                                    <div className="space-y-1 sm:col-span-2">
                                        <label htmlFor="jabatan" className="text-[11px] font-semibold text-slate-700">
                                            Jabatan <span className="text-rose-600">*</span>
                                        </label>

                                        <CustomSelect
                                            id="jabatan"
                                            value={data.jabatan}
                                            onChange={val => setData('jabatan', val)}
                                            options={jabatanOptions}
                                            placeholder="Pilih jabatan"
                                            icon={BriefcaseBusiness}
                                            disabled={processing}
                                            hasError={Boolean(errors.jabatan)}
                                            searchable
                                        />

                                        {pesanError('jabatan')}
                                    </div>

                                    <div className="space-y-1">
                                        <label htmlFor="golongan" className="text-[11px] font-semibold text-slate-700">
                                            Golongan
                                        </label>

                                        <CustomSelect
                                            id="golongan"
                                            value={data.golongan}
                                            onChange={val => setData('golongan', val)}
                                            options={formattedGolonganOptions}
                                            placeholder="Pilih golongan"
                                            icon={Award}
                                            disabled={processing}
                                            hasError={Boolean(errors.golongan)}
                                        />

                                        {pesanError('golongan')}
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
                                        <label htmlFor="role" className="text-[11px] font-semibold text-slate-700">
                                            Hak Akses Utama <span className="text-rose-600">*</span>
                                        </label>

                                        <CustomSelect
                                            id="role"
                                            value={data.role}
                                            onChange={val =>
                                                setData(prev => ({
                                                    ...prev,
                                                    role: val,
                                                    extra_roles: (prev.extra_roles || []).filter(r => r !== val),
                                                }))
                                            }
                                            options={roleOptions}
                                            placeholder="Pilih hak akses"
                                            icon={ShieldCheck}
                                            disabled={processing}
                                            hasError={Boolean(errors.role)}
                                        />

                                        {pesanError('role')}
                                    </div>

                                    <div className="space-y-1">
                                        <label htmlFor="username" className="text-[11px] font-semibold text-slate-700">
                                            Username BPS
                                        </label>

                                        <input
                                            id="username"
                                            type="text"
                                            value={data.username}
                                            onChange={e => setData('username', e.target.value)}
                                            placeholder="Tanpa @bps.go.id"
                                            className={kelasInput('username')}
                                            disabled={processing}
                                        />

                                        {pesanError('username')}
                                    </div>

                                    <div className="space-y-1">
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
                                                placeholder="pegawai@bps.go.id"
                                                className={`${kelasInput('email')} pl-8`}
                                                disabled={processing}
                                            />
                                        </div>

                                        {pesanError('email')}
                                    </div>

                                    <div className="space-y-1">
                                        <label htmlFor="nomor_hp" className="text-[11px] font-semibold text-slate-700">
                                            Nomor HP
                                        </label>

                                        <div className="relative">
                                            <Phone className="pointer-events-none absolute left-2.5 top-2 h-3.5 w-3.5 text-slate-400" />
                                            <input
                                                id="nomor_hp"
                                                type="tel"
                                                value={data.nomor_hp}
                                                onChange={e => setData('nomor_hp', e.target.value)}
                                                placeholder="08xxxxxxxxxx"
                                                className={`${kelasInput('nomor_hp')} pl-8`}
                                                disabled={processing}
                                            />
                                        </div>

                                        {pesanError('nomor_hp')}
                                    </div>

                                    <div className="space-y-1">
                                        <label htmlFor="password" className="text-[11px] font-semibold text-slate-700">
                                            Password {pegawaiEdit === null && <span className="text-rose-600">*</span>}
                                        </label>

                                        <div className="relative">
                                            <LockKeyhole className="pointer-events-none absolute left-2.5 top-2 h-3.5 w-3.5 text-slate-400" />

                                            <input
                                                id="password"
                                                type={tampilkanPassword ? 'text' : 'password'}
                                                value={data.password}
                                                onChange={e => setData('password', e.target.value)}
                                                placeholder={
                                                    pegawaiEdit !== null
                                                        ? 'Kosongkan jika tetap'
                                                        : 'Min. 12 karakter'
                                                }
                                                autoComplete="new-password"
                                                className={`${kelasInput('password')} pl-8 pr-8`}
                                                disabled={processing}
                                                required={pegawaiEdit === null}
                                            />

                                            <button
                                                type="button"
                                                onClick={() => setTampilkanPassword(!tampilkanPassword)}
                                                className="absolute right-2.5 top-2 text-slate-400 transition hover:text-blue-600"
                                                aria-label={tampilkanPassword ? 'Sembunyikan password' : 'Tampilkan password'}
                                            >
                                                {tampilkanPassword
                                                    ? <EyeOff className="h-3.5 w-3.5" />
                                                    : <Eye className="h-3.5 w-3.5" />}
                                            </button>
                                        </div>

                                        {pesanError('password')}
                                    </div>

                                    {bolehAturRole && (
                                        <div className="space-y-1.5 sm:col-span-2 lg:col-span-3">
                                            <div className="rounded-md border border-slate-200 bg-slate-50/70 p-3">
                                                <div className="mb-2 flex items-center justify-between gap-2">
                                                    <div>
                                                        <p className="text-[11px] font-semibold text-slate-800">
                                                            Peran Tambahan (Role Switching)
                                                        </p>
                                                        <p className="text-[10px] text-slate-500">
                                                            Centang peran tambahan yang boleh dipilih user lewat pojok kanan atas
                                                        </p>
                                                    </div>
                                                    <span className="rounded bg-blue-50 px-1.5 py-0.5 text-[10px] font-semibold text-blue-700">
                                                        Khusus Super Admin
                                                    </span>
                                                </div>

                                                <div className="flex flex-wrap gap-2">
                                                    {roleOptions
                                                        .filter(opt => opt.value !== data.role)
                                                        .map(opt => {
                                                            const checked = (data.extra_roles || []).includes(opt.value);
                                                            return (
                                                                <label
                                                                    key={opt.value}
                                                                    className={`inline-flex cursor-pointer items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-xs font-medium transition ${
                                                                        checked
                                                                            ? 'border-blue-600 bg-blue-50 text-blue-700'
                                                                            : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                                                                    }`}
                                                                >
                                                                    <input
                                                                        type="checkbox"
                                                                        checked={checked}
                                                                        onChange={() => toggleExtraRole(opt.value)}
                                                                        disabled={processing}
                                                                        className="h-3.5 w-3.5 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                                                                    />
                                                                    <span>{opt.label}</span>
                                                                </label>
                                                            );
                                                        })}
                                                </div>
                                            </div>
                                        </div>
                                    )}

                                    <div className="flex items-end sm:col-span-2 lg:col-span-3">
                                        <label className="flex h-9 w-full cursor-pointer items-center justify-between rounded-md border border-slate-200 bg-slate-50 px-3">
                                            <div className="flex items-center gap-2">
                                                <span className="text-xs font-semibold text-slate-800">
                                                    Status Akun:
                                                </span>
                                                <span className="text-[11px] text-slate-500">
                                                    {data.is_active
                                                        ? 'Aktif (dapat digunakan untuk login)'
                                                        : 'Nonaktif (akses login ditutup)'}
                                                </span>
                                            </div>

                                            <input
                                                type="checkbox"
                                                checked={data.is_active}
                                                onChange={e => setData('is_active', e.target.checked)}
                                                disabled={processing}
                                                className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                                            />
                                        </label>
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
                                        disabled={processing || jabatanOptions.length === 0}
                                        className="inline-flex h-8 items-center justify-center gap-1.5 rounded-md bg-blue-600 px-4 text-xs font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                                    >
                                        {processing
                                            ? <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                            : <Save className="h-3.5 w-3.5" />}

                                        <span>
                                            {processing
                                                ? 'Menyimpan...'
                                                : pegawaiEdit !== null
                                                    ? 'Simpan Perubahan'
                                                    : 'Simpan Pegawai'}
                                        </span>
                                    </button>
                                </div>
                            </form>
                        </section>
                    </div>,
                    document.body
                )}

                {targetNonaktif && typeof document !== 'undefined' && createPortal(
                    <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-xs">
                        <div className="w-full max-w-md overflow-hidden rounded-lg border border-slate-200 bg-white shadow-xl">
                            <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3">
                                <div className="flex items-center gap-2">
                                    <ShieldAlert className="h-4 w-4 text-rose-600" />
                                    <h3 className="text-sm font-semibold text-slate-900">
                                        Konfirmasi Penonaktifan Akun
                                    </h3>
                                </div>

                                <button
                                    type="button"
                                    onClick={() => !sedangMenonaktifkan && setTargetNonaktif(null)}
                                    disabled={sedangMenonaktifkan}
                                    className="rounded-md p-1 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 disabled:opacity-50"
                                >
                                    <X className="h-4 w-4" />
                                </button>
                            </div>

                            <div className="space-y-3 p-4 text-xs text-slate-600">
                                <p className="leading-relaxed">
                                    Apakah Anda yakin ingin menonaktifkan akun pegawai berikut? Akun yang dinonaktifkan tidak dapat digunakan untuk login kembali.
                                </p>

                                <div className="space-y-1.5 rounded-md border border-slate-200 bg-slate-50 p-3">
                                    <div className="flex justify-between gap-2">
                                        <span className="text-slate-500">Nama Pegawai:</span>
                                        <span className="font-semibold text-slate-900">{targetNonaktif.nama_lengkap}</span>
                                    </div>
                                    <div className="flex justify-between gap-2">
                                        <span className="text-slate-500">NIP:</span>
                                        <span className="font-mono font-semibold text-slate-900">{targetNonaktif.nip || '-'}</span>
                                    </div>
                                    <div className="flex justify-between gap-2">
                                        <span className="text-slate-500">Jabatan:</span>
                                        <span className="font-semibold text-slate-900">{targetNonaktif.jabatan || '-'}</span>
                                    </div>
                                </div>

                                <div className="flex flex-col-reverse gap-2 border-t border-slate-200 pt-3 sm:flex-row sm:justify-end">
                                    <button
                                        type="button"
                                        onClick={() => setTargetNonaktif(null)}
                                        disabled={sedangMenonaktifkan}
                                        className="inline-flex h-8 items-center justify-center gap-1.5 rounded-md border border-slate-300 bg-white px-3.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
                                    >
                                        <X className="h-3.5 w-3.5" />
                                        <span>Batal</span>
                                    </button>

                                    <button
                                        type="button"
                                        onClick={konfirmasiNonaktif}
                                        disabled={sedangMenonaktifkan}
                                        className="inline-flex h-8 items-center justify-center gap-1.5 rounded-md bg-rose-600 px-3.5 text-xs font-semibold text-white transition hover:bg-rose-700 disabled:opacity-50"
                                    >
                                        {sedangMenonaktifkan ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <UserX className="h-3.5 w-3.5" />}
                                        <span>{sedangMenonaktifkan ? 'Memproses...' : 'Ya, Nonaktifkan'}</span>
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
                                    placeholder="Cari nama, NIP, username, jabatan, golongan, atau hak akses..."
                                    className={`${kelasInput('pencarian')} h-8 pl-8`}
                                />
                            </div>

                            <div className="sm:w-44">
                                <CustomSelect
                                    value={filterPegawai}
                                    onChange={setFilterPegawai}
                                    options={FILTER_OPTIONS}
                                    placeholder="Semua Filter"
                                />
                            </div>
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
                                onClick={() => {
                                    setPencarian('');
                                    setFilterPegawai('semua');
                                    setJumpNo('');
                                }}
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
                                                ['status', 'golongan', 'jenis_kelamin'].includes(col.key)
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
                                {daftarPegawai.length === 0 ? (
                                    <tr>
                                        <td colSpan={Math.max(1, activeColumns.length) + 2} className="px-4 py-12 text-center">
                                            <Users className="mx-auto h-8 w-8 text-slate-300" />
                                            <p className="mt-2 text-xs font-semibold text-slate-600">
                                                Tidak ada pegawai ditemukan
                                            </p>
                                            <p className="mt-0.5 text-[11px] text-slate-400">
                                                Periksa pencarian atau filter yang dipilih.
                                            </p>
                                        </td>
                                    </tr>
                                ) : daftarPegawai.map((item, index) => {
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
                                                if (col.key === 'pegawai') {
                                                    return (
                                                        <td key={col.key} className="px-3 py-2.5">
                                                            <div className="flex items-center gap-2.5">
                                                                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-blue-50 text-blue-600">
                                                                    <UserRound className="h-4 w-4" />
                                                                </div>
                                                                <div className="min-w-0">
                                                                    <p className="truncate font-semibold text-slate-900">
                                                                        {item.nama_lengkap}
                                                                    </p>
                                                                    <p className="truncate text-[11px] text-slate-500">
                                                                        @{item.username}
                                                                    </p>
                                                                </div>
                                                            </div>
                                                        </td>
                                                    );
                                                }
                                                if (col.key === 'nip') {
                                                    return (
                                                        <td key={col.key} className="px-3 py-2.5 font-mono text-[11px] text-slate-700 whitespace-nowrap">
                                                            {item.nip || '-'}
                                                        </td>
                                                    );
                                                }
                                                if (col.key === 'jabatan') {
                                                    return (
                                                        <td key={col.key} className="px-3 py-2.5 font-medium text-slate-700">
                                                            {item.jabatan || '-'}
                                                        </td>
                                                    );
                                                }
                                                if (col.key === 'golongan') {
                                                    return (
                                                        <td key={col.key} className="px-3 py-2.5 text-center whitespace-nowrap">
                                                            {item.golongan ? (
                                                                <span className="inline-flex items-center rounded bg-slate-100 px-2 py-0.5 font-mono text-[11px] font-semibold text-slate-700">
                                                                    {item.golongan}
                                                                </span>
                                                            ) : (
                                                                <span className="text-slate-400">-</span>
                                                            )}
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
                                                if (col.key === 'role') {
                                                    return (
                                                        <td key={col.key} className="px-3 py-2.5 whitespace-nowrap">
                                                            <div className="flex flex-wrap items-center gap-1">
                                                                <span className="inline-flex items-center rounded-md bg-blue-50 px-2 py-0.5 text-[11px] font-semibold text-blue-700">
                                                                    {ROLE_LABELS[item.role] || item.role || '-'}
                                                                </span>
                                                                {Array.isArray(item.extra_roles) && item.extra_roles.map(extraRole => (
                                                                    <span
                                                                        key={extraRole}
                                                                        className="inline-flex items-center rounded-md bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-slate-600"
                                                                    >
                                                                        +{ROLE_LABELS[extraRole] || extraRole}
                                                                    </span>
                                                                ))}
                                                            </div>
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
                                                                {item.nomor_hp || '-'}
                                                            </p>
                                                        </td>
                                                    );
                                                }
                                                if (col.key === 'status') {
                                                    return (
                                                        <td key={col.key} className="px-3 py-2.5 text-center whitespace-nowrap">
                                                            <span
                                                                className={`inline-flex items-center rounded-md px-2 py-0.5 text-[11px] font-semibold ${
                                                                    item.is_active
                                                                        ? 'bg-emerald-100 text-emerald-800'
                                                                        : 'bg-slate-100 text-slate-600'
                                                                }`}
                                                            >
                                                                {item.is_active ? 'Aktif' : 'Nonaktif'}
                                                            </span>
                                                        </td>
                                                    );
                                                }
                                                return null;
                                            })}

                                            <td className="px-3 py-2.5 text-right whitespace-nowrap">
                                                <div className="inline-flex items-center justify-end gap-1.5">
                                                    {bolehUbah && (
                                                        <button
                                                            type="button"
                                                            onClick={() => bukaEdit(item)}
                                                            className="inline-flex h-7 items-center gap-1 rounded-md border border-slate-300 bg-white px-2.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
                                                        >
                                                            {item.is_active
                                                                ? <Pencil className="h-3 w-3" />
                                                                : <RotateCcw className="h-3 w-3" />}
                                                            <span>{item.is_active ? 'Edit' : 'Kelola'}</span>
                                                        </button>
                                                    )}

                                                    {bolehNonaktifkan && item.is_active && (
                                                        <button
                                                            type="button"
                                                            onClick={() => setTargetNonaktif(item)}
                                                            disabled={sedangMenonaktifkan}
                                                            className="inline-flex h-7 items-center gap-1 rounded-md border border-rose-200 bg-white px-2.5 text-xs font-semibold text-rose-600 transition hover:bg-rose-50 disabled:opacity-50"
                                                        >
                                                            <UserX className="h-3 w-3" />
                                                            <span>Nonaktifkan</span>
                                                        </button>
                                                    )}

                                                    {!bolehUbah && !bolehNonaktifkan && (
                                                        <span className="text-[11px] text-slate-400">
                                                            Lihat saja
                                                        </span>
                                                    )}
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
                            Menampilkan {daftarPegawai.length} dari {pegawai.length} data
                        </span>

                        <form onSubmit={handleJumpSubmit} className="flex items-center gap-1.5">
                            <label htmlFor="jump-no-pegawai" className="text-[11px] font-medium text-slate-600">
                                Ke No:
                            </label>
                            <input
                                id="jump-no-pegawai"
                                type="text"
                                inputMode="numeric"
                                value={jumpNo}
                                onChange={handleJumpChange}
                                placeholder={daftarPegawai.length > 0 ? `1-${daftarPegawai.length}` : '0'}
                                disabled={daftarPegawai.length === 0}
                                className="h-7 w-16 rounded-md border border-slate-300 bg-white px-2 text-center font-mono text-xs font-semibold text-slate-800 outline-none focus:border-blue-600 focus:ring-1 focus:ring-blue-600 disabled:bg-slate-100 disabled:text-slate-400"
                            />
                        </form>
                    </div>
                </section>
            </div>
        </AuthenticatedLayout>
    );
}

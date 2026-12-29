import { useState, useEffect, useMemo } from 'react';
import { Head, router, useForm, usePage } from '@inertiajs/react';
import AuthenticatedLayout from '@/Components/Layout/AuthenticatedLayout';
import {
    Plus,
    Search,
    Pencil,
    Trash2,
    ArrowRightLeft,
    X,
    AlertTriangle,
    RotateCcw,
} from 'lucide-react';

const TABS = [
    { key: 'iku', label: 'IKU', pk: 'id_iku', transferable: true, manualId: true },
    { key: 'rk_ketua', label: 'RK Ketua', pk: 'id_rk_ketua', transferable: true, manualId: true },
    { key: 'proyek', label: 'Proyek', pk: 'id_proyek', transferable: false, manualId: true },
    { key: 'rk_anggota', label: 'RK Anggota', pk: 'id', transferable: true, manualId: false },
    { key: 'iki', label: 'IKI', pk: 'id', transferable: true, manualId: false },
];

const STATUS_BADGE = {
    draft: 'bg-slate-100 text-slate-700 border-slate-300',
    proses: 'bg-amber-50 text-amber-800 border-amber-300',
    selesai: 'bg-emerald-50 text-emerald-800 border-emerald-300',
};

const getChildCount = (tab, row) => {
    if (tab === 'iku') return Number(row.rk_ketuas_count || 0);
    if (tab === 'rk_ketua') return Number(row.proyeks_count || 0);
    if (tab === 'proyek') return Number(row.rk_anggotas_count || 0) + Number(row.ikis_count || 0);
    if (tab === 'rk_anggota') return Number(row.ikis_count || 0);
    return 0;
};

const getChildLabel = (tab) => {
    if (tab === 'iku') return 'RK Ketua';
    if (tab === 'rk_ketua') return 'Proyek';
    if (tab === 'proyek') return 'data turunan (RK Anggota/IKI)';
    if (tab === 'rk_anggota') return 'IKI';
    return 'data turunan';
};

const getItemLabel = (tab, row) => {
    if (tab === 'iku') return `#${row.id_iku} — ${row.uraian_iku}`;
    if (tab === 'rk_ketua') return `#${row.id_rk_ketua} — ${row.rk_ketua}`;
    if (tab === 'proyek') return `#${row.id_proyek} — ${row.uraian_proyek}`;
    if (tab === 'rk_anggota') return `#${row.id} — ${row.rk_anggota}`;
    return `#${row.id} — ${row.rencana_kinerja}`;
};

export default function Index({ activeTab, records, filters, options }) {
    const { flash, errors: pageErrors } = usePage().props;
    const tabMeta = TABS.find((t) => t.key === activeTab) || TABS[0];

    const [search, setSearch] = useState(filters?.search || '');
    const [timId, setTimId] = useState(filters?.tim_id || '');
    const [status, setStatus] = useState(filters?.status || '');
    const [selectedIds, setSelectedIds] = useState([]);

    const [formModal, setFormModal] = useState({ open: false, mode: 'create', row: null });
    const [deleteModal, setDeleteModal] = useState({ open: false, row: null, step: 1, confirmText: '', processing: false });
    const [transferModal, setTransferModal] = useState({ open: false, step: 1 });

    useEffect(() => {
        setSearch(filters?.search || '');
        setTimId(filters?.tim_id || '');
        setStatus(filters?.status || '');
        setSelectedIds([]);
    }, [activeTab, filters?.tim_id, filters?.status, filters?.search]);

    const applyFilters = (overrides = {}) => {
        const params = {
            tab: overrides.tab ?? activeTab,
            search: overrides.search !== undefined ? overrides.search : search,
            tim_id: overrides.tim_id !== undefined ? overrides.tim_id : timId,
            status: overrides.status !== undefined ? overrides.status : status,
        };
        if (!params.search) delete params.search;
        if (!params.tim_id) delete params.tim_id;
        if (!params.status || params.tab !== 'iki') delete params.status;

        router.get(route('monitoring-kinerja.index'), params, {
            preserveState: true,
            preserveScroll: true,
            replace: true,
        });
    };

    const handleTabChange = (nextTab) => {
        setSelectedIds([]);
        router.get(
            route('monitoring-kinerja.index'),
            { tab: nextTab },
            { preserveState: false }
        );
    };

    const rows = records?.data || [];
    const allChecked = rows.length > 0 && rows.every((r) => selectedIds.includes(r[tabMeta.pk]));

    const toggleAll = () => {
        if (allChecked) {
            setSelectedIds([]);
        } else {
            setSelectedIds(rows.map((r) => r[tabMeta.pk]));
        }
    };

    const toggleOne = (id) => {
        setSelectedIds((prev) =>
            prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
        );
    };

    const form = useForm({
        id_iku: '',
        uraian_iku: '',
        target: '0',
        satuan: '',
        tim_id: '',
        ketua_id: '',
        id_rk_ketua: '',
        kd_rk_ketua: '',
        rk_ketua: '',
        id_proyek: '',
        kd_proyek: '',
        uraian_proyek: '',
        jumlah_anggota: '0',
        user_id: '',
        id_rk_anggota: '',
        rk_anggota: '',
        rencana_kinerja: '',
        iki: '',
        status: 'draft',
    });

    const filteredIkus = useMemo(() => {
        if (!form.data.tim_id) return options.ikus || [];
        return (options.ikus || []).filter((i) => String(i.tim_id) === String(form.data.tim_id));
    }, [options.ikus, form.data.tim_id]);

    const filteredRkAnggotas = useMemo(() => {
        if (!form.data.id_proyek) return options.rk_anggotas || [];
        return (options.rk_anggotas || []).filter((r) => String(r.id_proyek) === String(form.data.id_proyek));
    }, [options.rk_anggotas, form.data.id_proyek]);

    const openCreate = () => {
        form.reset();
        form.clearErrors();
        form.setData({
            id_iku: '',
            uraian_iku: '',
            target: '0',
            satuan: '',
            tim_id: timId || '',
            ketua_id: '',
            id_rk_ketua: '',
            kd_rk_ketua: '',
            rk_ketua: '',
            id_proyek: '',
            kd_proyek: '',
            uraian_proyek: '',
            jumlah_anggota: '0',
            user_id: '',
            id_rk_anggota: '',
            rk_anggota: '',
            rencana_kinerja: '',
            iki: '',
            status: 'draft',
        });
        setFormModal({ open: true, mode: 'create', row: null });
    };

    const openEdit = (row) => {
        form.reset();
        form.clearErrors();
        form.setData({
            id_iku: row.id_iku ?? '',
            uraian_iku: row.uraian_iku ?? '',
            target: row.target ?? '0',
            satuan: row.satuan ?? '',
            tim_id: row.tim_id ?? '',
            ketua_id: row.ketua_id ?? '',
            id_rk_ketua: row.id_rk_ketua ?? '',
            kd_rk_ketua: row.kd_rk_ketua ?? '',
            rk_ketua: row.rk_ketua ?? '',
            id_proyek: row.id_proyek ?? '',
            kd_proyek: row.kd_proyek ?? '',
            uraian_proyek: row.uraian_proyek ?? '',
            jumlah_anggota: row.jumlah_anggota ?? '0',
            user_id: row.user_id ?? '',
            id_rk_anggota: row.id_rk_anggota ?? '',
            rk_anggota: row.rk_anggota ?? '',
            rencana_kinerja: row.rencana_kinerja ?? '',
            iki: row.iki ?? '',
            status: row.status ?? 'draft',
        });
        setFormModal({ open: true, mode: 'edit', row });
    };

    const closeFormModal = () => {
        setFormModal({ open: false, mode: 'create', row: null });
        form.clearErrors();
    };

    const submitForm = (e) => {
        e.preventDefault();
        if (formModal.mode === 'create') {
            form.post(route('monitoring-kinerja.store', { entitas: activeTab }), {
                preserveScroll: true,
                onSuccess: () => closeFormModal(),
            });
        } else {
            const id = formModal.row[tabMeta.pk];
            form.put(route('monitoring-kinerja.update', { entitas: activeTab, id }), {
                preserveScroll: true,
                onSuccess: () => closeFormModal(),
            });
        }
    };

    const openDelete = (row) => {
        setDeleteModal({ open: true, row, step: 1, confirmText: '', processing: false });
    };

    const executeDelete = () => {
        if (!deleteModal.row) return;
        const id = deleteModal.row[tabMeta.pk];
        setDeleteModal((prev) => ({ ...prev, processing: true }));

        router.delete(route('monitoring-kinerja.destroy', { entitas: activeTab, id }), {
            preserveScroll: true,
            onFinish: () => setDeleteModal({ open: false, row: null, step: 1, confirmText: '', processing: false }),
        });
    };

    const transferForm = useForm({
        entitas: activeTab,
        ids: [],
        to_user_id: '',
        to_tim_id: '',
    });

    const openTransfer = () => {
        transferForm.clearErrors();
        transferForm.setData({
            entitas: activeTab,
            ids: selectedIds,
            to_user_id: '',
            to_tim_id: '',
        });
        setTransferModal({ open: true, step: 1 });
    };

    const executeTransfer = () => {
        transferForm.post(route('monitoring-kinerja.transfer'), {
            preserveScroll: true,
            onSuccess: () => {
                setTransferModal({ open: false, step: 1 });
                setSelectedIds([]);
            },
        });
    };

    const selectedUserName = (id) => {
        const found = (options.users || []).find((u) => String(u.id) === String(id));
        return found ? found.name : '-';
    };

    const selectedTimName = (id) => {
        const found = (options.tims || []).find((t) => String(t.id) === String(id));
        return found ? found.nama_tim : '-';
    };

    return (
        <AuthenticatedLayout>
            <Head title="Monitoring Kinerja (IKU & IKI)" />

            <div className="flex flex-col gap-3 min-h-0 lg:h-[calc(100vh-6.75rem)]">
                {/* Header */}
                <div className="shrink-0 flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                        <h1 className="text-lg font-bold tracking-tight text-slate-900">Monitoring Kinerja</h1>
                        <p className="text-xs text-slate-500">
                            Pengelolaan metadata IKU, RK Ketua, Proyek, RK Anggota, dan IKI.
                        </p>
                    </div>

                    <div className="flex items-center gap-2">
                        {tabMeta.transferable && (
                            <button
                                type="button"
                                onClick={openTransfer}
                                disabled={selectedIds.length === 0}
                                className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-45"
                            >
                                <ArrowRightLeft className="h-3.5 w-3.5" />
                                Transfer {selectedIds.length > 0 ? `(${selectedIds.length})` : ''}
                            </button>
                        )}
                        <button
                            type="button"
                            onClick={openCreate}
                            className="inline-flex items-center gap-1.5 rounded-md bg-blue-600 px-3.5 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-blue-700"
                        >
                            <Plus className="h-3.5 w-3.5" />
                            Tambah {tabMeta.label}
                        </button>
                    </div>
                </div>

                {/* Flash / Error Banner */}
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

                {/* Panel Utama */}
                <div className="flex flex-1 flex-col min-h-0 overflow-hidden rounded-lg border border-slate-200 bg-white shadow-sm">
                    {/* 5 Tab Hierarki */}
                    <div className="shrink-0 flex overflow-x-auto border-b border-slate-200 bg-white px-2 pt-1.5">
                        {TABS.map((t) => {
                            const isActive = t.key === activeTab;
                            return (
                                <button
                                    key={t.key}
                                    type="button"
                                    onClick={() => handleTabChange(t.key)}
                                    className={`whitespace-nowrap border-b-2 px-4 py-2 text-xs font-semibold transition-colors ${
                                        isActive
                                            ? 'border-blue-600 text-blue-700'
                                            : 'border-transparent text-slate-600 hover:border-slate-300 hover:text-slate-900'
                                    }`}
                                >
                                    {t.label}
                                </button>
                            );
                        })}
                    </div>

                    {/* Filter Bar */}
                    <div className="shrink-0 flex flex-col gap-2 border-b border-slate-200 bg-slate-50/50 p-2.5 sm:flex-row sm:items-center">
                        <form
                            onSubmit={(e) => {
                                e.preventDefault();
                                applyFilters({ search });
                            }}
                            className="relative flex-1"
                        >
                            <Search className="pointer-events-none absolute left-2.5 top-2 h-3.5 w-3.5 text-slate-400" />
                            <input
                                type="text"
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                placeholder={`Cari data ${tabMeta.label}...`}
                                className="w-full rounded-md border border-slate-300 bg-white py-1.5 pl-8 pr-3 text-xs text-slate-800 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                            />
                        </form>

                        <select
                            value={timId}
                            onChange={(e) => {
                                setTimId(e.target.value);
                                applyFilters({ tim_id: e.target.value });
                            }}
                            className="min-w-[165px] rounded-md border border-slate-300 bg-white py-1.5 pl-3 pr-8 text-xs text-slate-700 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                        >
                            <option value="">Semua Tim</option>
                            {(options.tims || []).map((tim) => (
                                <option key={tim.id} value={tim.id}>
                                    {tim.nama_tim}
                                </option>
                            ))}
                        </select>

                        {activeTab === 'iki' && (
                            <select
                                value={status}
                                onChange={(e) => {
                                    setStatus(e.target.value);
                                    applyFilters({ status: e.target.value });
                                }}
                                className="min-w-[145px] rounded-md border border-slate-300 bg-white py-1.5 pl-3 pr-8 text-xs text-slate-700 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                            >
                                <option value="">Semua Status</option>
                                <option value="draft">Draft</option>
                                <option value="proses">Proses</option>
                                <option value="selesai">Selesai</option>
                            </select>
                        )}

                        <button
                            type="button"
                            onClick={() => {
                                setSearch('');
                                setTimId('');
                                setStatus('');
                                applyFilters({ search: '', tim_id: '', status: '' });
                            }}
                            className="inline-flex shrink-0 items-center justify-center gap-1 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                            title="Reset filter"
                        >
                            <RotateCcw className="h-3.5 w-3.5" />
                            Reset
                        </button>
                    </div>

                    {/* Area Scroll Data Tabel */}
                    <div className="flex-1 min-h-0 overflow-auto max-h-[65vh] lg:max-h-none">
                        <table className="min-w-full divide-y divide-slate-200 text-left text-[13px]">
                            <thead className="sticky top-0 z-10 bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-600 shadow-[0_1px_0_0_#e2e8f0]">
                                <tr>
                                    {tabMeta.transferable && (
                                        <th className="w-10 px-3 py-2.5 text-center">
                                            <input
                                                type="checkbox"
                                                checked={allChecked}
                                                onChange={toggleAll}
                                                className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                                            />
                                        </th>
                                    )}
                                    <th className="w-16 px-3 py-2.5">ID</th>

                                    {activeTab === 'iku' && (
                                        <>
                                            <th className="min-w-[260px] px-3 py-2.5">Uraian IKU</th>
                                            <th className="w-32 px-3 py-2.5">Target</th>
                                            <th className="w-40 px-3 py-2.5">Tim</th>
                                            <th className="w-44 px-3 py-2.5">Ketua</th>
                                            <th className="w-24 px-3 py-2.5 text-center">RK Ketua</th>
                                        </>
                                    )}

                                    {activeTab === 'rk_ketua' && (
                                        <>
                                            <th className="w-16 px-3 py-2.5">Kode</th>
                                            <th className="min-w-[240px] px-3 py-2.5">Uraian RK Ketua</th>
                                            <th className="min-w-[200px] px-3 py-2.5">IKU Induk</th>
                                            <th className="w-40 px-3 py-2.5">Tim / Ketua</th>
                                            <th className="w-20 px-3 py-2.5 text-center">Proyek</th>
                                        </>
                                    )}

                                    {activeTab === 'proyek' && (
                                        <>
                                            <th className="w-16 px-3 py-2.5">Kode</th>
                                            <th className="min-w-[240px] px-3 py-2.5">Uraian Proyek</th>
                                            <th className="min-w-[200px] px-3 py-2.5">RK Ketua Induk</th>
                                            <th className="w-24 px-3 py-2.5 text-center">Jml Angg.</th>
                                            <th className="w-20 px-3 py-2.5 text-center">Turunan</th>
                                        </>
                                    )}

                                    {activeTab === 'rk_anggota' && (
                                        <>
                                            <th className="min-w-[240px] px-3 py-2.5">RK Anggota</th>
                                            <th className="min-w-[200px] px-3 py-2.5">Proyek</th>
                                            <th className="w-36 px-3 py-2.5">Tim</th>
                                            <th className="w-40 px-3 py-2.5">Pegawai</th>
                                            <th className="w-16 px-3 py-2.5 text-center">IKI</th>
                                        </>
                                    )}

                                    {activeTab === 'iki' && (
                                        <>
                                            <th className="min-w-[240px] px-3 py-2.5">Rencana Kinerja</th>
                                            <th className="min-w-[220px] px-3 py-2.5">IKI</th>
                                            <th className="w-44 px-3 py-2.5">Pegawai</th>
                                            <th className="w-24 px-3 py-2.5 text-center">Status</th>
                                        </>
                                    )}

                                    <th className="w-24 px-3 py-2.5 text-right">Aksi</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-200 bg-white">
                                {rows.length === 0 ? (
                                    <tr>
                                        <td
                                            colSpan={8}
                                            className="px-4 py-12 text-center text-xs text-slate-500"
                                        >
                                            Belum ada data untuk ditampilkan.
                                        </td>
                                    </tr>
                                ) : (
                                    rows.map((row) => {
                                        const rowId = row[tabMeta.pk];
                                        const isChecked = selectedIds.includes(rowId);

                                        return (
                                            <tr key={rowId} className={`transition-colors hover:bg-slate-50 ${isChecked ? 'bg-blue-50/40' : ''}`}>
                                                {tabMeta.transferable && (
                                                    <td className="px-3 py-2.5 text-center align-top">
                                                        <input
                                                            type="checkbox"
                                                            checked={isChecked}
                                                            onChange={() => toggleOne(rowId)}
                                                            className="mt-0.5 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                                                        />
                                                    </td>
                                                )}
                                                <td className="px-3 py-2.5 align-top font-mono text-xs text-slate-600">
                                                    {rowId}
                                                </td>

                                                {activeTab === 'iku' && (
                                                    <>
                                                        <td className="px-3 py-2.5 align-top leading-snug text-slate-900">{row.uraian_iku}</td>
                                                        <td className="px-3 py-2.5 align-top whitespace-nowrap text-slate-700">
                                                            {row.target} {row.satuan}
                                                        </td>
                                                        <td className="px-3 py-2.5 align-top text-slate-700">{row.tim?.nama_tim || '-'}</td>
                                                        <td className="px-3 py-2.5 align-top text-slate-700">{row.ketua?.name || '-'}</td>
                                                        <td className="px-3 py-2.5 align-top text-center text-xs font-medium text-slate-600">
                                                            {row.rk_ketuas_count || 0}
                                                        </td>
                                                    </>
                                                )}

                                                {activeTab === 'rk_ketua' && (
                                                    <>
                                                        <td className="px-3 py-2.5 align-top font-mono text-xs text-slate-600">
                                                            {row.kd_rk_ketua}
                                                        </td>
                                                        <td className="px-3 py-2.5 align-top leading-snug text-slate-900">{row.rk_ketua}</td>
                                                        <td className="px-3 py-2.5 align-top text-xs leading-snug text-slate-600">
                                                            <span className="font-mono text-slate-500">#{row.id_iku}</span> {row.iku?.uraian_iku || ''}
                                                        </td>
                                                        <td className="px-3 py-2.5 align-top text-xs text-slate-700">
                                                            <div className="font-medium">{row.tim?.nama_tim || '-'}</div>
                                                            <div className="text-slate-500">{row.ketua?.name || '-'}</div>
                                                        </td>
                                                        <td className="px-3 py-2.5 align-top text-center text-xs font-medium text-slate-600">
                                                            {row.proyeks_count || 0}
                                                        </td>
                                                    </>
                                                )}

                                                {activeTab === 'proyek' && (
                                                    <>
                                                        <td className="px-3 py-2.5 align-top font-mono text-xs text-slate-600">
                                                            {row.kd_proyek}
                                                        </td>
                                                        <td className="px-3 py-2.5 align-top leading-snug text-slate-900">{row.uraian_proyek}</td>
                                                        <td className="px-3 py-2.5 align-top text-xs leading-snug text-slate-600">
                                                            <span className="font-mono text-slate-500">#{row.id_rk_ketua}</span> {row.rk_ketua?.rk_ketua || ''}
                                                        </td>
                                                        <td className="px-3 py-2.5 align-top text-center text-slate-700">
                                                            {row.jumlah_anggota}
                                                        </td>
                                                        <td className="px-3 py-2.5 align-top text-center text-xs font-medium text-slate-600">
                                                            {getChildCount('proyek', row)}
                                                        </td>
                                                    </>
                                                )}

                                                {activeTab === 'rk_anggota' && (
                                                    <>
                                                        <td className="px-3 py-2.5 align-top leading-snug text-slate-900">{row.rk_anggota}</td>
                                                        <td className="px-3 py-2.5 align-top text-xs leading-snug text-slate-600">
                                                            <span className="font-mono text-slate-500">#{row.id_proyek}</span> {row.proyek?.uraian_proyek || ''}
                                                        </td>
                                                        <td className="px-3 py-2.5 align-top text-slate-700">{row.tim?.nama_tim || '-'}</td>
                                                        <td className="px-3 py-2.5 align-top text-slate-700">{row.user?.name || '-'}</td>
                                                        <td className="px-3 py-2.5 align-top text-center text-xs font-medium text-slate-600">
                                                            {row.ikis_count || 0}
                                                        </td>
                                                    </>
                                                )}

                                                {activeTab === 'iki' && (
                                                    <>
                                                        <td className="px-3 py-2.5 align-top leading-snug text-slate-900">{row.rencana_kinerja}</td>
                                                        <td className="px-3 py-2.5 align-top leading-snug text-slate-700">{row.iki}</td>
                                                        <td className="px-3 py-2.5 align-top text-slate-700">{row.user?.name || '-'}</td>
                                                        <td className="px-3 py-2.5 align-top text-center">
                                                            <span
                                                                className={`inline-block rounded border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${
                                                                    STATUS_BADGE[row.status] || STATUS_BADGE.draft
                                                                }`}
                                                            >
                                                                {row.status}
                                                            </span>
                                                        </td>
                                                    </>
                                                )}

                                                <td className="px-3 py-2.5 align-top text-right whitespace-nowrap">
                                                    <div className="inline-flex items-center gap-1">
                                                        <button
                                                            type="button"
                                                            onClick={() => openEdit(row)}
                                                            className="rounded border border-slate-300 bg-white p-1.5 text-slate-600 transition-colors hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700"
                                                            title="Edit isi data"
                                                        >
                                                            <Pencil className="h-3.5 w-3.5" />
                                                        </button>
                                                        <button
                                                            type="button"
                                                            onClick={() => openDelete(row)}
                                                            className="rounded border border-slate-300 bg-white p-1.5 text-slate-600 transition-colors hover:border-red-300 hover:bg-red-50 hover:text-red-700"
                                                            title="Hapus data"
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

                    {/* Footer & Pagination (Fixed di Bawah Panel) */}
                    <div className="shrink-0 flex flex-col items-center justify-between gap-2 border-t border-slate-200 bg-slate-50/60 px-4 py-2.5 text-xs text-slate-600 sm:flex-row">
                        <span>
                            Menampilkan <strong className="text-slate-800">{records?.from || 0}</strong> sampai{' '}
                            <strong className="text-slate-800">{records?.to || 0}</strong> dari{' '}
                            <strong className="text-slate-800">{records?.total || 0}</strong> data
                        </span>
                        <div className="flex flex-wrap items-center gap-1">
                            {(records?.links || []).map((link, idx) => (
                                <button
                                    key={idx}
                                    type="button"
                                    disabled={!link.url}
                                    onClick={() => {
                                        if (link.url) {
                                            router.get(link.url, {}, { preserveState: true, preserveScroll: true });
                                        }
                                    }}
                                    className={`rounded border px-2.5 py-1 text-xs font-medium transition-colors ${
                                        link.active
                                            ? 'border-blue-600 bg-blue-600 text-white'
                                            : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                                    } disabled:opacity-40`}
                                    dangerouslySetInnerHTML={{ __html: link.label }}
                                />
                            ))}
                        </div>
                    </div>
                </div>
            </div>

            {/* MODAL CREATE / EDIT */}
            {formModal.open && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
                    <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-lg border border-slate-300 bg-white shadow-xl">
                        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-200 bg-white px-5 py-3.5">
                            <h2 className="text-sm font-bold text-slate-900">
                                {formModal.mode === 'create' ? `Tambah ${tabMeta.label}` : `Edit ${tabMeta.label}`}
                            </h2>
                            <button type="button" onClick={closeFormModal} className="text-slate-400 hover:text-slate-700">
                                <X className="h-4 w-4" />
                            </button>
                        </div>

                        <form onSubmit={submitForm} className="space-y-3 p-5 text-sm">
                            {formModal.mode === 'edit' && (
                                <div className="rounded border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-600">
                                    ID <strong>#{formModal.row?.[tabMeta.pk]}</strong> dan penanggung jawab dikunci.
                                    Gunakan tombol <strong>Transfer</strong> untuk serah terima pejabat.
                                </div>
                            )}

                            {/* IKU */}
                            {activeTab === 'iku' && (
                                <>
                                    {formModal.mode === 'create' && (
                                        <div>
                                            <label className="mb-1 block text-xs font-semibold text-slate-700">ID IKU (Manual)</label>
                                            <input
                                                type="number"
                                                value={form.data.id_iku}
                                                onChange={(e) => form.setData('id_iku', e.target.value)}
                                                className="w-full rounded border border-slate-300 px-3 py-1.5 text-sm"
                                                required
                                            />
                                            {form.errors.id_iku && <p className="mt-1 text-xs text-red-600">{form.errors.id_iku}</p>}
                                        </div>
                                    )}
                                    <div>
                                        <label className="mb-1 block text-xs font-semibold text-slate-700">Uraian IKU</label>
                                        <textarea
                                            rows={3}
                                            value={form.data.uraian_iku}
                                            onChange={(e) => form.setData('uraian_iku', e.target.value)}
                                            className="w-full rounded border border-slate-300 px-3 py-1.5 text-sm"
                                            required
                                        />
                                        {form.errors.uraian_iku && <p className="mt-1 text-xs text-red-600">{form.errors.uraian_iku}</p>}
                                    </div>
                                    <div className="grid grid-cols-2 gap-3">
                                        <div>
                                            <label className="mb-1 block text-xs font-semibold text-slate-700">Target</label>
                                            <input
                                                type="number"
                                                step="0.01"
                                                value={form.data.target}
                                                onChange={(e) => form.setData('target', e.target.value)}
                                                className="w-full rounded border border-slate-300 px-3 py-1.5 text-sm"
                                                required
                                            />
                                        </div>
                                        <div>
                                            <label className="mb-1 block text-xs font-semibold text-slate-700">Satuan</label>
                                            <input
                                                type="text"
                                                value={form.data.satuan}
                                                onChange={(e) => form.setData('satuan', e.target.value)}
                                                className="w-full rounded border border-slate-300 px-3 py-1.5 text-sm"
                                                required
                                            />
                                        </div>
                                    </div>
                                    <div>
                                        <label className="mb-1 block text-xs font-semibold text-slate-700">Tim</label>
                                        <select
                                            value={form.data.tim_id}
                                            onChange={(e) => form.setData('tim_id', e.target.value)}
                                            className="w-full rounded border border-slate-300 py-1.5 pl-3 pr-8 text-sm"
                                            required
                                        >
                                            <option value="">-- Pilih Tim --</option>
                                            {(options.tims || []).map((t) => (
                                                <option key={t.id} value={t.id}>{t.nama_tim}</option>
                                            ))}
                                        </select>
                                    </div>
                                    {formModal.mode === 'create' && (
                                        <div>
                                            <label className="mb-1 block text-xs font-semibold text-slate-700">Ketua (Opsional)</label>
                                            <select
                                                value={form.data.ketua_id}
                                                onChange={(e) => form.setData('ketua_id', e.target.value)}
                                                className="w-full rounded border border-slate-300 py-1.5 pl-3 pr-8 text-sm"
                                            >
                                                <option value="">-- Pilih Ketua --</option>
                                                {(options.users || []).map((u) => (
                                                    <option key={u.id} value={u.id}>{u.name}</option>
                                                ))}
                                            </select>
                                        </div>
                                    )}
                                </>
                            )}

                            {/* RK KETUA */}
                            {activeTab === 'rk_ketua' && (
                                <>
                                    {formModal.mode === 'create' && (
                                        <>
                                            <div className="grid grid-cols-2 gap-3">
                                                <div>
                                                    <label className="mb-1 block text-xs font-semibold text-slate-700">ID RK Ketua (Manual)</label>
                                                    <input
                                                        type="number"
                                                        value={form.data.id_rk_ketua}
                                                        onChange={(e) => form.setData('id_rk_ketua', e.target.value)}
                                                        className="w-full rounded border border-slate-300 px-3 py-1.5 text-sm"
                                                        required
                                                    />
                                                    {form.errors.id_rk_ketua && <p className="mt-1 text-xs text-red-600">{form.errors.id_rk_ketua}</p>}
                                                </div>
                                                <div>
                                                    <label className="mb-1 block text-xs font-semibold text-slate-700">Kode RK Ketua</label>
                                                    <input
                                                        type="number"
                                                        value={form.data.kd_rk_ketua}
                                                        onChange={(e) => form.setData('kd_rk_ketua', e.target.value)}
                                                        className="w-full rounded border border-slate-300 px-3 py-1.5 text-sm"
                                                        required
                                                    />
                                                </div>
                                            </div>
                                            <div>
                                                <label className="mb-1 block text-xs font-semibold text-slate-700">Tim</label>
                                                <select
                                                    value={form.data.tim_id}
                                                    onChange={(e) => form.setData({ ...form.data, tim_id: e.target.value, id_iku: '' })}
                                                    className="w-full rounded border border-slate-300 py-1.5 pl-3 pr-8 text-sm"
                                                    required
                                                >
                                                    <option value="">-- Pilih Tim --</option>
                                                    {(options.tims || []).map((t) => (
                                                        <option key={t.id} value={t.id}>{t.nama_tim}</option>
                                                    ))}
                                                </select>
                                            </div>
                                            <div>
                                                <label className="mb-1 block text-xs font-semibold text-slate-700">IKU Induk</label>
                                                <select
                                                    value={form.data.id_iku}
                                                    onChange={(e) => form.setData('id_iku', e.target.value)}
                                                    className="w-full rounded border border-slate-300 py-1.5 pl-3 pr-8 text-sm"
                                                    required
                                                >
                                                    <option value="">-- Pilih IKU --</option>
                                                    {filteredIkus.map((i) => (
                                                        <option key={i.id_iku} value={i.id_iku}>
                                                            #{i.id_iku} — {i.uraian_iku}
                                                        </option>
                                                    ))}
                                                </select>
                                            </div>
                                            <div>
                                                <label className="mb-1 block text-xs font-semibold text-slate-700">Ketua (Opsional)</label>
                                                <select
                                                    value={form.data.ketua_id}
                                                    onChange={(e) => form.setData('ketua_id', e.target.value)}
                                                    className="w-full rounded border border-slate-300 py-1.5 pl-3 pr-8 text-sm"
                                                >
                                                    <option value="">-- Pilih Ketua --</option>
                                                    {(options.users || []).map((u) => (
                                                        <option key={u.id} value={u.id}>{u.name}</option>
                                                    ))}
                                                </select>
                                            </div>
                                        </>
                                    )}
                                    {formModal.mode === 'edit' && (
                                        <>
                                            <div>
                                                <label className="mb-1 block text-xs font-semibold text-slate-700">Kode RK Ketua</label>
                                                <input
                                                    type="number"
                                                    value={form.data.kd_rk_ketua}
                                                    onChange={(e) => form.setData('kd_rk_ketua', e.target.value)}
                                                    className="w-full rounded border border-slate-300 px-3 py-1.5 text-sm"
                                                    required
                                                />
                                            </div>
                                            <div>
                                                <label className="mb-1 block text-xs font-semibold text-slate-700">Tim</label>
                                                <select
                                                    value={form.data.tim_id}
                                                    onChange={(e) => form.setData('tim_id', e.target.value)}
                                                    className="w-full rounded border border-slate-300 py-1.5 pl-3 pr-8 text-sm"
                                                    required
                                                >
                                                    <option value="">-- Pilih Tim --</option>
                                                    {(options.tims || []).map((t) => (
                                                        <option key={t.id} value={t.id}>{t.nama_tim}</option>
                                                    ))}
                                                </select>
                                            </div>
                                        </>
                                    )}
                                    <div>
                                        <label className="mb-1 block text-xs font-semibold text-slate-700">Uraian RK Ketua</label>
                                        <textarea
                                            rows={3}
                                            value={form.data.rk_ketua}
                                            onChange={(e) => form.setData('rk_ketua', e.target.value)}
                                            className="w-full rounded border border-slate-300 px-3 py-1.5 text-sm"
                                            required
                                        />
                                    </div>
                                </>
                            )}

                            {/* PROYEK */}
                            {activeTab === 'proyek' && (
                                <>
                                    {formModal.mode === 'create' && (
                                        <>
                                            <div className="grid grid-cols-2 gap-3">
                                                <div>
                                                    <label className="mb-1 block text-xs font-semibold text-slate-700">ID Proyek (Manual)</label>
                                                    <input
                                                        type="number"
                                                        value={form.data.id_proyek}
                                                        onChange={(e) => form.setData('id_proyek', e.target.value)}
                                                        className="w-full rounded border border-slate-300 px-3 py-1.5 text-sm"
                                                        required
                                                    />
                                                    {form.errors.id_proyek && <p className="mt-1 text-xs text-red-600">{form.errors.id_proyek}</p>}
                                                </div>
                                                <div>
                                                    <label className="mb-1 block text-xs font-semibold text-slate-700">Kode Proyek</label>
                                                    <input
                                                        type="number"
                                                        value={form.data.kd_proyek}
                                                        onChange={(e) => form.setData('kd_proyek', e.target.value)}
                                                        className="w-full rounded border border-slate-300 px-3 py-1.5 text-sm"
                                                        required
                                                    />
                                                </div>
                                            </div>
                                            <div>
                                                <label className="mb-1 block text-xs font-semibold text-slate-700">RK Ketua Induk</label>
                                                <select
                                                    value={form.data.id_rk_ketua}
                                                    onChange={(e) => form.setData('id_rk_ketua', e.target.value)}
                                                    className="w-full rounded border border-slate-300 py-1.5 pl-3 pr-8 text-sm"
                                                    required
                                                >
                                                    <option value="">-- Pilih RK Ketua --</option>
                                                    {(options.rk_ketuas || []).map((rk) => (
                                                        <option key={rk.id_rk_ketua} value={rk.id_rk_ketua}>
                                                            #{rk.id_rk_ketua} — {rk.rk_ketua}
                                                        </option>
                                                    ))}
                                                </select>
                                            </div>
                                        </>
                                    )}
                                    {formModal.mode === 'edit' && (
                                        <div>
                                            <label className="mb-1 block text-xs font-semibold text-slate-700">Kode Proyek</label>
                                            <input
                                                type="number"
                                                value={form.data.kd_proyek}
                                                onChange={(e) => form.setData('kd_proyek', e.target.value)}
                                                className="w-full rounded border border-slate-300 px-3 py-1.5 text-sm"
                                                required
                                            />
                                        </div>
                                    )}
                                    <div>
                                        <label className="mb-1 block text-xs font-semibold text-slate-700">Uraian Proyek</label>
                                        <textarea
                                            rows={3}
                                            value={form.data.uraian_proyek}
                                            onChange={(e) => form.setData('uraian_proyek', e.target.value)}
                                            className="w-full rounded border border-slate-300 px-3 py-1.5 text-sm"
                                            required
                                        />
                                    </div>
                                    <div>
                                        <label className="mb-1 block text-xs font-semibold text-slate-700">Jumlah Anggota</label>
                                        <input
                                            type="number"
                                            min="0"
                                            value={form.data.jumlah_anggota}
                                            onChange={(e) => form.setData('jumlah_anggota', e.target.value)}
                                            className="w-full rounded border border-slate-300 px-3 py-1.5 text-sm"
                                            required
                                        />
                                    </div>
                                </>
                            )}

                            {/* RK ANGGOTA */}
                            {activeTab === 'rk_anggota' && (
                                <>
                                    {formModal.mode === 'create' && (
                                        <>
                                            <div>
                                                <label className="mb-1 block text-xs font-semibold text-slate-700">Proyek</label>
                                                <select
                                                    value={form.data.id_proyek}
                                                    onChange={(e) => form.setData('id_proyek', e.target.value)}
                                                    className="w-full rounded border border-slate-300 py-1.5 pl-3 pr-8 text-sm"
                                                    required
                                                >
                                                    <option value="">-- Pilih Proyek --</option>
                                                    {(options.proyeks || []).map((p) => (
                                                        <option key={p.id_proyek} value={p.id_proyek}>
                                                            #{p.id_proyek} — {p.uraian_proyek}
                                                        </option>
                                                    ))}
                                                </select>
                                            </div>
                                            <div>
                                                <label className="mb-1 block text-xs font-semibold text-slate-700">Pegawai (Opsional)</label>
                                                <select
                                                    value={form.data.user_id}
                                                    onChange={(e) => form.setData('user_id', e.target.value)}
                                                    className="w-full rounded border border-slate-300 py-1.5 pl-3 pr-8 text-sm"
                                                >
                                                    <option value="">-- Pilih Pegawai --</option>
                                                    {(options.users || []).map((u) => (
                                                        <option key={u.id} value={u.id}>{u.name}</option>
                                                    ))}
                                                </select>
                                            </div>
                                        </>
                                    )}
                                    <div>
                                        <label className="mb-1 block text-xs font-semibold text-slate-700">Tim</label>
                                        <select
                                            value={form.data.tim_id}
                                            onChange={(e) => form.setData('tim_id', e.target.value)}
                                            className="w-full rounded border border-slate-300 py-1.5 pl-3 pr-8 text-sm"
                                            required
                                        >
                                            <option value="">-- Pilih Tim --</option>
                                            {(options.tims || []).map((t) => (
                                                <option key={t.id} value={t.id}>{t.nama_tim}</option>
                                            ))}
                                        </select>
                                    </div>
                                    <div>
                                        <label className="mb-1 block text-xs font-semibold text-slate-700">Uraian RK Anggota</label>
                                        <textarea
                                            rows={3}
                                            value={form.data.rk_anggota}
                                            onChange={(e) => form.setData('rk_anggota', e.target.value)}
                                            className="w-full rounded border border-slate-300 px-3 py-1.5 text-sm"
                                            required
                                        />
                                    </div>
                                </>
                            )}

                            {/* IKI */}
                            {activeTab === 'iki' && (
                                <>
                                    {formModal.mode === 'create' && (
                                        <>
                                            <div>
                                                <label className="mb-1 block text-xs font-semibold text-slate-700">Pegawai</label>
                                                <select
                                                    value={form.data.user_id}
                                                    onChange={(e) => form.setData('user_id', e.target.value)}
                                                    className="w-full rounded border border-slate-300 py-1.5 pl-3 pr-8 text-sm"
                                                >
                                                    <option value="">-- Pilih Pegawai --</option>
                                                    {(options.users || []).map((u) => (
                                                        <option key={u.id} value={u.id}>{u.name}</option>
                                                    ))}
                                                </select>
                                            </div>
                                            <div>
                                                <label className="mb-1 block text-xs font-semibold text-slate-700">Proyek (Opsional)</label>
                                                <select
                                                    value={form.data.id_proyek}
                                                    onChange={(e) => form.setData({ ...form.data, id_proyek: e.target.value, id_rk_anggota: '' })}
                                                    className="w-full rounded border border-slate-300 py-1.5 pl-3 pr-8 text-sm"
                                                >
                                                    <option value="">-- Pilih Proyek --</option>
                                                    {(options.proyeks || []).map((p) => (
                                                        <option key={p.id_proyek} value={p.id_proyek}>
                                                            #{p.id_proyek} — {p.uraian_proyek}
                                                        </option>
                                                    ))}
                                                </select>
                                            </div>
                                            <div>
                                                <label className="mb-1 block text-xs font-semibold text-slate-700">RK Anggota (Opsional)</label>
                                                <select
                                                    value={form.data.id_rk_anggota}
                                                    onChange={(e) => form.setData('id_rk_anggota', e.target.value)}
                                                    className="w-full rounded border border-slate-300 py-1.5 pl-3 pr-8 text-sm"
                                                >
                                                    <option value="">-- Pilih RK Anggota --</option>
                                                    {filteredRkAnggotas.map((rk) => (
                                                        <option key={rk.id} value={rk.id}>
                                                            #{rk.id} — {rk.rk_anggota}
                                                        </option>
                                                    ))}
                                                </select>
                                            </div>
                                        </>
                                    )}
                                    <div>
                                        <label className="mb-1 block text-xs font-semibold text-slate-700">Rencana Kinerja</label>
                                        <textarea
                                            rows={2}
                                            value={form.data.rencana_kinerja}
                                            onChange={(e) => form.setData('rencana_kinerja', e.target.value)}
                                            className="w-full rounded border border-slate-300 px-3 py-1.5 text-sm"
                                            required
                                        />
                                    </div>
                                    <div>
                                        <label className="mb-1 block text-xs font-semibold text-slate-700">IKI</label>
                                        <textarea
                                            rows={2}
                                            value={form.data.iki}
                                            onChange={(e) => form.setData('iki', e.target.value)}
                                            className="w-full rounded border border-slate-300 px-3 py-1.5 text-sm"
                                            required
                                        />
                                    </div>
                                    <div>
                                        <label className="mb-1 block text-xs font-semibold text-slate-700">Status</label>
                                        <select
                                            value={form.data.status}
                                            onChange={(e) => form.setData('status', e.target.value)}
                                            className="w-full rounded border border-slate-300 py-1.5 pl-3 pr-8 text-sm"
                                            required
                                        >
                                            <option value="draft">Draft</option>
                                            <option value="proses">Proses</option>
                                            <option value="selesai">Selesai</option>
                                        </select>
                                    </div>
                                </>
                            )}

                            <div className="flex justify-end gap-2 border-t border-slate-200 pt-3">
                                <button
                                    type="button"
                                    onClick={closeFormModal}
                                    className="rounded border border-slate-300 px-3.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                                >
                                    Batal
                                </button>
                                <button
                                    type="submit"
                                    disabled={form.processing}
                                    className="rounded bg-blue-600 px-4 py-1.5 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
                                >
                                    {form.processing ? 'Menyimpan...' : 'Simpan'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* MODAL TRANSFER (2 TAHAP) */}
            {transferModal.open && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
                    <div className="w-full max-w-md rounded-lg border border-slate-300 bg-white p-5 shadow-xl">
                        <div className="flex items-center justify-between">
                            <h3 className="text-sm font-bold text-slate-900">
                                Transfer Penanggung Jawab ({tabMeta.label})
                            </h3>
                            <button
                                type="button"
                                onClick={() => setTransferModal({ open: false, step: 1 })}
                                className="text-slate-400 hover:text-slate-700"
                            >
                                <X className="h-4 w-4" />
                            </button>
                        </div>

                        {transferModal.step === 1 ? (
                            <div className="mt-3 space-y-3 text-sm">
                                <p className="text-xs text-slate-600">
                                    <strong>{selectedIds.length}</strong> data terpilih akan dialihkan ke penanggung jawab baru tanpa mengubah ID.
                                </p>

                                <div>
                                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                                        Pejabat / Pegawai Baru
                                    </label>
                                    <select
                                        value={transferForm.data.to_user_id}
                                        onChange={(e) => transferForm.setData('to_user_id', e.target.value)}
                                        className="w-full rounded border border-slate-300 py-1.5 pl-3 pr-8 text-sm"
                                        required
                                    >
                                        <option value="">-- Pilih Tujuan --</option>
                                        {(options.users || []).map((u) => (
                                            <option key={u.id} value={u.id}>{u.name}</option>
                                        ))}
                                    </select>
                                </div>

                                {activeTab !== 'iki' && (
                                    <div>
                                        <label className="mb-1 block text-xs font-semibold text-slate-700">
                                            Tim Baru (Opsional)
                                        </label>
                                        <select
                                            value={transferForm.data.to_tim_id}
                                            onChange={(e) => transferForm.setData('to_tim_id', e.target.value)}
                                            className="w-full rounded border border-slate-300 py-1.5 pl-3 pr-8 text-sm"
                                        >
                                            <option value="">-- Tetap di tim saat ini --</option>
                                            {(options.tims || []).map((t) => (
                                                <option key={t.id} value={t.id}>{t.nama_tim}</option>
                                            ))}
                                        </select>
                                    </div>
                                )}

                                <div className="flex justify-end gap-2 pt-2">
                                    <button
                                        type="button"
                                        onClick={() => setTransferModal({ open: false, step: 1 })}
                                        className="rounded border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                                    >
                                        Batal
                                    </button>
                                    <button
                                        type="button"
                                        disabled={!transferForm.data.to_user_id}
                                        onClick={() => setTransferModal({ open: true, step: 2 })}
                                        className="rounded bg-blue-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-40"
                                    >
                                        Lanjutkan
                                    </button>
                                </div>
                            </div>
                        ) : (
                            <div className="mt-3 space-y-3 text-sm">
                                <div className="rounded border border-amber-300 bg-amber-50 p-3 text-xs text-amber-900">
                                    Konfirmasi akhir: <strong>{selectedIds.length}</strong> data <strong>{tabMeta.label}</strong> akan
                                    dipindahkan ke <strong>{selectedUserName(transferForm.data.to_user_id)}</strong>
                                    {transferForm.data.to_tim_id ? (
                                        <> (Tim: <strong>{selectedTimName(transferForm.data.to_tim_id)}</strong>)</>
                                    ) : null}
                                    .
                                </div>

                                <div className="flex justify-end gap-2 pt-2">
                                    <button
                                        type="button"
                                        onClick={() => setTransferModal({ open: true, step: 1 })}
                                        disabled={transferForm.processing}
                                        className="rounded border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                                    >
                                        Kembali
                                    </button>
                                    <button
                                        type="button"
                                        onClick={executeTransfer}
                                        disabled={transferForm.processing}
                                        className="rounded bg-blue-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
                                    >
                                        {transferForm.processing ? 'Memproses...' : 'Ya, Transfer Sekarang'}
                                    </button>
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            )}

            {/* MODAL HAPUS (DOUBLE CONFIRMATION) */}
            {deleteModal.open && deleteModal.row && (() => {
                const childCount = getChildCount(activeTab, deleteModal.row);
                const isLocked = childCount > 0;
                const canConfirm = deleteModal.confirmText.trim().toUpperCase() === 'HAPUS';

                return (
                    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
                        <div className="w-full max-w-md rounded-lg border border-slate-300 bg-white p-5 shadow-xl">
                            <div className="flex items-center gap-2 text-slate-900">
                                <AlertTriangle className="h-4 w-4 text-red-600" />
                                <h3 className="text-sm font-bold">Hapus {tabMeta.label}</h3>
                            </div>

                            {deleteModal.step === 1 ? (
                                <div className="mt-3 space-y-3 text-xs text-slate-700">
                                    <p>
                                        Data yang dipilih:{' '}
                                        <span className="font-semibold text-slate-900">
                                            {getItemLabel(activeTab, deleteModal.row)}
                                        </span>
                                    </p>

                                    {isLocked ? (
                                        <div className="rounded border border-amber-300 bg-amber-50 p-3 text-amber-900">
                                            Data ini masih terhubung dengan <strong>{childCount} {getChildLabel(activeTab)}</strong>.
                                            Hapus atau pindahkan data terkait terlebih dahulu.
                                        </div>
                                    ) : (
                                        <div className="rounded border border-red-200 bg-red-50 p-3 text-red-800">
                                            Penghapusan bersifat permanen dan tidak bisa dibatalkan. Lanjutkan ke konfirmasi akhir?
                                        </div>
                                    )}

                                    <div className="flex justify-end gap-2 pt-2">
                                        <button
                                            type="button"
                                            onClick={() => setDeleteModal({ open: false, row: null, step: 1, confirmText: '', processing: false })}
                                            className="rounded border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                                        >
                                            Batal
                                        </button>
                                        {!isLocked && (
                                            <button
                                                type="button"
                                                onClick={() => setDeleteModal((prev) => ({ ...prev, step: 2 }))}
                                                className="rounded bg-red-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-red-700"
                                            >
                                                Lanjutkan
                                            </button>
                                        )}
                                    </div>
                                </div>
                            ) : (
                                <div className="mt-3 space-y-3 text-xs text-slate-700">
                                    <p>
                                        Ketik <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono font-bold text-slate-900">HAPUS</span>{' '}
                                        untuk mengonfirmasi penghapusan permanen.
                                    </p>
                                    <input
                                        type="text"
                                        value={deleteModal.confirmText}
                                        onChange={(e) => setDeleteModal((prev) => ({ ...prev, confirmText: e.target.value }))}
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
                                            disabled={!canConfirm || deleteModal.processing}
                                            className="rounded bg-red-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-40"
                                        >
                                            {deleteModal.processing ? 'Menghapus...' : 'Hapus Permanen'}
                                        </button>
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>
                );
            })()}
        </AuthenticatedLayout>
    );
}

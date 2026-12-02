import { useEffect, useMemo, useRef, useState } from 'react';
import { Head, router, useForm } from '@inertiajs/react';
import AuthenticatedLayout from '@/Components/Layout/AuthenticatedLayout';
import KalenderTranslok from '@/Components/KalenderTranslok';
import { Plus, Search, Pencil, Trash2, X, CalendarOff, AlertTriangle, RotateCcw, Columns3, SlidersHorizontal } from 'lucide-react';

const bulanOptions = [
    'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
    'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember',
];

const ALL_COLUMNS = [
    { key: 'pegawai', label: 'Pegawai', defaultVisible: true },
    { key: 'kegiatan', label: 'Kegiatan Translok', defaultVisible: true },
    { key: 'periode', label: 'Masa Berlaku', defaultVisible: true },
    { key: 'volume', label: 'Volume', defaultVisible: true },
    { key: 'anggaran', label: 'Estimasi Anggaran', defaultVisible: true },
    { key: 'realisasi', label: 'Realisasi', defaultVisible: true },
];

const number = value => new Intl.NumberFormat('id-ID').format(Number(value) || 0);
const money = value => `Rp ${number(value)}`;
const dateLabel = value => value ? new Date(`${value}T00:00:00`).toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' }) : '-';

export default function Index({
    alokasi = [],
    masters = [],
    pegawai = [],
    tanggalOff = [],
    liburNasional = [],
    batasKuotaBulanan = null,
    tahun,
    bulan,
    canManage = false,
    canManageTglOff = false,
    canManageKuota = false,
}) {
    const [search, setSearch] = useState('');
    const [filterTim, setFilterTim] = useState('');
    const [jumpNo, setJumpNo] = useState('');
    const [highlightedId, setHighlightedId] = useState(null);
    const [colOpen, setColOpen] = useState(false);
    const toolbarRef = useRef(null);
    const rowRefs = useRef({});

    const [visibleCols, setVisibleCols] = useState(() =>
        Object.fromEntries(ALL_COLUMNS.map(c => [c.key, c.defaultVisible]))
    );

    const [open, setOpen] = useState(false);
    const [openTglOff, setOpenTglOff] = useState(false);
    const [openKuota, setOpenKuota] = useState(false);
    const [editing, setEditing] = useState(null);
    const [deleting, setDeleting] = useState(null);
    const [deleteProcessing, setDeleteProcessing] = useState(false);
    const [deleteError, setDeleteError] = useState('');

    const { data, setData, post, put, processing, errors, clearErrors } = useForm({
        bulan: String(bulan).padStart(2, '0'),
        translok_master_id: '',
        pegawai_id: '',
        tanggal_mulai: '',
        tanggal_selesai: '',
        volume: 1,
        catatan: '',
    });

    const tglOffForm = useForm({
        tanggal: '',
        keterangan: '',
    });

    const kuotaForm = useForm({
        batas_translok_bulanan: batasKuotaBulanan ?? '',
    });

    useEffect(() => {
        kuotaForm.setData('batas_translok_bulanan', batasKuotaBulanan ?? '');
    }, [batasKuotaBulanan]);

    useEffect(() => {
        const handleClickOutside = e => {
            if (toolbarRef.current && !toolbarRef.current.contains(e.target)) {
                setColOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    const teams = useMemo(
        () => [...new Set(masters.map(item => item.tim).filter(Boolean))].sort(),
        [masters]
    );

    const filtered = useMemo(() => {
        const keyword = search.trim().toLowerCase();

        return alokasi.filter(item => {
            const matchTim = !filterTim || item.tim === filterTim;
            const matchSearch = !keyword || [
                item.nama, item.nip, item.uraian,
                item.kd_translok, item.tim, item.penginput,
            ].some(value => String(value ?? '').toLowerCase().includes(keyword));

            return matchTim && matchSearch;
        });
    }, [alokasi, search, filterTim]);

    const jumpToNumber = rawNo => {
        const targetNo = Number(rawNo);
        if (!targetNo || targetNo < 1 || targetNo > filtered.length) return;
        const targetItem = filtered[targetNo - 1];
        if (!targetItem) return;

        setHighlightedId(targetItem.id);
        const el = rowRefs.current[targetItem.id];
        if (el) {
            el.scrollIntoView({ behavior: 'smooth', block: 'center' });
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
        if (!jumpNo || filtered.length === 0) return;
        const targetNo = Math.min(Math.max(1, Number(jumpNo)), filtered.length);
        setJumpNo(String(targetNo));
        jumpToNumber(targetNo);
    };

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

    const selectedMaster = masters.find(item => item.id === Number(data.translok_master_id));
    const selectedPegawai = pegawai.find(item => item.id === Number(data.pegawai_id));
    const current = editing ? alokasi.find(item => item.id === editing) : null;

    const bentrokKegiatan = useMemo(() => {
        if (!selectedPegawai || !data.tanggal_mulai || !data.tanggal_selesai) return null;
        const jadwalList = Array.isArray(selectedPegawai.jadwal_kegiatan) ? selectedPegawai.jadwal_kegiatan : [];

        return jadwalList.find(jadwal => {
            if (!jadwal.tanggal_mulai || !jadwal.tanggal_selesai) return false;
            return jadwal.tanggal_mulai <= data.tanggal_selesai && jadwal.tanggal_selesai >= data.tanggal_mulai;
        }) || null;
    }, [selectedPegawai, data.tanggal_mulai, data.tanggal_selesai]);

    const kuotaAktif = batasKuotaBulanan !== null && Number(batasKuotaBulanan) > 0;

    const pegawaiVolume = alokasi
        .filter(item => item.pegawai_id === Number(data.pegawai_id) && item.id !== editing)
        .reduce((sum, item) => sum + Number(item.volume), 0);

    const maxPegawai = kuotaAktif ? Math.max(0, Number(batasKuotaBulanan) - pegawaiVolume) : Infinity;
    const maxMaster = selectedMaster
        ? Number(selectedMaster.sisa_volume) + Number(current?.volume || 0)
        : 0;

    const openAdd = () => {
        setEditing(null);
        clearErrors();
        setData({
            bulan: String(bulan).padStart(2, '0'),
            translok_master_id: '',
            pegawai_id: '',
            tanggal_mulai: '',
            tanggal_selesai: '',
            volume: 1,
            catatan: '',
        });
        setOpen(true);
    };

    const openEdit = item => {
        setEditing(item.id);
        clearErrors();
        const itemBulan = item.tanggal_mulai ? item.tanggal_mulai.substring(5, 7) : String(bulan).padStart(2, '0');
        setData({
            bulan: itemBulan,
            translok_master_id: item.translok_master_id,
            pegawai_id: item.pegawai_id,
            tanggal_mulai: item.tanggal_mulai,
            tanggal_selesai: item.tanggal_selesai,
            volume: item.volume,
            catatan: item.catatan || '',
        });
        setOpen(true);
    };

    const close = () => {
        if (processing) return;
        setOpen(false);
        setEditing(null);
        clearErrors();
    };

    const submit = event => {
        event.preventDefault();
        if (bentrokKegiatan) return;

        const options = {
            preserveScroll: true,
            onSuccess: () => {
                setOpen(false);
                setEditing(null);
            },
        };

        if (editing) {
            put(route('translok.alokasi.update', editing), options);
        } else {
            post(route('translok.alokasi.store'), options);
        }
    };

    const remove = () => {
        if (!deleting || deleteProcessing) return;

        setDeleteProcessing(true);
        setDeleteError('');

        router.delete(route('translok.alokasi.destroy', deleting.id), {
            preserveScroll: true,
            onSuccess: () => setDeleting(null),
            onError: error => setDeleteError(Object.values(error).join(' ') || 'Gagal menghapus alokasi.'),
            onFinish: () => setDeleteProcessing(false),
        });
    };

    const changeMonth = value => {
        router.get(route('translok.alokasi.index'), { bulan: value }, {
            preserveState: true,
            preserveScroll: true,
            replace: true,
        });
    };

    const fieldClass = 'w-full min-w-0 rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-800 outline-none transition focus:border-blue-600 focus:ring-1 focus:ring-blue-600 disabled:bg-slate-50 disabled:text-slate-500';
    const labelClass = 'mb-1 block text-xs font-semibold text-slate-700';

    const bulanStr = String(bulan).padStart(2, '0');
    const akhirHariBulan = new Date(Number(tahun), Number(bulan), 0).getDate();
    const minBulanIni = `${tahun}-${bulanStr}-01`;
    const maxBulanIni = `${tahun}-${bulanStr}-${String(akhirHariBulan).padStart(2, '0')}`;

    return (
        <AuthenticatedLayout>
            <Head title={`Alokasi Translok ${tahun}`} />

            <div className="w-full max-w-full space-y-4 pb-6">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div className="min-w-0">
                        <h1 className="text-base font-semibold tracking-tight text-slate-900">Alokasi Translok</h1>
                        <p className="mt-0.5 text-xs text-slate-500">Pengelolaan alokasi volume perjalanan dinas pegawai tahun {tahun}</p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                        {canManageKuota && (
                            <button
                                type="button"
                                onClick={() => {
                                    kuotaForm.clearErrors();
                                    setOpenKuota(true);
                                }}
                                className="inline-flex h-8 items-center justify-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
                            >
                                <SlidersHorizontal size={14} className="text-blue-600" />
                                <span>Kuota Pegawai</span>
                                <span className={`rounded px-1.5 py-0.5 text-[11px] font-bold ${kuotaAktif ? 'bg-blue-100 text-blue-700' : 'bg-slate-100 text-slate-600'}`}>
                                    {kuotaAktif ? `Maks ${batasKuotaBulanan}` : 'Bebas'}
                                </span>
                            </button>
                        )}

                        <button
                            type="button"
                            onClick={() => {
                                tglOffForm.clearErrors();
                                setOpenTglOff(true);
                            }}
                            className="inline-flex h-8 items-center justify-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
                        >
                            <CalendarOff size={14} className="text-rose-600" />
                            <span>Tanggal OFF</span>
                            {tanggalOff.length > 0 && (
                                <span className="rounded bg-rose-100 px-1.5 py-0.5 text-[11px] font-bold text-rose-700">
                                    {tanggalOff.length}
                                </span>
                            )}
                        </button>

                        {canManage && (
                            <button
                                type="button"
                                onClick={openAdd}
                                className="inline-flex h-8 items-center justify-center gap-1.5 rounded-md bg-blue-600 px-3.5 text-xs font-semibold text-white transition hover:bg-blue-700"
                            >
                                <Plus size={14} />
                                <span>Tambah Alokasi</span>
                            </button>
                        )}
                    </div>
                </div>

                <div className="relative w-full rounded-lg border border-slate-200 bg-white shadow-sm">
                    <div ref={toolbarRef} className="flex flex-col gap-2.5 border-b border-slate-200 p-3 lg:flex-row lg:items-center lg:justify-between">
                        <div className="grid min-w-0 flex-1 grid-cols-1 gap-2 sm:grid-cols-2 md:grid-cols-4">
                            <div className="relative sm:col-span-2">
                                <Search size={14} className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
                                <input
                                    value={search}
                                    onChange={event => setSearch(event.target.value)}
                                    placeholder="Cari nama pegawai, NIP, atau kegiatan..."
                                    className={`${fieldClass} pl-8`}
                                />
                            </div>

                            <select value={filterTim} onChange={event => setFilterTim(event.target.value)} className={fieldClass}>
                                <option value="">Semua Tim</option>
                                {teams.map(value => <option key={value} value={value}>Tim {value}</option>)}
                            </select>

                            <select value={bulan} onChange={event => changeMonth(event.target.value)} className={fieldClass}>
                                {bulanOptions.map((name, index) => {
                                    const value = String(index + 1).padStart(2, '0');
                                    return <option key={value} value={value}>{name} {tahun}</option>;
                                })}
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
                                    <Columns3 size={13} />
                                    <span>Kolom</span>
                                </button>

                                {colOpen && (
                                    <div className="absolute right-0 z-50 mt-1.5 w-52 max-w-[calc(100vw-2rem)] rounded-md border border-slate-200 bg-white p-2.5 shadow-xl">
                                        <div className="mb-1.5 flex items-center justify-between border-b border-slate-100 pb-1.5">
                                            <span className="text-[11px] font-semibold text-slate-700">Tampilkan Kolom</span>
                                            <button type="button" onClick={() => setColOpen(false)} className="rounded p-0.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600">
                                                <X size={13} />
                                            </button>
                                        </div>

                                        <label className="mb-1 flex cursor-pointer items-center gap-2 rounded bg-slate-50 px-2 py-1 text-xs font-semibold text-slate-800 hover:bg-slate-100">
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
                                                <label key={col.key} className="flex cursor-pointer items-center gap-2 rounded px-2 py-1 text-xs text-slate-700 hover:bg-slate-50">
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
                                onClick={() => { setSearch(''); setFilterTim(''); setJumpNo(''); }}
                                className="inline-flex h-8 items-center justify-center gap-1.5 rounded-md border border-slate-300 bg-white px-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                            >
                                <RotateCcw size={13} />
                                <span>Reset</span>
                            </button>
                        </div>
                    </div>

                    <div className="w-full overflow-x-auto">
                        <table className="w-full table-auto border-collapse text-left text-xs">
                            <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-600">
                                <tr>
                                    <th className="w-12 px-3 py-2.5 text-center whitespace-nowrap">No</th>
                                    {activeColumns.map(col => (
                                        <th
                                            key={col.key}
                                            className={`px-3 py-2.5 ${
                                                col.key === 'volume' || col.key === 'anggaran'
                                                    ? 'text-right whitespace-nowrap'
                                                    : col.key === 'realisasi'
                                                        ? 'text-center whitespace-nowrap'
                                                        : col.key === 'periode'
                                                            ? 'whitespace-nowrap'
                                                            : ''
                                            }`}
                                        >
                                            {col.label}
                                        </th>
                                    ))}
                                    {canManage && <th className="w-20 px-3 py-2.5 text-center whitespace-nowrap">Aksi</th>}
                                </tr>
                            </thead>

                            <tbody className="divide-y divide-slate-100">
                                {filtered.length === 0 ? (
                                    <tr>
                                        <td colSpan={Math.max(1, activeColumns.length) + 1 + (canManage ? 1 : 0)} className="px-4 py-12 text-center text-xs text-slate-500">
                                            Belum ada alokasi pada bulan ini.
                                        </td>
                                    </tr>
                                ) : filtered.map((item, idx) => {
                                    const masterTerkait = masters.find(m => m.id === item.translok_master_id);
                                    const rate = masterTerkait ? Number(masterTerkait.rate) : 0;
                                    const estimasi = Number(item.volume) * rate;
                                    const isHighlighted = highlightedId === item.id;

                                    return (
                                        <tr
                                            key={item.id}
                                            ref={el => { rowRefs.current[item.id] = el; }}
                                            className={`transition-colors ${isHighlighted ? 'bg-blue-50/90' : 'hover:bg-slate-50/80'}`}
                                        >
                                            <td className="px-3 py-2.5 text-center font-mono text-[11px] font-semibold text-slate-500 whitespace-nowrap">
                                                {idx + 1}
                                            </td>
                                            {activeColumns.map(col => {
                                                if (col.key === 'pegawai') {
                                                    return (
                                                        <td key={col.key} className="px-3 py-2.5">
                                                            <p className="font-semibold text-slate-900">{item.nama}</p>
                                                            <p className="mt-0.5 font-mono text-[11px] text-slate-500">{item.nip}</p>
                                                        </td>
                                                    );
                                                }
                                                if (col.key === 'kegiatan') {
                                                    return (
                                                        <td key={col.key} className="max-w-md px-3 py-2.5">
                                                            <p className="font-medium leading-snug text-slate-800">{item.uraian || '-'}</p>
                                                            <p className="mt-0.5 text-[11px] text-slate-500">Kode {item.kd_translok || '-'} · Tim {item.tim || '-'}</p>
                                                        </td>
                                                    );
                                                }
                                                if (col.key === 'periode') {
                                                    return (
                                                        <td key={col.key} className="px-3 py-2.5 whitespace-nowrap">
                                                            <p className="font-medium text-slate-700">{dateLabel(item.tanggal_mulai)}</p>
                                                            <p className="mt-0.5 text-[11px] text-slate-500">s.d. {dateLabel(item.tanggal_selesai)}</p>
                                                        </td>
                                                    );
                                                }
                                                if (col.key === 'volume') {
                                                    return (
                                                        <td key={col.key} className="px-3 py-2.5 text-right font-semibold tabular-nums text-slate-900 whitespace-nowrap">
                                                            {number(item.volume)}
                                                        </td>
                                                    );
                                                }
                                                if (col.key === 'anggaran') {
                                                    return (
                                                        <td key={col.key} className="px-3 py-2.5 text-right font-semibold tabular-nums text-blue-700 whitespace-nowrap">
                                                            {money(estimasi)}
                                                        </td>
                                                    );
                                                }
                                                if (col.key === 'realisasi') {
                                                    return (
                                                        <td key={col.key} className="px-3 py-2.5 text-center whitespace-nowrap">
                                                            <span className={`inline-flex rounded px-2 py-0.5 text-[11px] font-semibold ${item.status === 'dibatalkan' ? 'bg-rose-100 text-rose-800' : 'bg-slate-100 text-slate-700'}`}>
                                                                {item.status === 'dibatalkan' ? 'Batal' : `${item.jumlah_detail} / ${item.volume}`}
                                                            </span>
                                                        </td>
                                                    );
                                                }
                                                return null;
                                            })}

                                            {canManage && (
                                                <td className="px-3 py-2.5 whitespace-nowrap">
                                                    <div className="flex items-center justify-center gap-1">
                                                        <button
                                                            type="button"
                                                            onClick={() => openEdit(item)}
                                                            title="Edit Alokasi"
                                                            className="rounded p-1 text-slate-600 hover:bg-slate-100 disabled:opacity-50"
                                                            disabled={item.status === 'dibatalkan'}
                                                        >
                                                            <Pencil size={14} />
                                                        </button>
                                                        <button
                                                            type="button"
                                                            onClick={() => { setDeleteError(''); setDeleting(item); }}
                                                            title="Hapus / Batalkan Alokasi"
                                                            className="rounded p-1 text-rose-600 hover:bg-rose-50 disabled:opacity-50"
                                                            disabled={item.status === 'dibatalkan'}
                                                        >
                                                            <Trash2 size={14} />
                                                        </button>
                                                    </div>
                                                </td>
                                            )}
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 rounded-b-lg border-t border-slate-200 bg-slate-50/50 px-3 py-2 text-xs text-slate-600">
                        <span>
                            Menampilkan {filtered.length} dari {alokasi.length} alokasi
                        </span>

                        <form onSubmit={handleJumpSubmit} className="flex items-center gap-1.5">
                            <label htmlFor="jump-no-alokasi" className="text-[11px] font-medium text-slate-600">
                                Ke No:
                            </label>
                            <input
                                id="jump-no-alokasi"
                                type="text"
                                inputMode="numeric"
                                value={jumpNo}
                                onChange={handleJumpChange}
                                placeholder={filtered.length > 0 ? `1-${filtered.length}` : '0'}
                                disabled={filtered.length === 0}
                                className="h-7 w-16 rounded border border-slate-300 bg-white px-2 text-center font-mono text-xs font-semibold text-slate-800 outline-none focus:border-blue-600 focus:ring-1 focus:ring-blue-600 disabled:bg-slate-100 disabled:text-slate-400"
                            />
                        </form>
                    </div>
                </div>
            </div>

            {open && canManage && (
                <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-sm">
                    <div className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-lg border border-slate-200 bg-white shadow-xl">
                        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3.5">
                            <div>
                                <h2 className="text-sm font-semibold text-slate-900">{editing ? 'Edit Alokasi Translok' : 'Tambah Alokasi Translok'}</h2>
                                <p className="mt-0.5 text-xs text-slate-500">{bulanOptions[Number(data.bulan) - 1]} {tahun}</p>
                            </div>
                            <button type="button" disabled={processing} onClick={close} className="rounded p-1.5 text-slate-400 hover:bg-slate-100">
                                <X size={16} />
                            </button>
                        </div>

                        <form onSubmit={submit} className="space-y-4 overflow-y-auto p-5">
                            <div>
                                <label className={labelClass}>Kegiatan Translok <span className="text-rose-600">*</span></label>
                                <select required disabled={Boolean(editing)} value={data.translok_master_id} onChange={event => setData('translok_master_id', event.target.value)} className={fieldClass}>
                                    <option value="">Pilih kegiatan Translok</option>
                                    {masters.filter(item => item.sisa_volume > 0 || String(item.id) === String(data.translok_master_id)).map(item => (
                                        <option key={item.id} value={item.id}>
                                            [{item.kd_translok}] {item.uraian} — Sisa {number(item.sisa_volume)} {item.satuan}
                                        </option>
                                    ))}
                                </select>
                                {errors.translok_master_id && <p className="mt-1 text-xs text-rose-600">{errors.translok_master_id}</p>}
                            </div>

                            <div>
                                <label className={labelClass}>Pegawai <span className="text-rose-600">*</span></label>
                                <select required disabled={Boolean(editing)} value={data.pegawai_id} onChange={event => setData('pegawai_id', event.target.value)} className={fieldClass}>
                                    <option value="">Pilih pegawai</option>
                                    {pegawai.map(item => {
                                        const jumlahJadwal = Array.isArray(item.jadwal_kegiatan) ? item.jadwal_kegiatan.length : 0;
                                        return (
                                            <option key={item.id} value={item.id}>
                                                {item.name} — {item.nip}{jumlahJadwal > 0 ? ` (${jumlahJadwal} jadwal kegiatan)` : ''}
                                            </option>
                                        );
                                    })}
                                </select>
                                {errors.pegawai_id && <p className="mt-1 text-xs text-rose-600">{errors.pegawai_id}</p>}
                            </div>

                            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                                <div>
                                    <label className={labelClass}>Berlaku Dari <span className="text-rose-600">*</span></label>
                                    <KalenderTranslok
                                        tahun={tahun}
                                        bulan={data.bulan}
                                        value={data.tanggal_mulai}
                                        onChange={val => {
                                            setData('tanggal_mulai', val);
                                            if (data.tanggal_selesai && data.tanggal_selesai < val) {
                                                setData('tanggal_selesai', val);
                                            }
                                        }}
                                        minDate={minBulanIni}
                                        maxDate={maxBulanIni}
                                        liburNasional={liburNasional}
                                        tanggalOff={tanggalOff}
                                        allowSelectHoliday
                                        placeholder="Pilih tanggal awal"
                                    />
                                    {errors.tanggal_mulai && <p className="mt-1 text-xs text-rose-600">{errors.tanggal_mulai}</p>}
                                </div>
                                <div>
                                    <label className={labelClass}>Berlaku Sampai <span className="text-rose-600">*</span></label>
                                    <KalenderTranslok
                                        tahun={tahun}
                                        bulan={data.bulan}
                                        value={data.tanggal_selesai}
                                        onChange={val => setData('tanggal_selesai', val)}
                                        minDate={data.tanggal_mulai || minBulanIni}
                                        maxDate={maxBulanIni}
                                        liburNasional={liburNasional}
                                        tanggalOff={tanggalOff}
                                        allowSelectHoliday
                                        placeholder="Pilih tanggal akhir"
                                    />
                                    {errors.tanggal_selesai && <p className="mt-1 text-xs text-rose-600">{errors.tanggal_selesai}</p>}
                                </div>
                                <div>
                                    <label className={labelClass}>Volume Alokasi <span className="text-rose-600">*</span></label>
                                    <input type="number" required min="1" step="1" value={data.volume} onChange={event => setData('volume', event.target.value)} className={fieldClass} />
                                    {errors.volume && <p className="mt-1 text-xs text-rose-600">{errors.volume}</p>}
                                </div>
                            </div>

                            {bentrokKegiatan && (
                                <div className="flex items-start gap-2 rounded-md border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800">
                                    <AlertTriangle size={15} className="mt-0.5 shrink-0 text-rose-600" />
                                    <span>
                                        Pegawai sudah terjadwal pada kegiatan <strong>{bentrokKegiatan.nama_kegiatan}</strong> ({dateLabel(bentrokKegiatan.tanggal_mulai)} s.d. {dateLabel(bentrokKegiatan.tanggal_selesai)}). Silakan ubah masa berlaku atau pilih pegawai lain.
                                    </span>
                                </div>
                            )}

                            <div>
                                <label className={labelClass}>Catatan Tambahan (Opsional)</label>
                                <input type="text" value={data.catatan} onChange={event => setData('catatan', event.target.value)} placeholder="Tujuan / Lokasi perjalanan" className={fieldClass} />
                                {errors.catatan && <p className="mt-1 text-xs text-rose-600">{errors.catatan}</p>}
                            </div>

                            <div className={`grid grid-cols-1 gap-3 rounded-md border border-slate-200 bg-slate-50 p-3.5 ${kuotaAktif ? 'sm:grid-cols-3' : 'sm:grid-cols-2'}`}>
                                <div>
                                    <p className="text-[11px] text-slate-500">Sisa Volume Master</p>
                                    <p className="mt-0.5 text-xs font-bold text-slate-900">{number(maxMaster)}</p>
                                </div>

                                {kuotaAktif && (
                                    <div>
                                        <p className="text-[11px] text-slate-500">Kuota Pegawai (Bulan Ini)</p>
                                        <p className="mt-0.5 text-xs font-bold text-slate-900">{number(maxPegawai)} tersisa</p>
                                    </div>
                                )}

                                <div>
                                    <p className="text-[11px] text-slate-500">Estimasi Anggaran</p>
                                    <p className="mt-0.5 text-xs font-bold text-slate-900">{money(Number(data.volume) * Number(selectedMaster?.rate || 0))}</p>
                                </div>
                            </div>

                            {(Number(data.volume) > maxMaster || (kuotaAktif && Number(data.volume) > maxPegawai)) && selectedMaster && (
                                <div className="flex items-start gap-2 rounded-md border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">
                                    <AlertTriangle size={15} className="mt-0.5 shrink-0" />
                                    <span>
                                        Volume melebihi sisa Master Translok{kuotaAktif ? ` atau batas kuota pegawai (${batasKuotaBulanan} per bulan)` : ''}.
                                    </span>
                                </div>
                            )}

                            {Object.keys(errors).length > 0 && (
                                <div className="rounded-md border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700">
                                    <ul className="list-disc pl-4">
                                        {Object.values(errors).map((err, idx) => (
                                            <li key={idx}>{err}</li>
                                        ))}
                                    </ul>
                                </div>
                            )}

                            <div className="flex justify-end gap-2 border-t border-slate-200 pt-3.5">
                                <button type="button" disabled={processing} onClick={close} className="rounded-md border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50">
                                    Batal
                                </button>
                                <button type="submit" disabled={processing || !selectedMaster || !data.tanggal_mulai || !data.tanggal_selesai || Boolean(bentrokKegiatan) || Number(data.volume) > maxMaster || (kuotaAktif && Number(data.volume) > maxPegawai)} className="rounded-md bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50">
                                    {processing ? 'Menyimpan...' : 'Simpan Alokasi'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {openKuota && canManageKuota && (
                <div className="fixed inset-0 z-[105] flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-sm">
                    <div className="w-full max-w-md rounded-lg border border-slate-200 bg-white shadow-xl">
                        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3.5">
                            <div>
                                <h2 className="text-sm font-semibold text-slate-900">Pengaturan Kuota Translok Pegawai</h2>
                                <p className="mt-0.5 text-xs text-slate-500">Tahun Anggaran {tahun}</p>
                            </div>
                            <button type="button" onClick={() => setOpenKuota(false)} className="rounded p-1.5 text-slate-400 hover:bg-slate-100">
                                <X size={16} />
                            </button>
                        </div>

                        <form
                            onSubmit={e => {
                                e.preventDefault();
                                kuotaForm.patch(route('translok.pengaturan-kuota.update'), {
                                    preserveScroll: true,
                                    onSuccess: () => setOpenKuota(false),
                                });
                            }}
                            className="space-y-4 p-5"
                        >
                            <div>
                                <label className={labelClass}>Batas Maksimal per Pegawai per Bulan</label>
                                <input
                                    type="number"
                                    min="0"
                                    max="31"
                                    step="1"
                                    value={kuotaForm.data.batas_translok_bulanan}
                                    onChange={e => kuotaForm.setData('batas_translok_bulanan', e.target.value)}
                                    placeholder="Kosongkan atau isi 0 untuk tanpa batas"
                                    className={fieldClass}
                                />
                                <p className="mt-1.5 text-[11px] leading-relaxed text-slate-500">
                                    Kosongkan atau isi <strong>0</strong> jika pembatasan kuota per pegawai tidak diberlakukan (bebas sesuai sisa volume master).
                                </p>
                                {kuotaForm.errors.batas_translok_bulanan && (
                                    <p className="mt-1 text-xs text-rose-600">{kuotaForm.errors.batas_translok_bulanan}</p>
                                )}
                            </div>

                            <div className="flex justify-end gap-2 border-t border-slate-200 pt-3.5">
                                <button type="button" onClick={() => setOpenKuota(false)} className="rounded-md border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50">
                                    Batal
                                </button>
                                <button type="submit" disabled={kuotaForm.processing} className="rounded-md bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-50">
                                    {kuotaForm.processing ? 'Menyimpan...' : 'Simpan Pengaturan'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {openTglOff && (
                <div className="fixed inset-0 z-[105] flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-sm">
                    <div className="flex max-h-[88vh] w-full max-w-xl flex-col overflow-hidden rounded-lg border border-slate-200 bg-white shadow-xl">
                        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3.5">
                            <div>
                                <h2 className="text-sm font-semibold text-slate-900">Tanggal OFF Internal — {bulanOptions[Number(bulan) - 1]} {tahun}</h2>
                                <p className="mt-0.5 text-xs text-slate-500">Hari libur nasional & akhir pekan sudah otomatis merah di kalender. Tambahkan Tanggal OFF hanya untuk hari kerja biasa yang diblokir kebijakan pimpinan.</p>
                            </div>
                            <button type="button" onClick={() => setOpenTglOff(false)} className="rounded p-1.5 text-slate-400 hover:bg-slate-100">
                                <X size={16} />
                            </button>
                        </div>

                        <div className="space-y-4 overflow-y-auto p-5">
                            {canManageTglOff && (
                                <form
                                    onSubmit={e => {
                                        e.preventDefault();
                                        tglOffForm.post(route('translok.tgl-off.store'), {
                                            preserveScroll: true,
                                            onSuccess: () => tglOffForm.reset(),
                                        });
                                    }}
                                    className="grid grid-cols-1 gap-2.5 rounded-md border border-slate-200 bg-slate-50 p-3 sm:grid-cols-12"
                                >
                                    <div className="sm:col-span-4">
                                        <KalenderTranslok
                                            tahun={tahun}
                                            bulan={bulanStr}
                                            value={tglOffForm.data.tanggal}
                                            onChange={val => tglOffForm.setData('tanggal', val)}
                                            minDate={minBulanIni}
                                            maxDate={maxBulanIni}
                                            liburNasional={liburNasional}
                                            tanggalOff={tanggalOff}
                                            allowSelectHoliday={false}
                                            placeholder="Pilih hari kerja..."
                                        />
                                    </div>
                                    <div className="sm:col-span-5">
                                        <input
                                            type="text"
                                            required
                                            placeholder="Keterangan kebijakan (mis. Rapat Pleno)"
                                            value={tglOffForm.data.keterangan}
                                            onChange={e => tglOffForm.setData('keterangan', e.target.value)}
                                            className={fieldClass}
                                        />
                                    </div>
                                    <div className="sm:col-span-3">
                                        <button
                                            type="submit"
                                            disabled={tglOffForm.processing || !tglOffForm.data.tanggal}
                                            className="h-full w-full rounded-md bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
                                        >
                                            + Simpan
                                        </button>
                                    </div>
                                    {tglOffForm.errors.tanggal && (
                                        <p className="text-xs text-rose-600 sm:col-span-12">{tglOffForm.errors.tanggal}</p>
                                    )}
                                </form>
                            )}

                            <div className="overflow-x-auto rounded-md border border-slate-200">
                                <table className="w-full table-auto border-collapse text-left text-xs">
                                    <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase text-slate-600">
                                        <tr>
                                            <th className="px-3.5 py-2.5">No</th>
                                            <th className="px-3.5 py-2.5">Tanggal</th>
                                            <th className="px-3.5 py-2.5">Keterangan</th>
                                            {canManageTglOff && <th className="px-3.5 py-2.5 text-right">Aksi</th>}
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-100">
                                        {tanggalOff.length === 0 ? (
                                            <tr>
                                                <td colSpan={canManageTglOff ? 4 : 3} className="px-3.5 py-8 text-center text-xs text-slate-500">
                                                    Tidak ada Tanggal OFF kebijakan internal pada bulan ini.
                                                </td>
                                            </tr>
                                        ) : tanggalOff.map((row, idx) => (
                                            <tr key={row.tanggal}>
                                                <td className="px-3.5 py-2.5 text-slate-400">{idx + 1}</td>
                                                <td className="px-3.5 py-2.5 font-medium text-slate-800 whitespace-nowrap">{dateLabel(row.tanggal)}</td>
                                                <td className="px-3.5 py-2.5 text-slate-600">{row.keterangan}</td>
                                                {canManageTglOff && (
                                                    <td className="px-3.5 py-2.5 text-right whitespace-nowrap">
                                                        <button
                                                            type="button"
                                                            onClick={() => router.delete(route('translok.tgl-off.destroy', row.tanggal), { preserveScroll: true })}
                                                            className="rounded p-1 text-rose-600 hover:bg-rose-50"
                                                            title="Hapus"
                                                        >
                                                            <Trash2 size={14} />
                                                        </button>
                                                    </td>
                                                )}
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {deleting && (
                <div className="fixed inset-0 z-[110] flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-sm">
                    <div className="w-full max-w-sm rounded-lg border border-slate-200 bg-white p-5 shadow-xl">
                        <div className="mb-2.5 flex items-center gap-2 text-rose-600">
                            <AlertTriangle size={18} />
                            <h2 className="text-sm font-semibold text-slate-900">Batalkan Alokasi?</h2>
                        </div>
                        <p className="text-xs leading-relaxed text-slate-600">
                            Alokasi milik <strong>{deleting.nama}</strong> akan dibatalkan dan volumenya dikembalikan ke Master Translok.
                        </p>
                        {deleting.jumlah_detail > 0 && (
                            <p className="mt-3 rounded-md border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">
                                Alokasi ini sudah memiliki {deleting.jumlah_detail} detail perjalanan, hapus detail tersebut terlebih dahulu sebelum membatalkan alokasi ini.
                            </p>
                        )}
                        {deleteError && <p className="mt-3 rounded-md border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700">{deleteError}</p>}
                        <div className="mt-4 flex justify-end gap-2">
                            <button type="button" disabled={deleteProcessing} onClick={() => setDeleting(null)} className="rounded-md border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50">
                                Kembali
                            </button>
                            <button type="button" disabled={deleteProcessing || deleting.jumlah_detail > 0} onClick={remove} className="rounded-md bg-rose-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-rose-700 disabled:opacity-50">
                                {deleteProcessing ? 'Memproses...' : 'Batalkan Alokasi'}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </AuthenticatedLayout>
    );
}

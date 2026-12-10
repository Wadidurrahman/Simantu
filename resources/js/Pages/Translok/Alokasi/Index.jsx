import { useEffect, useMemo, useRef, useState } from 'react';
import { Head, router, useForm } from '@inertiajs/react';
import AuthenticatedLayout from '@/Components/Layout/AuthenticatedLayout';
import KalenderTranslok from '@/Components/KalenderTranslok';
import {
    Plus,
    Search,
    Pencil,
    Trash2,
    X,
    CalendarOff,
    AlertTriangle,
    RotateCcw,
    Columns3,
    SlidersHorizontal,
} from 'lucide-react';

const BULAN_OPTIONS = [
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

const formatNumber = value => new Intl.NumberFormat('id-ID').format(Number(value) || 0);
const formatMoney = value => `Rp ${formatNumber(value)}`;
const formatDateLabel = value => (
    value
        ? new Date(`${value}T00:00:00`).toLocaleDateString('id-ID', {
            day: '2-digit',
            month: 'short',
            year: 'numeric',
        })
        : '-'
);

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
    const highlightTimerRef = useRef(null);

    const [visibleCols, setVisibleCols] = useState(() =>
        Object.fromEntries(ALL_COLUMNS.map(col => [col.key, col.defaultVisible]))
    );

    const [openAlokasi, setOpenAlokasi] = useState(false);
    const [openTglOff, setOpenTglOff] = useState(false);
    const [openKuota, setOpenKuota] = useState(false);
    const [editingId, setEditingId] = useState(null);
    const [deletingItem, setDeletingItem] = useState(null);
    const [deleteProcessing, setDeleteProcessing] = useState(false);
    const [deleteError, setDeleteError] = useState('');

    const bulanStr = String(bulan).padStart(2, '0');
    const akhirHariBulan = new Date(Number(tahun), Number(bulan), 0).getDate();
    const minBulanIni = `${tahun}-${bulanStr}-01`;
    const maxBulanIni = `${tahun}-${bulanStr}-${String(akhirHariBulan).padStart(2, '0')}`;

    const alokasiForm = useForm({
        bulan: bulanStr,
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
        const handleClickOutside = event => {
            if (toolbarRef.current && !toolbarRef.current.contains(event.target)) {
                setColOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
            window.clearTimeout(highlightTimerRef.current);
        };
    }, []);

    const teams = useMemo(
        () => [...new Set(masters.map(item => item.tim).filter(Boolean))].sort(),
        [masters]
    );

    const masterMap = useMemo(
        () => new Map(masters.map(item => [Number(item.id), item])),
        [masters]
    );

    const filteredAlokasi = useMemo(() => {
        const keyword = search.trim().toLowerCase();
        return alokasi.filter(item => {
            const matchTim = !filterTim || item.tim === filterTim;
            const matchSearch = !keyword || [
                item.nama,
                item.nip,
                item.uraian,
                item.kd_translok,
                item.tim,
                item.penginput,
            ].some(val => String(val ?? '').toLowerCase().includes(keyword));

            return matchTim && matchSearch;
        });
    }, [alokasi, search, filterTim]);

    const jumpToNumber = rawNo => {
        const targetNo = Number(rawNo);
        if (!targetNo || targetNo < 1 || targetNo > filteredAlokasi.length) return;

        const targetItem = filteredAlokasi[targetNo - 1];
        if (!targetItem) return;

        setHighlightedId(targetItem.id);
        rowRefs.current[targetItem.id]?.scrollIntoView({ behavior: 'smooth', block: 'center' });

        window.clearTimeout(highlightTimerRef.current);
        highlightTimerRef.current = window.setTimeout(() => {
            setHighlightedId(prev => (prev === targetItem.id ? null : prev));
        }, 1600);
    };

    const handleJumpChange = event => {
        const val = event.target.value.replace(/\D/g, '');
        setJumpNo(val);
        if (val) jumpToNumber(val);
    };

    const handleJumpSubmit = event => {
        event.preventDefault();
        if (!jumpNo || filteredAlokasi.length === 0) return;
        const targetNo = Math.min(Math.max(1, Number(jumpNo)), filteredAlokasi.length);
        setJumpNo(String(targetNo));
        jumpToNumber(targetNo);
    };

    const activeColumns = useMemo(
        () => ALL_COLUMNS.filter(col => visibleCols[col.key]),
        [visibleCols]
    );

    const isAllColumnsSelected = ALL_COLUMNS.every(col => visibleCols[col.key]);

    const toggleAllColumns = () => {
        const nextVal = !isAllColumnsSelected;
        setVisibleCols(Object.fromEntries(ALL_COLUMNS.map(col => [col.key, nextVal])));
    };

    const toggleColumn = key => {
        setVisibleCols(prev => ({ ...prev, [key]: !prev[key] }));
    };

    const selectedMaster = masterMap.get(Number(alokasiForm.data.translok_master_id));
    const selectedPegawai = pegawai.find(item => Number(item.id) === Number(alokasiForm.data.pegawai_id));
    const editingItem = editingId ? alokasi.find(item => item.id === editingId) : null;

    const bentrokKegiatan = useMemo(() => {
        const { tanggal_mulai, tanggal_selesai } = alokasiForm.data;
        if (!selectedPegawai || !tanggal_mulai || !tanggal_selesai) return null;

        const jadwalList = Array.isArray(selectedPegawai.jadwal_kegiatan) ? selectedPegawai.jadwal_kegiatan : [];
        return jadwalList.find(jadwal => (
            jadwal.tanggal_mulai &&
            jadwal.tanggal_selesai &&
            jadwal.tanggal_mulai <= tanggal_selesai &&
            jadwal.tanggal_selesai >= tanggal_mulai
        )) || null;
    }, [selectedPegawai, alokasiForm.data.tanggal_mulai, alokasiForm.data.tanggal_selesai]);

    const kuotaAktif = batasKuotaBulanan !== null && Number(batasKuotaBulanan) > 0;

    const pegawaiVolume = useMemo(
        () => alokasi
            .filter(item => Number(item.pegawai_id) === Number(alokasiForm.data.pegawai_id) && item.id !== editingId)
            .reduce((sum, item) => sum + Number(item.volume), 0),
        [alokasi, alokasiForm.data.pegawai_id, editingId]
    );

    const maxPegawai = kuotaAktif ? Math.max(0, Number(batasKuotaBulanan) - pegawaiVolume) : Infinity;
    const maxMaster = selectedMaster
        ? Number(selectedMaster.sisa_volume) + Number(editingItem?.volume || 0)
        : 0;

    const openAddModal = () => {
        setEditingId(null);
        alokasiForm.clearErrors();
        alokasiForm.setData({
            bulan: bulanStr,
            translok_master_id: '',
            pegawai_id: '',
            tanggal_mulai: '',
            tanggal_selesai: '',
            volume: 1,
            catatan: '',
        });
        setOpenAlokasi(true);
    };

    const openEditModal = item => {
        setEditingId(item.id);
        alokasiForm.clearErrors();
        const itemBulan = item.tanggal_mulai ? item.tanggal_mulai.substring(5, 7) : bulanStr;
        alokasiForm.setData({
            bulan: itemBulan,
            translok_master_id: item.translok_master_id,
            pegawai_id: item.pegawai_id,
            tanggal_mulai: item.tanggal_mulai,
            tanggal_selesai: item.tanggal_selesai,
            volume: item.volume,
            catatan: item.catatan || '',
        });
        setOpenAlokasi(true);
    };

    const closeAlokasiModal = () => {
        if (alokasiForm.processing) return;
        setOpenAlokasi(false);
        setEditingId(null);
        alokasiForm.clearErrors();
    };

    const submitAlokasi = event => {
        event.preventDefault();
        if (bentrokKegiatan) return;

        const options = {
            preserveScroll: true,
            onSuccess: () => {
                setOpenAlokasi(false);
                setEditingId(null);
            },
        };

        if (editingId) {
            alokasiForm.put(route('translok.alokasi.update', editingId), options);
        } else {
            alokasiForm.post(route('translok.alokasi.store'), options);
        }
    };

    const confirmDeleteAlokasi = () => {
        if (!deletingItem || deleteProcessing) return;

        setDeleteProcessing(true);
        setDeleteError('');

        router.delete(route('translok.alokasi.destroy', deletingItem.id), {
            preserveScroll: true,
            onSuccess: () => setDeletingItem(null),
            onError: error => setDeleteError(Object.values(error).join(' ') || 'Gagal menghapus alokasi.'),
            onFinish: () => setDeleteProcessing(false),
        });
    };

    const handleMonthChange = value => {
        router.get(route('translok.alokasi.index'), { bulan: value }, {
            preserveState: true,
            preserveScroll: true,
            replace: true,
        });
    };

    const fieldClass = 'w-full min-w-0 rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-800 outline-none transition focus:border-blue-600 focus:ring-1 focus:ring-blue-600 disabled:bg-slate-50 disabled:text-slate-500';
    const labelClass = 'mb-1 block text-xs font-semibold text-slate-700';

    const volumeInvalid = Number(alokasiForm.data.volume) > maxMaster || (kuotaAktif && Number(alokasiForm.data.volume) > maxPegawai);
    const submitAlokasiDisabled = (
        alokasiForm.processing ||
        !selectedMaster ||
        !alokasiForm.data.tanggal_mulai ||
        !alokasiForm.data.tanggal_selesai ||
        Boolean(bentrokKegiatan) ||
        volumeInvalid
    );

    return (
        <AuthenticatedLayout>
            <Head title={`Alokasi Translok ${tahun}`} />

            <div className="w-full max-w-full space-y-4 pb-6">
                {/* Header Halaman */}
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div className="min-w-0">
                        <h1 className="text-base font-semibold tracking-tight text-slate-900">Alokasi Translok</h1>
                        <p className="mt-0.5 text-xs text-slate-500">
                            Pengelolaan alokasi volume perjalanan dinas pegawai tahun {tahun}
                        </p>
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
                                onClick={openAddModal}
                                className="inline-flex h-8 items-center justify-center gap-1.5 rounded-md bg-blue-600 px-3.5 text-xs font-semibold text-white transition hover:bg-blue-700"
                            >
                                <Plus size={14} />
                                <span>Tambah Alokasi</span>
                            </button>
                        )}
                    </div>
                </div>

                {/* Kontainer Tabel Utama */}
                <div className="relative w-full rounded-lg border border-slate-200 bg-white shadow-sm">
                    <div
                        ref={toolbarRef}
                        className="flex flex-col gap-2.5 border-b border-slate-200 p-3 lg:flex-row lg:items-center lg:justify-between"
                    >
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
                                {teams.map(value => (
                                    <option key={value} value={value}>Tim {value}</option>
                                ))}
                            </select>

                            <select value={bulan} onChange={event => handleMonthChange(event.target.value)} className={fieldClass}>
                                {BULAN_OPTIONS.map((name, index) => {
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
                                            <button
                                                type="button"
                                                onClick={() => setColOpen(false)}
                                                className="rounded p-0.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
                                            >
                                                <X size={13} />
                                            </button>
                                        </div>

                                        <label className="mb-1 flex cursor-pointer items-center gap-2 rounded bg-slate-50 px-2 py-1 text-xs font-semibold text-slate-800 hover:bg-slate-100">
                                            <input
                                                type="checkbox"
                                                checked={isAllColumnsSelected}
                                                onChange={toggleAllColumns}
                                                className="h-3.5 w-3.5 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                                            />
                                            <span>All (Semua Kolom)</span>
                                        </label>

                                        <div className="space-y-0.5">
                                            {ALL_COLUMNS.map(col => (
                                                <label
                                                    key={col.key}
                                                    className="flex cursor-pointer items-center gap-2 rounded px-2 py-1 text-xs text-slate-700 hover:bg-slate-50"
                                                >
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
                                    setSearch('');
                                    setFilterTim('');
                                    setJumpNo('');
                                }}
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
                                {filteredAlokasi.length === 0 ? (
                                    <tr>
                                        <td
                                            colSpan={Math.max(1, activeColumns.length) + 1 + (canManage ? 1 : 0)}
                                            className="px-4 py-12 text-center text-xs text-slate-500"
                                        >
                                            Belum ada alokasi pada bulan ini.
                                        </td>
                                    </tr>
                                ) : filteredAlokasi.map((item, idx) => {
                                    const masterTerkait = masterMap.get(Number(item.translok_master_id));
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
                                                switch (col.key) {
                                                    case 'pegawai':
                                                        return (
                                                            <td key={col.key} className="px-3 py-2.5">
                                                                <p className="font-semibold text-slate-900">{item.nama}</p>
                                                                <p className="mt-0.5 font-mono text-[11px] text-slate-500">{item.nip}</p>
                                                            </td>
                                                        );
                                                    case 'kegiatan':
                                                        return (
                                                            <td key={col.key} className="max-w-md px-3 py-2.5">
                                                                <p className="font-medium leading-snug text-slate-800">{item.uraian || '-'}</p>
                                                                <p className="mt-0.5 text-[11px] text-slate-500">
                                                                    Kode {item.kd_translok || '-'} · Tim {item.tim || '-'}
                                                                </p>
                                                            </td>
                                                        );
                                                    case 'periode':
                                                        return (
                                                            <td key={col.key} className="px-3 py-2.5 whitespace-nowrap">
                                                                <p className="font-medium text-slate-700">{formatDateLabel(item.tanggal_mulai)}</p>
                                                                <p className="mt-0.5 text-[11px] text-slate-500">s.d. {formatDateLabel(item.tanggal_selesai)}</p>
                                                            </td>
                                                        );
                                                    case 'volume':
                                                        return (
                                                            <td key={col.key} className="px-3 py-2.5 text-right font-semibold tabular-nums text-slate-900 whitespace-nowrap">
                                                                {formatNumber(item.volume)}
                                                            </td>
                                                        );
                                                    case 'anggaran':
                                                        return (
                                                            <td key={col.key} className="px-3 py-2.5 text-right font-semibold tabular-nums text-blue-700 whitespace-nowrap">
                                                                {formatMoney(estimasi)}
                                                            </td>
                                                        );
                                                    case 'realisasi':
                                                        return (
                                                            <td key={col.key} className="px-3 py-2.5 text-center whitespace-nowrap">
                                                                <span className={`inline-flex rounded px-2 py-0.5 text-[11px] font-semibold ${
                                                                    item.status === 'dibatalkan'
                                                                        ? 'bg-rose-100 text-rose-800'
                                                                        : 'bg-slate-100 text-slate-700'
                                                                }`}>
                                                                    {item.status === 'dibatalkan' ? 'Batal' : `${item.jumlah_detail} / ${item.volume}`}
                                                                </span>
                                                            </td>
                                                        );
                                                    default:
                                                        return null;
                                                }
                                            })}

                                            {canManage && (
                                                <td className="px-3 py-2.5 whitespace-nowrap">
                                                    <div className="flex items-center justify-center gap-1">
                                                        <button
                                                            type="button"
                                                            onClick={() => openEditModal(item)}
                                                            title="Edit Alokasi"
                                                            className="rounded p-1 text-slate-600 hover:bg-slate-100 disabled:opacity-50"
                                                            disabled={item.status === 'dibatalkan'}
                                                        >
                                                            <Pencil size={14} />
                                                        </button>
                                                        <button
                                                            type="button"
                                                            onClick={() => {
                                                                setDeleteError('');
                                                                setDeletingItem(item);
                                                            }}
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
                            Menampilkan {filteredAlokasi.length} dari {alokasi.length} alokasi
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
                                placeholder={filteredAlokasi.length > 0 ? `1-${filteredAlokasi.length}` : '0'}
                                disabled={filteredAlokasi.length === 0}
                                className="h-7 w-16 rounded border border-slate-300 bg-white px-2 text-center font-mono text-xs font-semibold text-slate-800 outline-none focus:border-blue-600 focus:ring-1 focus:ring-blue-600 disabled:bg-slate-100 disabled:text-slate-400"
                            />
                        </form>
                    </div>
                </div>
            </div>

            {/* Modal Tambah / Edit Alokasi */}
            {openAlokasi && canManage && (
                <div
                    className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/50 p-3 sm:p-4 backdrop-blur-sm"
                    onClick={closeAlokasiModal}
                >
                    <div
                        className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-2xl"
                        onClick={event => event.stopPropagation()}
                    >
                        <div className="flex shrink-0 items-center justify-between border-b border-slate-200 px-4 py-3.5 sm:px-5">
                            <div>
                                <h2 className="text-sm font-semibold text-slate-900">
                                    {editingId ? 'Edit Alokasi Translok' : 'Tambah Alokasi Translok'}
                                </h2>
                                <p className="mt-0.5 text-xs text-slate-500">
                                    {BULAN_OPTIONS[Number(alokasiForm.data.bulan) - 1]} {tahun}
                                </p>
                            </div>
                            <button
                                type="button"
                                disabled={alokasiForm.processing}
                                onClick={closeAlokasiModal}
                                className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600"
                            >
                                <X size={16} />
                            </button>
                        </div>

                        <form onSubmit={submitAlokasi} className="space-y-4 overflow-y-auto p-4 sm:p-5">
                            <div>
                                <label className={labelClass}>Kegiatan Translok <span className="text-rose-600">*</span></label>
                                <select
                                    required
                                    disabled={Boolean(editingId)}
                                    value={alokasiForm.data.translok_master_id}
                                    onChange={event => alokasiForm.setData('translok_master_id', event.target.value)}
                                    className={fieldClass}
                                >
                                    <option value="">Pilih kegiatan Translok</option>
                                    {masters
                                        .filter(item => item.sisa_volume > 0 || String(item.id) === String(alokasiForm.data.translok_master_id))
                                        .map(item => (
                                            <option key={item.id} value={item.id}>
                                                [{item.kd_translok}] {item.uraian} — Sisa {formatNumber(item.sisa_volume)} {item.satuan}
                                            </option>
                                        ))}
                                </select>
                                {alokasiForm.errors.translok_master_id && (
                                    <p className="mt-1 text-xs text-rose-600">{alokasiForm.errors.translok_master_id}</p>
                                )}
                            </div>

                            <div>
                                <label className={labelClass}>Pegawai <span className="text-rose-600">*</span></label>
                                <select
                                    required
                                    disabled={Boolean(editingId)}
                                    value={alokasiForm.data.pegawai_id}
                                    onChange={event => alokasiForm.setData('pegawai_id', event.target.value)}
                                    className={fieldClass}
                                >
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
                                {alokasiForm.errors.pegawai_id && (
                                    <p className="mt-1 text-xs text-rose-600">{alokasiForm.errors.pegawai_id}</p>
                                )}
                            </div>

                            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                                <div>
                                    <label className={labelClass}>Berlaku Dari <span className="text-rose-600">*</span></label>
                                    <KalenderTranslok
                                        tahun={tahun}
                                        bulan={alokasiForm.data.bulan}
                                        value={alokasiForm.data.tanggal_mulai}
                                        onChange={val => {
                                            alokasiForm.setData(prev => ({
                                                ...prev,
                                                tanggal_mulai: val,
                                                tanggal_selesai: prev.tanggal_selesai && prev.tanggal_selesai < val ? val : prev.tanggal_selesai,
                                            }));
                                        }}
                                        minDate={minBulanIni}
                                        maxDate={maxBulanIni}
                                        liburNasional={liburNasional}
                                        tanggalOff={tanggalOff}
                                        allowSelectHoliday
                                        placeholder="Pilih tanggal awal"
                                    />
                                    {alokasiForm.errors.tanggal_mulai && (
                                        <p className="mt-1 text-xs text-rose-600">{alokasiForm.errors.tanggal_mulai}</p>
                                    )}
                                </div>

                                <div>
                                    <label className={labelClass}>Berlaku Sampai <span className="text-rose-600">*</span></label>
                                    <KalenderTranslok
                                        tahun={tahun}
                                        bulan={alokasiForm.data.bulan}
                                        value={alokasiForm.data.tanggal_selesai}
                                        onChange={val => alokasiForm.setData('tanggal_selesai', val)}
                                        minDate={alokasiForm.data.tanggal_mulai || minBulanIni}
                                        maxDate={maxBulanIni}
                                        liburNasional={liburNasional}
                                        tanggalOff={tanggalOff}
                                        allowSelectHoliday
                                        placeholder="Pilih tanggal akhir"
                                    />
                                    {alokasiForm.errors.tanggal_selesai && (
                                        <p className="mt-1 text-xs text-rose-600">{alokasiForm.errors.tanggal_selesai}</p>
                                    )}
                                </div>

                                <div>
                                    <label className={labelClass}>Volume Alokasi <span className="text-rose-600">*</span></label>
                                    <input
                                        type="number"
                                        required
                                        min="1"
                                        step="1"
                                        value={alokasiForm.data.volume}
                                        onChange={event => alokasiForm.setData('volume', event.target.value)}
                                        className={fieldClass}
                                    />
                                    {alokasiForm.errors.volume && (
                                        <p className="mt-1 text-xs text-rose-600">{alokasiForm.errors.volume}</p>
                                    )}
                                </div>
                            </div>

                            {bentrokKegiatan && (
                                <div className="flex items-start gap-2 rounded-md border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800">
                                    <AlertTriangle size={15} className="mt-0.5 shrink-0 text-rose-600" />
                                    <span>
                                        Pegawai sudah terjadwal pada kegiatan <strong>{bentrokKegiatan.nama_kegiatan}</strong> ({formatDateLabel(bentrokKegiatan.tanggal_mulai)} s.d. {formatDateLabel(bentrokKegiatan.tanggal_selesai)}). Silakan ubah masa berlaku atau pilih pegawai lain.
                                    </span>
                                </div>
                            )}

                            <div>
                                <label className={labelClass}>Catatan Tambahan (Opsional)</label>
                                <input
                                    type="text"
                                    value={alokasiForm.data.catatan}
                                    onChange={event => alokasiForm.setData('catatan', event.target.value)}
                                    placeholder="Tujuan / Lokasi perjalanan"
                                    className={fieldClass}
                                />
                                {alokasiForm.errors.catatan && (
                                    <p className="mt-1 text-xs text-rose-600">{alokasiForm.errors.catatan}</p>
                                )}
                            </div>

                            <div className={`grid grid-cols-1 gap-3 rounded-md border border-slate-200 bg-slate-50 p-3.5 ${kuotaAktif ? 'sm:grid-cols-3' : 'sm:grid-cols-2'}`}>
                                <div>
                                    <p className="text-[11px] text-slate-500">Sisa Volume Master</p>
                                    <p className="mt-0.5 text-xs font-bold text-slate-900">{formatNumber(maxMaster)}</p>
                                </div>

                                {kuotaAktif && (
                                    <div>
                                        <p className="text-[11px] text-slate-500">Kuota Pegawai (Bulan Ini)</p>
                                        <p className="mt-0.5 text-xs font-bold text-slate-900">{formatNumber(maxPegawai)} tersisa</p>
                                    </div>
                                )}

                                <div>
                                    <p className="text-[11px] text-slate-500">Estimasi Anggaran</p>
                                    <p className="mt-0.5 text-xs font-bold text-slate-900">
                                        {formatMoney(Number(alokasiForm.data.volume) * Number(selectedMaster?.rate || 0))}
                                    </p>
                                </div>
                            </div>

                            {volumeInvalid && selectedMaster && (
                                <div className="flex items-start gap-2 rounded-md border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">
                                    <AlertTriangle size={15} className="mt-0.5 shrink-0" />
                                    <span>
                                        Volume melebihi sisa Master Translok{kuotaAktif ? ` atau batas kuota pegawai (${batasKuotaBulanan} per bulan)` : ''}.
                                    </span>
                                </div>
                            )}

                            {Object.keys(alokasiForm.errors).length > 0 && (
                                <div className="rounded-md border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700">
                                    <ul className="list-disc pl-4">
                                        {Object.values(alokasiForm.errors).map((err, idx) => (
                                            <li key={idx}>{err}</li>
                                        ))}
                                    </ul>
                                </div>
                            )}

                            <div className="flex justify-end gap-2 border-t border-slate-200 pt-3.5">
                                <button
                                    type="button"
                                    disabled={alokasiForm.processing}
                                    onClick={closeAlokasiModal}
                                    className="rounded-md border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                                >
                                    Batal
                                </button>
                                <button
                                    type="submit"
                                    disabled={submitAlokasiDisabled}
                                    className="rounded-md bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                                >
                                    {alokasiForm.processing ? 'Menyimpan...' : 'Simpan Alokasi'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Modal Pengaturan Kuota Pegawai */}
            {openKuota && canManageKuota && (
                <div
                    className="fixed inset-0 z-[105] flex items-center justify-center bg-slate-950/50 p-3 sm:p-4 backdrop-blur-sm"
                    onClick={() => !kuotaForm.processing && setOpenKuota(false)}
                >
                    <div
                        className="w-full max-w-md rounded-xl border border-slate-200 bg-white shadow-2xl"
                        onClick={event => event.stopPropagation()}
                    >
                        <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3.5 sm:px-5">
                            <div>
                                <h2 className="text-sm font-semibold text-slate-900">Pengaturan Kuota Translok Pegawai</h2>
                                <p className="mt-0.5 text-xs text-slate-500">Tahun Anggaran {tahun}</p>
                            </div>
                            <button
                                type="button"
                                onClick={() => setOpenKuota(false)}
                                className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600"
                            >
                                <X size={16} />
                            </button>
                        </div>

                        <form
                            onSubmit={event => {
                                event.preventDefault();
                                kuotaForm.patch(route('translok.pengaturan-kuota.update'), {
                                    preserveScroll: true,
                                    onSuccess: () => setOpenKuota(false),
                                });
                            }}
                            className="space-y-4 p-4 sm:p-5"
                        >
                            <div>
                                <label className={labelClass}>Batas Maksimal per Pegawai per Bulan</label>
                                <input
                                    type="number"
                                    min="0"
                                    max="31"
                                    step="1"
                                    value={kuotaForm.data.batas_translok_bulanan}
                                    onChange={event => kuotaForm.setData('batas_translok_bulanan', event.target.value)}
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
                                <button
                                    type="button"
                                    onClick={() => setOpenKuota(false)}
                                    className="rounded-md border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                                >
                                    Batal
                                </button>
                                <button
                                    type="submit"
                                    disabled={kuotaForm.processing}
                                    className="rounded-md bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
                                >
                                    {kuotaForm.processing ? 'Menyimpan...' : 'Simpan Pengaturan'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Modal Tanggal OFF Internal */}
            {openTglOff && (
                <div
                    className="fixed inset-0 z-[105] flex items-center justify-center bg-slate-950/50 p-3 sm:p-4 backdrop-blur-sm"
                    onClick={() => !tglOffForm.processing && setOpenTglOff(false)}
                >
                    <div
                        className="flex max-h-[90vh] w-full max-w-2xl flex-col rounded-xl border border-slate-200 bg-white shadow-2xl"
                        onClick={event => event.stopPropagation()}
                    >
                        <div className="flex shrink-0 items-start justify-between gap-3 border-b border-slate-200 px-4 py-3.5 sm:px-5">
                            <div className="min-w-0">
                                <div className="flex flex-wrap items-center gap-2">
                                    <h2 className="text-sm font-semibold text-slate-900">
                                        Tanggal OFF Internal — {BULAN_OPTIONS[Number(bulan) - 1]} {tahun}
                                    </h2>
                                    <span className="rounded-full bg-rose-50 px-2 py-0.5 text-[11px] font-semibold text-rose-700">
                                        {tanggalOff.length} Hari
                                    </span>
                                </div>
                                <p className="mt-1 text-xs leading-relaxed text-slate-500">
                                    Hari libur nasional & akhir pekan sudah otomatis merah di kalender. Tambahkan Tanggal OFF hanya untuk hari kerja biasa yang diblokir kebijakan pimpinan.
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={() => setOpenTglOff(false)}
                                className="shrink-0 rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600"
                            >
                                <X size={16} />
                            </button>
                        </div>

                        {canManageTglOff && (
                            <form
                                onSubmit={event => {
                                    event.preventDefault();
                                    tglOffForm.post(route('translok.tgl-off.store'), {
                                        preserveScroll: true,
                                        onSuccess: () => tglOffForm.reset(),
                                    });
                                }}
                                className="shrink-0 border-b border-slate-200 bg-slate-50/80 px-4 py-3.5 sm:px-5"
                            >
                                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-12 sm:items-end">
                                    <div className="sm:col-span-4">
                                        <label className="mb-1 block text-[11px] font-semibold text-slate-700">
                                            Tanggal OFF <span className="text-rose-600">*</span>
                                        </label>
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
                                        <label className="mb-1 block text-[11px] font-semibold text-slate-700">
                                            Keterangan Kebijakan <span className="text-rose-600">*</span>
                                        </label>
                                        <input
                                            type="text"
                                            required
                                            placeholder="Mis. Rapat Pleno / Cuti Bersama"
                                            value={tglOffForm.data.keterangan}
                                            onChange={event => tglOffForm.setData('keterangan', event.target.value)}
                                            className="h-[34px] w-full rounded-md border border-slate-300 bg-white px-2.5 text-xs font-medium text-slate-800 outline-none transition focus:border-blue-600 focus:ring-1 focus:ring-blue-600"
                                        />
                                    </div>
                                    <div className="sm:col-span-3">
                                        <button
                                            type="submit"
                                            disabled={tglOffForm.processing || !tglOffForm.data.tanggal || !tglOffForm.data.keterangan.trim()}
                                            className="inline-flex h-[34px] w-full items-center justify-center gap-1.5 rounded-md bg-blue-600 px-3 text-xs font-semibold text-white shadow-xs transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                                        >
                                            <Plus size={14} />
                                            <span>{tglOffForm.processing ? 'Menyimpan...' : 'Simpan'}</span>
                                        </button>
                                    </div>
                                </div>

                                {(tglOffForm.errors.tanggal || tglOffForm.errors.keterangan) && (
                                    <p className="mt-2 text-xs font-medium text-rose-600">
                                        {tglOffForm.errors.tanggal || tglOffForm.errors.keterangan}
                                    </p>
                                )}
                            </form>
                        )}

                        <div className="min-h-0 flex-1 overflow-y-auto p-4 sm:p-5">
                            <div className="overflow-x-auto rounded-lg border border-slate-200">
                                <table className="w-full table-auto border-collapse text-left text-xs">
                                    <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-600">
                                        <tr>
                                            <th className="w-12 px-3.5 py-2.5 text-center whitespace-nowrap">No</th>
                                            <th className="w-40 px-3.5 py-2.5 whitespace-nowrap">Tanggal</th>
                                            <th className="px-3.5 py-2.5">Keterangan</th>
                                            {canManageTglOff && <th className="w-20 px-3.5 py-2.5 text-center whitespace-nowrap">Aksi</th>}
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-100">
                                        {tanggalOff.length === 0 ? (
                                            <tr>
                                                <td colSpan={canManageTglOff ? 4 : 3} className="px-4 py-10 text-center text-xs text-slate-500">
                                                    Tidak ada Tanggal OFF kebijakan internal pada bulan ini.
                                                </td>
                                            </tr>
                                        ) : tanggalOff.map((row, idx) => (
                                            <tr key={row.tanggal} className="transition-colors hover:bg-slate-50/80">
                                                <td className="px-3.5 py-2.5 text-center font-mono text-[11px] text-slate-500 whitespace-nowrap">
                                                    {idx + 1}
                                                </td>
                                                <td className="px-3.5 py-2.5 font-semibold text-slate-800 whitespace-nowrap">
                                                    {formatDateLabel(row.tanggal)}
                                                </td>
                                                <td className="break-words px-3.5 py-2.5 text-slate-600">
                                                    {row.keterangan}
                                                </td>
                                                {canManageTglOff && (
                                                    <td className="px-3.5 py-2.5 text-center whitespace-nowrap">
                                                        <button
                                                            type="button"
                                                            onClick={() => router.delete(route('translok.tgl-off.destroy', row.tanggal), { preserveScroll: true })}
                                                            className="inline-flex items-center justify-center rounded-md p-1.5 text-rose-600 transition hover:bg-rose-50"
                                                            title="Hapus Tanggal OFF"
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

                        <div className="flex shrink-0 items-center justify-end border-t border-slate-200 bg-slate-50/60 px-4 py-2.5 sm:px-5">
                            <button
                                type="button"
                                onClick={() => setOpenTglOff(false)}
                                className="rounded-md border border-slate-300 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
                            >
                                Tutup
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Modal Konfirmasi Batalkan Alokasi */}
            {deletingItem && (
                <div
                    className="fixed inset-0 z-[110] flex items-center justify-center bg-slate-950/50 p-3 sm:p-4 backdrop-blur-sm"
                    onClick={() => !deleteProcessing && setDeletingItem(null)}
                >
                    <div
                        className="w-full max-w-sm rounded-xl border border-slate-200 bg-white p-5 shadow-2xl"
                        onClick={event => event.stopPropagation()}
                    >
                        <div className="mb-2.5 flex items-center gap-2 text-rose-600">
                            <AlertTriangle size={18} />
                            <h2 className="text-sm font-semibold text-slate-900">Batalkan Alokasi?</h2>
                        </div>
                        <p className="text-xs leading-relaxed text-slate-600">
                            Alokasi milik <strong>{deletingItem.nama}</strong> akan dibatalkan dan volumenya dikembalikan ke Master Translok.
                        </p>
                        {deletingItem.jumlah_detail > 0 && (
                            <p className="mt-3 rounded-md border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">
                                Alokasi ini sudah memiliki {deletingItem.jumlah_detail} detail perjalanan, hapus detail tersebut terlebih dahulu sebelum membatalkan alokasi ini.
                            </p>
                        )}
                        {deleteError && (
                            <p className="mt-3 rounded-md border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700">
                                {deleteError}
                            </p>
                        )}
                        <div className="mt-4 flex justify-end gap-2">
                            <button
                                type="button"
                                disabled={deleteProcessing}
                                onClick={() => setDeletingItem(null)}
                                className="rounded-md border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                            >
                                Kembali
                            </button>
                            <button
                                type="button"
                                disabled={deleteProcessing || deletingItem.jumlah_detail > 0}
                                onClick={confirmDeleteAlokasi}
                                className="rounded-md bg-rose-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-rose-700 disabled:opacity-50"
                            >
                                {deleteProcessing ? 'Memproses...' : 'Batalkan Alokasi'}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </AuthenticatedLayout>
    );
}

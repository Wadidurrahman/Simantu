import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Head, router, useForm } from '@inertiajs/react';
import AuthenticatedLayout from '@/Components/Layout/AuthenticatedLayout';
import {
    Plus,
    Search,
    Pencil,
    Trash2,
    X,
    AlertTriangle,
    RotateCcw,
    Columns3,
    ChevronDown,
    Check,
    Users,
    UserCheck,
} from 'lucide-react';

const ALL_COLUMNS = [
    { key: 'tahun', label: 'Tahun', defaultVisible: true },
    { key: 'id_tim', label: 'ID Tim', defaultVisible: true },
    { key: 'nama_tim', label: 'Nama Tim', defaultVisible: true },
    { key: 'ketua_tim', label: 'Ketua Tim', defaultVisible: true },
    { key: 'anggota', label: 'Anggota Tim', defaultVisible: true },
];

const getInitials = (name = '') => {
    const parts = String(name).trim().split(/\s+/).filter(Boolean);
    if (parts.length === 0) return '?';
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[1][0]).toUpperCase();
};

function NamaTimCombobox({ value, onChange, options = [], placeholder, fieldClass }) {
    const [dropdownOpen, setDropdownOpen] = useState(false);
    const boxRef = useRef(null);

    const filteredOptions = useMemo(() => {
        const keyword = (value || '').trim().toLowerCase();
        if (!keyword) return options;
        return options.filter((item) => item.toLowerCase().includes(keyword));
    }, [options, value]);

    const exactMatch = useMemo(() => {
        const keyword = (value || '').trim().toLowerCase();
        return options.some((item) => item.toLowerCase() === keyword);
    }, [options, value]);

    useEffect(() => {
        const handleOutside = (e) => {
            if (boxRef.current && !boxRef.current.contains(e.target)) {
                setDropdownOpen(false);
            }
        };
        document.addEventListener('mousedown', handleOutside);
        return () => document.removeEventListener('mousedown', handleOutside);
    }, []);

    return (
        <div ref={boxRef} className="relative">
            <div className="relative">
                <input
                    type="text"
                    required
                    value={value}
                    onFocus={() => setDropdownOpen(true)}
                    onChange={(e) => {
                        onChange(e.target.value);
                        setDropdownOpen(true);
                    }}
                    placeholder={placeholder}
                    className={`${fieldClass} pr-8`}
                />
                <button
                    type="button"
                    tabIndex={-1}
                    onClick={() => setDropdownOpen((prev) => !prev)}
                    className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-0.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
                >
                    <ChevronDown size={14} className={`transition-transform duration-150 ${dropdownOpen ? 'rotate-180' : ''}`} />
                </button>
            </div>

            {dropdownOpen && (
                <div className="absolute z-50 mt-1 max-h-48 w-full overflow-y-auto rounded-md border border-slate-200 bg-white py-1 shadow-lg">
                    {filteredOptions.map((item) => {
                        const selected = item.toLowerCase() === (value || '').trim().toLowerCase();
                        return (
                            <button
                                key={item}
                                type="button"
                                onClick={() => {
                                    onChange(item);
                                    setDropdownOpen(false);
                                }}
                                className={`flex w-full items-center justify-between px-2.5 py-1.5 text-left text-xs transition ${
                                    selected
                                        ? 'bg-blue-50 font-semibold text-blue-700'
                                        : 'font-medium text-slate-700 hover:bg-slate-50'
                                }`}
                            >
                                <span className="truncate">{item}</span>
                                {selected && <Check size={13} className="shrink-0 text-blue-600" />}
                            </button>
                        );
                    })}

                    {value.trim() !== '' && !exactMatch && (
                        <button
                            type="button"
                            onClick={() => {
                                onChange(value.trim());
                                setDropdownOpen(false);
                            }}
                            className="flex w-full items-center gap-1.5 border-t border-slate-100 bg-blue-50/50 px-2.5 py-1.5 text-left text-xs font-semibold text-blue-700 hover:bg-blue-50"
                        >
                            <Plus size={13} className="shrink-0" />
                            <span className="truncate">Tambah baru: "{value.trim()}"</span>
                        </button>
                    )}

                    {filteredOptions.length === 0 && value.trim() === '' && (
                        <p className="px-2.5 py-2 text-[11px] text-slate-400">
                            Belum ada riwayat nama tim. Ketik langsung untuk menambah baru.
                        </p>
                    )}
                </div>
            )}
        </div>
    );
}

function AnggotaCell({ anggotaList = [], namaTim = '' }) {
    const [expanded, setExpanded] = useState(false);
    const wrapRef = useRef(null);

    useEffect(() => {
        if (!expanded) return;
        const onOutside = (e) => {
            if (wrapRef.current && !wrapRef.current.contains(e.target)) {
                setExpanded(false);
            }
        };
        document.addEventListener('mousedown', onOutside);
        return () => document.removeEventListener('mousedown', onOutside);
    }, [expanded]);

    if (anggotaList.length === 0) {
        return (
            <span className="inline-flex items-center rounded-md border border-amber-200/80 bg-amber-50/80 px-2 py-0.5 text-[11px] font-medium text-amber-700">
                Belum ada anggota
            </span>
        );
    }

    const preview = anggotaList.slice(0, 2);
    const sisa = anggotaList.length - preview.length;

    return (
        <div ref={wrapRef} className="relative flex flex-wrap items-center gap-1.5">
            {preview.map((a) => (
                <span
                    key={a.id}
                    title={a.nip ? `${a.name} (${a.nip})` : a.name}
                    className="inline-flex max-w-[165px] items-center gap-1.5 rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px] font-medium text-slate-700"
                >
                    <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-blue-100 text-[9px] font-bold text-blue-700">
                        {getInitials(a.name)}
                    </span>
                    <span className="truncate">{a.name}</span>
                </span>
            ))}

            {sisa > 0 && (
                <button
                    type="button"
                    onClick={() => setExpanded((prev) => !prev)}
                    className="inline-flex items-center gap-1 rounded-md border border-blue-200 bg-blue-50 px-2 py-0.5 text-[11px] font-semibold text-blue-700 transition hover:bg-blue-100"
                >
                    <span>+{sisa} lainnya</span>
                </button>
            )}

            {expanded && (
                <div className="absolute left-0 top-full z-40 mt-1.5 w-64 rounded-lg border border-slate-200 bg-white p-2.5 shadow-xl">
                    <div className="mb-1.5 flex items-center justify-between border-b border-slate-100 pb-1.5">
                        <span className="truncate text-[11px] font-semibold text-slate-800">
                            Anggota {namaTim} ({anggotaList.length})
                        </span>
                        <button
                            type="button"
                            onClick={() => setExpanded(false)}
                            className="rounded p-0.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
                        >
                            <X size={12} />
                        </button>
                    </div>
                    <ul className="max-h-48 divide-y divide-slate-100 overflow-y-auto">
                        {anggotaList.map((a, i) => (
                            <li key={a.id} className="flex items-center gap-2 py-1.5 text-[11px]">
                                <span className="w-4 shrink-0 font-mono text-[10px] text-slate-400">{i + 1}.</span>
                                <div className="min-w-0">
                                    <p className="truncate font-semibold text-slate-800">{a.name}</p>
                                    {a.nip && <p className="font-mono text-[10px] text-slate-500">{a.nip}</p>}
                                </div>
                            </li>
                        ))}
                    </ul>
                </div>
            )}
        </div>
    );
}

export default function Index({
    teams = [],
    daftarNamaTim = [],
    pegawai = [],
    tahun,
    canManage = false,
    canManageAnyMembers = false,
}) {
    const [search, setSearch] = useState('');
    const [colOpen, setColOpen] = useState(false);
    const [jumpNo, setJumpNo] = useState('');
    const [highlightedId, setHighlightedId] = useState(null);
    const toolbarRef = useRef(null);
    const rowRefs = useRef({});
    const memberListRef = useRef(null);

    const [visibleCols, setVisibleCols] = useState(() =>
        Object.fromEntries(ALL_COLUMNS.map((c) => [c.key, c.defaultVisible]))
    );

    const [open, setOpen] = useState(false);
    const [editing, setEditing] = useState(null);
    const [deleting, setDeleting] = useState(null);
    const [deleteProcessing, setDeleteProcessing] = useState(false);
    const [deleteError, setDeleteError] = useState('');

    // State modal Kelola Anggota Tim
    const [memberTeam, setMemberTeam] = useState(null);
    const [memberSearch, setMemberSearch] = useState('');
    const [selectedMembers, setSelectedMembers] = useState([]);
    const [memberSaving, setMemberSaving] = useState(false);
    const [memberError, setMemberError] = useState('');

    const { data, setData, post, put, processing, errors, clearErrors } = useForm({
        nama_tim: '',
        ketua_id: '',
    });

    const showActionColumn = canManage || canManageAnyMembers || teams.some((t) => t.can_manage_members);

    useEffect(() => {
        const handleClickOutside = (e) => {
            if (toolbarRef.current && !toolbarRef.current.contains(e.target)) {
                setColOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    const filtered = useMemo(() => {
        const keyword = search.trim().toLowerCase();
        if (!keyword) return teams;

        return teams.filter((item) => {
            const anggotaNames = Array.isArray(item.anggota_list)
                ? item.anggota_list.map((a) => `${a.name} ${a.nip || ''}`).join(' ')
                : '';

            return [item.tahun, item.id, item.nama_tim, item.nama_ketua, item.nip_ketua, anggotaNames]
                .some((val) => String(val ?? '').toLowerCase().includes(keyword));
        });
    }, [teams, search]);

    const activeColumns = useMemo(
        () => ALL_COLUMNS.filter((c) => visibleCols[c.key]),
        [visibleCols]
    );

    const isAllSelected = ALL_COLUMNS.every((c) => visibleCols[c.key]);

    const toggleAllColumns = () => {
        const nextVal = !isAllSelected;
        setVisibleCols(Object.fromEntries(ALL_COLUMNS.map((c) => [c.key, nextVal])));
    };

    const toggleColumn = (key) => {
        setVisibleCols((prev) => ({ ...prev, [key]: !prev[key] }));
    };

    const jumpTo = (raw) => {
        const no = Number(raw);
        if (!no || no < 1 || no > filtered.length) return;
        const target = filtered[no - 1];
        if (!target) return;
        setHighlightedId(target.id);
        rowRefs.current[target.id]?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        setTimeout(() => setHighlightedId((prev) => (prev === target.id ? null : prev)), 1600);
    };

    const openAdd = () => {
        setEditing(null);
        clearErrors();
        setData({
            nama_tim: '',
            ketua_id: '',
        });
        setOpen(true);
    };

    const openEdit = (item) => {
        setEditing(item);
        clearErrors();
        setData({
            nama_tim: item.nama_tim || '',
            ketua_id: item.ketua_id || '',
        });
        setOpen(true);
    };

    const close = () => {
        if (processing) return;
        setOpen(false);
        setEditing(null);
        clearErrors();
    };

    const submit = (e) => {
        e.preventDefault();
        const options = {
            preserveScroll: true,
            onSuccess: () => {
                setOpen(false);
                setEditing(null);
            },
        };

        if (editing) {
            put(route('tim.update', editing.id), options);
        } else {
            post(route('tim.store'), options);
        }
    };

    const remove = () => {
        if (!deleting || deleteProcessing) return;

        setDeleteProcessing(true);
        setDeleteError('');

        router.delete(route('tim.destroy', deleting.id), {
            preserveScroll: true,
            onSuccess: () => setDeleting(null),
            onError: (err) => setDeleteError(Object.values(err).join(' ') || 'Gagal menghapus tim.'),
            onFinish: () => setDeleteProcessing(false),
        });
    };

    const openMemberModal = (team) => {
        setMemberTeam(team);
        setMemberSearch('');
        setMemberError('');
        setSelectedMembers(
            Array.isArray(team.anggota_ids)
                ? team.anggota_ids.map((id) => Number(id))
                : []
        );
        if (memberListRef.current) {
            memberListRef.current.scrollTop = 0;
        }
    };

    const closeMemberModal = () => {
        if (memberSaving) return;
        setMemberTeam(null);
        setMemberSearch('');
        setMemberError('');
    };

    const candidatePegawai = useMemo(() => {
        if (!memberTeam) return [];
        const ketuaId = Number(memberTeam.ketua_id || 0);
        return pegawai.filter((p) => Number(p.id) !== ketuaId);
    }, [pegawai, memberTeam]);

    // Urutkan yang sudah terpilih di antrian paling atas, lalu urut nama
    const sortedAndFilteredCandidates = useMemo(() => {
        const keyword = memberSearch.trim().toLowerCase();
        const matched = keyword
            ? candidatePegawai.filter((p) =>
                [p.name, p.nip].some((v) => String(v ?? '').toLowerCase().includes(keyword))
            )
            : candidatePegawai;

        const selectedSet = new Set(selectedMembers);
        const terpilih = [];
        const belumTerpilih = [];

        for (const p of matched) {
            if (selectedSet.has(Number(p.id))) {
                terpilih.push(p);
            } else {
                belumTerpilih.push(p);
            }
        }

        return {
            terpilih,
            belumTerpilih,
            all: [...terpilih, ...belumTerpilih],
        };
    }, [candidatePegawai, memberSearch, selectedMembers]);

    const toggleMember = (pegawaiId) => {
        const idNum = Number(pegawaiId);
        setSelectedMembers((prev) =>
            prev.includes(idNum) ? prev.filter((id) => id !== idNum) : [...prev, idNum]
        );
    };

    const selectAllFiltered = () => {
        const filteredIds = sortedAndFilteredCandidates.all.map((p) => Number(p.id));
        setSelectedMembers((prev) => Array.from(new Set([...prev, ...filteredIds])));
    };

    const clearAllMembers = () => {
        setSelectedMembers([]);
    };

    const saveMembers = (e) => {
        e.preventDefault();
        if (!memberTeam || memberSaving) return;

        setMemberSaving(true);
        setMemberError('');

        router.post(
            route('tim.anggota.sync', memberTeam.id),
            { pegawai_ids: selectedMembers },
            {
                preserveScroll: true,
                onSuccess: () => {
                    setMemberTeam(null);
                    setMemberSearch('');
                },
                onError: (err) => {
                    setMemberError(Object.values(err || {}).join(' ') || 'Gagal menyimpan anggota tim.');
                },
                onFinish: () => setMemberSaving(false),
            }
        );
    };

    const fieldClass = 'h-8 w-full min-w-0 rounded-md border border-slate-300 bg-white px-2.5 text-xs font-medium text-slate-800 outline-none transition focus:border-blue-600 focus:ring-1 focus:ring-blue-600';
    const labelClass = 'mb-1 block text-xs font-semibold text-slate-700';

    const renderPegawaiRow = (p, checked) => (
        <label
            key={p.id}
            className={`flex cursor-pointer items-center justify-between gap-3 rounded-md px-3 py-2 text-xs transition ${
                checked
                    ? 'bg-blue-50/80 ring-1 ring-inset ring-blue-200/80'
                    : 'hover:bg-slate-50'
            }`}
        >
            <div className="flex min-w-0 items-center gap-2.5">
                <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => toggleMember(p.id)}
                    className="h-4 w-4 shrink-0 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                />
                <div className="min-w-0">
                    <p className={`truncate font-semibold ${checked ? 'text-blue-950' : 'text-slate-800'}`}>
                        {p.name}
                    </p>
                    <p className="font-mono text-[11px] text-slate-500">{p.nip || '-'}</p>
                </div>
            </div>

            {checked && (
                <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-blue-600 px-2 py-0.5 text-[10px] font-semibold text-white">
                    <UserCheck size={11} />
                    <span>Terpilih</span>
                </span>
            )}
        </label>
    );

    return (
        <AuthenticatedLayout>
            <Head title={`Master Tim ${tahun}`} />

            <div className="flex h-[calc(100vh-4.75rem)] min-h-[440px] w-full max-w-full flex-col gap-3">
                <div className="flex shrink-0 flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                    <div className="min-w-0">
                        <div className="flex items-center gap-2">
                            <h1 className="text-base font-semibold tracking-tight text-slate-900">Master Tim</h1>
                            {tahun && (
                                <span className="rounded bg-blue-50 px-2 py-0.5 font-mono text-[11px] font-bold text-blue-700">
                                    TA {tahun}
                                </span>
                            )}
                        </div>
                        <p className="mt-0.5 text-xs text-slate-500">Pengelolaan struktur tim kerja, ketua tim, dan anggota tim tahun {tahun}</p>
                    </div>

                    {canManage && (
                        <button
                            type="button"
                            onClick={openAdd}
                            className="inline-flex h-8 items-center justify-center gap-1.5 rounded-md bg-blue-600 px-3.5 text-xs font-semibold text-white transition hover:bg-blue-700"
                        >
                            <Plus size={14} />
                            <span>Tambah Tim</span>
                        </button>
                    )}
                </div>

                <section className="relative flex min-h-0 w-full flex-1 flex-col overflow-hidden rounded-lg border border-slate-200 bg-white shadow-sm">
                    <div ref={toolbarRef} className="flex shrink-0 flex-col gap-2.5 border-b border-slate-200 p-3 sm:flex-row sm:items-center sm:justify-between">
                        <div className="relative w-full sm:w-80">
                            <Search size={14} className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
                            <input
                                type="search"
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                placeholder="Cari ID tim, nama tim, ketua, atau anggota..."
                                className={`${fieldClass} pl-8`}
                            />
                        </div>

                        <div className="flex items-center justify-end gap-2">
                            <div className="relative">
                                <button
                                    type="button"
                                    onClick={() => setColOpen((prev) => !prev)}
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
                                    <div className="absolute right-0 top-full z-50 mt-1.5 w-52 rounded-md border border-slate-200 bg-white p-2.5 shadow-xl">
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
                                            {ALL_COLUMNS.map((col) => (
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
                                onClick={() => { setSearch(''); setJumpNo(''); }}
                                className="inline-flex h-8 items-center justify-center gap-1.5 rounded-md border border-slate-300 bg-white px-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                            >
                                <RotateCcw size={13} />
                                <span>Reset</span>
                            </button>
                        </div>
                    </div>

                    <div className="min-h-0 w-full flex-1 overflow-auto">
                        <table className="w-full min-w-[740px] table-auto border-collapse text-left text-xs">
                            <thead className="sticky top-0 z-10 border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-600">
                                <tr>
                                    <th className="w-12 px-3 py-2.5 text-center whitespace-nowrap">No</th>
                                    {activeColumns.map((col) => (
                                        <th key={col.key} className="px-3 py-2.5 whitespace-nowrap">
                                            {col.label}
                                        </th>
                                    ))}
                                    {showActionColumn && <th className="w-44 px-3 py-2.5 text-center whitespace-nowrap">Aksi</th>}
                                </tr>
                            </thead>

                            <tbody className="divide-y divide-slate-100">
                                {filtered.length === 0 ? (
                                    <tr>
                                        <td colSpan={Math.max(1, activeColumns.length) + 1 + (showActionColumn ? 1 : 0)} className="px-4 py-16 text-center text-xs text-slate-500">
                                            Belum ada data tim pada tahun {tahun}.
                                        </td>
                                    </tr>
                                ) : (
                                    filtered.map((item, idx) => {
                                        const anggotaList = Array.isArray(item.anggota_list) ? item.anggota_list : [];
                                        const jumlahAnggota = Number(item.jumlah_anggota ?? anggotaList.length);
                                        const canEditMembers = Boolean(item.can_manage_members);

                                        return (
                                            <tr
                                                key={item.id}
                                                ref={(el) => { rowRefs.current[item.id] = el; }}
                                                className={`transition-colors ${highlightedId === item.id ? 'bg-blue-50/90' : 'hover:bg-slate-50/80'}`}
                                            >
                                                <td className="px-3 py-2.5 text-center font-mono text-[11px] font-semibold text-slate-500 whitespace-nowrap">
                                                    {idx + 1}
                                                </td>
                                                {activeColumns.map((col) => {
                                                    if (col.key === 'tahun') {
                                                        return (
                                                            <td key={col.key} className="px-3 py-2.5 font-mono text-slate-700 whitespace-nowrap">
                                                                {item.tahun}
                                                            </td>
                                                        );
                                                    }
                                                    if (col.key === 'id_tim') {
                                                        return (
                                                            <td key={col.key} className="px-3 py-2.5 font-mono font-semibold text-blue-700 whitespace-nowrap">
                                                                {item.id}
                                                            </td>
                                                        );
                                                    }
                                                    if (col.key === 'nama_tim') {
                                                        return (
                                                            <td key={col.key} className="px-3 py-2.5 font-semibold text-slate-900">
                                                                {item.nama_tim}
                                                            </td>
                                                        );
                                                    }
                                                    if (col.key === 'ketua_tim') {
                                                        return (
                                                            <td key={col.key} className="px-3 py-2.5">
                                                                <p className="font-medium text-slate-800">{item.nama_ketua || '-'}</p>
                                                                {item.nip_ketua && (
                                                                    <p className="mt-0.5 font-mono text-[11px] text-slate-500">{item.nip_ketua}</p>
                                                                )}
                                                            </td>
                                                        );
                                                    }
                                                    if (col.key === 'anggota') {
                                                        return (
                                                            <td key={col.key} className="px-3 py-2.5">
                                                                <AnggotaCell
                                                                    anggotaList={anggotaList}
                                                                    namaTim={item.nama_tim}
                                                                />
                                                            </td>
                                                        );
                                                    }
                                                    return null;
                                                })}

                                                {showActionColumn && (
                                                    <td className="px-3 py-2.5 whitespace-nowrap">
                                                        <div className="flex items-center justify-center gap-1.5">
                                                            {canEditMembers ? (
                                                                <button
                                                                    type="button"
                                                                    onClick={() => openMemberModal(item)}
                                                                    title="Tambah / Kelola Anggota Tim"
                                                                    className="inline-flex h-7 items-center gap-1.5 rounded-md border border-blue-200 bg-blue-50/80 px-2.5 text-[11px] font-semibold text-blue-700 transition hover:bg-blue-100"
                                                                >
                                                                    <Users size={13} />
                                                                    <span>Anggota ({jumlahAnggota})</span>
                                                                </button>
                                                            ) : (
                                                                <span className="text-[11px] text-slate-400">-</span>
                                                            )}

                                                            {canManage && (
                                                                <>
                                                                    <button
                                                                        type="button"
                                                                        onClick={() => openEdit(item)}
                                                                        title="Edit Tim"
                                                                        className="rounded p-1.5 text-slate-600 hover:bg-slate-100"
                                                                    >
                                                                        <Pencil size={14} />
                                                                    </button>
                                                                    <button
                                                                        type="button"
                                                                        onClick={() => { setDeleteError(''); setDeleting(item); }}
                                                                        title="Hapus Tim"
                                                                        className="rounded p-1.5 text-rose-600 hover:bg-rose-50"
                                                                    >
                                                                        <Trash2 size={14} />
                                                                    </button>
                                                                </>
                                                            )}
                                                        </div>
                                                    </td>
                                                )}
                                            </tr>
                                        );
                                    })
                                )}
                            </tbody>
                        </table>
                    </div>

                    <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 rounded-b-lg border-t border-slate-200 bg-slate-50/50 px-3 py-2 text-xs text-slate-600">
                        <span>Menampilkan {filtered.length} dari {teams.length} tim</span>
                        <form onSubmit={(e) => { e.preventDefault(); jumpTo(jumpNo); }} className="flex items-center gap-1.5">
                            <label htmlFor="jump-no-tim" className="text-[11px] font-medium text-slate-600">Ke No:</label>
                            <input
                                id="jump-no-tim"
                                type="text"
                                inputMode="numeric"
                                value={jumpNo}
                                onChange={(e) => {
                                    const v = e.target.value.replace(/\D/g, '');
                                    setJumpNo(v);
                                    jumpTo(v);
                                }}
                                placeholder={`1-${Math.max(1, filtered.length)}`}
                                className="h-7 w-14 rounded-md border border-slate-300 bg-white px-2 text-center font-mono text-[11px] font-medium text-slate-800 outline-none focus:border-blue-600 focus:ring-1 focus:ring-blue-600"
                            />
                        </form>
                    </div>
                </section>
            </div>

            {open && canManage && typeof document !== 'undefined' && createPortal(
                <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-sm">
                    <div className="w-full max-w-md rounded-lg border border-slate-200 bg-white shadow-xl">
                        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3.5">
                            <div>
                                <h2 className="text-sm font-semibold text-slate-900">{editing ? 'Edit Master Tim' : 'Tambah Master Tim'}</h2>
                                <p className="mt-0.5 text-xs text-slate-500">Tahun Anggaran {tahun}</p>
                            </div>
                            <button type="button" disabled={processing} onClick={close} className="rounded p-1.5 text-slate-400 hover:bg-slate-100">
                                <X size={16} />
                            </button>
                        </div>

                        <form onSubmit={submit} className="space-y-4 p-5">
                            {editing && (
                                <div className="grid grid-cols-2 gap-3 rounded-md border border-slate-200 bg-slate-50 p-3 text-xs">
                                    <div>
                                        <span className="text-[11px] text-slate-500">Tahun</span>
                                        <p className="font-mono font-semibold text-slate-800">{editing.tahun}</p>
                                    </div>
                                    <div>
                                        <span className="text-[11px] text-slate-500">ID Tim</span>
                                        <p className="font-mono font-semibold text-blue-700">{editing.id}</p>
                                    </div>
                                </div>
                            )}

                            <div>
                                <label className={labelClass}>Nama Tim <span className="text-rose-600">*</span></label>
                                <NamaTimCombobox
                                    value={data.nama_tim}
                                    onChange={(val) => setData('nama_tim', val)}
                                    options={daftarNamaTim}
                                    placeholder="Pilih atau ketik nama tim..."
                                    fieldClass={fieldClass}
                                />
                                {errors.nama_tim && <p className="mt-1 text-xs text-rose-600">{errors.nama_tim}</p>}
                            </div>

                            <div>
                                <label className={labelClass}>Ketua Tim <span className="text-rose-600">*</span></label>
                                <select
                                    required
                                    value={data.ketua_id}
                                    onChange={(e) => setData('ketua_id', e.target.value)}
                                    className={fieldClass}
                                >
                                    <option value="">-- Pilih Ketua Tim --</option>
                                    {pegawai.map((p) => (
                                        <option key={p.id} value={p.id}>
                                            {p.name}{p.nip ? ` — ${p.nip}` : ''}
                                        </option>
                                    ))}
                                </select>
                                {errors.ketua_id && <p className="mt-1 text-xs text-rose-600">{errors.ketua_id}</p>}
                            </div>

                            <div className="flex justify-end gap-2 border-t border-slate-200 pt-3.5">
                                <button type="button" disabled={processing} onClick={close} className="rounded-md border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50">
                                    Batal
                                </button>
                                <button type="submit" disabled={processing} className="rounded-md bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-50">
                                    {processing ? 'Menyimpan...' : 'Simpan Tim'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>,
                document.body
            )}

            {memberTeam && typeof document !== 'undefined' && createPortal(
                <div className="fixed inset-0 z-[105] flex items-center justify-center bg-slate-950/50 p-3 sm:p-4 backdrop-blur-sm">
                    <div className="flex max-h-[88vh] w-full max-w-lg flex-col rounded-xl border border-slate-200 bg-white shadow-2xl">
                        <div className="flex items-start justify-between border-b border-slate-200 px-4 py-3.5 sm:px-5">
                            <div className="min-w-0 pr-2">
                                <h2 className="truncate text-sm font-semibold text-slate-900">
                                    Kelola Anggota Tim: {memberTeam.nama_tim}
                                </h2>
                                <p className="mt-0.5 text-xs text-slate-500">
                                    Ketua Tim: <strong className="text-slate-700">{memberTeam.nama_ketua || '-'}</strong> ·{' '}
                                    <span className="font-semibold text-blue-700">{selectedMembers.length} anggota dipilih</span>
                                </p>
                            </div>
                            <button
                                type="button"
                                disabled={memberSaving}
                                onClick={closeMemberModal}
                                className="rounded p-1.5 text-slate-400 hover:bg-slate-100"
                            >
                                <X size={16} />
                            </button>
                        </div>

                        <form onSubmit={saveMembers} className="flex min-h-0 flex-1 flex-col">
                            <div className="space-y-2.5 border-b border-slate-200 p-4">
                                <div className="relative">
                                    <Search size={14} className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
                                    <input
                                        type="text"
                                        value={memberSearch}
                                        onChange={(e) => setMemberSearch(e.target.value)}
                                        placeholder="Cari nama atau NIP pegawai..."
                                        className={`${fieldClass} pl-8`}
                                    />
                                </div>

                                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                                    <span className="text-slate-500">
                                        {sortedAndFilteredCandidates.terpilih.length} terpilih · {sortedAndFilteredCandidates.belumTerpilih.length} lainnya
                                    </span>
                                    <div className="flex items-center gap-2">
                                        <button
                                            type="button"
                                            onClick={selectAllFiltered}
                                            className="font-semibold text-blue-600 hover:underline"
                                        >
                                            Pilih Semua
                                        </button>
                                        <span className="text-slate-300">|</span>
                                        <button
                                            type="button"
                                            onClick={clearAllMembers}
                                            className="font-semibold text-slate-500 hover:text-rose-600 hover:underline"
                                        >
                                            Kosongkan
                                        </button>
                                    </div>
                                </div>

                                {memberError && (
                                    <p className="rounded-md border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
                                        {memberError}
                                    </p>
                                )}
                            </div>

                            <div ref={memberListRef} className="min-h-0 flex-1 space-y-3 overflow-y-auto p-3 sm:px-4">
                                {sortedAndFilteredCandidates.all.length === 0 ? (
                                    <p className="py-8 text-center text-xs text-slate-400">
                                        Tidak ada pegawai yang sesuai pencarian.
                                    </p>
                                ) : (
                                    <>
                                        {sortedAndFilteredCandidates.terpilih.length > 0 && (
                                            <div className="space-y-1">
                                                <p className="px-1 text-[10px] font-bold uppercase tracking-wider text-blue-700">
                                                    Anggota Terpilih ({sortedAndFilteredCandidates.terpilih.length})
                                                </p>
                                                <div className="space-y-1">
                                                    {sortedAndFilteredCandidates.terpilih.map((p) => renderPegawaiRow(p, true))}
                                                </div>
                                            </div>
                                        )}

                                        {sortedAndFilteredCandidates.belumTerpilih.length > 0 && (
                                            <div className="space-y-1">
                                                {sortedAndFilteredCandidates.terpilih.length > 0 && (
                                                    <p className="px-1 pt-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                                                        Daftar Pegawai Lainnya ({sortedAndFilteredCandidates.belumTerpilih.length})
                                                    </p>
                                                )}
                                                <div className="divide-y divide-slate-100">
                                                    {sortedAndFilteredCandidates.belumTerpilih.map((p) => renderPegawaiRow(p, false))}
                                                </div>
                                            </div>
                                        )}
                                    </>
                                )}
                            </div>

                            <div className="flex items-center justify-end gap-2 border-t border-slate-200 bg-slate-50/70 px-4 py-3 sm:px-5">
                                <button
                                    type="button"
                                    disabled={memberSaving}
                                    onClick={closeMemberModal}
                                    className="rounded-md border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                                >
                                    Batal
                                </button>
                                <button
                                    type="submit"
                                    disabled={memberSaving}
                                    className="rounded-md bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
                                >
                                    {memberSaving ? 'Menyimpan...' : `Simpan Anggota (${selectedMembers.length})`}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>,
                document.body
            )}

            {deleting && typeof document !== 'undefined' && createPortal(
                <div className="fixed inset-0 z-[110] flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-sm">
                    <div className="w-full max-w-sm rounded-lg border border-slate-200 bg-white p-5 shadow-xl">
                        <div className="mb-2.5 flex items-center gap-2 text-rose-600">
                            <AlertTriangle size={18} />
                            <h2 className="text-sm font-semibold text-slate-900">Hapus Master Tim?</h2>
                        </div>
                        <p className="text-xs leading-relaxed text-slate-600">
                            Tim <strong>{deleting.nama_tim}</strong> (ID: {deleting.id}) akan dihapus dari daftar tim tahun {tahun}.
                        </p>
                        {deleteError && <p className="mt-3 rounded-md border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700">{deleteError}</p>}
                        <div className="mt-4 flex justify-end gap-2">
                            <button type="button" disabled={deleteProcessing} onClick={() => setDeleting(null)} className="rounded-md border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50">
                                Kembali
                            </button>
                            <button type="button" disabled={deleteProcessing} onClick={remove} className="rounded-md bg-rose-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-rose-700 disabled:opacity-50">
                                {deleteProcessing ? 'Menghapus...' : 'Hapus Tim'}
                            </button>
                        </div>
                    </div>
                </div>,
                document.body
            )}
        </AuthenticatedLayout>
    );
}

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Head, router, useForm } from '@inertiajs/react';
import AuthenticatedLayout from '@/Components/Layout/AuthenticatedLayout';
import {
    ExternalLink,
    Eye,
    ImagePlus,
    MoreHorizontal,
    Pencil,
    Plus,
    RotateCcw,
    Search,
    Trash2,
    X,
} from 'lucide-react';

const getZiggyRoute = (name, params) => {
    if (typeof window !== 'undefined' && typeof window.route === 'function') {
        return window.route(name, params);
    }
    return '#';
};

const resolvePosterSrc = (gambar, version) => {
    const raw = (gambar || '').trim();
    if (!raw) return '';
    if (raw.startsWith('blob:') || raw.startsWith('data:') || !version) return raw;
    const separator = raw.includes('?') ? '&' : '?';
    return `${raw}${separator}v=${encodeURIComponent(version)}`;
};

const STATUS_META = {
    ditayangkan: {
        label: 'Tayang',
        badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
        dotClass: 'bg-emerald-600',
    },
    nonaktif: {
        label: 'Nonaktif',
        badgeClass: 'bg-slate-100 text-slate-600 border-slate-200',
        dotClass: 'bg-slate-400',
    },
    terhapus: {
        label: 'Arsip Hapus',
        badgeClass: 'bg-rose-50 text-rose-700 border-rose-200',
        dotClass: 'bg-rose-600',
    },
};

function StatusBadge({ status }) {
    const meta = STATUS_META[status] || STATUS_META.nonaktif;
    return (
        <span className={`inline-flex items-center gap-1.5 rounded border px-2 py-0.5 text-[11px] font-semibold ${meta.badgeClass}`}>
            <span className={`h-1.5 w-1.5 rounded-full ${meta.dotClass}`} />
            <span>{meta.label}</span>
        </span>
    );
}

function ActionMenu({ menuState, onClose, onPreview, onToggleActive, onEdit, onDelete, onRestore }) {
    const menuRef = useRef(null);

    useEffect(() => {
        if (!menuState) return;
        const onOutside = (e) => {
            if (menuRef.current && !menuRef.current.contains(e.target)) onClose();
        };
        const onEsc = (e) => {
            if (e.key === 'Escape') onClose();
        };
        document.addEventListener('mousedown', onOutside);
        window.addEventListener('keydown', onEsc);
        window.addEventListener('scroll', onClose, true);
        window.addEventListener('resize', onClose);
        return () => {
            document.removeEventListener('mousedown', onOutside);
            window.removeEventListener('keydown', onEsc);
            window.removeEventListener('scroll', onClose, true);
            window.removeEventListener('resize', onClose);
        };
    }, [menuState, onClose]);

    if (!menuState || typeof document === 'undefined') return null;

    const { item, top, left } = menuState;
    const isTrashed = Boolean(item.deleted_at);

    return createPortal(
        <div
            ref={menuRef}
            role="menu"
            style={{ top: `${top}px`, left: `${left}px` }}
            className="fixed z-[9980] w-48 divide-y divide-slate-100 rounded-lg border border-slate-200 bg-white py-1 text-xs shadow-lg"
        >
            <div className="py-1">
                <button
                    type="button"
                    onClick={() => {
                        onClose();
                        onPreview(item);
                    }}
                    className="flex w-full items-center gap-2.5 px-3 py-1.5 text-left font-medium text-slate-700 hover:bg-slate-50"
                >
                    <Eye className="h-3.5 w-3.5 text-slate-500" />
                    <span>Pratinjau</span>
                </button>

                {!isTrashed && (
                    <button
                        type="button"
                        onClick={() => onToggleActive(item)}
                        className="flex w-full items-center justify-between px-3 py-1.5 text-left font-medium text-slate-700 hover:bg-slate-50"
                    >
                        <span>Status Tayang</span>
                        <span
                            className={`relative inline-flex h-4 w-7 shrink-0 items-center rounded-full p-0.5 transition-colors ${
                                item.aktif ? 'bg-[#09182d]' : 'bg-slate-300'
                            }`}
                        >
                            <span
                                className={`h-3 w-3 transform rounded-full bg-white transition-transform ${
                                    item.aktif ? 'translate-x-3' : 'translate-x-0'
                                }`}
                            />
                        </span>
                    </button>
                )}
            </div>

            <div className="py-1">
                {!isTrashed ? (
                    <>
                        <button
                            type="button"
                            onClick={() => {
                                onClose();
                                onEdit(item);
                            }}
                            className="flex w-full items-center gap-2.5 px-3 py-1.5 text-left font-medium text-slate-700 hover:bg-slate-50"
                        >
                            <Pencil className="h-3.5 w-3.5 text-slate-500" />
                            <span>Ubah Data</span>
                        </button>
                        <button
                            type="button"
                            onClick={() => {
                                onClose();
                                onDelete(item);
                            }}
                            className="flex w-full items-center gap-2.5 px-3 py-1.5 text-left font-medium text-rose-600 hover:bg-rose-50"
                        >
                            <Trash2 className="h-3.5 w-3.5" />
                            <span>Hapus</span>
                        </button>
                    </>
                ) : (
                    <button
                        type="button"
                        onClick={() => {
                            onClose();
                            onRestore(item);
                        }}
                        className="flex w-full items-center gap-2.5 px-3 py-1.5 text-left font-medium text-emerald-700 hover:bg-emerald-50"
                    >
                        <RotateCcw className="h-3.5 w-3.5" />
                        <span>Pulihkan</span>
                    </button>
                )}
            </div>
        </div>,
        document.body
    );
}

export default function KelolaPromosi({ promosi = [] }) {
    const [search, setSearch] = useState('');
    const [filterStatus, setFilterStatus] = useState('active_list');
    const [modalOpen, setModalOpen] = useState(false);
    const [editingItem, setEditingItem] = useState(null);
    const [previewItem, setPreviewItem] = useState(null);
    const [deleteTarget, setDeleteTarget] = useState(null);
    const [deleting, setDeleting] = useState(false);
    const [previewPoster, setPreviewPoster] = useState('');
    const [clientError, setClientError] = useState('');
    const [activeMenu, setActiveMenu] = useState(null);

    const blobUrlRef = useRef(null);

    const revokeBlobPreview = useCallback(() => {
        if (blobUrlRef.current) {
            URL.revokeObjectURL(blobUrlRef.current);
            blobUrlRef.current = null;
        }
    }, []);

    useEffect(() => () => revokeBlobPreview(), [revokeBlobPreview]);

    const { data, setData, post, processing, errors, reset, clearErrors } = useForm({
        judul: '',
        gambar: null,
        deskripsi: '',
        tautan: '',
        aktif: true,
    });

    const stats = useMemo(() => {
        let tayang = 0;
        let nonaktif = 0;
        let terhapus = 0;

        for (const item of promosi) {
            if (item.deleted_at) {
                terhapus += 1;
            } else if (item.aktif) {
                tayang += 1;
            } else {
                nonaktif += 1;
            }
        }

        return {
            total: promosi.length - terhapus,
            tayang,
            nonaktif,
            terhapus,
        };
    }, [promosi]);

    const filtered = useMemo(() => {
        const kw = search.trim().toLowerCase();
        return promosi.filter((item) => {
            if (filterStatus === 'active_list' && item.deleted_at) return false;
            if (filterStatus === 'ditayangkan' && (item.deleted_at || !item.aktif)) return false;
            if (filterStatus === 'nonaktif' && (item.deleted_at || item.aktif)) return false;
            if (filterStatus === 'terhapus' && !item.deleted_at) return false;

            if (!kw) return true;
            return [item.judul, item.deskripsi, item.tautan]
                .filter(Boolean)
                .join(' ')
                .toLowerCase()
                .includes(kw);
        });
    }, [promosi, search, filterStatus]);

    useEffect(() => {
        if (!modalOpen && !deleteTarget && !previewItem) return;
        const onKeyDown = (e) => {
            if (e.key === 'Escape' && !processing && !deleting) {
                revokeBlobPreview();
                setModalOpen(false);
                setDeleteTarget(null);
                setPreviewItem(null);
            }
        };
        document.body.style.overflow = 'hidden';
        window.addEventListener('keydown', onKeyDown);
        return () => {
            document.body.style.overflow = '';
            window.removeEventListener('keydown', onKeyDown);
        };
    }, [modalOpen, deleteTarget, previewItem, processing, deleting, revokeBlobPreview]);

    const openCreate = () => {
        setActiveMenu(null);
        revokeBlobPreview();
        setEditingItem(null);
        setClientError('');
        clearErrors();
        reset();
        setPreviewPoster('');
        setData({
            judul: '',
            gambar: null,
            deskripsi: '',
            tautan: '',
            aktif: true,
        });
        setModalOpen(true);
    };

    const openEdit = (item) => {
        setActiveMenu(null);
        revokeBlobPreview();
        setEditingItem(item);
        setClientError('');
        clearErrors();
        setPreviewPoster(resolvePosterSrc(item.gambar, item.updated_at));
        setData({
            judul: item.judul || '',
            gambar: null,
            deskripsi: item.deskripsi || '',
            tautan: item.tautan || '',
            aktif: Boolean(item.aktif),
        });
        setModalOpen(true);
    };

    const handleFileChange = (e) => {
        const file = e.target.files?.[0] || null;
        revokeBlobPreview();
        setData('gambar', file);
        if (file) {
            const url = URL.createObjectURL(file);
            blobUrlRef.current = url;
            setPreviewPoster(url);
        } else if (editingItem) {
            setPreviewPoster(resolvePosterSrc(editingItem.gambar, editingItem.updated_at));
        } else {
            setPreviewPoster('');
        }
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        setClientError('');

        if (!data.judul.trim()) {
            setClientError('Judul promosi wajib diisi.');
            return;
        }
        if (!editingItem && !data.gambar) {
            setClientError('Gambar poster wajib diunggah.');
            return;
        }

        const routeUrl = editingItem
            ? getZiggyRoute('portal-promosi.update', editingItem.id)
            : getZiggyRoute('portal-promosi.store');

        post(routeUrl, {
            forceFormData: true,
            preserveScroll: true,
            onSuccess: () => {
                revokeBlobPreview();
                setModalOpen(false);
                setPreviewPoster('');
                reset();
            },
        });
    };

    const handleOpenMenu = (e, item) => {
        e.stopPropagation();
        if (activeMenu?.item?.id === item.id) {
            setActiveMenu(null);
            return;
        }
        const rect = e.currentTarget.getBoundingClientRect();
        const menuWidth = 192;
        const menuHeight = 148;
        const spaceBelow = window.innerHeight - rect.bottom;
        const top = spaceBelow < menuHeight && rect.top > menuHeight ? rect.top - menuHeight - 6 : rect.bottom + 6;
        const left = Math.max(12, Math.min(rect.right - menuWidth, window.innerWidth - menuWidth - 12));
        setActiveMenu({ item, top, left });
    };

    const handleToggleActive = (item) => {
        setActiveMenu(null);
        router.patch(getZiggyRoute('portal-promosi.toggle', item.id), {}, { preserveScroll: true });
    };

    const handleRestore = (item) => {
        router.patch(getZiggyRoute('portal-promosi.restore', item.id), {}, { preserveScroll: true });
    };

    const confirmDelete = () => {
        if (!deleteTarget) return;
        setDeleting(true);
        router.delete(getZiggyRoute('portal-promosi.destroy', deleteTarget.id), {
            preserveScroll: true,
            onSuccess: () => setDeleteTarget(null),
            onFinish: () => setDeleting(false),
        });
    };

    return (
        <AuthenticatedLayout>
            <Head title="Pop-up Promosi Portal" />

            <ActionMenu
                menuState={activeMenu}
                onClose={() => setActiveMenu(null)}
                onPreview={(item) => setPreviewItem(item)}
                onToggleActive={handleToggleActive}
                onEdit={openEdit}
                onDelete={(item) => setDeleteTarget(item)}
                onRestore={handleRestore}
            />

            {typeof document !== 'undefined' &&
                modalOpen &&
                createPortal(
                    <div
                        role="dialog"
                        aria-modal="true"
                        onClick={() => !processing && setModalOpen(false)}
                        className="fixed inset-0 z-[9990] flex items-end justify-center bg-slate-950/55 p-0 backdrop-blur-[1px] sm:items-center sm:p-4"
                    >
                        <div
                            onClick={(e) => e.stopPropagation()}
                            className="flex max-h-[94dvh] w-full flex-col overflow-hidden rounded-t-xl border border-slate-200 bg-white shadow-xl sm:max-h-[90vh] sm:max-w-lg sm:rounded-xl"
                        >
                            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3.5">
                                <div>
                                    <h3 className="text-sm font-bold text-slate-900">
                                        {editingItem ? 'Ubah Poster Promosi' : 'Tambah Poster Promosi'}
                                    </h3>
                                    <p className="mt-0.5 text-[11px] text-slate-500">
                                        Ditampilkan pada halaman utama portal BPS Kota Probolinggo.
                                    </p>
                                </div>
                                <button
                                    type="button"
                                    disabled={processing}
                                    onClick={() => setModalOpen(false)}
                                    className="rounded-md p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                                >
                                    <X className="h-4 w-4" />
                                </button>
                            </div>

                            <form onSubmit={handleSubmit} className="flex flex-1 flex-col overflow-hidden">
                                <div className="flex-1 space-y-3.5 overflow-y-auto px-5 py-4 text-xs">
                                    {clientError && (
                                        <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-rose-700 font-medium">
                                            {clientError}
                                        </div>
                                    )}

                                    <div>
                                        <label className="mb-1 block font-semibold text-slate-700">
                                            Judul Promosi <span className="text-rose-600">*</span>
                                        </label>
                                        <input
                                            type="text"
                                            required
                                            value={data.judul}
                                            onChange={(e) => setData('judul', e.target.value)}
                                            placeholder="Contoh: Sosialisasi Aplikasi KOPRODA"
                                            className="h-9 w-full rounded-lg border-slate-300 text-xs text-slate-900 focus:border-[#09182d] focus:ring-[#09182d]"
                                        />
                                        {errors.judul && <p className="mt-1 text-[11px] text-rose-600">{errors.judul}</p>}
                                    </div>

                                    <div>
                                        <label className="mb-1.5 block font-semibold text-slate-700">
                                            File Poster {editingItem ? '(Kosongkan jika tetap)' : <span className="text-rose-600">*</span>}
                                        </label>

                                        <div className="flex items-center gap-3 rounded-lg border border-slate-200 bg-slate-50 p-2.5">
                                            <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-md border border-slate-200 bg-white">
                                                {previewPoster ? (
                                                    <img src={previewPoster} alt="Pratinjau" className="h-full w-full object-contain" />
                                                ) : (
                                                    <ImagePlus className="h-5 w-5 text-slate-400" />
                                                )}
                                            </div>

                                            <div className="min-w-0 flex-1 space-y-1">
                                                <input
                                                    type="file"
                                                    accept="image/jpeg,image/png,image/webp"
                                                    onChange={handleFileChange}
                                                    className="block w-full text-[11px] text-slate-600 file:mr-2.5 file:cursor-pointer file:rounded-md file:border file:border-slate-300 file:bg-white file:px-2.5 file:py-1 file:font-semibold file:text-slate-700 hover:file:bg-slate-100"
                                                />
                                                <p className="text-[11px] text-slate-500">
                                                    JPG, PNG, atau WebP (maks. 5 MB). Ukuran pop-up mengikuti rasio gambar.
                                                </p>
                                            </div>
                                        </div>
                                        {errors.gambar && <p className="mt-1 text-[11px] text-rose-600">{errors.gambar}</p>}
                                    </div>

                                    <div>
                                        <label className="mb-1 block font-semibold text-slate-700">
                                            Tautan Tujuan <span className="font-normal text-slate-400">(Opsional)</span>
                                        </label>
                                        <input
                                            type="url"
                                            value={data.tautan}
                                            onChange={(e) => setData('tautan', e.target.value)}
                                            placeholder="https://..."
                                            className="h-9 w-full rounded-lg border-slate-300 text-xs text-slate-900 focus:border-[#09182d] focus:ring-[#09182d]"
                                        />
                                        {errors.tautan && <p className="mt-1 text-[11px] text-rose-600">{errors.tautan}</p>}
                                    </div>

                                    <div>
                                        <label className="mb-1 block font-semibold text-slate-700">
                                            Keterangan <span className="font-normal text-slate-400">(Opsional)</span>
                                        </label>
                                        <textarea
                                            rows={2}
                                            value={data.deskripsi}
                                            onChange={(e) => setData('deskripsi', e.target.value)}
                                            placeholder="Catatan singkat administrasi..."
                                            className="w-full rounded-lg border-slate-300 text-xs text-slate-900 focus:border-[#09182d] focus:ring-[#09182d]"
                                        />
                                    </div>

                                    <label className="flex cursor-pointer items-center justify-between rounded-lg border border-slate-200 px-3 py-2.5 hover:bg-slate-50">
                                        <div>
                                            <span className="block font-semibold text-slate-800">Tayangkan di Portal</span>
                                            <span className="text-[11px] text-slate-500">
                                                Aktifkan agar poster muncul saat pengunjung membuka portal.
                                            </span>
                                        </div>
                                        <input
                                            type="checkbox"
                                            checked={Boolean(data.aktif)}
                                            onChange={(e) => setData('aktif', e.target.checked)}
                                            className="h-4 w-4 rounded border-slate-300 text-[#09182d] focus:ring-[#09182d]"
                                        />
                                    </label>
                                </div>

                                <div className="flex flex-col-reverse gap-2 border-t border-slate-200 bg-slate-50 px-5 py-3 sm:flex-row sm:justify-end">
                                    <button
                                        type="button"
                                        disabled={processing}
                                        onClick={() => setModalOpen(false)}
                                        className="inline-flex h-8 w-full items-center justify-center rounded-lg border border-slate-300 bg-white px-4 text-xs font-semibold text-slate-700 hover:bg-slate-100 sm:w-auto"
                                    >
                                        Batal
                                    </button>
                                    <button
                                        type="submit"
                                        disabled={processing}
                                        className="inline-flex h-8 w-full items-center justify-center rounded-lg bg-[#09182d] px-4 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-60 sm:w-auto"
                                    >
                                        {processing ? 'Menyimpan...' : 'Simpan'}
                                    </button>
                                </div>
                            </form>
                        </div>
                    </div>,
                    document.body
                )}

            {typeof document !== 'undefined' &&
                previewItem &&
                createPortal(
                    <div
                        role="dialog"
                        aria-modal="true"
                        onClick={() => setPreviewItem(null)}
                        className="fixed inset-0 z-[9995] flex items-center justify-center bg-slate-950/75 p-5 backdrop-blur-[2px] sm:p-8"
                    >
                        <div onClick={(e) => e.stopPropagation()} className="relative inline-flex max-w-[92vw] flex-col items-center">
                            <button
                                type="button"
                                aria-label="Tutup pratinjau"
                                onClick={() => setPreviewItem(null)}
                                className="absolute -right-3 -top-3 z-10 grid h-9 w-9 place-items-center rounded-full border border-slate-300 bg-white text-slate-900 shadow-lg hover:bg-slate-900 hover:text-white sm:-right-3.5 sm:-top-3.5"
                            >
                                <X className="h-4 w-4" />
                            </button>

                            <div className="overflow-hidden rounded-xl ring-1 ring-white/20 shadow-2xl">
                                <img
                                    src={resolvePosterSrc(previewItem.gambar, previewItem.updated_at)}
                                    alt={previewItem.judul}
                                    className="block max-h-[80dvh] max-w-[90vw] w-auto h-auto object-contain sm:max-w-[540px]"
                                />
                            </div>

                            {previewItem.tautan && (
                                <a
                                    href={previewItem.tautan}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="mt-2.5 inline-flex items-center gap-1.5 rounded-md bg-slate-900/90 px-3 py-1 text-xs font-medium text-white ring-1 ring-white/15 hover:bg-slate-800"
                                >
                                    <span>Buka Tautan Tujuan</span>
                                    <ExternalLink className="h-3 w-3" />
                                </a>
                            )}
                        </div>
                    </div>,
                    document.body
                )}

            {typeof document !== 'undefined' &&
                deleteTarget &&
                createPortal(
                    <div
                        role="dialog"
                        aria-modal="true"
                        onClick={() => !deleting && setDeleteTarget(null)}
                        className="fixed inset-0 z-[9995] flex items-center justify-center bg-slate-950/55 p-4 backdrop-blur-[1px]"
                    >
                        <div onClick={(e) => e.stopPropagation()} className="w-full max-w-sm overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl">
                            <div className="px-5 py-4">
                                <h3 className="text-sm font-bold text-slate-900">Hapus Poster Promosi</h3>
                                <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                                    Poster <span className="font-semibold text-slate-900">{deleteTarget.judul}</span> akan dinonaktifkan dari portal dan dipindahkan ke arsip hapus.
                                </p>
                            </div>
                            <div className="flex flex-col-reverse gap-2 border-t border-slate-200 bg-slate-50 px-5 py-3 sm:flex-row sm:justify-end">
                                <button
                                    type="button"
                                    disabled={deleting}
                                    onClick={() => setDeleteTarget(null)}
                                    className="inline-flex h-8 w-full items-center justify-center rounded-lg border border-slate-300 bg-white px-3.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 sm:w-auto"
                                >
                                    Batal
                                </button>
                                <button
                                    type="button"
                                    disabled={deleting}
                                    onClick={confirmDelete}
                                    className="inline-flex h-8 w-full items-center justify-center rounded-lg bg-rose-600 px-3.5 text-xs font-semibold text-white hover:bg-rose-700 disabled:opacity-60 sm:w-auto"
                                >
                                    {deleting ? 'Menghapus...' : 'Hapus'}
                                </button>
                            </div>
                        </div>
                    </div>,
                    document.body
                )}

            <div className="flex min-h-[calc(100vh-5.5rem)] flex-col overflow-hidden rounded-xl border border-slate-200 bg-white lg:h-[calc(100vh-5.5rem)]">
                <div className="shrink-0 border-b border-slate-200 px-4 py-3.5 sm:px-5">
                    <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                        <div>
                            <h1 className="text-sm font-bold text-slate-900">Manajemen Pop-up Promosi Portal</h1>
                            <p className="mt-0.5 text-xs text-slate-500">
                                {stats.tayang} poster aktif ditayangkan · {stats.total} total terdaftar
                            </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                            <div className="relative w-full sm:w-56">
                                <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                                <input
                                    type="search"
                                    value={search}
                                    onChange={(e) => setSearch(e.target.value)}
                                    placeholder="Cari judul..."
                                    className="h-8 w-full rounded-lg border-slate-300 pl-8 pr-2.5 text-xs text-slate-800 focus:border-[#09182d] focus:ring-[#09182d]"
                                />
                            </div>

                            <select
                                value={filterStatus}
                                onChange={(e) => setFilterStatus(e.target.value)}
                                className="h-8 rounded-lg border-slate-300 text-xs font-medium text-slate-700 focus:border-[#09182d] focus:ring-[#09182d]"
                            >
                                <option value="active_list">Aktif &amp; Nonaktif ({stats.total})</option>
                                <option value="ditayangkan">Tayang ({stats.tayang})</option>
                                <option value="nonaktif">Nonaktif ({stats.nonaktif})</option>
                                <option value="terhapus">Arsip Hapus ({stats.terhapus})</option>
                            </select>

                            <button
                                type="button"
                                onClick={openCreate}
                                className="inline-flex h-8 w-full items-center justify-center gap-1.5 rounded-lg bg-[#09182d] px-3.5 text-xs font-semibold text-white transition hover:bg-slate-800 sm:w-auto"
                            >
                                <Plus className="h-3.5 w-3.5" />
                                <span>Tambah Poster</span>
                            </button>
                        </div>
                    </div>
                </div>

                <div className="min-h-0 flex-1 overflow-y-auto">
                    <table className="hidden w-full border-collapse text-left text-xs md:table">
                        <thead className="sticky top-0 z-10 border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                            <tr>
                                <th className="w-12 px-4 py-2.5 text-center">No</th>
                                <th className="px-4 py-2.5">Poster &amp; Informasi</th>
                                <th className="w-40 px-4 py-2.5">Tanggal Dibuat</th>
                                <th className="w-32 px-4 py-2.5">Status</th>
                                <th className="w-20 px-4 py-2.5 text-right">Aksi</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200/80">
                            {filtered.map((item, idx) => {
                                const isTrashed = Boolean(item.deleted_at);
                                return (
                                    <tr key={item.id} className={isTrashed ? 'bg-slate-50/70 text-slate-500' : 'hover:bg-slate-50/70'}>
                                        <td className="px-4 py-3 text-center font-mono text-xs text-slate-500">
                                            {idx + 1}
                                        </td>

                                        <td className="px-4 py-3">
                                            <div className="flex items-center gap-3">
                                                <button
                                                    type="button"
                                                    onClick={() => setPreviewItem(item)}
                                                    className="h-11 w-11 shrink-0 overflow-hidden rounded-md border border-slate-200 bg-slate-100"
                                                    title="Klik untuk pratinjau"
                                                >
                                                    <img
                                                        src={resolvePosterSrc(item.gambar, item.updated_at)}
                                                        alt={item.judul}
                                                        className="h-full w-full object-cover"
                                                    />
                                                </button>
                                                <div className="min-w-0 flex-1">
                                                    <p className="truncate font-semibold text-slate-900">{item.judul}</p>
                                                    {item.tautan ? (
                                                        <a
                                                            href={item.tautan}
                                                            target="_blank"
                                                            rel="noopener noreferrer"
                                                            className="mt-0.5 inline-flex max-w-md items-center gap-1 truncate text-[11px] text-slate-600 hover:text-slate-900 hover:underline"
                                                        >
                                                            <span className="truncate">{item.tautan}</span>
                                                            <ExternalLink className="h-3 w-3 shrink-0" />
                                                        </a>
                                                    ) : (
                                                        <p className="mt-0.5 truncate text-[11px] text-slate-500">
                                                            {item.deskripsi || 'Tanpa tautan tujuan'}
                                                        </p>
                                                    )}
                                                </div>
                                            </div>
                                        </td>

                                        <td className="whitespace-nowrap px-4 py-3 font-mono text-[11px] text-slate-600">
                                            {item.created_at_label || '-'}
                                        </td>

                                        <td className="whitespace-nowrap px-4 py-3">
                                            <StatusBadge status={item.status_tayang} />
                                        </td>

                                        <td className="whitespace-nowrap px-4 py-3 text-right">
                                            <button
                                                type="button"
                                                aria-label="Menu Aksi"
                                                onClick={(e) => handleOpenMenu(e, item)}
                                                className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                                            >
                                                <MoreHorizontal className="h-4 w-4" />
                                            </button>
                                        </td>
                                    </tr>
                                );
                            })}

                            {!filtered.length && (
                                <tr>
                                    <td colSpan={5} className="px-4 py-12 text-center">
                                        <p className="text-xs font-semibold text-slate-700">Tidak ada data poster promosi</p>
                                        <p className="mt-1 text-[11px] text-slate-500">
                                            Gunakan tombol Tambah Poster untuk menambahkan materi promosi baru.
                                        </p>
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>

                    <div className="divide-y divide-slate-200/80 md:hidden">
                        {filtered.map((item) => (
                            <div key={item.id} className="flex items-center justify-between gap-3 px-4 py-3">
                                <div className="flex min-w-0 flex-1 items-center gap-3">
                                    <button
                                        type="button"
                                        onClick={() => setPreviewItem(item)}
                                        className="h-11 w-11 shrink-0 overflow-hidden rounded-md border border-slate-200 bg-slate-100"
                                    >
                                        <img
                                            src={resolvePosterSrc(item.gambar, item.updated_at)}
                                            alt={item.judul}
                                            className="h-full w-full object-cover"
                                        />
                                    </button>
                                    <div className="min-w-0 flex-1">
                                        <p className="truncate text-xs font-semibold text-slate-900">{item.judul}</p>
                                        <div className="mt-1 flex items-center gap-2">
                                            <StatusBadge status={item.status_tayang} />
                                            <span className="font-mono text-[10px] text-slate-500">{item.created_at_label}</span>
                                        </div>
                                    </div>
                                </div>

                                <button
                                    type="button"
                                    aria-label="Menu Aksi"
                                    onClick={(e) => handleOpenMenu(e, item)}
                                    className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-slate-200 bg-white text-slate-600"
                                >
                                    <MoreHorizontal className="h-4 w-4" />
                                </button>
                            </div>
                        ))}
                    </div>
                </div>
            </div>
        </AuthenticatedLayout>
    );
}

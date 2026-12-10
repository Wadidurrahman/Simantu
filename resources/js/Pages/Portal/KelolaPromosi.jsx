import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Head, router, useForm } from '@inertiajs/react';
import AuthenticatedLayout from '@/Components/Layout/AuthenticatedLayout';
import {
    AlertTriangle,
    CheckCircle2,
    Clock,
    ExternalLink,
    Eye,
    EyeOff,
    ImagePlus,
    Megaphone,
    MoreVertical,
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
        label: 'Ditayangkan',
        badgeClass: 'bg-emerald-50 text-emerald-800 ring-1 ring-inset ring-emerald-200/80',
        dotClass: 'bg-emerald-500',
    },
    nonaktif: {
        label: 'Nonaktif',
        badgeClass: 'bg-slate-100 text-slate-600 ring-1 ring-inset ring-slate-200/80',
        dotClass: 'bg-slate-400',
    },
    terhapus: {
        label: 'Dihapus',
        badgeClass: 'bg-rose-50 text-rose-700 ring-1 ring-inset ring-rose-200/80',
        dotClass: 'bg-rose-500',
    },
};

function StatusBadge({ status }) {
    const meta = STATUS_META[status] || STATUS_META.nonaktif;
    return (
        <span className={`inline-flex items-center gap-1.5 rounded-md px-2 py-0.5 text-[11px] font-semibold ${meta.badgeClass}`}>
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
            className="fixed z-[9980] w-56 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl ring-1 ring-slate-900/5"
        >
            <div className="border-b border-slate-100 bg-slate-50 px-3 py-2">
                <p className="truncate text-xs font-bold text-slate-900">{item.judul}</p>
            </div>

            <div className="divide-y divide-slate-100">
                <div className="space-y-0.5 p-1.5">
                    <button
                        type="button"
                        onClick={() => {
                            onClose();
                            onPreview(item);
                        }}
                        className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50"
                    >
                        <Eye className="h-3.5 w-3.5 text-blue-600" />
                        <span>Pratinjau Pop-up</span>
                    </button>

                    {!isTrashed && (
                        <button
                            type="button"
                            onClick={() => onToggleActive(item)}
                            className="flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-left transition hover:bg-slate-50"
                        >
                            <div className="flex items-center gap-2">
                                {item.aktif ? (
                                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                                ) : (
                                    <EyeOff className="h-3.5 w-3.5 text-slate-400" />
                                )}
                                <span className="text-xs font-medium text-slate-700">Status Aktif</span>
                            </div>
                            <span
                                className={`relative inline-flex h-4 w-7 shrink-0 items-center rounded-full p-0.5 transition-colors ${
                                    item.aktif ? 'bg-emerald-600' : 'bg-slate-300'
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

                <div className="space-y-0.5 p-1.5">
                    {!isTrashed ? (
                        <>
                            <button
                                type="button"
                                onClick={() => {
                                    onClose();
                                    onEdit(item);
                                }}
                                className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-blue-50 hover:text-blue-700"
                            >
                                <Pencil className="h-3.5 w-3.5 text-slate-500" />
                                <span>Edit Poster</span>
                            </button>
                            <button
                                type="button"
                                onClick={() => {
                                    onClose();
                                    onDelete(item);
                                }}
                                className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs font-medium text-rose-600 transition hover:bg-rose-50"
                            >
                                <Trash2 className="h-3.5 w-3.5" />
                                <span>Hapus Poster</span>
                            </button>
                        </>
                    ) : (
                        <button
                            type="button"
                            onClick={() => {
                                onClose();
                                onRestore(item);
                            }}
                            className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-emerald-700 transition hover:bg-emerald-50"
                        >
                            <RotateCcw className="h-3.5 w-3.5" />
                            <span>Pulihkan Poster</span>
                        </button>
                    )}
                </div>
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
            setClientError('Gambar poster wajib diunggah terlebih dahulu.');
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
        const menuWidth = 224;
        const menuHeight = 190;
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
                        className="fixed inset-0 z-[9990] flex items-end justify-center bg-slate-950/60 p-0 backdrop-blur-xs sm:items-center sm:p-4"
                    >
                        <div
                            onClick={(e) => e.stopPropagation()}
                            className="flex max-h-[94dvh] w-full flex-col overflow-hidden rounded-t-2xl border border-slate-200 bg-white shadow-2xl sm:max-h-[90vh] sm:max-w-xl sm:rounded-2xl"
                        >
                            <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-5 py-3.5 sm:px-6">
                                <div className="flex items-center gap-3">
                                    <div className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-blue-700 text-white">
                                        <Megaphone className="h-4 w-4" />
                                    </div>
                                    <div>
                                        <h3 className="text-sm font-bold text-slate-900">
                                            {editingItem ? 'Edit Pop-up Promosi' : 'Tambah Pop-up Promosi'}
                                        </h3>
                                        <p className="text-[11px] text-slate-500">
                                            Poster tampil bergantian (queue) satu kali per sesi browser pengunjung.
                                        </p>
                                    </div>
                                </div>
                                <button
                                    type="button"
                                    disabled={processing}
                                    onClick={() => setModalOpen(false)}
                                    className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-200/70 hover:text-slate-700"
                                >
                                    <X className="h-4 w-4" />
                                </button>
                            </div>

                            <form onSubmit={handleSubmit} className="flex flex-1 flex-col overflow-hidden">
                                <div className="flex-1 space-y-3.5 overflow-y-auto px-5 py-4 text-xs sm:px-6">
                                    {clientError && (
                                        <div className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-rose-800">
                                            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
                                            <span className="font-medium leading-relaxed">{clientError}</span>
                                        </div>
                                    )}

                                    <div>
                                        <label className="mb-1 block font-semibold text-slate-800">
                                            Judul Promosi <span className="text-rose-600">*</span>
                                        </label>
                                        <input
                                            type="text"
                                            required
                                            value={data.judul}
                                            onChange={(e) => setData('judul', e.target.value)}
                                            placeholder="Contoh: Unduh Aplikasi KOPRODA di Play Store"
                                            className="h-9 w-full rounded-lg border-slate-300 text-xs text-slate-900 focus:border-blue-600 focus:ring-blue-600"
                                        />
                                        {errors.judul && <p className="mt-1 text-[11px] font-medium text-rose-600">{errors.judul}</p>}
                                    </div>

                                    <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3">
                                        <label className="mb-2 block font-semibold text-slate-800">
                                            Gambar Poster {editingItem ? '(Opsional jika tidak diganti)' : <span className="text-rose-600">*</span>}
                                        </label>

                                        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                                            <div className="flex h-24 w-24 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-slate-200 bg-white">
                                                {previewPoster ? (
                                                    <img src={previewPoster} alt="Pratinjau Poster" className="h-full w-full object-contain" />
                                                ) : (
                                                    <ImagePlus className="h-6 w-6 text-slate-400" />
                                                )}
                                            </div>

                                            <div className="flex-1 space-y-1.5">
                                                <input
                                                    type="file"
                                                    accept="image/jpeg,image/png,image/webp"
                                                    onChange={handleFileChange}
                                                    className="block w-full text-[11px] text-slate-600 file:mr-2.5 file:cursor-pointer file:rounded-lg file:border-0 file:bg-blue-700 file:px-3 file:py-1.5 file:font-semibold file:text-white hover:file:bg-blue-800"
                                                />
                                                <p className="text-[11px] text-slate-500">
                                                    Format JPG, JPEG, PNG, atau WebP. Maksimal 5 MB.
                                                </p>
                                            </div>
                                        </div>
                                        {errors.gambar && <p className="mt-1.5 text-[11px] font-medium text-rose-600">{errors.gambar}</p>}
                                    </div>

                                    <div>
                                        <label className="mb-1 block font-semibold text-slate-800">
                                            Tautan Tujuan (Opsional)
                                        </label>
                                        <input
                                            type="url"
                                            value={data.tautan}
                                            onChange={(e) => setData('tautan', e.target.value)}
                                            placeholder="https://play.google.com/store/apps/..."
                                            className="h-9 w-full rounded-lg border-slate-300 text-xs text-slate-900 focus:border-blue-600 focus:ring-blue-600"
                                        />
                                        {errors.tautan && <p className="mt-1 text-[11px] font-medium text-rose-600">{errors.tautan}</p>}
                                    </div>

                                    <div>
                                        <label className="mb-1 block font-semibold text-slate-800">
                                            Catatan Internal (Opsional)
                                        </label>
                                        <textarea
                                            rows={2}
                                            value={data.deskripsi}
                                            onChange={(e) => setData('deskripsi', e.target.value)}
                                            placeholder="Keterangan singkat untuk admin..."
                                            className="w-full rounded-lg border-slate-300 text-xs text-slate-900 focus:border-blue-600 focus:ring-blue-600"
                                        />
                                    </div>

                                    <label className="flex cursor-pointer items-center justify-between rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 hover:bg-slate-50">
                                        <div>
                                            <span className="block font-semibold text-slate-800">Aktifkan Penayangan</span>
                                            <span className="text-[11px] text-slate-500">
                                                Poster akan tampil pada pop-up halaman utama portal.
                                            </span>
                                        </div>
                                        <input
                                            type="checkbox"
                                            checked={Boolean(data.aktif)}
                                            onChange={(e) => setData('aktif', e.target.checked)}
                                            className="h-4 w-4 rounded border-slate-300 text-blue-700 focus:ring-blue-600"
                                        />
                                    </label>
                                </div>

                                <div className="flex flex-col-reverse gap-2 border-t border-slate-200 bg-slate-50 px-5 py-3 sm:flex-row sm:justify-end sm:px-6">
                                    <button
                                        type="button"
                                        disabled={processing}
                                        onClick={() => setModalOpen(false)}
                                        className="inline-flex h-9 w-full items-center justify-center rounded-lg border border-slate-300 bg-white px-4 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 sm:w-auto"
                                    >
                                        Batal
                                    </button>
                                    <button
                                        type="submit"
                                        disabled={processing}
                                        className="inline-flex h-9 w-full items-center justify-center rounded-lg bg-blue-700 px-5 text-xs font-semibold text-white transition hover:bg-blue-800 disabled:opacity-60 sm:w-auto"
                                    >
                                        {processing ? 'Menyimpan...' : editingItem ? 'Simpan Perubahan' : 'Simpan Poster'}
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
                        className="fixed inset-0 z-[9995] flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-xs"
                    >
                        <div onClick={(e) => e.stopPropagation()} className="relative flex max-h-[90vh] max-w-lg flex-col items-center">
                            <button
                                type="button"
                                aria-label="Tutup pratinjau"
                                onClick={() => setPreviewItem(null)}
                                className="absolute -right-2 -top-2 z-10 grid h-9 w-9 place-items-center rounded-full border border-slate-200 bg-white text-slate-800 shadow-lg transition hover:bg-orange-500 hover:text-white"
                            >
                                <X className="h-4 w-4" />
                            </button>

                            <div className="overflow-hidden rounded-2xl border border-white/15 bg-slate-900 shadow-2xl">
                                <img
                                    src={resolvePosterSrc(previewItem.gambar, previewItem.updated_at)}
                                    alt={previewItem.judul}
                                    className="max-h-[75vh] w-auto max-w-full object-contain"
                                />
                            </div>

                            <div className="mt-3 flex items-center gap-2 rounded-full bg-slate-900/90 px-4 py-1.5 text-xs text-white ring-1 ring-white/15">
                                <span className="font-semibold">{previewItem.judul}</span>
                                {previewItem.tautan && (
                                    <a
                                        href={previewItem.tautan}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="inline-flex items-center gap-1 font-bold text-orange-400 hover:underline"
                                    >
                                        <span>Buka Tautan</span>
                                        <ExternalLink className="h-3 w-3" />
                                    </a>
                                )}
                            </div>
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
                        className="fixed inset-0 z-[9995] flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
                    >
                        <div onClick={(e) => e.stopPropagation()} className="w-full max-w-md overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">
                            <div className="p-6 text-center">
                                <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl bg-rose-100 text-rose-600">
                                    <Trash2 className="h-5 w-5" />
                                </div>
                                <h3 className="mt-3 text-sm font-bold text-slate-900">Hapus Poster Promosi?</h3>
                                <p className="mt-1 text-xs leading-relaxed text-slate-600">
                                    Poster <span className="font-bold text-slate-900">"{deleteTarget.judul}"</span> akan disembunyikan dari portal dan masih dapat dipulihkan dari filter terhapus.
                                </p>
                            </div>
                            <div className="flex flex-col-reverse gap-2 border-t border-slate-100 bg-slate-50 px-5 py-3 sm:flex-row sm:justify-end">
                                <button
                                    type="button"
                                    disabled={deleting}
                                    onClick={() => setDeleteTarget(null)}
                                    className="inline-flex h-9 w-full items-center justify-center rounded-lg border border-slate-300 bg-white px-4 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 sm:w-auto"
                                >
                                    Batal
                                </button>
                                <button
                                    type="button"
                                    disabled={deleting}
                                    onClick={confirmDelete}
                                    className="inline-flex h-9 w-full items-center justify-center rounded-lg bg-rose-600 px-4 text-xs font-semibold text-white transition hover:bg-rose-700 disabled:opacity-60 sm:w-auto"
                                >
                                    {deleting ? 'Menghapus...' : 'Ya, Hapus'}
                                </button>
                            </div>
                        </div>
                    </div>,
                    document.body
                )}

            <div className="flex min-h-[calc(100vh-5.5rem)] flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-2xs lg:h-[calc(100vh-5.5rem)]">
                <div className="shrink-0 border-b border-slate-200 bg-white px-4 py-3">
                    <div className="flex flex-col gap-2.5 lg:flex-row lg:items-center lg:justify-between">
                        <div className="flex flex-wrap items-center gap-2">
                            <div className="relative w-full sm:w-64">
                                <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                                <input
                                    type="search"
                                    value={search}
                                    onChange={(e) => setSearch(e.target.value)}
                                    placeholder="Cari judul atau tautan..."
                                    className="h-8 w-full rounded-lg border-slate-300 pl-8 pr-2.5 text-xs text-slate-800 focus:border-blue-600 focus:ring-blue-600"
                                />
                            </div>

                            <select
                                value={filterStatus}
                                onChange={(e) => setFilterStatus(e.target.value)}
                                className="h-8 rounded-lg border-slate-300 text-xs font-medium text-slate-700 focus:border-blue-600 focus:ring-blue-600"
                            >
                                <option value="active_list">Semua Aktif &amp; Nonaktif ({stats.total})</option>
                                <option value="ditayangkan">Ditayangkan ({stats.tayang})</option>
                                <option value="nonaktif">Nonaktif ({stats.nonaktif})</option>
                                <option value="terhapus">Terhapus ({stats.terhapus})</option>
                            </select>

                            <div className="hidden items-center gap-1.5 pl-1 text-[11px] xl:flex">
                                <span className="rounded-md bg-emerald-50 px-2 py-1 font-semibold text-emerald-700">
                                    Ditayangkan {stats.tayang}
                                </span>
                                <span className="rounded-md bg-slate-100 px-2 py-1 font-semibold text-slate-700">
                                    Mode Queue · 1x / Sesi
                                </span>
                            </div>
                        </div>

                        <button
                            type="button"
                            onClick={openCreate}
                            className="inline-flex h-8 w-full shrink-0 items-center justify-center gap-1.5 rounded-lg bg-blue-700 px-3.5 text-xs font-semibold text-white transition hover:bg-blue-800 sm:w-auto"
                        >
                            <Plus className="h-3.5 w-3.5" />
                            <span>Tambah Poster</span>
                        </button>
                    </div>
                </div>

                <div className="min-h-0 flex-1 overflow-y-auto">
                    <table className="hidden w-full border-collapse text-left text-xs md:table">
                        <thead className="sticky top-0 z-10 border-b border-slate-200 bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-600">
                            <tr>
                                <th className="w-14 px-3.5 py-2.5 text-center">No</th>
                                <th className="px-3.5 py-2.5">Poster &amp; Judul</th>
                                <th className="w-44 px-3.5 py-2.5">Dibuat</th>
                                <th className="w-36 px-3.5 py-2.5">Status</th>
                                <th className="w-24 px-3.5 py-2.5 text-right">Aksi</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                            {filtered.map((item, idx) => {
                                const isTrashed = Boolean(item.deleted_at);
                                return (
                                    <tr key={item.id} className={isTrashed ? 'bg-rose-50/30' : 'transition hover:bg-slate-50/80'}>
                                        <td className="px-3.5 py-2.5 text-center">
                                            <span className="inline-flex h-6 min-w-[24px] items-center justify-center rounded-md bg-slate-100 px-1.5 font-mono text-[11px] font-bold text-slate-700">
                                                {idx + 1}
                                            </span>
                                        </td>

                                        <td className="px-3.5 py-2.5">
                                            <div className="flex items-center gap-3">
                                                <button
                                                    type="button"
                                                    onClick={() => setPreviewItem(item)}
                                                    className="group relative h-12 w-12 shrink-0 overflow-hidden rounded-lg border border-slate-200 bg-slate-100"
                                                    title="Klik untuk pratinjau"
                                                >
                                                    <img
                                                        src={resolvePosterSrc(item.gambar, item.updated_at)}
                                                        alt={item.judul}
                                                        className="h-full w-full object-cover transition group-hover:scale-105"
                                                    />
                                                </button>
                                                <div className="min-w-0 flex-1">
                                                    <p className="truncate font-bold text-slate-900">{item.judul}</p>
                                                    {item.tautan ? (
                                                        <a
                                                            href={item.tautan}
                                                            target="_blank"
                                                            rel="noopener noreferrer"
                                                            className="mt-0.5 inline-flex max-w-md items-center gap-1 truncate font-mono text-[11px] text-blue-700 hover:underline"
                                                        >
                                                            <span className="truncate">{item.tautan}</span>
                                                            <ExternalLink className="h-3 w-3 shrink-0" />
                                                        </a>
                                                    ) : (
                                                        <p className="mt-0.5 text-[11px] text-slate-400">
                                                            {item.deskripsi || 'Tanpa tautan tujuan'}
                                                        </p>
                                                    )}
                                                </div>
                                            </div>
                                        </td>

                                        <td className="whitespace-nowrap px-3.5 py-2.5 text-[11px] text-slate-600">
                                            <div className="inline-flex items-center gap-1">
                                                <Clock className="h-3 w-3 text-slate-400" />
                                                <span>{item.created_at_label || '-'}</span>
                                            </div>
                                        </td>

                                        <td className="whitespace-nowrap px-3.5 py-2.5">
                                            <StatusBadge status={item.status_tayang} />
                                        </td>

                                        <td className="whitespace-nowrap px-3.5 py-2.5 text-right">
                                            <div className="inline-flex items-center gap-1">
                                                <button
                                                    type="button"
                                                    onClick={() => setPreviewItem(item)}
                                                    title="Pratinjau"
                                                    className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition hover:bg-slate-50 hover:text-blue-700"
                                                >
                                                    <Eye className="h-3.5 w-3.5" />
                                                </button>
                                                <button
                                                    type="button"
                                                    aria-label="Menu Aksi"
                                                    onClick={(e) => handleOpenMenu(e, item)}
                                                    className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition hover:bg-slate-50 hover:text-slate-900"
                                                >
                                                    <MoreVertical className="h-3.5 w-3.5" />
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                );
                            })}

                            {!filtered.length && (
                                <tr>
                                    <td colSpan={5} className="px-4 py-12 text-center">
                                        <p className="text-xs font-semibold text-slate-700">Belum ada poster promosi</p>
                                        <p className="mt-1 text-[11px] text-slate-500">
                                            Klik Tambah Poster untuk membuat pop-up promosi baru di halaman utama portal.
                                        </p>
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>

                    <div className="divide-y divide-slate-100 md:hidden">
                        {filtered.map((item) => (
                            <div key={item.id} className="flex items-start justify-between gap-2.5 px-3.5 py-3">
                                <div className="flex min-w-0 flex-1 items-start gap-2.5">
                                    <button
                                        type="button"
                                        onClick={() => setPreviewItem(item)}
                                        className="h-12 w-12 shrink-0 overflow-hidden rounded-lg border border-slate-200 bg-slate-100"
                                    >
                                        <img
                                            src={resolvePosterSrc(item.gambar, item.updated_at)}
                                            alt={item.judul}
                                            className="h-full w-full object-cover"
                                        />
                                    </button>
                                    <div className="min-w-0 flex-1">
                                        <p className="truncate text-xs font-bold text-slate-900">{item.judul}</p>
                                        <div className="mt-1.5">
                                            <StatusBadge status={item.status_tayang} />
                                        </div>
                                    </div>
                                </div>

                                <button
                                    type="button"
                                    aria-label="Menu Aksi"
                                    onClick={(e) => handleOpenMenu(e, item)}
                                    className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600"
                                >
                                    <MoreVertical className="h-3.5 w-3.5" />
                                </button>
                            </div>
                        ))}
                    </div>
                </div>
            </div>
        </AuthenticatedLayout>
    );
}

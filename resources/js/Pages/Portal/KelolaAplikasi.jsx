import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Head, router, useForm } from '@inertiajs/react';
import AuthenticatedLayout from '@/Components/Layout/AuthenticatedLayout';
import {
    AlertTriangle,
    AppWindow,
    Building2,
    Check,
    CheckCircle2,
    Copy,
    ExternalLink,
    Eye,
    EyeOff,
    ImagePlus,
    MoreVertical,
    Pencil,
    Plus,
    RotateCcw,
    Search,
    ShieldCheck,
    Trash2,
    Wrench,
    X,
} from 'lucide-react';

const CATEGORY_META = {
    internal: {
        label: 'Tools Internal',
        badgeClass: 'bg-sky-50 text-sky-900 ring-1 ring-inset ring-sky-200/80',
        Icon: Building2,
    },
    official: {
        label: 'Official BPS',
        badgeClass: 'bg-amber-50 text-amber-900 ring-1 ring-inset ring-amber-200/80',
        Icon: ShieldCheck,
    },
};

const DEFAULT_LOGO = '/logoBPS.webp';

const getZiggyRoute = (name, params) => {
    if (typeof window !== 'undefined' && typeof window.route === 'function') {
        return window.route(name, params);
    }
    return '#';
};

const resolveLogoSrc = (logo, version) => {
    const raw = (logo || '').trim();
    if (!raw) return DEFAULT_LOGO;
    if (raw.startsWith('blob:') || raw.startsWith('data:') || !version) return raw;
    const separator = raw.includes('?') ? '&' : '?';
    return `${raw}${separator}v=${encodeURIComponent(version)}`;
};

const formatDisplayUrl = (url) => {
    if (!url) return '';
    return url.replace(/^https?:\/\//i, '').replace(/\/$/, '');
};

function LogoAvatar({ src, name, sizeClass = 'h-9 w-9 rounded-lg' }) {
    const [imgError, setImgError] = useState(false);

    useEffect(() => {
        setImgError(false);
    }, [src]);

    if (!src || imgError) {
        return (
            <div
                className={`grid shrink-0 place-items-center border border-slate-200 bg-slate-100 font-bold text-slate-700 ${sizeClass}`}
            >
                {(name || 'AP').slice(0, 2).toUpperCase()}
            </div>
        );
    }

    return (
        <div
            className={`grid shrink-0 place-items-center overflow-hidden border border-slate-200 bg-white ${sizeClass}`}
        >
            <img
                src={src}
                alt={name || 'Logo'}
                onError={() => setImgError(true)}
                className="h-full w-full object-contain p-1"
            />
        </div>
    );
}

function CategoryBadge({ category, compact = false }) {
    const meta = CATEGORY_META[category] || {
        label: category,
        badgeClass: 'bg-slate-100 text-slate-700 ring-1 ring-inset ring-slate-200',
        Icon: Building2,
    };
    const Icon = meta.Icon;

    return (
        <span
            className={`inline-flex items-center gap-1 rounded-md font-semibold ${meta.badgeClass} ${
                compact ? 'px-1.5 py-0.5 text-[10px]' : 'px-2 py-0.5 text-[11px]'
            }`}
        >
            <Icon className={compact ? 'h-2.5 w-2.5' : 'h-3 w-3'} />
            <span>{meta.label}</span>
        </span>
    );
}

function StatusBadges({ item, compact = false }) {
    const isActive = Boolean(item.is_active);
    const isDev = Boolean(item.is_maintenance);
    const sizeCls = compact ? 'px-1.5 py-0.5 text-[10px]' : 'px-2 py-0.5 text-[11px]';

    return (
        <div className="flex flex-wrap items-center gap-1">
            <span
                className={`inline-flex items-center gap-1 rounded-md font-semibold ${sizeCls} ${
                    isActive
                        ? 'bg-emerald-50 text-emerald-800 ring-1 ring-inset ring-emerald-200/80'
                        : 'bg-slate-100 text-slate-600 ring-1 ring-inset ring-slate-200/80'
                }`}
            >
                <span className={`h-1.5 w-1.5 rounded-full ${isActive ? 'bg-emerald-500' : 'bg-slate-400'}`} />
                <span>{isActive ? 'Tayang' : 'Sembunyi'}</span>
            </span>

            {isDev && (
                <span
                    className={`inline-flex items-center gap-1 rounded-md font-semibold ring-1 ring-inset ${sizeCls} ${
                        isActive
                            ? 'bg-amber-50 text-amber-800 ring-amber-200/80'
                            : 'bg-amber-50/50 text-amber-700/80 ring-amber-200/60'
                    }`}
                >
                    <Wrench className={compact ? 'h-2.5 w-2.5 text-amber-600' : 'h-3 w-3 text-amber-600'} />
                    <span>Develop</span>
                </span>
            )}
        </div>
    );
}

function ActionDropdownMenu({
    menuState,
    copiedId,
    onClose,
    onToggleActive,
    onToggleMaintenance,
    onCopyUrl,
    onEdit,
    onDelete,
}) {
    const menuRef = useRef(null);

    useEffect(() => {
        if (!menuState) return;

        const handleOutside = (e) => {
            if (menuRef.current && !menuRef.current.contains(e.target)) {
                onClose();
            }
        };

        const handleEsc = (e) => {
            if (e.key === 'Escape') onClose();
        };

        const handleViewportChange = () => onClose();

        document.addEventListener('mousedown', handleOutside);
        window.addEventListener('keydown', handleEsc);
        window.addEventListener('scroll', handleViewportChange, true);
        window.addEventListener('resize', handleViewportChange);

        return () => {
            document.removeEventListener('mousedown', handleOutside);
            window.removeEventListener('keydown', handleEsc);
            window.removeEventListener('scroll', handleViewportChange, true);
            window.removeEventListener('resize', handleViewportChange);
        };
    }, [menuState, onClose]);

    if (!menuState || typeof document === 'undefined') return null;

    const { item, top, left } = menuState;
    const isCopied = copiedId === item.id;

    return createPortal(
        <div
            ref={menuRef}
            role="menu"
            style={{ top: `${top}px`, left: `${left}px` }}
            className="fixed z-[9980] w-60 origin-top-right overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl ring-1 ring-slate-900/5"
        >
            <div className="border-b border-slate-100 bg-slate-50 px-3 py-2">
                <p className="truncate text-xs font-bold text-slate-900">{item.name}</p>
            </div>

            <div className="divide-y divide-slate-100">
                <div className="space-y-0.5 p-1.5">
                    <button
                        type="button"
                        role="menuitem"
                        onClick={() => onToggleActive(item)}
                        className="flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-left transition hover:bg-slate-50"
                    >
                        <div className="flex items-center gap-2">
                            {item.is_active ? (
                                <Eye className="h-3.5 w-3.5 text-emerald-600" />
                            ) : (
                                <EyeOff className="h-3.5 w-3.5 text-slate-400" />
                            )}
                            <span className="text-xs font-medium text-slate-700">Tampil di Portal</span>
                        </div>

                        <span
                            className={`relative inline-flex h-4 w-7 shrink-0 items-center rounded-full p-0.5 transition-colors duration-200 ${
                                item.is_active ? 'bg-emerald-600' : 'bg-slate-300'
                            }`}
                        >
                            <span
                                className={`h-3 w-3 transform rounded-full bg-white shadow-2xs transition-transform duration-200 ${
                                    item.is_active ? 'translate-x-3' : 'translate-x-0'
                                }`}
                            />
                        </span>
                    </button>

                    <button
                        type="button"
                        role="menuitem"
                        onClick={() => onToggleMaintenance(item)}
                        className="flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-left transition hover:bg-slate-50"
                    >
                        <div className="flex items-center gap-2">
                            {item.is_maintenance ? (
                                <Wrench className="h-3.5 w-3.5 text-amber-600" />
                            ) : (
                                <CheckCircle2 className="h-3.5 w-3.5 text-sky-600" />
                            )}
                            <span className="text-xs font-medium text-slate-700">Masa Pengembangan</span>
                        </div>

                        <span
                            className={`relative inline-flex h-4 w-7 shrink-0 items-center rounded-full p-0.5 transition-colors duration-200 ${
                                item.is_maintenance ? 'bg-amber-500' : 'bg-slate-300'
                            }`}
                        >
                            <span
                                className={`h-3 w-3 transform rounded-full bg-white shadow-2xs transition-transform duration-200 ${
                                    item.is_maintenance ? 'translate-x-3' : 'translate-x-0'
                                }`}
                            />
                        </span>
                    </button>
                </div>

                <div className="space-y-0.5 p-1.5">
                    {item.url && (
                        <button
                            type="button"
                            role="menuitem"
                            onClick={() => onCopyUrl(item)}
                            className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50"
                        >
                            {isCopied ? (
                                <>
                                    <Check className="h-3.5 w-3.5 text-emerald-600" />
                                    <span className="font-semibold text-emerald-700">Tautan Tersalin</span>
                                </>
                            ) : (
                                <>
                                    <Copy className="h-3.5 w-3.5 text-slate-500" />
                                    <span>Salin Tautan URL</span>
                                </>
                            )}
                        </button>
                    )}

                    <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                            onClose();
                            onEdit(item);
                        }}
                        className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-blue-50 hover:text-blue-700"
                    >
                        <Pencil className="h-3.5 w-3.5 text-slate-500" />
                        <span>Edit Aplikasi</span>
                    </button>

                    <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                            onClose();
                            onDelete(item);
                        }}
                        className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs font-medium text-rose-600 transition hover:bg-rose-50"
                    >
                        <Trash2 className="h-3.5 w-3.5" />
                        <span>Hapus Aplikasi</span>
                    </button>
                </div>
            </div>
        </div>,
        document.body
    );
}

export default function KelolaAplikasi({ aplikasi = [] }) {
    const [search, setSearch] = useState('');
    const [filterCat, setFilterCat] = useState('all');
    const [filterStatus, setFilterStatus] = useState('all');
    const [modalOpen, setModalOpen] = useState(false);
    const [editingItem, setEditingItem] = useState(null);
    const [deleteTarget, setDeleteTarget] = useState(null);
    const [deleting, setDeleting] = useState(false);
    const [previewLogo, setPreviewLogo] = useState(DEFAULT_LOGO);
    const [clientError, setClientError] = useState('');
    const [activeMenu, setActiveMenu] = useState(null);
    const [copiedId, setCopiedId] = useState(null);

    const blobUrlRef = useRef(null);
    const copyTimerRef = useRef(null);

    const revokeBlobPreview = useCallback(() => {
        if (blobUrlRef.current) {
            URL.revokeObjectURL(blobUrlRef.current);
            blobUrlRef.current = null;
        }
    }, []);

    useEffect(() => {
        return () => {
            revokeBlobPreview();
            if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
        };
    }, [revokeBlobPreview]);

    const { data, setData, post, processing, errors, reset, clearErrors } = useForm({
        name: '',
        category: 'internal',
        description: '',
        url: '',
        external: true,
        is_active: true,
        is_maintenance: false,
        maintenance_note: '',
        urutan: 1,
        logo_url: DEFAULT_LOGO,
        logo_file: null,
    });

    const stats = useMemo(() => {
        let aktif = 0;
        let develop = 0;
        let internal = 0;
        let official = 0;

        for (const item of aplikasi) {
            if (item.is_active) aktif += 1;
            if (item.is_maintenance) develop += 1;
            if (item.category === 'internal') internal += 1;
            if (item.category === 'official') official += 1;
        }

        return {
            total: aplikasi.length,
            aktif,
            sembunyi: aplikasi.length - aktif,
            develop,
            internal,
            official,
        };
    }, [aplikasi]);

    const filtered = useMemo(() => {
        const kw = search.trim().toLowerCase();
        return aplikasi.filter((item) => {
            if (filterCat !== 'all' && item.category !== filterCat) return false;
            if (filterStatus === 'aktif' && !item.is_active) return false;
            if (filterStatus === 'sembunyi' && item.is_active) return false;
            if (filterStatus === 'develop' && !item.is_maintenance) return false;
            if (!kw) return true;
            return [item.name, item.description, item.url]
                .filter(Boolean)
                .join(' ')
                .toLowerCase()
                .includes(kw);
        });
    }, [aplikasi, search, filterCat, filterStatus]);

    useEffect(() => {
        if (!activeMenu) return;
        const freshItem = aplikasi.find((a) => a.id === activeMenu.item.id);
        if (freshItem) {
            setActiveMenu((prev) => (prev ? { ...prev, item: freshItem } : null));
        } else {
            setActiveMenu(null);
        }
    }, [aplikasi, activeMenu?.item?.id]);

    useEffect(() => {
        if (!modalOpen && !deleteTarget) return;

        const handleKeyDown = (e) => {
            if (e.key === 'Escape' && !processing && !deleting) {
                revokeBlobPreview();
                setModalOpen(false);
                setDeleteTarget(null);
            }
        };

        document.body.style.overflow = 'hidden';
        window.addEventListener('keydown', handleKeyDown);
        return () => {
            document.body.style.overflow = '';
            window.removeEventListener('keydown', handleKeyDown);
        };
    }, [modalOpen, deleteTarget, processing, deleting, revokeBlobPreview]);

    const closeFormModal = () => {
        if (processing) return;
        revokeBlobPreview();
        setModalOpen(false);
    };

    const handleOpenActionMenu = (e, item) => {
        e.stopPropagation();
        if (activeMenu?.item?.id === item.id) {
            setActiveMenu(null);
            return;
        }

        const rect = e.currentTarget.getBoundingClientRect();
        const menuWidth = 240;
        const menuHeight = item.url ? 225 : 190;
        const spaceBelow = window.innerHeight - rect.bottom;

        const top = spaceBelow < menuHeight && rect.top > menuHeight ? rect.top - menuHeight - 6 : rect.bottom + 6;
        const left = Math.max(12, Math.min(rect.right - menuWidth, window.innerWidth - menuWidth - 12));

        setActiveMenu({ item, top, left });
    };

    const handleCopyUrl = async (item) => {
        if (!item?.url) return;
        const fullUrl = item.url.startsWith('http')
            ? item.url
            : `${window.location.origin}${item.url.startsWith('/') ? '' : '/'}${item.url}`;
        try {
            await navigator.clipboard.writeText(fullUrl);
            setCopiedId(item.id);
            if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
            copyTimerRef.current = setTimeout(() => {
                setCopiedId((prev) => (prev === item.id ? null : prev));
                setActiveMenu(null);
            }, 700);
        } catch {
            setCopiedId(null);
        }
    };

    const openCreate = () => {
        setActiveMenu(null);
        revokeBlobPreview();
        setEditingItem(null);
        setClientError('');
        clearErrors();
        reset();
        setPreviewLogo(DEFAULT_LOGO);
        setData({
            name: '',
            category: 'internal',
            description: '',
            url: '',
            external: true,
            is_active: true,
            is_maintenance: false,
            maintenance_note: '',
            urutan: aplikasi.length + 1,
            logo_url: DEFAULT_LOGO,
            logo_file: null,
        });
        setModalOpen(true);
    };

    const openEdit = (item) => {
        setActiveMenu(null);
        revokeBlobPreview();
        setEditingItem(item);
        setClientError('');
        clearErrors();
        const currentLogo = item.logo || DEFAULT_LOGO;
        setPreviewLogo(resolveLogoSrc(currentLogo, item.updated_at));
        setData({
            name: item.name || '',
            category: item.category || 'internal',
            description: item.description || '',
            url: item.url || '',
            external: Boolean(item.external),
            is_active: Boolean(item.is_active),
            is_maintenance: Boolean(item.is_maintenance),
            maintenance_note: item.maintenance_note || '',
            urutan: item.urutan ?? 1,
            logo_url: currentLogo,
            logo_file: null,
        });
        setModalOpen(true);
    };

    const handleFileChange = (e) => {
        const file = e.target.files?.[0] || null;
        revokeBlobPreview();
        setData('logo_file', file);
        if (file) {
            const nextUrl = URL.createObjectURL(file);
            blobUrlRef.current = nextUrl;
            setPreviewLogo(nextUrl);
        } else {
            setPreviewLogo(resolveLogoSrc(data.logo_url));
        }
    };

    const handleLogoUrlChange = (val) => {
        setData('logo_url', val);
        if (!data.logo_file) {
            setPreviewLogo(resolveLogoSrc(val));
        }
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        setClientError('');

        if (
            !data.name.trim() ||
            !data.category ||
            !data.url.trim() ||
            !data.description.trim() ||
            Number(data.urutan) < 1
        ) {
            setClientError('Seluruh kolom bertanda wajib (*) harus diisi lengkap terlebih dahulu.');
            return;
        }

        if (!data.logo_file && !data.logo_url.trim()) {
            setClientError('Logo aplikasi wajib diunggah atau diisi URL/path gambarnya.');
            return;
        }

        if (data.is_maintenance && !data.maintenance_note.trim()) {
            setClientError('Pesan pemberitahuan wajib diisi ketika mode Masa Pengembangan diaktifkan.');
            return;
        }

        const targetRoute = editingItem
            ? getZiggyRoute('portal-aplikasi.update', editingItem.id)
            : getZiggyRoute('portal-aplikasi.store');

        post(targetRoute, {
            forceFormData: true,
            preserveScroll: true,
            onSuccess: () => {
                revokeBlobPreview();
                setModalOpen(false);
                setPreviewLogo(DEFAULT_LOGO);
                reset();
            },
        });
    };

    const handleToggleActive = (item) => {
        router.patch(getZiggyRoute('portal-aplikasi.toggle', item.id), {}, { preserveScroll: true });
    };

    const handleToggleMaintenance = (item) => {
        router.patch(getZiggyRoute('portal-aplikasi.toggle-maintenance', item.id), {}, { preserveScroll: true });
    };

    const confirmDelete = () => {
        if (!deleteTarget) return;
        setDeleting(true);
        router.delete(getZiggyRoute('portal-aplikasi.destroy', deleteTarget.id), {
            preserveScroll: true,
            onSuccess: () => setDeleteTarget(null),
            onFinish: () => setDeleting(false),
        });
    };

    const resetFilters = () => {
        setSearch('');
        setFilterCat('all');
        setFilterStatus('all');
    };

    const hasActiveFilter = search.trim() !== '' || filterCat !== 'all' || filterStatus !== 'all';

    const formModalPortal =
        typeof document !== 'undefined' && modalOpen
            ? createPortal(
                  <div
                      role="dialog"
                      aria-modal="true"
                      onClick={closeFormModal}
                      className="fixed inset-0 z-[9990] flex items-end justify-center bg-slate-950/60 p-0 backdrop-blur-xs sm:items-center sm:p-4"
                  >
                      <div
                          onClick={(e) => e.stopPropagation()}
                          className="flex max-h-[94dvh] w-full flex-col overflow-hidden rounded-t-2xl border border-slate-200 bg-white shadow-2xl sm:max-h-[90vh] sm:max-w-xl sm:rounded-2xl"
                      >
                          <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-5 py-3.5 sm:px-6">
                              <div className="flex items-center gap-3">
                                  <div className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-blue-700 text-white">
                                      <AppWindow className="h-4 w-4" />
                                  </div>
                                  <div>
                                      <h3 className="text-sm font-bold text-slate-900">
                                          {editingItem ? 'Edit Aplikasi Portal' : 'Tambah Aplikasi Portal'}
                                      </h3>
                                      <p className="text-[11px] text-slate-500">
                                          Atur identitas aplikasi, tautan, dan status tampil.
                                      </p>
                                  </div>
                              </div>
                              <button
                                  type="button"
                                  disabled={processing}
                                  onClick={closeFormModal}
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

                                  <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-12">
                                      <div className="sm:col-span-8">
                                          <label className="mb-1 block font-semibold text-slate-800">
                                              Nama Aplikasi <span className="text-rose-600">*</span>
                                          </label>
                                          <input
                                              type="text"
                                              required
                                              value={data.name}
                                              onChange={(e) => setData('name', e.target.value)}
                                              placeholder="Contoh: SIMANTU, FASIH BPS"
                                              className="h-9 w-full rounded-lg border-slate-300 text-xs text-slate-900 focus:border-blue-600 focus:ring-blue-600"
                                          />
                                          {errors.name && (
                                              <p className="mt-1 text-[11px] font-medium text-rose-600">{errors.name}</p>
                                          )}
                                      </div>

                                      <div className="sm:col-span-4">
                                          <label className="mb-1 block font-semibold text-slate-800">
                                              Kategori <span className="text-rose-600">*</span>
                                          </label>
                                          <select
                                              required
                                              value={data.category}
                                              onChange={(e) => setData('category', e.target.value)}
                                              className="h-9 w-full rounded-lg border-slate-300 text-xs font-medium text-slate-900 focus:border-blue-600 focus:ring-blue-600"
                                          >
                                              <option value="internal">Tools Internal</option>
                                              <option value="official">Official BPS Resmi</option>
                                          </select>
                                          {errors.category && (
                                              <p className="mt-1 text-[11px] font-medium text-rose-600">{errors.category}</p>
                                          )}
                                      </div>
                                  </div>

                                  <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-12">
                                      <div className="sm:col-span-8">
                                          <label className="mb-1 block font-semibold text-slate-800">
                                              URL / Tautan <span className="text-rose-600">*</span>
                                          </label>
                                          <input
                                              type="text"
                                              required
                                              value={data.url}
                                              onChange={(e) => setData('url', e.target.value)}
                                              placeholder="https://..."
                                              className="h-9 w-full rounded-lg border-slate-300 text-xs text-slate-900 focus:border-blue-600 focus:ring-blue-600"
                                          />
                                          {errors.url && (
                                              <p className="mt-1 text-[11px] font-medium text-rose-600">{errors.url}</p>
                                          )}
                                      </div>

                                      <div className="sm:col-span-4">
                                          <label className="mb-1 block font-semibold text-slate-800">
                                              Urutan <span className="text-rose-600">*</span>
                                          </label>
                                          <input
                                              type="number"
                                              min="1"
                                              required
                                              value={data.urutan}
                                              onChange={(e) => setData('urutan', e.target.value)}
                                              className="h-9 w-full rounded-lg border-slate-300 text-xs text-slate-900 focus:border-blue-600 focus:ring-blue-600"
                                          />
                                          {errors.urutan && (
                                              <p className="mt-1 text-[11px] font-medium text-rose-600">{errors.urutan}</p>
                                          )}
                                      </div>
                                  </div>

                                  <div>
                                      <label className="mb-1 block font-semibold text-slate-800">
                                          Deskripsi Singkat <span className="text-rose-600">*</span>
                                      </label>
                                      <textarea
                                          rows={2}
                                          required
                                          value={data.description}
                                          onChange={(e) => setData('description', e.target.value)}
                                          placeholder="Deskripsi singkat aplikasi..."
                                          className="w-full rounded-lg border-slate-300 text-xs text-slate-900 focus:border-blue-600 focus:ring-blue-600"
                                      />
                                      {errors.description && (
                                          <p className="mt-1 text-[11px] font-medium text-rose-600">{errors.description}</p>
                                      )}
                                  </div>

                                  <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3">
                                      <div className="mb-2 flex items-center justify-between gap-2">
                                          <label className="block font-semibold text-slate-800">
                                              Logo Aplikasi <span className="text-rose-600">*</span>
                                          </label>
                                          <button
                                              type="button"
                                              onClick={() => {
                                                  revokeBlobPreview();
                                                  setData('logo_file', null);
                                                  setData('logo_url', DEFAULT_LOGO);
                                                  setPreviewLogo(DEFAULT_LOGO);
                                              }}
                                              className="text-[11px] font-semibold text-blue-700 hover:underline"
                                          >
                                              Pakai Logo BPS
                                          </button>
                                      </div>

                                      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                                          {previewLogo ? (
                                              <LogoAvatar src={previewLogo} name={data.name} sizeClass="h-12 w-12 rounded-xl text-sm" />
                                          ) : (
                                              <div className="grid h-12 w-12 shrink-0 place-items-center rounded-xl border border-slate-200 bg-white">
                                                  <ImagePlus className="h-5 w-5 text-slate-400" />
                                              </div>
                                          )}

                                          <div className="flex-1 space-y-1.5">
                                              <input
                                                  type="file"
                                                  accept="image/png,image/jpeg,image/webp,image/gif,image/bmp,image/svg+xml"
                                                  onChange={handleFileChange}
                                                  className="block w-full text-[11px] text-slate-600 file:mr-2.5 file:cursor-pointer file:rounded-lg file:border-0 file:bg-blue-700 file:px-3 file:py-1 file:font-semibold file:text-white hover:file:bg-blue-800"
                                              />
                                              <input
                                                  type="text"
                                                  value={data.logo_url}
                                                  onChange={(e) => handleLogoUrlChange(e.target.value)}
                                                  placeholder="/logoBPS.webp"
                                                  className="h-8 w-full rounded-lg border-slate-300 bg-white text-xs text-slate-800 focus:border-blue-600 focus:ring-blue-600"
                                              />
                                          </div>
                                      </div>
                                      {(errors.logo_file || errors.logo_url) && (
                                          <p className="mt-1.5 text-[11px] font-medium text-rose-600">
                                              {errors.logo_file || errors.logo_url}
                                          </p>
                                      )}
                                  </div>

                                  <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-3">
                                      <div className="flex items-center justify-between gap-3">
                                          <div>
                                              <p className="font-bold text-amber-950">Mode Masa Pengembangan</p>
                                              <p className="text-[11px] text-amber-800">
                                                  Tampilkan popup pemberitahuan saat aplikasi diklik.
                                              </p>
                                          </div>
                                          <button
                                              type="button"
                                              role="switch"
                                              aria-checked={Boolean(data.is_maintenance)}
                                              onClick={() => setData('is_maintenance', !data.is_maintenance)}
                                              className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ${
                                                  data.is_maintenance ? 'bg-amber-600' : 'bg-slate-300'
                                              }`}
                                          >
                                              <span
                                                  className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-xs transition duration-200 ${
                                                      data.is_maintenance ? 'translate-x-5' : 'translate-x-0'
                                                  }`}
                                              />
                                          </button>
                                      </div>

                                      {data.is_maintenance && (
                                          <div className="mt-2.5">
                                              <label className="mb-1 block font-semibold text-amber-950">
                                                  Pesan Popup Pemberitahuan <span className="text-rose-600">*</span>
                                              </label>
                                              <textarea
                                                  rows={2}
                                                  required={Boolean(data.is_maintenance)}
                                                  value={data.maintenance_note}
                                                  onChange={(e) => setData('maintenance_note', e.target.value)}
                                                  placeholder="Pesan pemberitahuan pengembangan..."
                                                  className="w-full rounded-lg border-amber-300 bg-white text-xs text-slate-900 focus:border-amber-500 focus:ring-amber-500"
                                              />
                                              {errors.maintenance_note && (
                                                  <p className="mt-1 text-[11px] font-medium text-rose-600">{errors.maintenance_note}</p>
                                              )}
                                          </div>
                                      )}
                                  </div>

                                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                                      <label className="flex cursor-pointer items-center justify-between rounded-xl border border-slate-200 bg-white px-3 py-2 hover:bg-slate-50">
                                          <span className="font-semibold text-slate-700">Tampil di Portal</span>
                                          <input
                                              type="checkbox"
                                              checked={Boolean(data.is_active)}
                                              onChange={(e) => setData('is_active', e.target.checked)}
                                              className="h-4 w-4 rounded border-slate-300 text-blue-700 focus:ring-blue-600"
                                          />
                                      </label>

                                      <label className="flex cursor-pointer items-center justify-between rounded-xl border border-slate-200 bg-white px-3 py-2 hover:bg-slate-50">
                                          <span className="font-semibold text-slate-700">Buka di Tab Baru</span>
                                          <input
                                              type="checkbox"
                                              checked={Boolean(data.external)}
                                              onChange={(e) => setData('external', e.target.checked)}
                                              className="h-4 w-4 rounded border-slate-300 text-blue-700 focus:ring-blue-600"
                                          />
                                      </label>
                                  </div>
                              </div>

                              <div className="flex flex-col-reverse gap-2 border-t border-slate-200 bg-slate-50 px-5 py-3 sm:flex-row sm:justify-end sm:px-6">
                                  <button
                                      type="button"
                                      disabled={processing}
                                      onClick={closeFormModal}
                                      className="inline-flex h-9 w-full items-center justify-center rounded-lg border border-slate-300 bg-white px-4 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 sm:w-auto"
                                  >
                                      Batal
                                  </button>
                                  <button
                                      type="submit"
                                      disabled={processing}
                                      className="inline-flex h-9 w-full items-center justify-center rounded-lg bg-blue-700 px-5 text-xs font-semibold text-white transition hover:bg-blue-800 disabled:opacity-60 sm:w-auto"
                                  >
                                      {processing ? 'Menyimpan...' : editingItem ? 'Simpan Perubahan' : 'Simpan Aplikasi'}
                                  </button>
                              </div>
                          </form>
                      </div>
                  </div>,
                  document.body
              )
            : null;

    const deleteModalPortal =
        typeof document !== 'undefined' && deleteTarget
            ? createPortal(
                  <div
                      role="dialog"
                      aria-modal="true"
                      onClick={() => !deleting && setDeleteTarget(null)}
                      className="fixed inset-0 z-[9995] flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
                  >
                      <div
                          onClick={(e) => e.stopPropagation()}
                          className="w-full max-w-md overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl"
                      >
                          <div className="p-6 text-center">
                              <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl bg-rose-100 text-rose-600">
                                  <Trash2 className="h-5 w-5" />
                              </div>
                              <h3 className="mt-3 text-sm font-bold text-slate-900">Hapus Aplikasi Portal?</h3>
                              <p className="mt-1 text-xs leading-relaxed text-slate-600">
                                  Aplikasi <span className="font-bold text-slate-900">"{deleteTarget.name}"</span> akan dihapus permanen.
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
              )
            : null;

    return (
        <AuthenticatedLayout>
            <Head title="Pengaturan Portal Aplikasi" />

            {formModalPortal}
            {deleteModalPortal}

            <ActionDropdownMenu
                menuState={activeMenu}
                copiedId={copiedId}
                onClose={() => setActiveMenu(null)}
                onToggleActive={handleToggleActive}
                onToggleMaintenance={handleToggleMaintenance}
                onCopyUrl={handleCopyUrl}
                onEdit={openEdit}
                onDelete={(item) => setDeleteTarget(item)}
            />

            <div className="flex min-h-[calc(100vh-5.5rem)] flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-2xs lg:h-[calc(100vh-5.5rem)]">
                <div className="shrink-0 border-b border-slate-200 bg-white px-4 py-3">
                    <div className="flex flex-col gap-2.5 lg:flex-row lg:items-center lg:justify-between">
                        <div className="flex flex-wrap items-center gap-2">
                            <div className="relative w-full sm:w-60">
                                <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                                <input
                                    type="search"
                                    value={search}
                                    onChange={(e) => setSearch(e.target.value)}
                                    placeholder="Cari aplikasi atau URL..."
                                    className="h-8 w-full rounded-lg border-slate-300 pl-8 pr-2.5 text-xs text-slate-800 focus:border-blue-600 focus:ring-blue-600"
                                />
                            </div>

                            <select
                                value={filterCat}
                                onChange={(e) => setFilterCat(e.target.value)}
                                className="h-8 flex-1 rounded-lg border-slate-300 text-xs font-medium text-slate-700 focus:border-blue-600 focus:ring-blue-600 sm:flex-none"
                            >
                                <option value="all">Semua Kategori ({stats.total})</option>
                                <option value="internal">Internal ({stats.internal})</option>
                                <option value="official">Official ({stats.official})</option>
                            </select>

                            <select
                                value={filterStatus}
                                onChange={(e) => setFilterStatus(e.target.value)}
                                className="h-8 flex-1 rounded-lg border-slate-300 text-xs font-medium text-slate-700 focus:border-blue-600 focus:ring-blue-600 sm:flex-none"
                            >
                                <option value="all">Semua Status</option>
                                <option value="aktif">Tayang ({stats.aktif})</option>
                                <option value="sembunyi">Sembunyi ({stats.sembunyi})</option>
                                <option value="develop">Develop ({stats.develop})</option>
                            </select>

                            {hasActiveFilter && (
                                <button
                                    type="button"
                                    onClick={resetFilters}
                                    className="inline-flex h-8 items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 text-[11px] font-semibold text-slate-600 transition hover:bg-slate-100 hover:text-slate-900"
                                >
                                    <RotateCcw className="h-3 w-3" />
                                    <span>Reset</span>
                                </button>
                            )}

                            <div className="hidden items-center gap-1.5 pl-1 text-[11px] xl:flex">
                                <span className="rounded-md bg-slate-100 px-2 py-1 font-semibold text-slate-700">
                                    Total {stats.total}
                                </span>
                                <span className="rounded-md bg-emerald-50 px-2 py-1 font-semibold text-emerald-700">
                                    Tayang {stats.aktif}
                                </span>
                                {stats.develop > 0 && (
                                    <span className="rounded-md bg-amber-50 px-2 py-1 font-semibold text-amber-700">
                                        Develop {stats.develop}
                                    </span>
                                )}
                            </div>
                        </div>

                        <button
                            type="button"
                            onClick={openCreate}
                            className="inline-flex h-8 w-full shrink-0 items-center justify-center gap-1.5 rounded-lg bg-blue-700 px-3.5 text-xs font-semibold text-white transition hover:bg-blue-800 sm:w-auto"
                        >
                            <Plus className="h-3.5 w-3.5" />
                            <span>Tambah Aplikasi</span>
                        </button>
                    </div>
                </div>

                <div className="min-h-0 flex-1 overflow-y-auto">
                    <table className="hidden w-full border-collapse text-left text-xs md:table">
                        <thead className="sticky top-0 z-10 border-b border-slate-200 bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-600">
                            <tr>
                                <th className="w-14 px-3.5 py-2.5 text-center">No</th>
                                <th className="px-3.5 py-2.5">Aplikasi</th>
                                <th className="w-40 px-3.5 py-2.5">Kategori</th>
                                <th className="w-44 px-3.5 py-2.5">Status</th>
                                <th className="w-14 px-3.5 py-2.5 text-right">Aksi</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                            {filtered.map((item) => (
                                <tr
                                    key={item.id}
                                    className={!item.is_active ? 'bg-slate-50/60' : 'transition hover:bg-slate-50/80'}
                                >
                                    <td className="px-3.5 py-2.5 text-center">
                                        <span className="inline-flex h-6 min-w-[24px] items-center justify-center rounded-md bg-slate-100 px-1.5 font-mono text-[11px] font-bold text-slate-700">
                                            {item.urutan}
                                        </span>
                                    </td>
                                    <td className="px-3.5 py-2.5">
                                        <div className="flex items-center gap-2.5">
                                            <LogoAvatar
                                                src={resolveLogoSrc(item.logo, item.updated_at)}
                                                name={item.name}
                                                sizeClass="h-9 w-9 rounded-lg text-xs"
                                            />
                                            <div className="min-w-0 flex-1">
                                                <div className="flex items-center gap-2">
                                                    <span className="truncate font-bold text-slate-900">{item.name}</span>
                                                    {item.url && (
                                                        <a
                                                            href={item.url}
                                                            target={item.external ? '_blank' : undefined}
                                                            rel={item.external ? 'noopener noreferrer' : undefined}
                                                            title={item.url}
                                                            className="inline-flex max-w-[240px] shrink-0 items-center gap-1 rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] font-medium text-slate-600 transition hover:bg-blue-50 hover:text-blue-700"
                                                        >
                                                            <span className="truncate">{formatDisplayUrl(item.url)}</span>
                                                            <ExternalLink className="h-2.5 w-2.5 shrink-0" />
                                                        </a>
                                                    )}
                                                </div>
                                                <p className="mt-0.5 line-clamp-1 max-w-2xl text-[11px] text-slate-500">
                                                    {item.description || 'Belum ada deskripsi singkat'}
                                                </p>
                                            </div>
                                        </div>
                                    </td>
                                    <td className="whitespace-nowrap px-3.5 py-2.5">
                                        <CategoryBadge category={item.category} />
                                    </td>
                                    <td className="whitespace-nowrap px-3.5 py-2.5">
                                        <StatusBadges item={item} />
                                    </td>
                                    <td className="whitespace-nowrap px-3.5 py-2.5 text-right">
                                        <button
                                            type="button"
                                            aria-label="Menu Aksi"
                                            onClick={(e) => handleOpenActionMenu(e, item)}
                                            className={`relative inline-flex h-7 w-7 items-center justify-center rounded-lg border transition ${
                                                activeMenu?.item?.id === item.id
                                                    ? 'border-blue-300 bg-blue-50 text-blue-700'
                                                    : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900'
                                            }`}
                                        >
                                            <MoreVertical className="h-3.5 w-3.5" />
                                            {Boolean(item.is_maintenance) && (
                                                <span className="absolute -right-0.5 -top-0.5 h-2 w-2 rounded-full bg-amber-500 ring-2 ring-white" />
                                            )}
                                        </button>
                                    </td>
                                </tr>
                            ))}

                            {!filtered.length && (
                                <tr>
                                    <td colSpan={5} className="px-4 py-12 text-center">
                                        <p className="text-xs font-semibold text-slate-700">Tidak ada aplikasi ditemukan</p>
                                        <p className="mt-1 text-[11px] text-slate-500">
                                            Ubah filter pencarian atau klik Tambah Aplikasi untuk menambah data.
                                        </p>
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>

                    <div className="divide-y divide-slate-100 md:hidden">
                        {filtered.map((item) => (
                            <div
                                key={item.id}
                                className={`flex items-start justify-between gap-2.5 px-3.5 py-3 ${
                                    !item.is_active ? 'bg-slate-50/60' : ''
                                }`}
                            >
                                <div className="flex min-w-0 flex-1 items-start gap-2.5">
                                    <LogoAvatar
                                        src={resolveLogoSrc(item.logo, item.updated_at)}
                                        name={item.name}
                                        sizeClass="h-9 w-9 rounded-lg text-xs"
                                    />
                                    <div className="min-w-0 flex-1">
                                        <div className="flex items-center gap-1.5">
                                            <span className="truncate text-xs font-bold text-slate-900">{item.name}</span>
                                            <span className="shrink-0 rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] font-bold text-slate-600">
                                                #{item.urutan}
                                            </span>
                                        </div>

                                        {item.url && (
                                            <a
                                                href={item.url}
                                                target={item.external ? '_blank' : undefined}
                                                rel={item.external ? 'noopener noreferrer' : undefined}
                                                className="mt-0.5 inline-flex max-w-full items-center gap-1 truncate font-mono text-[10px] text-blue-700"
                                            >
                                                <span className="truncate">{formatDisplayUrl(item.url)}</span>
                                                <ExternalLink className="h-2.5 w-2.5 shrink-0" />
                                            </a>
                                        )}

                                        <p className="mt-0.5 line-clamp-1 text-[11px] text-slate-500">
                                            {item.description || 'Belum ada deskripsi singkat'}
                                        </p>

                                        <div className="mt-1.5 flex flex-wrap items-center gap-1">
                                            <CategoryBadge category={item.category} compact />
                                            <StatusBadges item={item} compact />
                                        </div>
                                    </div>
                                </div>

                                <button
                                    type="button"
                                    aria-label="Menu Aksi"
                                    onClick={(e) => handleOpenActionMenu(e, item)}
                                    className="relative inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                                >
                                    <MoreVertical className="h-3.5 w-3.5" />
                                    {Boolean(item.is_maintenance) && (
                                        <span className="absolute -right-0.5 -top-0.5 h-2 w-2 rounded-full bg-amber-500 ring-2 ring-white" />
                                    )}
                                </button>
                            </div>
                        ))}

                        {!filtered.length && (
                            <div className="px-4 py-10 text-center text-xs text-slate-500">
                                Tidak ada aplikasi ditemukan.
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </AuthenticatedLayout>
    );
}

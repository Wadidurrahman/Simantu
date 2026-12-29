import { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { Link, usePage } from '@inertiajs/react';
import {
    LayoutGrid,
    Map,
    Wallet,
    Users,
    Database,
    FileText,
    Settings,
    X,
    ChevronDown,
    Circle,
    ChevronLeft,
    ChevronRight,
    ClipboardList,
    Award,
    Globe,
    Target,
} from 'lucide-react';

const navigationItems = [
    { name: 'Dashboard', routeName: 'dashboard', icon: LayoutGrid, roles: ['admin', 'pimpinan', 'ketua_tim', 'pegawai', 'mitra'] },
    {
        name: 'Master Data', icon: Database, roles: ['admin', 'pimpinan', 'ketua_tim'],
        children: [
            { name: 'Master Tim', routeName: 'tim.index', roles: ['admin', 'pimpinan', 'ketua_tim'] },
            { name: 'Master Mitra', routeName: 'mitra.index', roles: ['admin', 'pimpinan', 'ketua_tim'] },
            { name: 'Master Pegawai', routeName: 'pegawai.index', roles: ['admin', 'pimpinan', 'ketua_tim'] },
            { name: 'Master Translok', routeName: 'translok.master.index', roles: ['admin', 'pimpinan', 'ketua_tim'] },
            { name: 'Master Honor Kegiatan', routeName: 'kegiatan.index', roles: ['admin', 'pimpinan', 'ketua_tim'] },
            { name: 'Tahun & Batas SBM', routeName: 'pengaturan.tahun-sbm.index', fallbackHref: '/pengaturan/tahun-sbm', roles: ['admin'] },
        ],
    },
    {
        name: 'Tugas Saya', icon: ClipboardList, roles: ['mitra'],
        children: [
            { name: 'Daftar Tugas', routeName: 'mitra.tugas', roles: ['mitra'] },
        ],
    },
    {
        name: 'Perjalanan Dinas', icon: Map, roles: ['admin', 'pimpinan', 'ketua_tim', 'pegawai'],
        children: [
            { name: 'View Translok', routeName: 'translok.view.index', roles: ['admin', 'pimpinan', 'ketua_tim', 'pegawai'] },
            { name: 'Jadwal Translok', routeName: 'translok.detail.index', roles: ['admin', 'pimpinan', 'ketua_tim', 'pegawai'] },
            { name: 'Alokasi Translok', routeName: 'translok.alokasi.index', roles: ['admin', 'pimpinan', 'ketua_tim'] },
        ],
    },
    {
        name: 'Mitra', icon: Users, roles: ['admin', 'pimpinan', 'ketua_tim'],
        children: [
            { name: 'Input Kemitraan', routeName: 'mitra.kemitraan.index', roles: ['admin', 'pimpinan', 'ketua_tim'] },
            { name: 'Rekap Mitra', routeName: 'mitra.rekap-mitra', roles: ['admin', 'pimpinan', 'ketua_tim'] },
            { name: 'Rekap Kegiatan', routeName: 'mitra.rekap-kegiatan', roles: ['admin', 'pimpinan', 'ketua_tim'] },
        ],
    },
    {
        name: 'Penilaian Kinerja', icon: Award, roles: ['admin', 'pimpinan', 'ketua_tim'],
        children: [
            { name: 'Input Penilaian', routeName: 'penilaian.input', roles: ['admin', 'pimpinan', 'ketua_tim'] },
            { name: 'Rekap Penilaian', routeName: 'penilaian.rekap', roles: ['admin', 'pimpinan', 'ketua_tim'] },
        ],
    },
    {
        name: 'Monitoring Kinerja',
        routeName: 'monitoring-kinerja.index',
        fallbackHref: '/monitoring-kinerja',
        icon: Target,
        roles: ['admin', 'pimpinan', 'ketua_tim', 'pegawai'],
    },
    {
        name: 'Honorarium Saya', icon: Wallet, roles: ['mitra'],
        children: [
            { name: 'Riwayat Honor', routeName: 'mitra.honor', roles: ['mitra'] },
        ],
    },
    {
        name: 'Laporan', icon: FileText, roles: ['admin', 'pimpinan', 'ketua_tim', 'pegawai'],
        children: [
            { name: 'Rekapitulasi', routeName: 'laporan.rekap', roles: ['admin', 'pimpinan', 'ketua_tim'] },
            { name: 'Monitoring Anggaran', routeName: 'laporan.anggaran', roles: ['admin', 'pimpinan', 'ketua_tim'] },
            {
                name: 'Laporan Kegiatan',
                routeName: 'laporan.dokumentasi-android',
                fallbackHref: '/laporan/dokumentasi-android',
                roles: ['admin', 'pimpinan', 'ketua_tim', 'pegawai'],
            },
        ],
    },
    {
        name: 'Pengaturan Portal',
        icon: Globe,
        roles: ['admin'],
        superAdminOnly: true,
        children: [
            { name: 'Aplikasi Portal', routeName: 'portal-aplikasi.index', fallbackHref: '/portal-aplikasi', roles: ['admin'] },
            { name: 'Pop-up Promosi', routeName: 'portal-promosi.index', fallbackHref: '/portal-promosi', roles: ['admin'] },
            { name: 'Penilaian Aplikasi', routeName: 'pengaturan.penilaian-aplikasi', fallbackHref: '/pengaturan/penilaian-aplikasi', roles: ['admin'] },
        ],
    },
];

const getZiggy = () => (typeof window !== 'undefined' && typeof window.route === 'function' ? window.route : null);

const isRouteActive = (routeName, fallbackHref = null) => {
    const ziggy = getZiggy();
    if (routeName && ziggy) {
        if (ziggy().current(routeName) || ziggy().current(`${routeName}.*`)) {
            return true;
        }
    }
    if (fallbackHref && typeof window !== 'undefined') {
        return window.location.pathname.startsWith(fallbackHref);
    }
    return false;
};

const getRouteHref = (routeName, fallbackHref = '#') => {
    const ziggy = getZiggy();
    if (routeName && ziggy && ziggy().has(routeName)) {
        return ziggy(routeName);
    }
    return fallbackHref;
};

const normalizeRoleString = (value) => {
    if (!value) return '';
    if (typeof value === 'object') {
        return String(value.name || value.slug || value.role || '').trim().toLowerCase();
    }
    return String(value).trim().toLowerCase();
};

export default function Sidebar({ isCollapsed, setIsCollapsed, isMobileOpen, setIsMobileOpen }) {
    const { auth, url } = usePage().props;
    const user = auth?.user || {};

    const roleCandidates = [
        normalizeRoleString(user.effective_role),
        normalizeRoleString(user.role),
        normalizeRoleString(user.role_name),
        ...(Array.isArray(user.roles) ? user.roles.map(normalizeRoleString) : []),
    ].filter(Boolean);

    const userLogin = String(user.username || '').trim().toLowerCase();

    const isSuperAdmin =
        roleCandidates.some(r => ['super_admin', 'superadmin', 'super-admin', 'super admin'].includes(r)) ||
        userLogin === 'superadmin' ||
        Boolean(user.is_super_admin);

    const primaryRole = roleCandidates[0] || '';
    const userRole = isSuperAdmin || ['operator', 'admin'].includes(primaryRole)
        ? 'admin'
        : ['pimpinan', 'ketua', 'kepala_bps'].includes(primaryRole)
            ? 'pimpinan'
            : primaryRole === 'ketua_tim'
                ? 'ketua_tim'
                : primaryRole || 'pegawai';

    const [openMenus, setOpenMenus] = useState({});
    const [hoveredFlyout, setHoveredFlyout] = useState(null);
    const closeTimerRef = useRef(null);

    const canAccessItem = (item) => {
        if (item.superAdminOnly) return isSuperAdmin;
        return item.roles.includes(userRole);
    };

    useEffect(() => {
        const initialOpenState = {};

        navigationItems.forEach((item) => {
            if (!canAccessItem(item) || !item.children) return;
            const visibleChildren = item.children.filter(canAccessItem);
            if (visibleChildren.some(child => isRouteActive(child.routeName, child.fallbackHref))) {
                initialOpenState[item.name] = true;
            }
        });

        setOpenMenus(prev => ({ ...prev, ...initialOpenState }));
        setHoveredFlyout(null);
    }, [userRole, isSuperAdmin, url]);

    useEffect(() => {
        if (!isCollapsed) {
            setHoveredFlyout(null);
        }
    }, [isCollapsed]);

    const clearCloseTimer = () => {
        if (closeTimerRef.current) {
            clearTimeout(closeTimerRef.current);
            closeTimerRef.current = null;
        }
    };

    const scheduleCloseFlyout = () => {
        clearCloseTimer();
        closeTimerRef.current = setTimeout(() => {
            setHoveredFlyout(null);
        }, 120);
    };

    const handleItemMouseEnter = (e, item, visibleChildren) => {
        if (!isCollapsed) return;
        clearCloseTimer();
        const rect = e.currentTarget.getBoundingClientRect();
        setHoveredFlyout({
            name: item.name,
            routeName: item.routeName || null,
            fallbackHref: item.fallbackHref || '#',
            children: visibleChildren,
            top: rect.top,
            centerY: rect.top + rect.height / 2,
            anchorLeft: rect.right + 4,
            boxLeft: rect.right + 26,
        });
    };

    const toggleMenu = (menuName) => {
        if (isCollapsed) return;
        setOpenMenus(prev => ({ ...prev, [menuName]: !prev[menuName] }));
    };

    const renderNavigation = (isMobile = false) => {
        const collapsedState = isMobile ? false : isCollapsed;
        const filteredNavItems = navigationItems.filter(canAccessItem);

        return (
            <ul className={`space-y-2 py-5 relative z-10 ${collapsedState ? 'px-3' : 'pl-3 pr-0'}`}>
                {filteredNavItems.map((item) => {
                    const visibleChildren = item.children ? item.children.filter(canAccessItem) : null;

                    if (item.children && visibleChildren.length === 0) return null;

                    const hasActiveChild = visibleChildren
                        ? visibleChildren.some(child => isRouteActive(child.routeName, child.fallbackHref))
                        : isRouteActive(item.routeName, item.fallbackHref);

                    const isFlyoutTarget = collapsedState && hoveredFlyout?.name === item.name;

                    const liClasses = `group/item relative ${
                        hasActiveChild && !collapsedState
                            ? 'bg-slate-100 rounded-l-2xl w-full relative z-30'
                            : 'w-full pr-3 relative z-10'
                    }`;

                    return (
                        <li
                            key={item.name}
                            className={liClasses}
                            onMouseEnter={(e) => !isMobile && handleItemMouseEnter(e, item, visibleChildren)}
                            onMouseLeave={() => !isMobile && scheduleCloseFlyout()}
                        >
                            {hasActiveChild && !collapsedState && (
                                <>
                                    <div className="absolute -top-5 right-0 w-5 h-5 bg-transparent rounded-br-2xl shadow-[6px_6px_0_6px_#f1f5f9] pointer-events-none z-30" />
                                    <div className="absolute -bottom-5 right-0 w-5 h-5 bg-transparent rounded-tr-2xl shadow-[6px_-6px_0_6px_#f1f5f9] pointer-events-none z-30" />
                                </>
                            )}

                            {visibleChildren ? (
                                <button
                                    type="button"
                                    onClick={() => toggleMenu(item.name)}
                                    className={`w-full flex items-center justify-between py-2 transition-all duration-200 ease-out focus:outline-none ${
                                        hasActiveChild && !collapsedState
                                            ? 'px-3 text-blue-700'
                                            : collapsedState ? 'justify-center px-0' : 'px-3 text-slate-800 hover:text-slate-950 hover:bg-white/55 rounded-xl'
                                    }`}
                                >
                                    <div className="flex items-center justify-center w-full lg:w-auto">
                                        <div className={`w-[38px] h-[38px] shrink-0 rounded-xl flex items-center justify-center transition-all duration-200 ${
                                            hasActiveChild && !collapsedState
                                                ? 'bg-blue-600 text-white shadow-md shadow-blue-600/30'
                                                : isFlyoutTarget || (hasActiveChild && collapsedState)
                                                    ? 'bg-blue-600 text-white shadow-lg shadow-blue-600/40 scale-110 ring-2 ring-white'
                                                    : 'bg-white/75 text-slate-700 shadow-sm group-hover/item:bg-blue-600 group-hover/item:text-white'
                                        }`}>
                                            <item.icon className="w-[19px] h-[19px]" strokeWidth={2} />
                                        </div>

                                        <span className={`whitespace-nowrap overflow-hidden transition-[max-width,opacity,margin] duration-300 ease-in-out ${
                                            collapsedState ? 'max-w-0 opacity-0 ml-0' : 'max-w-[150px] opacity-100 ml-3'
                                        } text-[13px] ${hasActiveChild ? 'font-bold' : 'font-semibold'}`}>
                                            {item.name}
                                        </span>
                                    </div>

                                    {!collapsedState && (
                                        <ChevronDown className={`w-[14px] h-[14px] shrink-0 transition-transform duration-200 ease-in-out ${openMenus[item.name] ? 'rotate-180' : 'rotate-0'} ${hasActiveChild ? 'text-blue-700' : 'text-slate-600'}`} strokeWidth={2.5} />
                                    )}
                                </button>
                            ) : (
                                <Link
                                    href={getRouteHref(item.routeName, item.fallbackHref)}
                                    onClick={() => {
                                        setHoveredFlyout(null);
                                        if (isMobile) setIsMobileOpen(false);
                                    }}
                                    className={`flex items-center py-2 transition-all duration-200 ease-out focus:outline-none ${
                                        hasActiveChild && !collapsedState
                                            ? 'px-3 text-blue-700'
                                            : collapsedState ? 'justify-center px-0' : 'px-3 text-slate-800 hover:text-slate-950 hover:bg-white/55 rounded-xl'
                                    }`}
                                >
                                    <div className="flex items-center justify-center w-full lg:w-auto">
                                        <div className={`w-[38px] h-[38px] shrink-0 rounded-xl flex items-center justify-center transition-all duration-200 ${
                                            hasActiveChild && !collapsedState
                                                ? 'bg-blue-600 text-white shadow-md shadow-blue-600/30'
                                                : isFlyoutTarget || (hasActiveChild && collapsedState)
                                                    ? 'bg-blue-600 text-white shadow-lg shadow-blue-600/40 scale-110 ring-2 ring-white'
                                                    : 'bg-white/75 text-slate-700 shadow-sm group-hover/item:bg-blue-600 group-hover/item:text-white'
                                        }`}>
                                            <item.icon className="w-[19px] h-[19px]" strokeWidth={2} />
                                        </div>

                                        <span className={`whitespace-nowrap overflow-hidden transition-[max-width,opacity,margin] duration-300 ease-in-out ${
                                            collapsedState ? 'max-w-0 opacity-0 ml-0' : 'max-w-[150px] opacity-100 ml-3'
                                        } text-[13px] ${hasActiveChild ? 'font-bold' : 'font-semibold'}`}>
                                            {item.name}
                                        </span>
                                    </div>
                                </Link>
                            )}

                            {!collapsedState && visibleChildren && (
                                <div className={`grid transition-[grid-template-rows,opacity] duration-200 ease-in-out ${openMenus[item.name] ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'}`}>
                                    <div className="overflow-hidden">
                                        <ul className="mt-1 mb-2.5 space-y-1 pl-11 pr-4 relative z-10 w-full">
                                            {visibleChildren.map((child) => {
                                                const isChildActive = isRouteActive(child.routeName, child.fallbackHref);

                                                return (
                                                    <li key={child.name}>
                                                        <Link
                                                            href={getRouteHref(child.routeName, child.fallbackHref)}
                                                            className={`flex items-center py-1.5 text-[12px] transition-colors duration-150 ease-out ${
                                                                isChildActive
                                                                    ? 'text-blue-700 font-bold'
                                                                    : 'text-slate-700 hover:text-blue-700 font-medium'
                                                            }`}
                                                            onClick={() => isMobile && setIsMobileOpen(false)}
                                                        >
                                                            <Circle className={`w-[6px] h-[6px] mr-2.5 shrink-0 transition-colors duration-150 ease-out ${
                                                                isChildActive
                                                                    ? 'fill-blue-600 text-blue-600'
                                                                    : 'fill-slate-500 text-slate-500'
                                                            }`} strokeWidth={2.5} />
                                                            {child.name}
                                                        </Link>
                                                    </li>
                                                );
                                            })}
                                        </ul>
                                    </div>
                                </div>
                            )}
                        </li>
                    );
                })}
            </ul>
        );
    };

    const flyoutPortal = typeof document !== 'undefined' && isCollapsed && hoveredFlyout
        ? createPortal(
            <>
                <div className="pointer-events-none fixed inset-0 z-[9990] bg-slate-950/35 backdrop-blur-[1px] transition-opacity duration-150" />

                <div
                    onMouseEnter={clearCloseTimer}
                    onMouseLeave={scheduleCloseFlyout}
                    style={{
                        top: `${hoveredFlyout.centerY}px`,
                        left: `${hoveredFlyout.anchorLeft}px`,
                        width: `${hoveredFlyout.boxLeft - hoveredFlyout.anchorLeft + 10}px`,
                    }}
                    className="fixed z-[9995] flex h-10 -translate-y-1/2 items-center"
                >
                    <div className="h-2.5 w-2.5 rotate-45 border-l border-b border-blue-500 bg-blue-600 shadow-xs" />
                    <div className="-ml-1 h-[2px] flex-1 bg-blue-500/90" />
                </div>

                {hoveredFlyout.children ? (
                    <div
                        onMouseEnter={clearCloseTimer}
                        onMouseLeave={scheduleCloseFlyout}
                        style={{ top: `${hoveredFlyout.top - 4}px`, left: `${hoveredFlyout.boxLeft}px` }}
                        className="fixed z-[9999] w-60 rounded-lg border border-slate-200 bg-white py-2.5 text-slate-900 shadow-2xl"
                    >
                        <div className="mb-1.5 flex items-center justify-between border-b border-slate-100 px-3.5 pb-2">
                            <span className="text-[11px] font-bold uppercase tracking-wider text-blue-700">
                                {hoveredFlyout.name}
                            </span>
                            <span className="rounded bg-blue-50 px-1.5 py-0.5 text-[10px] font-semibold text-blue-600">
                                {hoveredFlyout.children.length} Menu
                            </span>
                        </div>

                        <ul className="space-y-1 px-2">
                            {hoveredFlyout.children.map((child) => {
                                const isChildActive = isRouteActive(child.routeName, child.fallbackHref);

                                return (
                                    <li key={child.name}>
                                        <Link
                                            href={getRouteHref(child.routeName, child.fallbackHref)}
                                            onClick={() => setHoveredFlyout(null)}
                                            className={`flex items-center justify-between rounded-md px-3 py-2 text-xs transition-colors duration-150 ${
                                                isChildActive
                                                    ? 'bg-blue-600 font-semibold text-white shadow-xs'
                                                    : 'font-medium text-slate-700 hover:bg-slate-100 hover:text-slate-900'
                                            }`}
                                        >
                                            <span>{child.name}</span>
                                        </Link>
                                    </li>
                                );
                            })}
                        </ul>
                    </div>
                ) : (
                    <Link
                        href={getRouteHref(hoveredFlyout.routeName, hoveredFlyout.fallbackHref)}
                        onClick={() => setHoveredFlyout(null)}
                        onMouseEnter={clearCloseTimer}
                        onMouseLeave={scheduleCloseFlyout}
                        style={{ top: `${hoveredFlyout.centerY}px`, left: `${hoveredFlyout.boxLeft}px` }}
                        className="fixed z-[9999] flex min-w-[176px] -translate-y-1/2 items-center justify-between whitespace-nowrap rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-xs font-bold text-slate-900 shadow-2xl transition-colors duration-150 hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700"
                    >
                        <span>{hoveredFlyout.name}</span>
                        <ChevronRight className="ml-3 h-3.5 w-3.5 text-blue-600" strokeWidth={2.5} />
                    </Link>
                )}
            </>,
            document.body
        )
        : null;

    return (
        <>
            {flyoutPortal}

            <aside className={`hidden lg:flex flex-col relative transition-[width] duration-300 ease-in-out shrink-0 h-screen sticky top-0 bg-slate-200/75 backdrop-blur-2xl ${isCollapsed ? 'w-[76px]' : 'w-[240px]'} ${hoveredFlyout ? 'z-[9992]' : 'z-40'}`}>
                <div className="absolute inset-0 overflow-hidden pointer-events-none z-0">
                    <div className="absolute -top-10 -left-10 w-60 h-60 rounded-full bg-blue-400/55 blur-2xl" />
                    <div className="absolute top-1/3 -right-12 w-52 h-52 rounded-full bg-sky-400/50 blur-2xl" />
                    <div className="absolute -bottom-12 left-0 w-60 h-60 rounded-full bg-indigo-400/50 blur-2xl" />
                </div>

                <div className="group/collapse absolute -right-3.5 top-5 z-50 flex items-center">
                    <button
                        type="button"
                        onClick={() => setIsCollapsed(!isCollapsed)}
                        className="w-7 h-7 bg-white border border-slate-200 text-slate-700 hover:bg-blue-600 hover:text-white hover:border-blue-600 rounded-full flex items-center justify-center shadow-md transition-all duration-200 focus:outline-none"
                        aria-label={isCollapsed ? 'Buka menu' : 'Tutup menu'}
                    >
                        {isCollapsed ? <ChevronRight className="w-4 h-4" strokeWidth={2.5} /> : <ChevronLeft className="w-4 h-4" strokeWidth={2.5} />}
                    </button>

                    <div className="pointer-events-none absolute left-full ml-2.5 flex items-center opacity-0 -translate-x-1.5 group-hover/collapse:opacity-100 group-hover/collapse:translate-x-0 transition-all duration-200 ease-out">
                        <div className="w-2 h-2 rotate-45 bg-slate-900 -mr-1 z-10" />
                        <span className="px-2.5 py-1 rounded-md bg-slate-900 text-white text-[11px] font-semibold tracking-wide shadow-lg whitespace-nowrap">
                            {isCollapsed ? 'Buka menu' : 'Tutup menu'}
                        </span>
                    </div>
                </div>

                <div className="h-16 flex items-center justify-between px-3 shrink-0 relative z-20 border-b border-white/60">
                    <div className="flex items-center gap-2.5 overflow-hidden w-full justify-center lg:justify-start">
                        <div className="shrink-0">
                            <div className="w-8 h-8 rounded-lg bg-white flex items-center justify-center overflow-hidden shadow-sm">
                                <img src="/logoBPS.webp" alt="Logo BPS" className="w-full h-full object-contain p-0.5" />
                            </div>
                        </div>

                        <div className={`flex flex-col whitespace-nowrap overflow-hidden transition-[max-width,opacity] duration-300 ease-in-out ${isCollapsed ? 'max-w-0 opacity-0' : 'max-w-[150px] opacity-100'}`}>
                            <span className="text-[9px] font-semibold text-blue-700 uppercase tracking-widest leading-none mb-0.5">Badan Pusat Statistik</span>
                            <span className="text-[13px] font-bold text-slate-900 tracking-tight leading-none">KOTA PROBOLINGGO</span>
                        </div>
                    </div>
                </div>

                <nav className="flex-1 overflow-y-auto overflow-x-clip relative z-10 [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]">
                    {renderNavigation(false)}
                </nav>

                <div className="border-t border-white/60 shrink-0 relative z-20 overflow-x-clip">
                    <ul className={`py-4 ${isCollapsed ? 'px-3' : 'pl-3 pr-0'} w-full`}>
                        <li
                            onMouseEnter={(e) => handleItemMouseEnter(e, { name: 'Pengaturan', routeName: 'profile.edit' }, null)}
                            onMouseLeave={scheduleCloseFlyout}
                            className={`group/item relative ${isRouteActive('profile.edit') && !isCollapsed ? 'bg-slate-100 rounded-l-2xl w-full z-30' : 'w-full pr-3 z-10'}`}
                        >
                            {isRouteActive('profile.edit') && !isCollapsed && (
                                <>
                                    <div className="absolute -top-5 right-0 w-5 h-5 bg-transparent rounded-br-2xl shadow-[6px_6px_0_6px_#f1f5f9] pointer-events-none z-30" />
                                    <div className="absolute -bottom-5 right-0 w-5 h-5 bg-transparent rounded-tr-2xl shadow-[6px_-6px_0_6px_#f1f5f9] pointer-events-none z-30" />
                                </>
                            )}

                            <Link
                                href={getRouteHref('profile.edit')}
                                onClick={() => setHoveredFlyout(null)}
                                className={`flex items-center py-1.5 transition-colors duration-150 ease-out focus:outline-none ${
                                    isRouteActive('profile.edit') && !isCollapsed
                                        ? 'px-3 text-blue-700'
                                        : isCollapsed ? 'justify-center px-0' : 'px-3 text-slate-800 hover:text-slate-950 hover:bg-white/55 rounded-xl'
                                }`}
                            >
                                <div className={`w-[38px] h-[38px] shrink-0 rounded-xl flex items-center justify-center transition-all duration-200 ${
                                    isRouteActive('profile.edit') && !isCollapsed
                                        ? 'bg-blue-600 text-white shadow-md shadow-blue-600/30'
                                        : (isCollapsed && hoveredFlyout?.name === 'Pengaturan') || (isRouteActive('profile.edit') && isCollapsed)
                                            ? 'bg-blue-600 text-white shadow-lg shadow-blue-600/40 scale-110 ring-2 ring-white'
                                            : 'bg-white/75 text-slate-700 shadow-sm group-hover/item:bg-blue-600 group-hover/item:text-white'
                                }`}>
                                    <Settings className="w-[19px] h-[19px]" strokeWidth={2} />
                                </div>

                                <span className={`whitespace-nowrap overflow-hidden transition-[max-width,opacity,margin] duration-300 ease-in-out ${
                                    isCollapsed ? 'max-w-0 opacity-0 ml-0' : 'max-w-[150px] opacity-100 ml-3'
                                } text-[13px] ${isRouteActive('profile.edit') ? 'font-bold' : 'font-semibold'}`}>
                                    Pengaturan
                                </span>
                            </Link>
                        </li>
                    </ul>
                </div>
            </aside>

            {isMobileOpen && (
                <div className="fixed inset-0 z-[60] lg:hidden">
                    <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm transition-opacity duration-200" onClick={() => setIsMobileOpen(false)} />

                    <aside className="fixed inset-y-0 left-0 w-[240px] bg-slate-200/85 backdrop-blur-2xl shadow-2xl flex flex-col z-[70]">
                        <div className="absolute inset-0 overflow-hidden pointer-events-none z-0">
                            <div className="absolute -top-10 -left-10 w-60 h-60 rounded-full bg-blue-400/55 blur-2xl" />
                            <div className="absolute -bottom-12 left-0 w-60 h-60 rounded-full bg-indigo-400/50 blur-2xl" />
                        </div>

                        <div className="h-16 flex items-center justify-between px-4 border-b border-white/60 shrink-0 relative z-10">
                            <div className="flex items-center gap-2.5">
                                <div className="w-8 h-8 rounded-lg bg-white flex items-center justify-center overflow-hidden shadow-sm shrink-0">
                                    <img src="/logoBPS.webp" alt="Logo BPS" className="w-full h-full object-contain p-0.5" />
                                </div>
                                <div className="flex flex-col">
                                    <span className="text-[9px] font-semibold text-blue-700 uppercase tracking-widest leading-none mb-0.5">BPS</span>
                                    <span className="text-[13px] font-bold text-slate-900 tracking-tight leading-none">KOTA PROBOLINGGO</span>
                                </div>
                            </div>

                            <button type="button" onClick={() => setIsMobileOpen(false)} className="text-slate-700 hover:text-slate-900 p-1.5 rounded-md hover:bg-white/60 transition-colors duration-150 ease-out focus:outline-none">
                                <X className="w-5 h-5" />
                            </button>
                        </div>

                        <nav className="flex-1 overflow-y-auto relative z-10 [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]">
                            {renderNavigation(true)}
                        </nav>

                        <div className="border-t border-white/60 shrink-0 relative z-10">
                            <ul className="py-4 pl-3 pr-3 w-full">
                                <li className="w-full">
                                    <Link
                                        href={getRouteHref('profile.edit')}
                                        onClick={() => setIsMobileOpen(false)}
                                        className="flex items-center py-2 px-3 text-slate-800 hover:text-slate-950 hover:bg-white/55 rounded-xl transition-colors duration-150 ease-out"
                                    >
                                        <div className="w-[38px] h-[38px] shrink-0 flex items-center justify-center">
                                            <Settings className="w-[19px] h-[19px]" strokeWidth={2} />
                                        </div>
                                        <span className="ml-3 text-[13px] font-semibold">Pengaturan</span>
                                    </Link>
                                </li>
                            </ul>
                        </div>
                    </aside>
                </div>
            )}
        </>
    );
}

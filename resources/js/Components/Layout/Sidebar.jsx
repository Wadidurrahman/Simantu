import { useState, useEffect } from 'react';
import { Link, usePage } from '@inertiajs/react';
import { LayoutGrid, Map, Wallet, Users, Database, FileText, Settings, X, ChevronDown, Circle, ChevronLeft, ChevronRight, ClipboardList } from 'lucide-react';

const navigationItems = [
    { name: 'Dashboard', routeName: 'dashboard', icon: LayoutGrid, roles: ['admin', 'pimpinan', 'ketua', 'ketua_tim', 'pegawai', 'mitra'] },
    {
        name: 'Tugas Saya', icon: ClipboardList, roles: ['mitra'],
        children: [
            { name: 'Daftar Tugas', routeName: 'mitra.tugas', roles: ['mitra'] },
        ]
    },
    {
        name: 'Perjalanan Dinas', icon: Map, roles: ['admin', 'pimpinan', 'ketua', 'ketua_tim', 'pegawai'],
        children: [
            { name: 'Alokasi Translok', routeName: 'translok.alokasi.index', roles: ['admin', 'pimpinan', 'ketua', 'ketua_tim'] },
            { name: 'Jadwal Translok', routeName: 'translok.detail.index', roles: ['admin', 'pimpinan', 'ketua', 'ketua_tim', 'pegawai'] },
            { name: 'View Translok', routeName: 'translok.view.index', roles: ['admin', 'pimpinan', 'ketua', 'ketua_tim', 'pegawai'] },
        ]
    },
    {
        name: 'Mitra', icon: Users, roles: ['admin', 'pimpinan', 'ketua', 'ketua_tim'],
        children: [
            { name: 'Input Kemitraan', routeName: 'mitra.kemitraan.index', roles: ['admin', 'pimpinan', 'ketua', 'ketua_tim'] },
            { name: 'Rekap Mitra', routeName: 'mitra.rekap-mitra', roles: ['admin', 'pimpinan', 'ketua', 'ketua_tim'] },
            { name: 'Rekap Kegiatan', routeName: 'mitra.rekap-kegiatan', roles: ['admin', 'pimpinan', 'ketua', 'ketua_tim'] },
        ]
    },
    {
        name: 'Honorarium Saya', icon: Wallet, roles: ['mitra'],
        children: [
            { name: 'Riwayat Honor', routeName: 'mitra.honor', roles: ['mitra'] },
        ]
    },
    {
        name: 'Master Data', icon: Database, roles: ['admin', 'pimpinan', 'ketua', 'ketua_tim'],
        children: [
            { name: 'Pegawai Organik', routeName: 'pegawai.index', roles: ['admin', 'pimpinan', 'ketua', 'ketua_tim'] },
            { name: 'Master Translok', routeName: 'translok.master.index', roles: ['admin', 'pimpinan', 'ketua', 'ketua_tim'] },
        ]
    },
    {
        name: 'Laporan', icon: FileText, roles: ['admin', 'pimpinan', 'ketua', 'ketua_tim'],
        children: [
            { name: 'Rekapitulasi', routeName: 'laporan.rekap', roles: ['admin', 'pimpinan', 'ketua', 'ketua_tim'] },
            { name: 'Monitoring Anggaran', routeName: 'laporan.anggaran', roles: ['admin', 'pimpinan', 'ketua', 'ketua_tim'] },
        ]
    }
];

export default function Sidebar({ isCollapsed, setIsCollapsed, isMobileOpen, setIsMobileOpen }) {
    const { auth, url } = usePage().props;
    const rawRole = (auth.user?.effective_role || auth.user?.role || auth.user?.role_name || '').toString().toLowerCase();
    const userRole = ['super_admin', 'operator', 'admin'].includes(rawRole)
        ? 'admin'
        : ['ketua', 'ketua_tim'].includes(rawRole)
            ? 'ketua'
            : rawRole || 'pegawai';
    const [openMenus, setOpenMenus] = useState({});

    useEffect(() => {
        const initialOpenState = {};

        navigationItems.forEach((item) => {
            if (!item.roles.includes(userRole)) return;

            if (item.children) {
                const visibleChildren = item.children.filter(child => child.roles.includes(userRole));
                const hasActiveChild = visibleChildren.some(child => route().current(child.routeName) || route().current(child.routeName + '.*'));
                if (hasActiveChild) initialOpenState[item.name] = true;
            }
        });

        setOpenMenus(prev => ({ ...prev, ...initialOpenState }));
    }, [userRole, url]);

    const toggleMenu = (menuName) => {
        if (isCollapsed) return;
        setOpenMenus(prev => ({ ...prev, [menuName]: !prev[menuName] }));
    };

    const renderNavigation = (isMobile = false) => {
        const collapsedState = isMobile ? false : isCollapsed;
        const filteredNavItems = navigationItems.filter(item => item.roles.includes(userRole));

        return (
            <ul className={`space-y-2 py-5 relative z-10 ${collapsedState ? 'px-3' : 'pl-3 pr-0'}`}>
                {filteredNavItems.map((item) => {
                    const visibleChildren = item.children ? item.children.filter(child => child.roles.includes(userRole)) : null;

                    if (item.children && visibleChildren.length === 0) return null;

                    const hasActiveChild = visibleChildren
                        ? visibleChildren.some(child => route().current(child.routeName) || route().current(child.routeName + '.*'))
                        : (route().current(item.routeName) || route().current(item.routeName + '.*'));

                    const liClasses = `group/item relative ${
                        hasActiveChild && !collapsedState
                            ? 'bg-slate-100 rounded-l-2xl w-[calc(100%+1px)] -mr-[1px] relative z-30'
                            : 'w-full pr-3 relative z-10'
                    }`;

                    return (
                        <li key={item.name} className={liClasses}>
                            {hasActiveChild && !collapsedState && (
                                <>
                                    <div className="absolute -top-5 right-0 w-5 h-5 bg-transparent rounded-br-2xl shadow-[6px_6px_0_6px_#f1f5f9] pointer-events-none z-30" />
                                    <div className="absolute -bottom-5 right-0 w-5 h-5 bg-transparent rounded-tr-2xl shadow-[6px_-6px_0_6px_#f1f5f9] pointer-events-none z-30" />
                                </>
                            )}

                            {visibleChildren ? (
                                <button
                                    onClick={() => toggleMenu(item.name)}
                                    className={`w-full flex items-center justify-between py-2 transition-all duration-200 ease-out focus:outline-none ${
                                        hasActiveChild && !collapsedState
                                            ? 'px-3 text-blue-700'
                                            : collapsedState ? 'justify-center px-0' : 'px-3 text-slate-800 hover:text-slate-950 hover:bg-white/55 rounded-xl'
                                    }`}
                                >
                                    <div className="flex items-center justify-center w-full lg:w-auto">
                                        <div className={`w-[38px] h-[38px] shrink-0 rounded-xl flex items-center justify-center transition-all duration-300 ${
                                            hasActiveChild && !collapsedState
                                                ? 'bg-blue-600 text-white shadow-md shadow-blue-600/30'
                                                : hasActiveChild && collapsedState
                                                    ? 'bg-blue-600 text-white shadow-lg shadow-blue-600/35 scale-110'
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
                                    href={route().has(item.routeName) ? route(item.routeName) : '#'}
                                    className={`flex items-center py-2 transition-all duration-200 ease-out focus:outline-none ${
                                        hasActiveChild && !collapsedState
                                            ? 'px-3 text-blue-700'
                                            : collapsedState ? 'justify-center px-0' : 'px-3 text-slate-800 hover:text-slate-950 hover:bg-white/55 rounded-xl'
                                    }`}
                                    onClick={() => isMobile && setIsMobileOpen(false)}
                                >
                                    <div className="flex items-center justify-center w-full lg:w-auto">
                                        <div className={`w-[38px] h-[38px] shrink-0 rounded-xl flex items-center justify-center transition-all duration-300 ${
                                            hasActiveChild && !collapsedState
                                                ? 'bg-blue-600 text-white shadow-md shadow-blue-600/30'
                                                : hasActiveChild && collapsedState
                                                    ? 'bg-blue-600 text-white shadow-lg shadow-blue-600/35 scale-110'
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

                            {collapsedState && visibleChildren && (
                                <div className="absolute left-full top-0 ml-3.5 w-52 bg-white/90 backdrop-blur-xl text-slate-900 rounded-2xl transition-all duration-200 ease-out opacity-0 invisible -translate-x-2 group-hover/item:opacity-100 group-hover/item:visible group-hover/item:translate-x-0 z-[100] shadow-2xl border border-white py-2 pointer-events-auto">
                                    <div className="absolute top-4 -left-1.5 border-t-4 border-r-4 border-b-4 border-transparent border-r-white/90" />
                                    <div className="px-3.5 py-1.5 border-b border-slate-200/70 mb-1">
                                        <span className="text-[11px] font-bold text-blue-700 uppercase tracking-wider">{item.name}</span>
                                    </div>

                                    <ul className="px-2 space-y-1">
                                        {visibleChildren.map((child) => {
                                            const isChildActive = route().current(child.routeName) || route().current(child.routeName + '.*');

                                            return (
                                                <li key={child.name}>
                                                    <Link
                                                        href={route().has(child.routeName) ? route(child.routeName) : '#'}
                                                        className={`block px-3 py-2 text-[12px] rounded-xl transition-colors duration-150 ease-out ${
                                                            isChildActive ? 'text-white bg-blue-600 font-bold' : 'text-slate-700 hover:text-slate-900 hover:bg-slate-200/70 font-medium'
                                                        }`}
                                                    >
                                                        {child.name}
                                                    </Link>
                                                </li>
                                            );
                                        })}
                                    </ul>
                                </div>
                            )}

                            {collapsedState && !item.children && (
                                <div className="absolute left-full top-1/2 -translate-y-1/2 ml-3.5 px-3.5 py-1.5 bg-white/95 backdrop-blur-md text-slate-800 text-[12px] font-bold rounded-full transition-all duration-150 ease-out opacity-0 invisible -translate-x-2 group-hover/item:opacity-100 group-hover/item:visible group-hover/item:translate-x-0 whitespace-nowrap z-[100] shadow-xl border border-white pointer-events-none">
                                    {item.name}
                                    <div className="absolute top-1/2 -left-1 -translate-y-1/2 border-t-4 border-r-4 border-b-4 border-transparent border-r-white/95" />
                                </div>
                            )}

                            {!collapsedState && visibleChildren && (
                                <div className={`grid transition-[grid-template-rows,opacity] duration-200 ease-in-out ${openMenus[item.name] ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'}`}>
                                    <div className="overflow-hidden">
                                        <ul className="mt-1 mb-2.5 space-y-1 pl-11 pr-4 relative z-10 w-full">
                                            {visibleChildren.map((child) => {
                                                const isChildActive = route().current(child.routeName) || route().current(child.routeName + '.*');

                                                return (
                                                    <li key={child.name}>
                                                        <Link
                                                            href={route().has(child.routeName) ? route(child.routeName) : '#'}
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

    return (
        <>
            <style>{`
                @keyframes drawerEnter {
                    from { transform: translateX(-100%); }
                    to { transform: translateX(0); }
                }
                @keyframes fadeIn {
                    from { opacity: 0; }
                    to { opacity: 1; }
                }
            `}</style>

            <aside className={`hidden lg:flex flex-col relative transition-[width] duration-300 ease-in-out z-40 shrink-0 h-screen sticky top-0 overflow-visible bg-slate-200/50 backdrop-blur-2xl ${isCollapsed ? 'w-[76px]' : 'w-[240px]'}`}>
                <div className="absolute inset-0 overflow-hidden pointer-events-none z-0">
                    <div className="absolute -top-10 -left-10 w-60 h-60 rounded-full bg-blue-400/55 blur-2xl" />
                    <div className="absolute top-1/3 -right-12 w-52 h-52 rounded-full bg-sky-400/50 blur-2xl" />
                    <div className="absolute -bottom-12 left-0 w-60 h-60 rounded-full bg-indigo-400/50 blur-2xl" />
                </div>

                <div className="group/collapse absolute -right-3.5 top-5 z-50 flex items-center">
                    <button
                        onClick={() => setIsCollapsed(!isCollapsed)}
                        className="w-7 h-7 bg-white border border-slate-200 text-slate-700 hover:bg-blue-600 hover:text-white hover:border-blue-600 rounded-full flex items-center justify-center shadow-lg transition-all duration-200 focus:outline-none"
                        aria-label={isCollapsed ? 'Buka menu' : 'Tutup menu'}
                    >
                        {isCollapsed ? <ChevronRight className="w-4 h-4" strokeWidth={2.5} /> : <ChevronLeft className="w-4 h-4" strokeWidth={2.5} />}
                    </button>

                    <div className="pointer-events-none absolute left-full ml-2.5 flex items-center opacity-0 -translate-x-1.5 group-hover/collapse:opacity-100 group-hover/collapse:translate-x-0 transition-all duration-200 ease-out">
                        <div className="w-2 h-2 rotate-45 bg-white border-l border-b border-slate-200 -mr-1 z-10" />
                        <span className="px-3.5 py-1 rounded-full bg-white text-slate-800 text-[12px] font-bold tracking-wide shadow-xl border border-slate-200 whitespace-nowrap">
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

                <nav className="flex-1 overflow-y-auto overflow-x-visible relative z-10 [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]">
                    {renderNavigation(false)}
                </nav>

                <div className="border-t border-white/60 shrink-0 relative z-20">
                    <ul className={`py-4 ${isCollapsed ? 'px-3' : 'pl-3 pr-0'} w-full`}>
                        <li className={`group/item relative ${route().current('profile.edit') && !isCollapsed ? 'bg-slate-100 rounded-l-2xl w-[calc(100%+1px)] -mr-[1px] z-30' : 'w-full pr-3 z-10'}`}>
                            {route().current('profile.edit') && !isCollapsed && (
                                <>
                                    <div className="absolute -top-5 right-0 w-5 h-5 bg-transparent rounded-br-2xl shadow-[6px_6px_0_6px_#f1f5f9] pointer-events-none z-30" />
                                    <div className="absolute -bottom-5 right-0 w-5 h-5 bg-transparent rounded-tr-2xl shadow-[6px_-6px_0_6px_#f1f5f9] pointer-events-none z-30" />
                                </>
                            )}

                            <Link
                                href={route().has('profile.edit') ? route('profile.edit') : '#'}
                                className={`flex items-center py-1.5 transition-colors duration-150 ease-out focus:outline-none ${
                                    route().current('profile.edit') && !isCollapsed
                                        ? 'px-3 text-blue-700'
                                        : isCollapsed ? 'justify-center px-0' : 'px-3 text-slate-800 hover:text-slate-950 hover:bg-white/55 rounded-xl'
                                }`}
                            >
                                <div className={`w-[38px] h-[38px] shrink-0 rounded-xl flex items-center justify-center transition-all duration-300 ${
                                    route().current('profile.edit') && !isCollapsed
                                        ? 'bg-blue-600 text-white shadow-md shadow-blue-600/30'
                                        : route().current('profile.edit') && isCollapsed
                                            ? 'bg-blue-600 text-white shadow-lg shadow-blue-600/35 scale-110'
                                            : 'bg-white/75 text-slate-700 shadow-sm group-hover/item:bg-blue-600 group-hover/item:text-white'
                                }`}>
                                    <Settings className="w-[19px] h-[19px]" strokeWidth={2} />
                                </div>

                                <span className={`whitespace-nowrap overflow-hidden transition-[max-width,opacity,margin] duration-300 ease-in-out ${
                                    isCollapsed ? 'max-w-0 opacity-0 ml-0' : 'max-w-[150px] opacity-100 ml-3'
                                } text-[13px] ${route().current('profile.edit') ? 'font-bold' : 'font-semibold'}`}>
                                    Pengaturan
                                </span>
                            </Link>

                            {isCollapsed && (
                                <div className="absolute left-full top-1/2 -translate-y-1/2 ml-3.5 px-3.5 py-1.5 bg-white/95 backdrop-blur-md text-slate-800 text-[12px] font-bold rounded-full transition-all duration-150 ease-out opacity-0 invisible -translate-x-2 group-hover/item:opacity-100 group-hover/item:visible group-hover/item:translate-x-0 whitespace-nowrap z-[100] shadow-xl border border-white pointer-events-none">
                                    Pengaturan
                                    <div className="absolute top-1/2 -left-1 -translate-y-1/2 border-t-4 border-r-4 border-b-4 border-transparent border-r-white/95" />
                                </div>
                            )}
                        </li>
                    </ul>
                </div>
            </aside>

            {isMobileOpen && (
                <div className="fixed inset-0 z-[60] lg:hidden">
                    <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm" style={{ animation: 'fadeIn 250ms ease-out forwards' }} onClick={() => setIsMobileOpen(false)} />

                    <aside className="fixed inset-y-0 left-0 w-[240px] bg-slate-200/75 backdrop-blur-2xl shadow-2xl flex flex-col z-[70]" style={{ animation: 'drawerEnter 280ms cubic-bezier(0.4, 0, 0.2, 1) forwards' }}>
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

                            <button onClick={() => setIsMobileOpen(false)} className="text-slate-700 hover:text-slate-900 p-1.5 rounded-md hover:bg-white/60 transition-colors duration-150 ease-out focus:outline-none">
                                <X className="w-5 h-5" />
                            </button>
                        </div>

                        <nav className="flex-1 overflow-y-auto relative z-10 [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]">
                            {renderNavigation(true)}
                        </nav>

                        <div className="border-t border-white/60 shrink-0 relative z-10">
                            <ul className="py-4 pl-3 pr-3 w-full">
                                <li className="w-full">
                                    <Link href={route().has('profile.edit') ? route('profile.edit') : '#'} className="flex items-center py-2 px-3 text-slate-800 hover:text-slate-950 hover:bg-white/55 rounded-xl transition-colors duration-150 ease-out">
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

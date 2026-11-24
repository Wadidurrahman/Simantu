import { useState, useEffect } from 'react';
import { Link } from '@inertiajs/react';
import { Menu, Maximize, Minimize, ChevronDown, UserCircle, LogOut } from 'lucide-react';

export default function Topbar({ user, setIsMobileOpen }) {
    const [isProfileMenuOpen, setIsProfileMenuOpen] = useState(false);

    const displayName = user?.name || user?.nama || 'Pengguna';
    const displayId = user?.nip_baru || user?.username || '-';
    const initial = displayName.charAt(0).toUpperCase();
    const mustChangePassword = Number(user?.must_change_password) === 1 || user?.must_change_password === true;

    const getProfessionalRole = () => {
        const role = (user?.role || user?.role_name || user?.level || '').toString().toLowerCase();
        switch (role) {
            case 'admin': return 'Administrator';
            case 'ketua': return 'Kepala BPS';
            case 'ketua_tim': return 'Ketua Tim';
            case 'pegawai': return 'Pegawai Organik';
            case 'mitra': return 'Mitra Statistik';
            default: return 'Pengguna Sistem';
        }
    };
    const displayRole = getProfessionalRole();

    const [currentTime, setCurrentTime] = useState(new Date());
    useEffect(() => {
        const timer = setInterval(() => setCurrentTime(new Date()), 1000);
        return () => clearInterval(timer);
    }, []);

    const formattedDate = currentTime.toLocaleDateString('id-ID', {
        weekday: 'long', day: '2-digit', month: 'short', year: 'numeric', timeZone: 'Asia/Jakarta'
    }).toUpperCase();

    const formattedTime = currentTime.toLocaleTimeString('id-ID', {
        hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false, timeZone: 'Asia/Jakarta'
    }).replace(/:/g, '.');

    const [isFullscreen, setIsFullscreen] = useState(false);
    useEffect(() => {
        const handleFullscreenChange = () => setIsFullscreen(!!document.fullscreenElement);
        document.addEventListener('fullscreenchange', handleFullscreenChange);
        return () => document.removeEventListener('fullscreenchange', handleFullscreenChange);
    }, []);

    useEffect(() => {
        if (!isProfileMenuOpen) return;
        const handleKeyDown = (e) => {
            if (e.key === 'Escape') setIsProfileMenuOpen(false);
        };
        document.addEventListener('keydown', handleKeyDown);
        return () => document.removeEventListener('keydown', handleKeyDown);
    }, [isProfileMenuOpen]);

    const toggleFullscreen = () => {
        if (!document.fullscreenElement) {
            document.documentElement.requestFullscreen().catch((err) => console.log(err));
        } else if (document.exitFullscreen) {
            document.exitFullscreen();
        }
    };

    return (
        <header className="sticky top-0 z-30 flex h-16 w-full shrink-0 items-center justify-between border-b border-slate-200 bg-white px-4 shadow-xs sm:px-6 lg:px-8">
            <div className="flex items-center">
                <button
                    type="button"
                    aria-label="Buka menu"
                    onClick={() => setIsMobileOpen && setIsMobileOpen(true)}
                    className="inline-flex items-center justify-center rounded-md p-2 text-slate-500 transition-colors duration-150 ease-out hover:bg-slate-100 hover:text-slate-700 focus:outline-none md:hidden"
                >
                    <Menu className="h-5 w-5" />
                </button>
            </div>

            <div className="flex items-center gap-2 sm:gap-4">
                <button
                    type="button"
                    onClick={toggleFullscreen}
                    className="rounded-md p-2 text-slate-500 transition-colors duration-150 ease-out hover:bg-slate-100 hover:text-slate-800 focus:outline-none"
                    title={isFullscreen ? 'Keluar Layar Penuh' : 'Layar Penuh'}
                    aria-label={isFullscreen ? 'Keluar Layar Penuh' : 'Layar Penuh'}
                >
                    {isFullscreen
                        ? <Minimize className="h-[18px] w-[18px]" strokeWidth={2.25} />
                        : <Maximize className="h-[18px] w-[18px]" strokeWidth={2.25} />}
                </button>

                <div className="hidden h-7 w-px bg-slate-200 lg:block" />

                <div className="hidden flex-col items-end justify-center px-1 text-right lg:flex">
                    <span className="mb-1 text-[13px] font-semibold leading-none tracking-tight text-slate-800">
                        {formattedTime} <span className="ml-0.5 text-[10px] font-medium text-slate-500">WIB</span>
                    </span>
                    <span className="text-[10px] font-medium tracking-wider text-slate-400">
                        {formattedDate}
                    </span>
                </div>

                <div className="hidden h-7 w-px bg-slate-200 sm:block" />

                <div className={`relative ${mustChangePassword ? 'pointer-events-none' : ''}`}>
                    <button
                        type="button"
                        aria-haspopup="menu"
                        aria-expanded={isProfileMenuOpen}
                        onClick={() => setIsProfileMenuOpen(!isProfileMenuOpen)}
                        className="group flex items-center gap-3 rounded-md px-2 py-1 text-left transition-colors duration-150 ease-out hover:bg-slate-50 focus:outline-none"
                    >
                        <div className="hidden text-right sm:block">
                            <p className="text-[13px] font-semibold leading-none text-slate-800 transition-colors duration-150 ease-out group-hover:text-blue-600">
                                {displayName}
                            </p>
                            <p className="mt-1.5 text-[10px] font-medium uppercase tracking-widest text-slate-400">
                                {displayRole}
                            </p>
                        </div>

                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-slate-200 bg-slate-100 font-semibold text-blue-700 transition-colors duration-150 ease-out group-hover:border-blue-200 group-hover:bg-blue-50">
                            {initial}
                        </div>

                        <ChevronDown
                            className={`hidden h-3.5 w-3.5 shrink-0 text-slate-400 transition-transform duration-150 ease-out group-hover:text-blue-600 sm:block ${
                                isProfileMenuOpen ? 'rotate-180' : 'rotate-0'
                            }`}
                        />
                    </button>

                    {isProfileMenuOpen && (
                        <>
                            <div className="fixed inset-0 z-40" onClick={() => setIsProfileMenuOpen(false)} />
                            <div
                                role="menu"
                                className="absolute right-0 z-50 mt-2 w-56 origin-top-right rounded-md border border-slate-200 bg-white py-1 shadow-lg"
                            >
                                <div className="border-b border-slate-100 px-4 py-2.5 sm:hidden">
                                    <p className="text-sm font-semibold text-slate-800">{displayName}</p>
                                    <p className="mt-0.5 text-xs text-slate-500">{displayId}</p>
                                </div>

                                <Link
                                    href={route('profile.edit')}
                                    onClick={() => setIsProfileMenuOpen(false)}
                                    className="flex items-center px-4 py-2 text-xs font-medium text-slate-700 transition-colors duration-150 ease-out hover:bg-slate-50 hover:text-blue-600"
                                >
                                    <UserCircle className="mr-2.5 h-4 w-4 text-slate-400" />
                                    <span>Profil Saya</span>
                                </Link>

                                <div className="my-1 border-t border-slate-100" />

                                <Link
                                    href={route('logout')}
                                    method="post"
                                    as="button"
                                    className="flex w-full items-center px-4 py-2 text-xs font-medium text-rose-600 transition-colors duration-150 ease-out hover:bg-rose-50"
                                >
                                    <LogOut className="mr-2.5 h-4 w-4 text-rose-500" />
                                    <span>Keluar Sistem</span>
                                </Link>
                            </div>
                        </>
                    )}
                </div>
            </div>
        </header>
    );
}

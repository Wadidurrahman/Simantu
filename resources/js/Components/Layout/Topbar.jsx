import { useEffect, useState } from 'react';
import { Link, router } from '@inertiajs/react';
import { Menu, Maximize, Minimize, RotateCw, ChevronDown, UserCircle, LogOut } from 'lucide-react';

const LABEL_ROLE = {
    super_admin: 'Super Admin',
    admin: 'Administrator',
    pimpinan: 'Kepala BPS',
    ketua: 'Kepala BPS',
    ketua_tim: 'Ketua Tim',
    operator: 'Operator',
    pegawai: 'Pegawai Organik',
    mitra: 'Mitra Statistik',
};

export default function Topbar({ user, setIsMobileOpen }) {
    const [menuProfilBuka, setMenuProfilBuka] = useState(false);
    const [waktuSekarang, setWaktuSekarang] = useState(() => new Date());
    const [layarPenuh, setLayarPenuh] = useState(false);
    const [sedangMuatUlang, setSedangMuatUlang] = useState(false);

    const namaTampil = user?.name || user?.nama || 'Pengguna';
    const identitasTampil = user?.nip_baru || user?.username || '-';
    const wajibGantiPassword = Number(user?.must_change_password) === 1 || user?.must_change_password === true;
    const roleKey = (user?.effective_role || user?.role || user?.role_name || user?.level || '').toString().toLowerCase();
    const roleTampil = LABEL_ROLE[roleKey] || 'Pengguna Sistem';
    const availableRoles = Array.isArray(user?.available_roles) ? user.available_roles : [];

    useEffect(() => {
        const timer = setInterval(() => setWaktuSekarang(new Date()), 1000);
        return () => clearInterval(timer);
    }, []);

    useEffect(() => {
        const saatLayarBerubah = () => setLayarPenuh(Boolean(document.fullscreenElement));
        document.addEventListener('fullscreenchange', saatLayarBerubah);
        return () => document.removeEventListener('fullscreenchange', saatLayarBerubah);
    }, []);

    useEffect(() => {
        if (!menuProfilBuka) return;
        const saatEscape = (e) => e.key === 'Escape' && setMenuProfilBuka(false);
        document.addEventListener('keydown', saatEscape);
        return () => document.removeEventListener('keydown', saatEscape);
    }, [menuProfilBuka]);

    const tanggalFormat = waktuSekarang
        .toLocaleDateString('id-ID', {
            weekday: 'long',
            day: '2-digit',
            month: 'short',
            year: 'numeric',
            timeZone: 'Asia/Jakarta',
        })
        .toUpperCase();

    const jamFormat = waktuSekarang
        .toLocaleTimeString('id-ID', {
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit',
            hour12: false,
            timeZone: 'Asia/Jakarta',
        })
        .replace(/:/g, '.');

    const ubahLayarPenuh = () => {
        if (!document.fullscreenElement) {
            document.documentElement.requestFullscreen().catch(() => {});
        } else if (document.exitFullscreen) {
            document.exitFullscreen();
        }
    };

    const muatUlangHalaman = () => {
        if (sedangMuatUlang) return;
        router.reload({
            preserveState: true,
            preserveScroll: true,
            onStart: () => setSedangMuatUlang(true),
            onFinish: () => setSedangMuatUlang(false),
        });
    };

    const gantiPeran = (role) => {
        if (role === roleKey) return;
        setMenuProfilBuka(false);
        router.post(route('switch-role'), { role });
    };

    return (
        <header className="sticky top-0 z-30 flex h-16 w-full shrink-0 items-center justify-between border-b border-slate-200 bg-white px-4 shadow-xs sm:px-6 lg:px-8">
            <div className="flex items-center">
                <button
                    type="button"
                    aria-label="Buka menu"
                    onClick={() => setIsMobileOpen?.(true)}
                    className="inline-flex items-center justify-center rounded-md p-2 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-700 focus:outline-none md:hidden"
                >
                    <Menu className="h-5 w-5" />
                </button>
            </div>

            <div className="flex items-center gap-1.5 sm:gap-3">
                <div className="flex items-center gap-1">
                    <button
                        type="button"
                        onClick={muatUlangHalaman}
                        disabled={sedangMuatUlang}
                        className="rounded-md p-2 text-slate-500 transition-colors hover:bg-slate-100 hover:text-blue-600 focus:outline-none disabled:opacity-60"
                        title="Muat Ulang Data"
                        aria-label="Muat Ulang Data"
                    >
                        <RotateCw
                            className={`h-[18px] w-[18px] ${sedangMuatUlang ? 'animate-spin text-blue-600' : ''}`}
                            strokeWidth={2.25}
                        />
                    </button>

                    <button
                        type="button"
                        onClick={ubahLayarPenuh}
                        className="rounded-md p-2 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-800 focus:outline-none"
                        title={layarPenuh ? 'Keluar Layar Penuh' : 'Layar Penuh'}
                        aria-label={layarPenuh ? 'Keluar Layar Penuh' : 'Layar Penuh'}
                    >
                        {layarPenuh ? (
                            <Minimize className="h-[18px] w-[18px]" strokeWidth={2.25} />
                        ) : (
                            <Maximize className="h-[18px] w-[18px]" strokeWidth={2.25} />
                        )}
                    </button>
                </div>

                <div className="hidden h-7 w-px bg-slate-200 lg:block" />

                <div className="hidden flex-col items-end justify-center px-1 text-right lg:flex">
                    <span className="mb-1 text-[13px] font-semibold leading-none tracking-tight text-slate-800">
                        {jamFormat} <span className="ml-0.5 text-[10px] font-medium text-slate-500">WIB</span>
                    </span>
                    <span className="text-[10px] font-medium tracking-wider text-slate-400">
                        {tanggalFormat}
                    </span>
                </div>

                <div className="hidden h-7 w-px bg-slate-200 sm:block" />

                <div className={`relative ${wajibGantiPassword ? 'pointer-events-none' : ''}`}>
                    <button
                        type="button"
                        aria-haspopup="menu"
                        aria-expanded={menuProfilBuka}
                        onClick={() => setMenuProfilBuka((v) => !v)}
                        className="group flex items-center gap-2.5 rounded-md px-2.5 py-1.5 text-left transition-colors hover:bg-slate-50 focus:outline-none"
                    >
                        <div className="text-right">
                            <p className="text-[13px] font-semibold leading-none text-slate-800 transition-colors group-hover:text-blue-600">
                                {namaTampil}
                            </p>
                            <p className="mt-1.5 text-[10px] font-medium uppercase tracking-widest text-slate-400">
                                {roleTampil}
                            </p>
                        </div>

                        <ChevronDown
                            className={`h-3.5 w-3.5 shrink-0 text-slate-400 transition-transform duration-150 group-hover:text-blue-600 ${
                                menuProfilBuka ? 'rotate-180' : 'rotate-0'
                            }`}
                        />
                    </button>

                    {menuProfilBuka && (
                        <>
                            <div className="fixed inset-0 z-40" onClick={() => setMenuProfilBuka(false)} />
                            <div
                                role="menu"
                                className="absolute right-0 z-50 mt-2 w-56 origin-top-right rounded-md border border-slate-200 bg-white py-1 shadow-lg"
                            >
                                <div className="border-b border-slate-100 px-4 py-2.5 sm:hidden">
                                    <p className="text-sm font-semibold text-slate-800">{namaTampil}</p>
                                    <p className="mt-0.5 text-xs text-slate-500">{identitasTampil}</p>
                                </div>

                                <Link
                                    href={route('profile.edit')}
                                    onClick={() => setMenuProfilBuka(false)}
                                    className="flex items-center px-4 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 hover:text-blue-600"
                                >
                                    <UserCircle className="mr-2.5 h-4 w-4 text-slate-400" />
                                    <span>Profil Saya</span>
                                </Link>

                                {availableRoles.length > 1 && (
                                    <div className="my-1 border-y border-slate-100 px-3 py-2">
                                        <p className="mb-1.5 px-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                                            Peran Aktif
                                        </p>
                                        <div className="space-y-1">
                                            {availableRoles.map((role) => {
                                                const key = String(role).toLowerCase();
                                                const isActive = key === roleKey;
                                                return (
                                                    <button
                                                        key={key}
                                                        type="button"
                                                        disabled={isActive}
                                                        onClick={() => gantiPeran(key)}
                                                        className={`flex w-full items-center justify-between rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors ${
                                                            isActive
                                                                ? 'cursor-default bg-blue-50 text-blue-700'
                                                                : 'text-slate-700 hover:bg-slate-100'
                                                        }`}
                                                    >
                                                        <span>{LABEL_ROLE[key] || key.replaceAll('_', ' ')}</span>
                                                        {isActive && (
                                                            <span className="h-1.5 w-1.5 rounded-full bg-blue-600" />
                                                        )}
                                                    </button>
                                                );
                                            })}
                                        </div>
                                    </div>
                                )}

                                <Link
                                    href={route('logout')}
                                    method="post"
                                    as="button"
                                    className="flex w-full items-center px-4 py-2 text-xs font-medium text-rose-600 transition-colors hover:bg-rose-50"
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

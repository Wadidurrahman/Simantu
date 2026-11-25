import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { router } from '@inertiajs/react';

const BALOK = [
    { delay: '0ms', warna: 'bg-blue-600' },
    { delay: '120ms', warna: 'bg-sky-500' },
    { delay: '240ms', warna: 'bg-emerald-500' },
    { delay: '360ms', warna: 'bg-amber-500' },
    { delay: '480ms', warna: 'bg-blue-600' },
];

const ambilTahunAktif = (props) =>
    props?.tahun_aktif ?? props?.tahunAktif ?? props?.tahun ?? props?.auth?.tahun_aktif ?? '';

export default function LoadingNavigasi() {
    const [tampil, setTampil] = useState(false);
    const [tahun, setTahun] = useState(() =>
        typeof window !== 'undefined' ? ambilTahunAktif(router.page?.props) : ''
    );

    useEffect(() => {
        let timerTunda;

        const lepasMulai = router.on('start', (event) => {
            const url = event?.detail?.visit?.url?.pathname || '';
            if (url === '/login') return;
            const tahunTerbaru = ambilTahunAktif(router.page?.props);
            if (tahunTerbaru) setTahun(tahunTerbaru);
            clearTimeout(timerTunda);
            timerTunda = setTimeout(() => setTampil(true), 120);
        });

        const lepasNavigasi = router.on('navigate', (event) => {
            const tahunBaru = ambilTahunAktif(event?.detail?.page?.props);
            if (tahunBaru) setTahun(tahunBaru);
        });

        const lepasSelesai = router.on('finish', () => {
            clearTimeout(timerTunda);
            setTampil(false);
        });

        return () => {
            clearTimeout(timerTunda);
            lepasMulai();
            lepasNavigasi();
            lepasSelesai();
        };
    }, []);

    if (!tampil || typeof document === 'undefined') return null;

    return createPortal(
        <div className="pointer-events-none fixed inset-0 z-[99990] flex items-center justify-center bg-slate-950/15 backdrop-blur-[2px] transition-all duration-200">
            <style>{`
                @keyframes simantuBalok {
                    0%, 100% { transform: scaleY(0.35); opacity: 0.45; }
                    50% { transform: scaleY(1); opacity: 1; }
                }
            `}</style>

            <div className="flex flex-col items-center gap-2.5">
                <div className="flex h-8 items-center justify-center gap-1.5" aria-hidden="true">
                    {BALOK.map((item, idx) => (
                        <span
                            key={idx}
                            style={{
                                animation: 'simantuBalok 850ms cubic-bezier(0.4, 0, 0.2, 1) infinite',
                                animationDelay: item.delay,
                            }}
                            className={`h-7 w-1.5 origin-center rounded-full shadow-xs ${item.warna}`}
                        />
                    ))}
                </div>
                <span className="rounded-full bg-white/85 px-3.5 py-1 text-[11px] font-semibold tracking-wide text-slate-700 shadow-xs backdrop-blur-xs">
                    {tahun ? `Memuat data Tahun ${tahun}...` : 'Memuat halaman...'}
                </span>
            </div>
        </div>,
        document.body
    );
}

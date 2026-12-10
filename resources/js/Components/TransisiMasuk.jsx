import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { router } from '@inertiajs/react';
import lottie from 'lottie-web';
import koprodaSplashAnimation from '@/assets/KOPRODA_splash_5s_loop_HD_60fps.json';

export const EVENT_TRANSISI_MASUK = 'simantu:transisi-masuk';

export const mulaiTransisiMasuk = (detail) => {
    if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent(EVENT_TRANSISI_MASUK, { detail }));
    }
};

function LottiePlayer({ animationData, className, speed = 1.5 }) {
    const containerRef = useRef(null);

    useEffect(() => {
        if (!containerRef.current) return;

        const anim = lottie.loadAnimation({
            container: containerRef.current,
            renderer: 'svg',
            loop: true,
            autoplay: true,
            animationData,
        });

        anim.setSpeed(speed);

        return () => anim.destroy();
    }, [animationData, speed]);

    return <div ref={containerRef} className={className} />;
}

export default function TransisiMasuk() {
    const [tahap, setTahap] = useState('diam');
    const [kotak, setKotak] = useState(null);
    const [tahun, setTahun] = useState('');

    useEffect(() => {
        let timerExpand;
        let timerFade;
        let timerSelesai;

        const bersihkanTimer = () => {
            clearTimeout(timerExpand);
            clearTimeout(timerFade);
            clearTimeout(timerSelesai);
        };

        const saatMulai = (e) => {
            bersihkanTimer();
            const { rect, tahun: tahunDipilih } = e.detail || {};
            setTahun(tahunDipilih || '');
            setKotak(
                rect || {
                    top: window.innerHeight * 0.15,
                    left: window.innerWidth * 0.55,
                    width: Math.min(420, window.innerWidth - 32),
                    height: 500,
                }
            );
            setTahap('kartu');
            timerExpand = setTimeout(() => setTahap('melebar'), 220);
        };

        const lepasNavigasi = router.on('navigate', (event) => {
            if ((event?.detail?.page?.url || '').startsWith('/login')) return;
            setTahap((sekarang) => {
                if (sekarang === 'diam') return 'diam';
                bersihkanTimer();
                timerFade = setTimeout(() => {
                    setTahap('memudar');
                    timerSelesai = setTimeout(() => {
                        setTahap('diam');
                        setKotak(null);
                    }, 420);
                }, 480);
                return 'melebar';
            });
        });

        const lepasError = router.on('error', () => {
            bersihkanTimer();
            setTahap('diam');
            setKotak(null);
        });

        window.addEventListener(EVENT_TRANSISI_MASUK, saatMulai);

        return () => {
            window.removeEventListener(EVENT_TRANSISI_MASUK, saatMulai);
            lepasNavigasi();
            lepasError();
            bersihkanTimer();
        };
    }, []);

    if (tahap === 'diam' || !kotak || typeof document === 'undefined') return null;

    const melebar = tahap === 'melebar' || tahap === 'memudar';
    const memudar = tahap === 'memudar';

    return createPortal(
        <div
            style={{
                opacity: memudar ? 0 : 1,
                transition: 'opacity 420ms cubic-bezier(0.22, 1, 0.36, 1)',
            }}
            className="pointer-events-none fixed inset-0 z-[99999] overflow-hidden"
        >
            <div
                style={
                    melebar
                        ? {
                              top: 0,
                              left: 0,
                              width: '100vw',
                              height: '100dvh',
                              borderRadius: 0,
                              transition: 'all 480ms cubic-bezier(0.22, 1, 0.36, 1)',
                          }
                        : {
                              top: `${kotak.top}px`,
                              left: `${kotak.left}px`,
                              width: `${kotak.width}px`,
                              height: `${kotak.height}px`,
                              borderRadius: '1.5rem',
                              transition: 'all 480ms cubic-bezier(0.22, 1, 0.36, 1)',
                          }
                }
                className={`fixed flex flex-col items-center justify-center transition-colors duration-300 ${
                    melebar
                        ? 'bg-slate-50'
                        : 'border border-white bg-white/95 shadow-[0_25px_60px_-15px_rgba(15,23,42,0.22)] backdrop-blur-md'
                }`}
            >
                <div className="flex flex-col items-center px-6 text-center">
                    <LottiePlayer
                        animationData={koprodaSplashAnimation}
                        speed={1.6}
                        className="h-44 w-36 sm:h-52 sm:w-44"
                    />

                    <h3 className="-mt-3 text-lg font-black tracking-tight text-slate-900">SIMANTU</h3>

                    <p className="mt-1.5 text-sm font-medium tracking-tight text-slate-600">
                        Memuat data Tahun Anggaran {tahun}...
                    </p>
                </div>
            </div>
        </div>,
        document.body
    );
}

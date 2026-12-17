import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { useForm, usePage } from '@inertiajs/react';
import { Star, Send, Loader2, MessageSquareHeart } from 'lucide-react';

export default function FeedbackModal({ forceOpen = false, onClose, logoutAfter = false }) {
    const { auth } = usePage().props;
    const user = auth?.user;
    const sudahNilai = Boolean(user?.sudah_nilai_aplikasi);
    const wajibGantiPassword = Number(user?.must_change_password) === 1 || user?.must_change_password === true;

    const [open, setOpen] = useState(false);

    const { data, setData, post, processing, errors } = useForm({
        rating: 5,
        sesuai_kebutuhan: 'ya',
        kritik_saran: '',
        halaman_terakhir: typeof window !== 'undefined' ? window.location.pathname : '',
        logout_setelah: logoutAfter,
    });

    useEffect(() => {
        setData('logout_setelah', logoutAfter);
    }, [logoutAfter]);

    useEffect(() => {
        if (forceOpen && !sudahNilai && !wajibGantiPassword) {
            setOpen(true);
        }
    }, [forceOpen, sudahNilai, wajibGantiPassword]);

    useEffect(() => {
        if (!user || sudahNilai || wajibGantiPassword) return;

        const handleMouseLeave = (e) => {
            if (e.clientY <= 8) {
                setData('halaman_terakhir', window.location.pathname);
                setOpen(true);
            }
        };

        document.addEventListener('mouseleave', handleMouseLeave);
        return () => document.removeEventListener('mouseleave', handleMouseLeave);
    }, [user, sudahNilai, wajibGantiPassword]);

    const submit = (e) => {
        e.preventDefault();
        post(route('penilaian-aplikasi.store'), {
            preserveScroll: true,
            onSuccess: () => {
                setOpen(false);
                onClose?.();
            },
        });
    };

    if (!open || !user || sudahNilai || wajibGantiPassword || typeof document === 'undefined') {
        return null;
    }

    return createPortal(
        <div className="fixed inset-0 z-[10000] flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs">
            <div className="w-full max-w-md overflow-hidden rounded-xl border border-slate-200 bg-white shadow-2xl">
                <div className="flex items-center gap-2.5 border-b border-slate-100 bg-blue-600 px-5 py-3.5 text-white">
                    <MessageSquareHeart className="h-5 w-5 shrink-0" />
                    <div>
                        <h3 className="text-sm font-bold leading-tight">
                            Penilaian Aplikasi SIMANTU
                        </h3>
                        <p className="text-[11px] text-blue-100">
                            Mohon isi singkat untuk evaluasi pengembangan sistem
                        </p>
                    </div>
                </div>

                <form onSubmit={submit} className="space-y-4 p-5">
                    <div>
                        <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                            Seberapa puas Anda dengan SIMANTU? <span className="text-rose-500">*</span>
                        </label>
                        <div className="flex items-center gap-2">
                            {[1, 2, 3, 4, 5].map((star) => (
                                <button
                                    key={star}
                                    type="button"
                                    onClick={() => setData('rating', star)}
                                    className="rounded-md p-1 transition hover:scale-110 focus:outline-none"
                                >
                                    <Star
                                        className={`h-7 w-7 ${
                                            star <= data.rating
                                                ? 'fill-amber-400 text-amber-400'
                                                : 'text-slate-300'
                                        }`}
                                    />
                                </button>
                            ))}
                            <span className="ml-2 text-xs font-semibold text-slate-600">
                                {data.rating}/5
                            </span>
                        </div>
                        {errors.rating && (
                            <p className="mt-1 text-[11px] text-rose-600">{errors.rating}</p>
                        )}
                    </div>

                    <div>
                        <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                            Apakah sistem sudah sesuai kebutuhan? <span className="text-rose-500">*</span>
                        </label>
                        <div className="grid grid-cols-3 gap-2">
                            {[
                                { value: 'ya', label: 'Sudah Sesuai' },
                                { value: 'sebagian', label: 'Sebagian' },
                                { value: 'tidak', label: 'Belum Sesuai' },
                            ].map((opt) => (
                                <button
                                    key={opt.value}
                                    type="button"
                                    onClick={() => setData('sesuai_kebutuhan', opt.value)}
                                    className={`rounded-lg border px-2 py-2 text-[11px] font-semibold transition ${
                                        data.sesuai_kebutuhan === opt.value
                                            ? 'border-blue-600 bg-blue-50 text-blue-700'
                                            : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                                    }`}
                                >
                                    {opt.label}
                                </button>
                            ))}
                        </div>
                    </div>

                    <div>
                        <label
                            htmlFor="kritik_saran"
                            className="mb-1.5 block text-xs font-semibold text-slate-700"
                        >
                            Kritik, Saran, atau Fitur yang Dibutuhkan <span className="text-rose-500">*</span>
                        </label>
                        <textarea
                            id="kritik_saran"
                            rows={3}
                            required
                            minLength={5}
                            value={data.kritik_saran}
                            onChange={(e) => setData('kritik_saran', e.target.value)}
                            placeholder="Tuliskan masukan Anda agar SIMANTU lebih baik..."
                            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-800 outline-none focus:border-blue-600 focus:ring-1 focus:ring-blue-600"
                        />
                        {errors.kritik_saran && (
                            <p className="mt-1 text-[11px] text-rose-600">{errors.kritik_saran}</p>
                        )}
                    </div>

                    <button
                        type="submit"
                        disabled={processing}
                        className="inline-flex h-9 w-full items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 text-xs font-semibold text-white transition hover:bg-blue-700 disabled:opacity-60"
                    >
                        {processing ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                            <Send className="h-4 w-4" />
                        )}
                        <span>
                            {processing
                                ? 'Mengirim...'
                                : logoutAfter
                                    ? 'Kirim Penilaian & Keluar'
                                    : 'Kirim Penilaian'}
                        </span>
                    </button>
                </form>
            </div>
        </div>,
        document.body
    );
}

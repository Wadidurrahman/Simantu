import { useRef, useState } from 'react';
import { useForm } from '@inertiajs/react';
import { LockKeyhole, Eye, EyeOff, Save, Loader2, CheckCircle2, AlertCircle, X, ShieldAlert } from 'lucide-react';

export default function UpdatePasswordForm({ className = '' }) {
    const passwordInput = useRef();
    const currentPasswordInput = useRef();

    const [showCurrent, setShowCurrent] = useState(false);
    const [showNew, setShowNew] = useState(false);
    const [showConfirm, setShowConfirm] = useState(false);
    const [confirmOpen, setConfirmOpen] = useState(false);

    const {
        data,
        setData,
        errors,
        put,
        reset,
        processing,
        recentlySuccessful,
    } = useForm({
        current_password: '',
        password: '',
        password_confirmation: '',
    });

    const handleOpenConfirm = (e) => {
        e.preventDefault();
        setConfirmOpen(true);
    };

    const handleConfirmSubmit = () => {
        put(route('password.update'), {
            preserveScroll: true,
            onSuccess: () => {
                reset();
                setShowCurrent(false);
                setShowNew(false);
                setShowConfirm(false);
            },
            onError: (err) => {
                if (err.password) {
                    reset('password', 'password_confirmation');
                    passwordInput.current?.focus();
                }

                if (err.current_password) {
                    reset('current_password');
                    currentPasswordInput.current?.focus();
                }
            },
            onFinish: () => setConfirmOpen(false),
        });
    };

    const inputClass = (field) =>
        `h-9 w-full min-w-0 rounded-md border bg-white pl-9 pr-9 text-xs font-medium text-slate-800 outline-none transition focus:ring-1 ${
            errors[field]
                ? 'border-rose-400 focus:border-rose-600 focus:ring-rose-600'
                : 'border-slate-300 focus:border-blue-600 focus:ring-blue-600'
        }`;

    return (
        <section className={`flex h-full flex-col justify-between ${className}`}>
            <div className="min-h-0 flex-1 overflow-y-auto">
                <div className="border-b border-slate-200 px-4 py-2.5">
                    <h2 className="text-sm font-semibold text-slate-900">
                        Perbarui Kata Sandi
                    </h2>
                    <p className="text-[11px] text-slate-500">
                        Gunakan kombinasi kata sandi yang kuat untuk menjaga keamanan akun
                    </p>
                </div>

                <form id="form-update-password" onSubmit={handleOpenConfirm} className="space-y-3 p-4">
                    <div className="space-y-1">
                        <label htmlFor="current_password" className="text-xs font-semibold text-slate-700">
                            Kata Sandi Saat Ini <span className="text-rose-600">*</span>
                        </label>

                        <div className="relative">
                            <LockKeyhole className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                            <input
                                id="current_password"
                                ref={currentPasswordInput}
                                value={data.current_password}
                                onChange={(e) => setData('current_password', e.target.value)}
                                type={showCurrent ? 'text' : 'password'}
                                className={inputClass('current_password')}
                                autoComplete="current-password"
                                disabled={processing}
                                required
                            />
                            <button
                                type="button"
                                onClick={() => setShowCurrent(prev => !prev)}
                                className="absolute right-2.5 top-2 text-slate-400 transition hover:text-blue-600"
                                aria-label="Tampilkan kata sandi saat ini"
                            >
                                {showCurrent ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                            </button>
                        </div>

                        {errors.current_password && (
                            <p className="flex items-center gap-1 text-[11px] font-medium text-rose-600">
                                <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                                <span>{errors.current_password}</span>
                            </p>
                        )}
                    </div>

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        <div className="space-y-1">
                            <label htmlFor="password" className="text-xs font-semibold text-slate-700">
                                Kata Sandi Baru <span className="text-rose-600">*</span>
                            </label>

                            <div className="relative">
                                <LockKeyhole className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                                <input
                                    id="password"
                                    ref={passwordInput}
                                    value={data.password}
                                    onChange={(e) => setData('password', e.target.value)}
                                    type={showNew ? 'text' : 'password'}
                                    className={inputClass('password')}
                                    autoComplete="new-password"
                                    disabled={processing}
                                    required
                                />
                                <button
                                    type="button"
                                    onClick={() => setShowNew(prev => !prev)}
                                    className="absolute right-2.5 top-2 text-slate-400 transition hover:text-blue-600"
                                    aria-label="Tampilkan kata sandi baru"
                                >
                                    {showNew ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                                </button>
                            </div>

                            {errors.password && (
                                <p className="flex items-center gap-1 text-[11px] font-medium text-rose-600">
                                    <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                                    <span>{errors.password}</span>
                                </p>
                            )}
                        </div>

                        <div className="space-y-1">
                            <label htmlFor="password_confirmation" className="text-xs font-semibold text-slate-700">
                                Konfirmasi Kata Sandi <span className="text-rose-600">*</span>
                            </label>

                            <div className="relative">
                                <LockKeyhole className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                                <input
                                    id="password_confirmation"
                                    value={data.password_confirmation}
                                    onChange={(e) => setData('password_confirmation', e.target.value)}
                                    type={showConfirm ? 'text' : 'password'}
                                    className={inputClass('password_confirmation')}
                                    autoComplete="new-password"
                                    disabled={processing}
                                    required
                                />
                                <button
                                    type="button"
                                    onClick={() => setShowConfirm(prev => !prev)}
                                    className="absolute right-2.5 top-2 text-slate-400 transition hover:text-blue-600"
                                    aria-label="Tampilkan konfirmasi kata sandi"
                                >
                                    {showConfirm ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                                </button>
                            </div>

                            {errors.password_confirmation && (
                                <p className="flex items-center gap-1 text-[11px] font-medium text-rose-600">
                                    <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                                    <span>{errors.password_confirmation}</span>
                                </p>
                            )}
                        </div>
                    </div>
                </form>
            </div>

            <div className="flex shrink-0 items-center justify-between gap-3 rounded-b-lg border-t border-slate-200 bg-slate-50/60 px-4 py-2.5">
                <div className="min-h-[20px]">
                    {recentlySuccessful && (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            <span>Kata sandi diperbarui</span>
                        </span>
                    )}
                </div>

                <button
                    type="submit"
                    form="form-update-password"
                    disabled={processing}
                    className="inline-flex h-8 items-center justify-center gap-1.5 rounded-md bg-blue-600 px-3.5 text-xs font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                >
                    <Save className="h-3.5 w-3.5" />
                    <span>Simpan Kata Sandi</span>
                </button>
            </div>

            {confirmOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-xs">
                    <div className="w-full max-w-md overflow-hidden rounded-lg border border-slate-200 bg-white shadow-xl">
                        <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3">
                            <div className="flex items-center gap-2">
                                <ShieldAlert className="h-4 w-4 text-blue-600" />
                                <h3 className="text-sm font-semibold text-slate-900">
                                    Konfirmasi Perubahan Kata Sandi
                                </h3>
                            </div>

                            <button
                                type="button"
                                onClick={() => !processing && setConfirmOpen(false)}
                                disabled={processing}
                                className="rounded-md p-1 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 disabled:opacity-50"
                            >
                                <X className="h-4 w-4" />
                            </button>
                        </div>

                        <div className="space-y-3 p-4 text-xs text-slate-600">
                            <p className="leading-relaxed">
                                Anda akan mengganti kata sandi akun ini. Pada sesi login berikutnya, Anda wajib menggunakan kata sandi baru yang telah diatur.
                            </p>

                            <div className="flex flex-col-reverse gap-2 border-t border-slate-200 pt-3 sm:flex-row sm:justify-end">
                                <button
                                    type="button"
                                    onClick={() => setConfirmOpen(false)}
                                    disabled={processing}
                                    className="inline-flex h-8 items-center justify-center gap-1.5 rounded-md border border-slate-300 bg-white px-3.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
                                >
                                    <X className="h-3.5 w-3.5" />
                                    <span>Batal</span>
                                </button>

                                <button
                                    type="button"
                                    onClick={handleConfirmSubmit}
                                    disabled={processing}
                                    className="inline-flex h-8 items-center justify-center gap-1.5 rounded-md bg-blue-600 px-3.5 text-xs font-semibold text-white transition hover:bg-blue-700 disabled:opacity-50"
                                >
                                    {processing ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
                                    <span>{processing ? 'Menyimpan...' : 'Ya, Ganti Kata Sandi'}</span>
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </section>
    );
}

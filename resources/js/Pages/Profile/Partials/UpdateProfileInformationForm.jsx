import { useState } from 'react';
import { Link, useForm, usePage } from '@inertiajs/react';
import { UserRound, Mail, Save, Loader2, CheckCircle2, AlertCircle, X, ShieldAlert } from 'lucide-react';

export default function UpdateProfileInformation({
    mustVerifyEmail,
    status,
    className = '',
}) {
    const user = usePage().props.auth.user;
    const [confirmOpen, setConfirmOpen] = useState(false);

    const { data, setData, patch, errors, processing, recentlySuccessful } =
        useForm({
            name: user.name || '',
            email: user.email || '',
        });

    const handleOpenConfirm = (e) => {
        e.preventDefault();
        setConfirmOpen(true);
    };

    const handleConfirmSubmit = () => {
        patch(route('profile.update'), {
            preserveScroll: true,
            onFinish: () => setConfirmOpen(false),
        });
    };

    const inputClass = (field) =>
        `h-9 w-full min-w-0 rounded-md border bg-white pl-9 pr-3 text-xs font-medium text-slate-800 outline-none transition focus:ring-1 ${
            errors[field]
                ? 'border-rose-400 focus:border-rose-600 focus:ring-rose-600'
                : 'border-slate-300 focus:border-blue-600 focus:ring-blue-600'
        }`;

    return (
        <section className={`flex h-full flex-col justify-between ${className}`}>
            <div className="min-h-0 flex-1 overflow-y-auto">
                <div className="border-b border-slate-200 px-4 py-2.5">
                    <h2 className="text-sm font-semibold text-slate-900">
                        Informasi Profil
                    </h2>
                    <p className="text-[11px] text-slate-500">
                        Perbarui nama lengkap dan alamat email akun Anda
                    </p>
                </div>

                <form id="form-update-profile" onSubmit={handleOpenConfirm} className="space-y-3 p-4">
                    <div className="space-y-1">
                        <label htmlFor="name" className="text-xs font-semibold text-slate-700">
                            Nama Lengkap <span className="text-rose-600">*</span>
                        </label>

                        <div className="relative">
                            <UserRound className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                            <input
                                id="name"
                                type="text"
                                className={inputClass('name')}
                                value={data.name}
                                onChange={(e) => setData('name', e.target.value)}
                                required
                                autoComplete="name"
                                disabled={processing}
                            />
                        </div>

                        {errors.name && (
                            <p className="flex items-center gap-1 text-[11px] font-medium text-rose-600">
                                <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                                <span>{errors.name}</span>
                            </p>
                        )}
                    </div>

                    <div className="space-y-1">
                        <label htmlFor="email" className="text-xs font-semibold text-slate-700">
                            Alamat Email <span className="text-rose-600">*</span>
                        </label>

                        <div className="relative">
                            <Mail className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                            <input
                                id="email"
                                type="email"
                                className={inputClass('email')}
                                value={data.email}
                                onChange={(e) => setData('email', e.target.value)}
                                required
                                autoComplete="username"
                                disabled={processing}
                            />
                        </div>

                        {errors.email && (
                            <p className="flex items-center gap-1 text-[11px] font-medium text-rose-600">
                                <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                                <span>{errors.email}</span>
                            </p>
                        )}
                    </div>

                    {mustVerifyEmail && user.email_verified_at === null && (
                        <div className="rounded-md border border-amber-200 bg-amber-50 p-2.5 text-[11px] text-amber-800">
                            <p>
                                Alamat email Anda belum terverifikasi.{' '}
                                <Link
                                    href={route('verification.send')}
                                    method="post"
                                    as="button"
                                    className="font-semibold underline hover:text-amber-950 focus:outline-none"
                                >
                                    Kirim ulang email verifikasi.
                                </Link>
                            </p>

                            {status === 'verification-link-sent' && (
                                <p className="mt-1 font-semibold text-emerald-700">
                                    Tautan verifikasi baru telah dikirim ke email Anda.
                                </p>
                            )}
                        </div>
                    )}
                </form>
            </div>

            <div className="flex shrink-0 items-center justify-between gap-3 rounded-b-lg border-t border-slate-200 bg-slate-50/60 px-4 py-2.5">
                <div className="min-h-[20px]">
                    {recentlySuccessful && (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            <span>Perubahan tersimpan</span>
                        </span>
                    )}
                </div>

                <button
                    type="submit"
                    form="form-update-profile"
                    disabled={processing}
                    className="inline-flex h-8 items-center justify-center gap-1.5 rounded-md bg-blue-600 px-3.5 text-xs font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                >
                    <Save className="h-3.5 w-3.5" />
                    <span>Simpan Profil</span>
                </button>
            </div>

            {confirmOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-xs">
                    <div className="w-full max-w-md overflow-hidden rounded-lg border border-slate-200 bg-white shadow-xl">
                        <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3">
                            <div className="flex items-center gap-2">
                                <ShieldAlert className="h-4 w-4 text-blue-600" />
                                <h3 className="text-sm font-semibold text-slate-900">
                                    Konfirmasi Perubahan Profil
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
                            <p>
                                Pastikan data profil berikut sudah sesuai sebelum disimpan ke sistem:
                            </p>

                            <div className="space-y-1.5 rounded-md border border-slate-200 bg-slate-50 p-3">
                                <div className="flex justify-between gap-2">
                                    <span className="text-slate-500">Nama Lengkap:</span>
                                    <span className="font-semibold text-slate-900">{data.name || '-'}</span>
                                </div>
                                <div className="flex justify-between gap-2">
                                    <span className="text-slate-500">Alamat Email:</span>
                                    <span className="font-semibold text-slate-900">{data.email || '-'}</span>
                                </div>
                            </div>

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
                                    <span>{processing ? 'Menyimpan...' : 'Ya, Simpan Profil'}</span>
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </section>
    );
}

import { useRef, useState } from 'react';
import { useForm, usePage } from '@inertiajs/react';
import { Trash2, LockKeyhole, UserCheck, X, Loader2, AlertCircle } from 'lucide-react';

export default function DeleteUserForm({ className = '' }) {
    const user = usePage().props.auth.user;
    const expectedUsername = String(user?.username || user?.email || '').trim();

    const [confirmingUserDeletion, setConfirmingUserDeletion] = useState(false);
    const [confirmUsername, setConfirmUsername] = useState('');
    const usernameInput = useRef();
    const passwordInput = useRef();

    const {
        data,
        setData,
        delete: destroy,
        processing,
        reset,
        errors,
        clearErrors,
    } = useForm({
        password: '',
    });

    const isUsernameMatched = expectedUsername !== '' && confirmUsername.trim() === expectedUsername;
    const canSubmitDelete = isUsernameMatched && data.password.length > 0 && !processing;

    const confirmUserDeletion = () => {
        clearErrors();
        setConfirmUsername('');
        reset();
        setConfirmingUserDeletion(true);
        setTimeout(() => usernameInput.current?.focus(), 50);
    };

    const deleteUser = (e) => {
        e.preventDefault();
        if (!canSubmitDelete) return;

        destroy(route('profile.destroy'), {
            preserveScroll: true,
            onSuccess: () => closeModal(),
            onError: () => passwordInput.current?.focus(),
            onFinish: () => reset(),
        });
    };

    const closeModal = () => {
        if (processing) return;
        setConfirmingUserDeletion(false);
        setConfirmUsername('');
        clearErrors();
        reset();
    };

    return (
        <section className={className}>
            <div className="flex flex-col gap-2.5 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                    <h2 className="text-sm font-semibold text-rose-700">
                        Hapus Akun Permanen
                    </h2>
                    <p className="mt-0.5 text-xs text-slate-600">
                        Seluruh data dan akses yang terhubung ke akun ini akan dihapus secara permanen dan tidak dapat dipulihkan.
                    </p>
                </div>

                <button
                    type="button"
                    onClick={confirmUserDeletion}
                    className="inline-flex h-8 shrink-0 items-center justify-center gap-1.5 rounded-md bg-rose-600 px-3.5 text-xs font-semibold text-white transition hover:bg-rose-700"
                >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>Hapus Akun</span>
                </button>
            </div>

            {confirmingUserDeletion && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-xs">
                    <div className="w-full max-w-md overflow-hidden rounded-lg border border-slate-200 bg-white shadow-xl">
                        <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3">
                            <h3 className="text-sm font-semibold text-slate-900">
                                Konfirmasi Penghapusan Akun (2 Langkah)
                            </h3>

                            <button
                                type="button"
                                onClick={closeModal}
                                disabled={processing}
                                className="rounded-md p-1 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 disabled:opacity-50"
                                aria-label="Tutup modal"
                            >
                                <X className="h-4 w-4" />
                            </button>
                        </div>

                        <form onSubmit={deleteUser} className="space-y-3.5 p-4">
                            <p className="text-xs leading-relaxed text-slate-600">
                                Tindakan ini bersifat permanen. Untuk melanjutkan penghapusan akun, lengkapi kedua validasi di bawah ini:
                            </p>

                            <div className="space-y-1">
                                <label htmlFor="delete-account-username" className="text-xs font-semibold text-slate-700">
                                    1. Ketik <span className="rounded bg-rose-50 px-1.5 py-0.5 font-mono text-rose-700">{expectedUsername}</span> untuk konfirmasi <span className="text-rose-600">*</span>
                                </label>

                                <div className="relative">
                                    <UserCheck className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                                    <input
                                        id="delete-account-username"
                                        type="text"
                                        ref={usernameInput}
                                        value={confirmUsername}
                                        onChange={(e) => setConfirmUsername(e.target.value)}
                                        placeholder={expectedUsername}
                                        disabled={processing}
                                        autoComplete="off"
                                        required
                                        className={`h-9 w-full rounded-md border bg-white pl-9 pr-3 font-mono text-xs font-medium text-slate-800 outline-none transition focus:ring-1 ${
                                            confirmUsername.length > 0 && !isUsernameMatched
                                                ? 'border-rose-400 focus:border-rose-600 focus:ring-rose-600'
                                                : isUsernameMatched
                                                    ? 'border-emerald-500 focus:border-emerald-600 focus:ring-emerald-600'
                                                    : 'border-slate-300 focus:border-rose-600 focus:ring-rose-600'
                                        }`}
                                    />
                                </div>
                            </div>

                            <div className="space-y-1">
                                <label htmlFor="delete-account-password" className="text-xs font-semibold text-slate-700">
                                    2. Masukkan Kata Sandi Akun <span className="text-rose-600">*</span>
                                </label>

                                <div className="relative">
                                    <LockKeyhole className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                                    <input
                                        id="delete-account-password"
                                        type="password"
                                        ref={passwordInput}
                                        value={data.password}
                                        onChange={(e) => setData('password', e.target.value)}
                                        placeholder="Masukkan kata sandi Anda"
                                        disabled={processing || !isUsernameMatched}
                                        required
                                        className={`h-9 w-full rounded-md border bg-white pl-9 pr-3 text-xs font-medium text-slate-800 outline-none transition focus:ring-1 disabled:bg-slate-100 disabled:text-slate-400 ${
                                            errors.password
                                                ? 'border-rose-400 focus:border-rose-600 focus:ring-rose-600'
                                                : 'border-slate-300 focus:border-rose-600 focus:ring-rose-600'
                                        }`}
                                    />
                                </div>

                                {errors.password && (
                                    <p className="mt-1 flex items-center gap-1 text-[11px] font-medium text-rose-600">
                                        <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                                        <span>{errors.password}</span>
                                    </p>
                                )}
                            </div>

                            <div className="flex flex-col-reverse gap-2 border-t border-slate-200 pt-3 sm:flex-row sm:justify-end">
                                <button
                                    type="button"
                                    onClick={closeModal}
                                    disabled={processing}
                                    className="inline-flex h-8 items-center justify-center gap-1.5 rounded-md border border-slate-300 bg-white px-3.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
                                >
                                    <X className="h-3.5 w-3.5" />
                                    <span>Batal</span>
                                </button>

                                <button
                                    type="submit"
                                    disabled={!canSubmitDelete}
                                    className="inline-flex h-8 items-center justify-center gap-1.5 rounded-md bg-rose-600 px-3.5 text-xs font-semibold text-white transition hover:bg-rose-700 disabled:cursor-not-allowed disabled:opacity-50"
                                >
                                    {processing ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Trash2 className="h-3.5 w-3.5" />}
                                    <span>{processing ? 'Menghapus...' : 'Hapus Permanen'}</span>
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </section>
    );
}

import AuthenticatedLayout from '@/Components/Layout/AuthenticatedLayout';
import { Head } from '@inertiajs/react';
import DeleteUserForm from './Partials/DeleteUserForm';
import UpdatePasswordForm from './Partials/UpdatePasswordForm';
import UpdateProfileInformationForm from './Partials/UpdateProfileInformationForm';

export default function Edit({ mustVerifyEmail, status }) {
    return (
        <AuthenticatedLayout>
            <Head title="Pengaturan Profil" />

            <div className="flex w-full max-w-full flex-col justify-between gap-3 lg:h-[calc(100vh-5.75rem)] lg:overflow-hidden">
                <div className="flex shrink-0 flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
                    <div className="min-w-0">
                        <h1 className="text-base font-semibold tracking-tight text-slate-900">
                            Pengaturan Profil
                        </h1>
                        <p className="text-xs text-slate-500">
                            Kelola informasi akun, alamat email, dan keamanan kata sandi Anda
                        </p>
                    </div>
                </div>

                <div className="grid min-h-0 flex-1 grid-cols-1 gap-3 lg:grid-cols-2">
                    <div className="min-h-0 rounded-lg border border-slate-200 bg-white shadow-xs">
                        <UpdateProfileInformationForm
                            mustVerifyEmail={mustVerifyEmail}
                            status={status}
                        />
                    </div>

                    <div className="min-h-0 rounded-lg border border-slate-200 bg-white shadow-xs">
                        <UpdatePasswordForm />
                    </div>
                </div>

                <div className="shrink-0 rounded-lg border border-rose-200 bg-white shadow-xs">
                    <DeleteUserForm />
                </div>
            </div>
        </AuthenticatedLayout>
    );
}

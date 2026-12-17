<?php

namespace App\Http\Middleware;

use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Inertia\Middleware;

class HandleInertiaRequests extends Middleware
{
    protected $rootView = 'app';

    public function version(Request $request): ?string
    {
        return parent::version($request);
    }

    public function share(Request $request): array
    {
        $user = $request->user();
        $effectiveRole = $user?->effectiveRole();

        return [
            ...parent::share($request),

            'auth' => [
                'user' => $user ? [
                    ...$user->toArray(),
                    'must_change_password' => (int) ($user->must_change_password ?? 0),
                    'effective_role' => $effectiveRole,
                    'available_roles' => $user->availableRoles(),
                    'sudah_nilai_aplikasi' => Schema::hasTable('tb_penilaian_aplikasi')
                        && DB::table('tb_penilaian_aplikasi')
                            ->where('user_id', $user->id)
                            ->exists(),
                ] : null,
                'role' => $effectiveRole,
            ],

            'flash' => [
                'success' => fn () => $request->session()->get('success'),
                'error' => fn () => $request->session()->get('error'),
                'warning' => fn () => $request->session()->get('warning'),
            ],

            'tahunAktif' => fn () => $user
                ? $request->session()->get('tahun_aktif')
                : null,
        ];
    }
}

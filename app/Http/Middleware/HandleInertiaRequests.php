<?php

namespace App\Http\Middleware;

use Illuminate\Http\Request;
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

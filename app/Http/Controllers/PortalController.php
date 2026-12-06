<?php

namespace App\Http\Controllers;

use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Inertia\Inertia;
use Inertia\Response;

class PortalController extends Controller
{
    public function index(): Response
    {
        $year = (int) now()->format('Y');

        $categories = [
            ['id' => 'internal', 'label' => 'Tools Internal'],
            ['id' => 'official', 'label' => 'Official BPS Resmi'],
        ];

        $applications = Schema::hasTable('portal_aplikasi')
            ? DB::table('portal_aplikasi')
                ->where('is_active', 1)
                ->orderBy('urutan')
                ->orderBy('id')
                ->get()
                ->map(function ($item) {
                    $item->role = $item->role ?? 'all';
                    $item->external = (bool) $item->external;
                    $item->is_maintenance = (bool) ($item->is_maintenance ?? false);
                    return $item;
                })
            : collect();

        $portal = [
            'title' => 'Portal Aplikasi Kerja — BPS Kota Probolinggo',
            'description' => 'Satu pintu akses seluruh aplikasi internal, manajemen kegiatan, dan layanan resmi BPS Kota Probolinggo.',
            'institution' => 'BPS Kota Probolinggo',
            'hero' => [
                'badge' => 'PORTAL TERPADU BPS KOTA PROBOLINGGO',
                'title' => 'Satu Pintu Akses Aplikasi Kerja & Layanan Statistik',
                'subtitle' => 'Temukan dan buka seluruh sistem operasional internal, pengelolaan mitra, perjalanan dinas, serta aplikasi resmi BPS dengan cepat dan terstruktur.',
            ],
            'contact' => [
                'address' => 'Jl. Raya Panglima Sudirman No. 235, Kota Probolinggo, Jawa Timur',
                'email' => 'bps3574@bps.go.id',
                'phone' => '(0335) 421512',
            ],
        ];

        $banners = [
            [
                'id' => 'agenda-strategis',
                'badge' => "AGENDA STRATEGIS {$year}",
                'title' => 'Kesiapan Operasional & Pengelolaan Mitra Statistik',
                'description' => 'Pastikan seluruh penugasan mitra, realisasi kegiatan, dan dokumen BAST terinput tepat waktu melalui SIMANTU.',
                'actionLabel' => 'Masuk ke SIMANTU',
                'actionUrl' => '/login',
            ],
        ];

        return Inertia::render('Portal/Index', [
            'portal' => $portal,
            'applications' => $applications,
            'categories' => $categories,
            'banners' => $banners,
            'year' => $year,
        ]);
    }
}

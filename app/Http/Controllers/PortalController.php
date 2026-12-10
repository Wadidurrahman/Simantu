<?php

namespace App\Http\Controllers;

use App\Models\PortalPromosi;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Inertia\Inertia;
use Inertia\Response;

class PortalController extends Controller
{
    public function index(Request $request): Response
    {
        $now = now('Asia/Jakarta');
        $year = (int) $now->format('Y');

        $visitorStats = $this->catatDanHitungKunjungan($request, $now);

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

        $promotions = Schema::hasTable('tb_portal_promosi')
            ? PortalPromosi::tayang()
                ->get()
                ->map(fn (PortalPromosi $item) => [
                    'id' => $item->id,
                    'judul' => $item->judul,
                    'gambar' => $item->gambar,
                    'deskripsi' => $item->deskripsi,
                    'tautan' => $item->tautan,
                    'updated_at' => $item->updated_at?->timestamp,
                ])
                ->values()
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
                'label' => 'APLIKASI MOBILE ANDROID',
                'title' => 'Akses Data Statistik Lebih Mudah Lewat KOPRODA',
                'description' => 'Dapatkan ragam indikator strategis, publikasi, dan infografis resmi BPS Kota Probolinggo langsung dalam genggaman Anda.',
                'button' => 'Google Play Store',
                'url' => 'https://play.google.com/store/apps/details?id=id.go.bps.probolinggokota.koproda',
                'image' => '/portal-logos/koproda-mockup.webp',
                'image_alt' => 'Tampilan Aplikasi Android KOPRODA BPS Kota Probolinggo',
                'is_mockup' => true,
            ],
        ];

        return Inertia::render('Portal/Index', [
            'portal' => $portal,
            'applications' => $applications,
            'categories' => $categories,
            'banners' => $banners,
            'promotions' => $promotions,
            'visitorStats' => $visitorStats,
            'year' => $year,
        ]);
    }

    private function catatDanHitungKunjungan(Request $request, $now): array
    {
        if (!Schema::hasTable('tb_kunjungan_portal')) {
            return [
                'hari_ini' => 0,
                'bulan_ini' => 0,
                'total_kunjungan' => 0,
                'total_akses' => 0,
            ];
        }

        $tanggal = $now->toDateString();
        $ip = substr((string) ($request->ip() ?? '0.0.0.0'), 0, 45);

        $existing = DB::table('tb_kunjungan_portal')
            ->where('tanggal', $tanggal)
            ->where('ip_address', $ip)
            ->where('halaman', 'portal')
            ->first(['id', 'hits']);

        if ($existing) {
            DB::table('tb_kunjungan_portal')
                ->where('id', $existing->id)
                ->update([
                    'hits' => ((int) $existing->hits) + 1,
                    'updated_at' => $now,
                ]);
        } else {
            DB::table('tb_kunjungan_portal')->insert([
                'tanggal' => $tanggal,
                'ip_address' => $ip,
                'halaman' => 'portal',
                'hits' => 1,
                'created_at' => $now,
                'updated_at' => $now,
            ]);
        }

        return [
            'hari_ini' => (int) DB::table('tb_kunjungan_portal')->whereDate('tanggal', $tanggal)->count(),
            'bulan_ini' => (int) DB::table('tb_kunjungan_portal')
                ->whereYear('tanggal', $now->year)
                ->whereMonth('tanggal', $now->month)
                ->count(),
            'total_kunjungan' => (int) DB::table('tb_kunjungan_portal')->count(),
            'total_akses' => (int) DB::table('tb_kunjungan_portal')->sum('hits'),
        ];
    }
}

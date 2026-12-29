<?php

use App\Http\Controllers\DashboardController;
use App\Http\Controllers\DokumenMitraController;
use App\Http\Controllers\DokumentasiAndroidController;
use App\Http\Controllers\KegiatanController;
use App\Http\Controllers\KegiatanPetugasController;
use App\Http\Controllers\MasterMitraController;
use App\Http\Controllers\MitraKemitraanController;
use App\Http\Controllers\MitraPortalController;
use App\Http\Controllers\MonitoringKinerjaController;
use App\Http\Controllers\PegawaiController;
use App\Http\Controllers\PengaturanTahunController;
use App\Http\Controllers\PenilaianKinerjaController;
use App\Http\Controllers\PortalAplikasiController;
use App\Http\Controllers\PortalController;
use App\Http\Controllers\PortalPromosiController;
use App\Http\Controllers\ProfileController;
use App\Http\Controllers\RealisasiKegiatanController;
use App\Http\Controllers\RekapController;
use App\Http\Controllers\TimController;
use App\Http\Controllers\TranslokAlokasiController;
use App\Http\Controllers\TranslokDetailController;
use App\Http\Controllers\TranslokMasterController;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Route;
use Inertia\Inertia;

Route::get('/', function (Request $request) {
    $host = strtolower($request->getHost());

    if (in_array($host, ['simantu.bps3574.my.id', 'www.simantu.bps3574.my.id'], true)) {
        return auth()->check()
            ? redirect()->route('dashboard')
            : redirect()->route('login');
    }

    return app(PortalController::class)->index($request);
})->name('portal');

Route::get('/portal-promosi/{filename}', [PortalPromosiController::class, 'gambar'])
    ->where('filename', '[A-Za-z0-9._-]+')
    ->name('portal-promosi.gambar');

Route::domain('bps3574.my.id')->group(function () {
    Route::any('/{any}', function (Request $request, string $any) {
        $qs = $request->getQueryString();
        return redirect()->away('https://simantu.bps3574.my.id/' . ltrim($any, '/') . ($qs ? "?{$qs}" : ''), 302);
    })->where('any', '(?!portal-promosi/).+');
});

Route::domain('www.bps3574.my.id')->group(function () {
    Route::any('/{any}', function (Request $request, string $any) {
        $qs = $request->getQueryString();
        return redirect()->away('https://simantu.bps3574.my.id/' . ltrim($any, '/') . ($qs ? "?{$qs}" : ''), 302);
    })->where('any', '(?!portal-promosi/).+');
});

Route::middleware('auth')->group(function () {
    Route::put('/force-password-update', [ProfileController::class, 'forceUpdatePassword'])->name('password.force.update');

    Route::middleware(['verified', 'force.password'])->group(function () {
        Route::get('/dashboard', [DashboardController::class, 'index'])->name('dashboard');

        Route::prefix('portal-aplikasi')->name('portal-aplikasi.')->group(function () {
            Route::get('/', [PortalAplikasiController::class, 'index'])->name('index');
            Route::post('/', [PortalAplikasiController::class, 'store'])->name('store');
            Route::post('/{id}', [PortalAplikasiController::class, 'update'])->name('update');
            Route::patch('/{id}/toggle', [PortalAplikasiController::class, 'toggleActive'])->name('toggle');
            Route::patch('/{id}/toggle-maintenance', [PortalAplikasiController::class, 'toggleMaintenance'])->name('toggle-maintenance');
            Route::delete('/{id}', [PortalAplikasiController::class, 'destroy'])->name('destroy');
        });

        Route::prefix('portal-promosi')->name('portal-promosi.')->group(function () {
            Route::get('/', [PortalPromosiController::class, 'index'])->name('index');
            Route::post('/', [PortalPromosiController::class, 'store'])->name('store');
            Route::post('/{id}', [PortalPromosiController::class, 'update'])->whereNumber('id')->name('update');
            Route::patch('/{id}/toggle', [PortalPromosiController::class, 'toggleActive'])->whereNumber('id')->name('toggle');
            Route::patch('/{id}/restore', [PortalPromosiController::class, 'restore'])->whereNumber('id')->name('restore');
            Route::delete('/{id}', [PortalPromosiController::class, 'destroy'])->whereNumber('id')->name('destroy');
        });

        Route::prefix('laporan')->name('laporan.')->group(function () {
            Route::get('/rekap', [RekapController::class, 'rekapHonor'])->name('rekap');
            Route::get('/anggaran', [RekapController::class, 'monitoringAnggaran'])->name('anggaran');
            Route::get('/dokumentasi-android', [DokumentasiAndroidController::class, 'index'])->name('dokumentasi-android');
            Route::get('/dokumentasi-android/file/{id}', [DokumentasiAndroidController::class, 'downloadFile'])->name('dokumentasi-android.download');
            Route::get('/dokumentasi-android/pdf/{laporanId}', [DokumentasiAndroidController::class, 'exportPdf'])->name('dokumentasi-android.pdf');
            Route::get('/dokumentasi-android/zip/{laporanId}', [DokumentasiAndroidController::class, 'downloadZip'])->name('dokumentasi-android.zip');
        });

        Route::post('/kegiatan-petugas', [KegiatanPetugasController::class, 'store'])->name('kegiatan-petugas.store');
        Route::post('/kegiatan-petugas/copy', [KegiatanPetugasController::class, 'copyPenugasan'])->name('kegiatan-petugas.copy');

        Route::prefix('mitra')->name('mitra.')->group(function () {
            Route::get('/kemitraan', [MitraKemitraanController::class, 'index'])->name('kemitraan.index');
            Route::post('/kemitraan', [MitraKemitraanController::class, 'store'])->name('kemitraan.store');
            Route::put('/kemitraan/{id}', [MitraKemitraanController::class, 'update'])->name('kemitraan.update');
            Route::delete('/kemitraan/{id}', [MitraKemitraanController::class, 'destroy'])->name('kemitraan.destroy');
            Route::post('/kemitraan/copy', [MitraKemitraanController::class, 'copy'])->name('kemitraan.copy');

            Route::get('/rekap-mitra', [MitraKemitraanController::class, 'rekapMitra'])->name('rekap-mitra');
            Route::get('/rekap-kegiatan', [MitraKemitraanController::class, 'rekapKegiatan'])->name('rekap-kegiatan');

            Route::get('/tugas', [MitraPortalController::class, 'tugas'])->name('tugas');
            Route::get('/honor', [MitraPortalController::class, 'honor'])->name('honor');

            Route::post('/kemitraan/{id}/unlock-bast', [MitraKemitraanController::class, 'unlockBast'])->name('kemitraan.unlock-bast');
            Route::post('/kemitraan/tandai-dibayar', [MitraKemitraanController::class, 'tandaiDibayar'])->name('kemitraan.tandai-dibayar');

            Route::get('/template', [MasterMitraController::class, 'downloadTemplate'])->name('template');
            Route::post('/import', [MasterMitraController::class, 'importExcel'])->name('import');
        });

        Route::resource('mitra', MasterMitraController::class)->except(['create', 'show', 'edit']);

        Route::match(['get', 'post'], '/bast/{id_a}/cetak', [DokumenMitraController::class, 'cetak'])->name('bast.cetak');
        Route::get('/dokumen-mitra', [DokumenMitraController::class, 'index'])->name('dokumen-mitra.index');
        Route::post('/dokumen-mitra/simpan', [DokumenMitraController::class, 'simpanPenyesuaian'])->name('dokumen-mitra.simpan');
        Route::get('/dokumen-mitra/cetak', [DokumenMitraController::class, 'cetakDokumen'])->name('dokumen-mitra.cetak');
        Route::get('/dokumen-mitra/word', [DokumenMitraController::class, 'exportWord'])->name('dokumen-mitra.word');

        Route::get('/profile', [ProfileController::class, 'edit'])->name('profile.edit');
        Route::patch('/profile', [ProfileController::class, 'update'])->name('profile.update');
        Route::delete('/profile', [ProfileController::class, 'destroy'])->name('profile.destroy');

        Route::get('/kegiatan/realisasi', [RealisasiKegiatanController::class, 'index'])->name('kegiatan.realisasi');
        Route::post('/kegiatan/realisasi', [RealisasiKegiatanController::class, 'store'])->name('kegiatan.realisasi.store');
        Route::put('/kegiatan/realisasi/{id}', [RealisasiKegiatanController::class, 'update'])->name('kegiatan.realisasi.update');
        Route::get('/kegiatan/template', [KegiatanController::class, 'downloadTemplate'])->name('kegiatan.template');
        Route::post('/kegiatan/import', [KegiatanController::class, 'importExcel'])->name('kegiatan.import');
        Route::resource('kegiatan', KegiatanController::class)->except(['create', 'show', 'edit']);

        Route::prefix('translok')->group(function () {
            Route::get('/master', [TranslokMasterController::class, 'index'])->name('translok.master.index');
            Route::post('/master', [TranslokMasterController::class, 'store'])->name('translok.master.store');
            Route::put('/master/{id}', [TranslokMasterController::class, 'update'])->name('translok.master.update');
            Route::delete('/master/{id}', [TranslokMasterController::class, 'destroy'])->name('translok.master.destroy');
            Route::get('/master/template', [TranslokMasterController::class, 'downloadTemplate'])->name('translok.master.template');
            Route::post('/master/import', [TranslokMasterController::class, 'importExcel'])->name('translok.master.import');

            Route::get('/alokasi', [TranslokAlokasiController::class, 'index'])->name('translok.alokasi.index');
            Route::post('/alokasi', [TranslokAlokasiController::class, 'store'])->name('translok.alokasi.store');
            Route::put('/alokasi/{id}', [TranslokAlokasiController::class, 'update'])->name('translok.alokasi.update');
            Route::delete('/alokasi/{id}', [TranslokAlokasiController::class, 'destroy'])->name('translok.alokasi.destroy');

            Route::post('/tanggal-off', [TranslokAlokasiController::class, 'storeTanggalOff'])->name('translok.tgl-off.store');
            Route::delete('/tanggal-off/{tanggal}', [TranslokAlokasiController::class, 'destroyTanggalOff'])->name('translok.tgl-off.destroy');
            Route::patch('/pengaturan-kuota', [TranslokAlokasiController::class, 'updateBatasKuota'])->name('translok.pengaturan-kuota.update');

            Route::get('/detail', [TranslokDetailController::class, 'index'])->name('translok.detail.index');
            Route::post('/detail/availability', [TranslokDetailController::class, 'availability'])->name('translok.detail.availability');
            Route::post('/detail', [TranslokDetailController::class, 'store'])->name('translok.detail.store');
            Route::delete('/detail/{id}', [TranslokDetailController::class, 'destroy'])->name('translok.detail.destroy');

            Route::get('/view', [TranslokDetailController::class, 'view'])->name('translok.view.index');
        });

        Route::get('/pegawai/search-nip', [PegawaiController::class, 'searchNip'])->name('pegawai.search-nip');
        Route::resource('pegawai', PegawaiController::class)->except(['create', 'show', 'edit']);

        Route::resource('tim', TimController::class)->except(['create', 'show', 'edit']);
        Route::post('/tim/{id}/anggota', [TimController::class, 'syncAnggota'])->name('tim.anggota.sync');

        Route::prefix('penilaian')->name('penilaian.')->group(function () {
            Route::get('/input', [PenilaianKinerjaController::class, 'input'])->name('input');
            Route::post('/simpan', [PenilaianKinerjaController::class, 'simpan'])->name('simpan');
            Route::delete('/{id}', [PenilaianKinerjaController::class, 'hapus'])->name('hapus');
            Route::get('/rekap', [PenilaianKinerjaController::class, 'rekap'])->name('rekap');
        });

        Route::prefix('monitoring-kinerja')->name('monitoring-kinerja.')->group(function () {
            Route::get('/', [MonitoringKinerjaController::class, 'index'])->name('index');
            Route::post('/transfer', [MonitoringKinerjaController::class, 'transfer'])->name('transfer');
            Route::post('/{entitas}', [MonitoringKinerjaController::class, 'store'])
                ->whereIn('entitas', ['iku', 'rk_ketua', 'proyek', 'rk_anggota', 'iki'])
                ->name('store');
            Route::put('/{entitas}/{id}', [MonitoringKinerjaController::class, 'update'])
                ->whereIn('entitas', ['iku', 'rk_ketua', 'proyek', 'rk_anggota', 'iki'])
                ->whereNumber('id')
                ->name('update');
            Route::delete('/{entitas}/{id}', [MonitoringKinerjaController::class, 'destroy'])
                ->whereIn('entitas', ['iku', 'rk_ketua', 'proyek', 'rk_anggota', 'iki'])
                ->whereNumber('id')
                ->name('destroy');
        });

        Route::prefix('pengaturan/tahun-sbm')->name('pengaturan.tahun-sbm.')->group(function () {
            Route::get('/', [PengaturanTahunController::class, 'index'])->name('index');
            Route::post('/', [PengaturanTahunController::class, 'store'])->name('store');
            Route::post('/bulk-destroy', [PengaturanTahunController::class, 'bulkDestroy'])->name('bulk-destroy');
            Route::put('/{tahun}', [PengaturanTahunController::class, 'update'])->name('update');
            Route::delete('/{tahun}', [PengaturanTahunController::class, 'destroy'])->name('destroy');
        });

        Route::get('/pengaturan/penilaian-aplikasi', function (Request $request) {
            abort_unless($request->user()->effectiveRole() === 'super_admin', 403);

            $items = DB::table('tb_penilaian_aplikasi as p')
                ->join('users as u', 'u.id', '=', 'p.user_id')
                ->select(
                    'p.id',
                    'u.name as nama_pegawai',
                    'u.username',
                    'u.role',
                    'p.rating',
                    'p.sesuai_kebutuhan',
                    'p.kritik_saran',
                    'p.halaman_terakhir',
                    'p.created_at'
                )
                ->orderByDesc('p.created_at')
                ->get();

            $total = $items->count();
            $rataRating = $total > 0 ? round($items->avg('rating'), 2) : 0;
            $sesuaiCount = $items->where('sesuai_kebutuhan', 'ya')->count();
            $persenSesuai = $total > 0 ? round(($sesuaiCount / $total) * 100) : 0;

            return Inertia::render('Pengaturan/PenilaianAplikasi', [
                'penilaian' => $items->values()->all(),
                'ringkasan' => [
                    'total' => $total,
                    'rata_rating' => $rataRating,
                    'sesuai_ya' => $sesuaiCount,
                    'persen_sesuai' => $persenSesuai,
                ],
            ]);
        })->name('pengaturan.penilaian-aplikasi.index');

        Route::post('/penilaian-aplikasi', function (Request $request) {
            $validated = $request->validate([
                'rating' => ['required', 'integer', 'min:1', 'max:5'],
                'sesuai_kebutuhan' => ['required', 'in:ya,sebagian,tidak'],
                'kritik_saran' => ['required', 'string', 'min:5', 'max:2000'],
                'halaman_terakhir' => ['nullable', 'string', 'max:255'],
                'logout_setelah' => ['nullable', 'boolean'],
            ]);

            DB::table('tb_penilaian_aplikasi')->insert([
                'user_id' => $request->user()->id,
                'rating' => $validated['rating'],
                'sesuai_kebutuhan' => $validated['sesuai_kebutuhan'],
                'kritik_saran' => $validated['kritik_saran'],
                'halaman_terakhir' => $validated['halaman_terakhir'] ?? null,
                'created_at' => now('Asia/Jakarta'),
                'updated_at' => now('Asia/Jakarta'),
            ]);

            if (!empty($validated['logout_setelah'])) {
                Auth::guard('web')->logout();
                $request->session()->invalidate();
                $request->session()->regenerateToken();

                return redirect()->route('login')->with(
                    'success',
                    'Terima kasih atas penilaian dan masukannya!'
                );
            }

            return back()->with('success', 'Terima kasih atas penilaian dan masukannya!');
        })->name('penilaian-aplikasi.store');

        Route::post('/switch-role', function (Request $request) {
            $validated = $request->validate([
                'role' => ['required', 'string', 'max:50'],
            ]);

            $user = $request->user();
            $allowed = $user->availableRoles();

            abort_unless(
                in_array($validated['role'], $allowed, true),
                403,
                'Anda tidak memiliki izin untuk beralih ke peran ini.'
            );

            $request->session()->put('active_role', $validated['role']);

            return redirect()->route('dashboard')->with(
                'success',
                'Peran aktif berhasil diubah ke ' . str_replace('_', ' ', $validated['role']) . '.'
            );
        })->name('switch-role');
    });
});

require __DIR__ . '/auth.php';
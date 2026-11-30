<?php

use App\Http\Controllers\PortalController;
use App\Http\Controllers\DashboardController;
use App\Http\Controllers\KegiatanController;
use App\Http\Controllers\PegawaiController;
use App\Http\Controllers\TimController;
use App\Http\Controllers\ProfileController;
use App\Http\Controllers\TranslokMasterController;
use App\Http\Controllers\TranslokAlokasiController;
use App\Http\Controllers\TranslokDetailController;
use App\Http\Controllers\KegiatanPetugasController;
use App\Http\Controllers\MitraKemitraanController;
use App\Http\Controllers\DokumenMitraController;
use App\Http\Controllers\RekapController;
use App\Http\Controllers\PenilaianKinerjaController;
use Illuminate\Support\Facades\Route;
use Inertia\Inertia;

Route::get('/', [PortalController::class, 'index'])->name('portal');

Route::middleware('auth')->group(function () {
    Route::put('/force-password-update', [ProfileController::class, 'forceUpdatePassword'])->name('password.force.update');

    Route::middleware(['verified', 'force.password'])->group(function () {
        Route::get('/dashboard', [DashboardController::class, 'index'])->name('dashboard');

        Route::get('/laporan/rekap', [RekapController::class, 'rekapHonor'])->name('laporan.rekap');
        Route::get('/laporan/anggaran', [RekapController::class, 'monitoringAnggaran'])->name('laporan.anggaran');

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

            Route::get('/tugas', fn () => 'Halaman Tugas Saya')->name('tugas');
            Route::get('/honor', fn () => 'Halaman Honorarium Saya')->name('honor');
        });

        Route::post('/bast/{id_a}/cetak', [DokumenMitraController::class, 'cetak'])->name('bast.cetak');
        Route::get('/bast/{id_a}/cetak', [DokumenMitraController::class, 'cetak']);
        Route::post('/dokumen-mitra/simpan', [DokumenMitraController::class, 'simpanPenyesuaian'])->name('dokumen-mitra.simpan');
        Route::get('/dokumen-mitra/cetak', [DokumenMitraController::class, 'cetakDokumen'])->name('dokumen-mitra.cetak');
        Route::get('/dokumen-mitra/word', [DokumenMitraController::class, 'exportWord'])->name('dokumen-mitra.word');

        Route::get('/profile', [ProfileController::class, 'edit'])->name('profile.edit');
        Route::patch('/profile', [ProfileController::class, 'update'])->name('profile.update');
        Route::delete('/profile', [ProfileController::class, 'destroy'])->name('profile.destroy');

        Route::get('/kegiatan/realisasi', fn () => Inertia::render('Kegiatan/Realisasi'))->name('kegiatan.realisasi');
        Route::resource('kegiatan', KegiatanController::class)->except(['create', 'show', 'edit']);

        Route::prefix('translok')->group(function () {
            Route::get('/master', [TranslokMasterController::class, 'index'])->name('translok.master.index');
            Route::post('/master', [TranslokMasterController::class, 'store'])->name('translok.master.store');
            Route::put('/master/{id}', [TranslokMasterController::class, 'update'])->name('translok.master.update');
            Route::delete('/master/{id}', [TranslokMasterController::class, 'destroy'])->name('translok.master.destroy');

            Route::get('/alokasi', [TranslokAlokasiController::class, 'index'])->name('translok.alokasi.index');
            Route::post('/alokasi', [TranslokAlokasiController::class, 'store'])->name('translok.alokasi.store');
            Route::put('/alokasi/{id}', [TranslokAlokasiController::class, 'update'])->name('translok.alokasi.update');
            Route::delete('/alokasi/{id}', [TranslokAlokasiController::class, 'destroy'])->name('translok.alokasi.destroy');

            Route::post('/tanggal-off', [TranslokAlokasiController::class, 'storeTanggalOff'])->name('translok.tgl-off.store');
            Route::delete('/tanggal-off/{tanggal}', [TranslokAlokasiController::class, 'destroyTanggalOff'])->name('translok.tgl-off.destroy');

            Route::get('/detail', [TranslokDetailController::class, 'index'])->name('translok.detail.index');
            Route::post('/detail/availability', [TranslokDetailController::class, 'availability'])->name('translok.detail.availability');
            Route::post('/detail', [TranslokDetailController::class, 'store'])->name('translok.detail.store');
            Route::delete('/detail/{id}', [TranslokDetailController::class, 'destroy'])->name('translok.detail.destroy');

            Route::get('/view', [TranslokDetailController::class, 'view'])->name('translok.view.index');
        });

        Route::get('/pegawai/search-nip', [PegawaiController::class, 'searchNip'])->name('pegawai.search-nip');
        Route::resource('pegawai', PegawaiController::class)->except(['create', 'show', 'edit']);
        Route::resource('tim', TimController::class)->except(['create', 'show', 'edit']);

        Route::get('/mitra', fn () => 'Halaman Master Mitra')->name('mitra.index');

        Route::prefix('penilaian')->name('penilaian.')->group(function () {
            Route::get('/input', [PenilaianKinerjaController::class, 'input'])->name('input');
            Route::post('/simpan', [PenilaianKinerjaController::class, 'simpan'])->name('simpan');
            Route::delete('/{id}', [PenilaianKinerjaController::class, 'hapus'])->name('hapus');
            Route::get('/rekap', [PenilaianKinerjaController::class, 'rekap'])->name('rekap');
        });
    });
});

require __DIR__.'/auth.php';

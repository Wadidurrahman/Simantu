<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Inertia\Inertia;
use Inertia\Response;

class MitraPortalController extends Controller
{
    private function resolveTahun(Request $request): string
    {
        return (string) ($request->input('tahun')
            ?? session('tahun_aktif')
            ?? now('Asia/Jakarta')->year);
    }

    private function resolveMitra(object $user): ?object
    {
        if (!Schema::hasTable('tb_mitra')) {
            return null;
        }

        return DB::table('tb_mitra')
            ->where(function ($q) use ($user) {
                $q->where('user_id', $user->id);
                if (!empty($user->email)) {
                    $q->orWhere('email', $user->email);
                }
            })
            ->first();
    }

    private function getBatasSbm(string $tahun): float
    {
        if (Schema::hasTable('master_tahun') && Schema::hasColumn('master_tahun', 'batas_sbm')) {
            $val = DB::table('master_tahun')->where('tahun', $tahun)->value('batas_sbm');
            if ($val !== null && (float) $val > 0) {
                return (float) $val;
            }
        }
        return 3300000.0;
    }

    public function tugas(Request $request): Response
    {
        $user = $request->user();
        abort_unless($user->role === 'mitra', 403);

        $tahun = $this->resolveTahun($request);
        $bulan = $request->filled('bulan') ? (int) $request->input('bulan') : null;
        $mitra = $this->resolveMitra($user);

        $items = collect();
        if ($mitra) {
            $items = DB::table('tb_kegiatan_petugas as kp')
                ->join('tb_kegiatan_translok as k', 'k.id', '=', 'kp.kegiatan_id')
                ->leftJoin('tb_tim as t', 't.id', '=', 'k.tim_id')
                ->where('kp.mitra_id', $mitra->id)
                ->where('kp.tahun', $tahun)
                ->where('kp.status', '!=', 'dibatalkan')
                ->when($bulan, fn ($q) => $q->where('kp.bulan', $bulan))
                ->orderByDesc('kp.bulan')
                ->orderByDesc('kp.id')
                ->get([
                    'kp.id',
                    'kp.bulan',
                    'kp.tahun',
                    'kp.sebagai',
                    'kp.satuan',
                    'kp.vol',
                    'kp.hr_satuan',
                    'kp.jml_hr',
                    'kp.status',
                    'kp.no_spt',
                    'kp.tgl_spt',
                    'kp.no_bast',
                    'kp.tgl_bast',
                    'k.kd_giat',
                    'k.ur_giat',
                    'k.tanggal_mulai',
                    'k.tanggal_selesai',
                    't.nama_tim',
                ]);
        }

        return Inertia::render('Mitra/TugasSaya', [
            'filters' => ['tahun' => $tahun, 'bulan' => $bulan],
            'mitra' => $mitra,
            'items' => $items,
        ]);
    }

    public function honor(Request $request): Response
    {
        $user = $request->user();
        abort_unless($user->role === 'mitra', 403);

        $tahun = $this->resolveTahun($request);
        $bulan = (int) ($request->input('bulan') ?: now('Asia/Jakarta')->month);
        $mitra = $this->resolveMitra($user);
        $batasSbm = $this->getBatasSbm($tahun);

        $items = collect();
        if ($mitra) {
            $items = DB::table('tb_kegiatan_petugas as kp')
                ->join('tb_kegiatan_translok as k', 'k.id', '=', 'kp.kegiatan_id')
                ->leftJoin('tb_tim as t', 't.id', '=', 'k.tim_id')
                ->where('kp.mitra_id', $mitra->id)
                ->where('kp.tahun', $tahun)
                ->where('kp.bulan', $bulan)
                ->where('kp.status', '!=', 'dibatalkan')
                ->orderByDesc('kp.id')
                ->get([
                    'kp.id',
                    'kp.bulan',
                    'kp.tahun',
                    'kp.sebagai',
                    'kp.satuan',
                    'kp.hr_satuan',
                    'kp.vol',
                    'kp.jml_hr',
                    'kp.status',
                    'kp.no_spt',
                    'kp.tgl_spt',
                    'kp.no_bast',
                    'kp.tgl_bast',
                    'k.kd_giat',
                    'k.ur_giat',
                    't.nama_tim',
                ]);
        }

        return Inertia::render('Mitra/RiwayatHonor', [
            'filters' => ['tahun' => $tahun, 'bulan' => $bulan],
            'batasSbm' => $batasSbm,
            'mitra' => $mitra,
            'items' => $items,
        ]);
    }
}

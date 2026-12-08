<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Inertia\Inertia;
use Inertia\Response;

class RekapController extends Controller
{
    public function rekapHonor(Request $request): Response
    {
        $tahun = $this->tahunAktif($request);
        $bulan = (string) $request->input('bulan', 'all');
        $timIds = $this->daftarTimPengguna($request->user(), $tahun);
        $tabelMitra = $this->tabelMitra();

        $query = DB::table('tb_kegiatan_petugas as kp')
            ->join('tb_kegiatan_translok as k', 'k.id', '=', 'kp.kegiatan_id')
            ->leftJoin('users as u', 'u.id', '=', 'kp.user_id')
            ->where('kp.tahun', (string) $tahun)
            ->where('kp.status', '!=', 'dibatalkan');

        if ($tabelMitra) {
            $query->leftJoin("{$tabelMitra} as m", 'm.id', '=', 'kp.mitra_id');
        }

        if ($timIds !== null) {
            $query->whereIn('k.tim_id', $timIds);
        }

        if ($bulan !== 'all' && $bulan !== '') {
            $query->where('kp.bulan', (int) $bulan);
        }

        $kolomIdSobat = $tabelMitra && Schema::hasColumn($tabelMitra, 'id_sobat')
            ? 'COALESCE(m.id_sobat, u.nip, "-")'
            : 'COALESCE(u.nip, "-")';

        $kolomNama = $tabelMitra
            ? 'COALESCE(m.nama, u.name, "Tanpa Nama")'
            : 'COALESCE(u.name, "Tanpa Nama")';

        $rekap = $query
            ->select(
                DB::raw("{$kolomIdSobat} as id_sobat"),
                DB::raw("{$kolomNama} as nama"),
                DB::raw('COALESCE(SUM(kp.vol), 0) as total_vol'),
                DB::raw('COALESCE(SUM(kp.jml_hr), 0) as total_honor'),
                DB::raw('COUNT(DISTINCT kp.kegiatan_id) as jumlah_kegiatan')
            )
            ->groupByRaw("{$kolomIdSobat}, {$kolomNama}")
            ->orderBy('nama')
            ->get();

        return Inertia::render('Laporan/RekapHonor', [
            'rekap' => $rekap,
            'tahun' => $tahun,
            'bulan' => $bulan,
        ]);
    }

    public function monitoringAnggaran(Request $request): Response
    {
        $tahun = $this->tahunAktif($request);
        $tahunString = (string) $tahun;
        $timIds = $this->daftarTimPengguna($request->user(), $tahun);

        $qHonor = DB::table('tb_kegiatan_petugas as kp')
            ->join('tb_kegiatan_translok as k', 'k.id', '=', 'kp.kegiatan_id')
            ->where('kp.tahun', $tahunString)
            ->where('kp.status', '!=', 'dibatalkan');

        if ($timIds !== null) {
            $qHonor->whereIn('k.tim_id', $timIds);
        }

        $dataHonor = $qHonor
            ->selectRaw('COALESCE(SUM(kp.jml_hr), 0) as pagu')
            ->selectRaw("COALESCE(SUM(CASE WHEN kp.status IN ('disetujui', 'dibayar', 'selesai') THEN kp.jml_hr ELSE 0 END), 0) as realisasi")
            ->first();

        $paguHonor = (float) ($dataHonor->pagu ?? 0);
        $realisasiHonor = (float) ($dataHonor->realisasi ?? 0);

        $qPaguTranslok = DB::table('tb_translok_master')->where('tahun', $tahunString);
        $qRealisasiTranslok = DB::table('tb_translok_alokasi as a')
            ->join('tb_translok_master as m', 'm.id', '=', 'a.translok_master_id')
            ->where('m.tahun', $tahunString)
            ->whereIn('a.status', ['disetujui', 'selesai']);

        if ($timIds !== null) {
            $qPaguTranslok->whereIn('tim_id', $timIds);
            $qRealisasiTranslok->whereIn('m.tim_id', $timIds);
        }

        $paguTranslok = (float) $qPaguTranslok
            ->selectRaw('COALESCE(SUM(vol_a * rate), 0) as total')
            ->value('total');

        $realisasiTranslok = (float) $qRealisasiTranslok
            ->selectRaw('COALESCE(SUM(a.volume * m.rate), 0) as total')
            ->value('total');

        $anggaran = [
            [
                'id' => 'honor',
                'label' => 'Honorarium Mitra & Petugas',
                'pagu' => $paguHonor,
                'realisasi' => $realisasiHonor,
                'sisa' => max(0, $paguHonor - $realisasiHonor),
                'persentase' => $paguHonor > 0 ? round(($realisasiHonor / $paguHonor) * 100, 2) : 0,
            ],
            [
                'id' => 'translok',
                'label' => 'Perjalanan Dinas (Translok)',
                'pagu' => $paguTranslok,
                'realisasi' => $realisasiTranslok,
                'sisa' => max(0, $paguTranslok - $realisasiTranslok),
                'persentase' => $paguTranslok > 0 ? round(($realisasiTranslok / $paguTranslok) * 100, 2) : 0,
            ],
        ];

        return Inertia::render('Laporan/MonitoringAnggaran', [
            'anggaran' => $anggaran,
            'tahun' => $tahun,
        ]);
    }

    private function tabelMitra(): ?string
    {
        foreach (['tb_mitra', 'mitra', 'mitras'] as $tabel) {
            if (Schema::hasTable($tabel)) {
                return $tabel;
            }
        }
        return null;
    }

    private function tahunAktif(Request $request): int
    {
        $sekarang = now('Asia/Jakarta');
        $tahun = (int) $request->session()->get('tahun_aktif', $sekarang->year);

        if ($tahun < 2020 || $tahun > $sekarang->year + 1) {
            $tahun = $sekarang->year;
            $request->session()->put('tahun_aktif', $tahun);
        }

        return $tahun;
    }

    private function daftarTimPengguna(object $pengguna, int $tahun): ?array
    {
        if (in_array($pengguna->role, ['super_admin', 'admin', 'pimpinan', 'operator'], true)) {
            return null;
        }

        if ($pengguna->role === 'ketua_tim') {
            return DB::table('tb_tim')
                ->where('tahun', (string) $tahun)
                ->where('ketua_id', $pengguna->id)
                ->pluck('id')
                ->all();
        }

        if ($pengguna->role === 'pegawai') {
            return DB::table('tb_anggota_tim as a')
                ->join('tb_tim as t', 't.id', '=', 'a.tim_id')
                ->where('t.tahun', (string) $tahun)
                ->where('a.pegawai_id', $pengguna->id)
                ->pluck('a.tim_id')
                ->all();
        }

        return [];
    }
}

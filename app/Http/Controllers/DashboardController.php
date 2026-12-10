<?php

namespace App\Http\Controllers;

use Carbon\Carbon;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Inertia\Inertia;
use Inertia\Response;

class DashboardController extends Controller
{
    public function index(Request $request): Response
    {
        $sekarang = now('Asia/Jakarta');
        $tahun = (int) $request->session()->get('tahun_aktif', $sekarang->year);

        if (!$request->session()->has('tahun_aktif') || $tahun < 2020 || $tahun > $sekarang->year + 1) {
            $tahun = $sekarang->year;
            $request->session()->put('tahun_aktif', $tahun);
        }

        $pengguna = $request->user();

        if ($pengguna->role === 'mitra') {
            return $this->dashboardMitra($pengguna, $tahun);
        }

        $timIds = $this->daftarTimPengguna($pengguna, $tahun);
        $honor = $this->ringkasanHonor($tahun, $timIds);
        $translok = $this->ringkasanTranslok($tahun, $timIds);

        return Inertia::render('Dashboard', [
            'tahun' => $tahun,
            'kpi' => $this->statistik($tahun, $honor['persentase'], $timIds),
            'kegiatanTerkini' => $this->kegiatanTerkini($tahun, $timIds),
            'grafikKunjungan' => $this->dataGrafikKunjungan($sekarang),
            'serapanAnggaran' => [
                [
                    'id' => 1,
                    'label' => 'Honor Dibayar dari yang Disetujui',
                    'persentase' => $honor['persentase'],
                    'color' => 'blue',
                ],
                [
                    'id' => 2,
                    'label' => 'Nilai Pagu Translok Dialokasikan',
                    'persentase' => $translok['persentase'],
                    'color' => 'amber',
                ],
            ],
        ]);
    }

    private function dataGrafikKunjungan(Carbon $sekarang): array
    {
        $mulai = $sekarang->copy()->subDays(13)->startOfDay();
        $selesai = $sekarang->copy()->endOfDay();

        $rows = Schema::hasTable('tb_kunjungan_portal')
            ? DB::table('tb_kunjungan_portal')
                ->whereBetween('tanggal', [$mulai->toDateString(), $selesai->toDateString()])
                ->selectRaw('tanggal, COUNT(*) as pengunjung, COALESCE(SUM(hits), 0) as akses')
                ->groupBy('tanggal')
                ->get()
                ->keyBy('tanggal')
            : collect();

        $series = [];
        for ($i = 13; $i >= 0; $i--) {
            $tgl = $sekarang->copy()->subDays($i);
            $key = $tgl->toDateString();
            $row = $rows->get($key);

            $series[] = [
                'tanggal' => $key,
                'label' => $tgl->locale('id')->translatedFormat('d M'),
                'pengunjung' => $row ? (int) $row->pengunjung : 0,
                'akses' => $row ? (int) $row->akses : 0,
            ];
        }

        $hariIni = Schema::hasTable('tb_kunjungan_portal')
            ? (int) DB::table('tb_kunjungan_portal')->whereDate('tanggal', $sekarang->toDateString())->count()
            : 0;

        $bulanIni = Schema::hasTable('tb_kunjungan_portal')
            ? (int) DB::table('tb_kunjungan_portal')
                ->whereYear('tanggal', $sekarang->year)
                ->whereMonth('tanggal', $sekarang->month)
                ->count()
            : 0;

        $totalSemua = Schema::hasTable('tb_kunjungan_portal')
            ? (int) DB::table('tb_kunjungan_portal')->count()
            : 0;

        return [
            'hari_ini' => $hariIni,
            'bulan_ini' => $bulanIni,
            'total' => $totalSemua,
            'series' => $series,
        ];
    }

    private function dashboardMitra(object $pengguna, int $tahun): Response
    {
        $tahunString = (string) $tahun;
        $bulanIni = now('Asia/Jakarta')->month;

        $mitra = DB::table('tb_mitra')
            ->where(function ($query) use ($pengguna) {
                $query->where('user_id', $pengguna->id);
                if (!empty($pengguna->email)) {
                    $query->orWhere('email', $pengguna->email);
                }
            })
            ->first();

        if (!$mitra) {
            return Inertia::render('Dashboard', [
                'tahun' => $tahun,
                'kpi' => [
                    'kegiatan_aktif' => 0,
                    'kegiatan_baru_bulan_ini' => 0,
                    'translok_berjalan' => 0,
                    'translok_pending' => 0,
                    'realisasi_honor' => 0,
                    'mitra_terlibat' => 0,
                ],
                'kegiatanTerkini' => [],
                'grafikKunjungan' => null,
                'serapanAnggaran' => [],
            ]);
        }

        $baseQuery = DB::table('tb_kegiatan_petugas as kp')
            ->join('tb_kegiatan_translok as k', 'k.id', '=', 'kp.kegiatan_id')
            ->leftJoin('tb_tim as t', 't.id', '=', 'k.tim_id')
            ->where('kp.mitra_id', $mitra->id)
            ->where('kp.tahun', $tahunString)
            ->where('kp.status', '!=', 'dibatalkan');

        $totalKegiatan = (clone $baseQuery)->count();
        $kegiatanBulanIni = (clone $baseQuery)->where('kp.bulan', $bulanIni)->count();
        $sudahBast = (clone $baseQuery)->whereNotNull('kp.no_bast')->count();
        $menungguBast = (clone $baseQuery)->whereNull('kp.no_bast')->count();

        $totalHonor = (float) (clone $baseQuery)->sum('kp.jml_hr');
        $honorDibayar = (float) (clone $baseQuery)->where('kp.status', 'dibayar')->sum('kp.jml_hr');
        $persenDibayar = $this->persentase($honorDibayar, $totalHonor);

        $kegiatanTerkini = (clone $baseQuery)
            ->orderByDesc('kp.bulan')
            ->orderByDesc('kp.id')
            ->limit(30)
            ->get([
                'kp.id',
                'kp.bulan',
                'kp.vol',
                'kp.satuan',
                'kp.status',
                'kp.no_bast',
                'k.kd_giat',
                'k.ur_giat',
                'k.tanggal_selesai',
                't.nama_tim',
            ])
            ->map(function ($row) {
                $namaBulan = Carbon::createFromDate(null, (int) $row->bulan, 1)
                    ->locale('id')
                    ->translatedFormat('F');

                $statusLabel = match (true) {
                    $row->status === 'dibayar' => 'Dibayar',
                    !empty($row->no_bast) => 'BAST Terbit',
                    default => 'Berjalan',
                };

                $statusColor = match (true) {
                    $row->status === 'dibayar' => 'emerald',
                    !empty($row->no_bast) => 'blue',
                    default => 'amber',
                };

                return [
                    'id' => $row->id,
                    'nama' => "[{$row->kd_giat}] {$row->ur_giat} ({$row->vol} {$row->satuan})",
                    'tim' => $row->nama_tim ?? '',
                    'tenggat' => $row->tanggal_selesai
                        ? Carbon::parse($row->tanggal_selesai)->locale('id')->translatedFormat('d F Y')
                        : "Bulan {$namaBulan}",
                    'status' => $statusLabel,
                    'status_color' => $statusColor,
                ];
            })
            ->all();

        return Inertia::render('Dashboard', [
            'tahun' => $tahun,
            'kpi' => [
                'kegiatan_aktif' => $totalKegiatan,
                'kegiatan_baru_bulan_ini' => $kegiatanBulanIni,
                'translok_berjalan' => $sudahBast,
                'translok_pending' => $menungguBast,
                'realisasi_honor' => $persenDibayar,
                'mitra_terlibat' => 1,
            ],
            'kegiatanTerkini' => $kegiatanTerkini,
            'grafikKunjungan' => null,
            'serapanAnggaran' => [
                [
                    'id' => 1,
                    'label' => 'Honorarium Dibayar dari Total Penugasan',
                    'persentase' => $persenDibayar,
                    'color' => 'emerald',
                ],
                [
                    'id' => 2,
                    'label' => 'Kelengkapan BAST Kegiatan',
                    'persentase' => $this->persentase((float) $sudahBast, (float) $totalKegiatan),
                    'color' => 'blue',
                ],
            ],
        ]);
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

    private function statistik(int $tahun, int $persentaseHonor, ?array $timIds): array
    {
        $sekarang = now('Asia/Jakarta');
        $tahunString = (string) $tahun;
        $tanggal = $sekarang->toDateString();
        $awalBulan = Carbon::create($tahun, $sekarang->month, 1, 0, 0, 0, 'Asia/Jakarta')->startOfMonth()->toDateTimeString();
        $akhirBulan = Carbon::create($tahun, $sekarang->month, 1, 0, 0, 0, 'Asia/Jakarta')->endOfMonth()->toDateTimeString();

        $qKegiatanAktif = DB::table('tb_kegiatan_translok')
            ->where('tahun', $tahunString)
            ->where('status', 'berjalan')
            ->where('is_active', 1);

        $qKegiatanBaru = DB::table('tb_kegiatan_translok')
            ->where('tahun', $tahunString)
            ->whereBetween('created_at', [$awalBulan, $akhirBulan]);

        $qTranslokBerjalan = DB::table('tb_translok_alokasi as alokasi')
            ->join('tb_translok_master as master', 'master.id', '=', 'alokasi.translok_master_id')
            ->where('master.tahun', $tahunString)
            ->where('alokasi.status', 'disetujui')
            ->whereDate('alokasi.tanggal_mulai', '<=', $tanggal)
            ->whereDate('alokasi.tanggal_selesai', '>=', $tanggal);

        $qTranslokPending = DB::table('tb_translok_alokasi as alokasi')
            ->join('tb_translok_master as master', 'master.id', '=', 'alokasi.translok_master_id')
            ->where('master.tahun', $tahunString)
            ->where('alokasi.status', 'draft');

        $qMitra = DB::table('tb_kegiatan_petugas as kp')
            ->join('tb_kegiatan_translok as k', 'k.id', '=', 'kp.kegiatan_id')
            ->where('kp.tahun', $tahunString)
            ->whereNotNull('kp.mitra_id')
            ->where('kp.status', '!=', 'dibatalkan');

        if ($timIds !== null) {
            $qKegiatanAktif->whereIn('tim_id', $timIds);
            $qKegiatanBaru->whereIn('tim_id', $timIds);
            $qTranslokBerjalan->whereIn('master.tim_id', $timIds);
            $qTranslokPending->whereIn('master.tim_id', $timIds);
            $qMitra->whereIn('k.tim_id', $timIds);
        }

        return [
            'kegiatan_aktif' => $qKegiatanAktif->count(),
            'kegiatan_baru_bulan_ini' => $qKegiatanBaru->count(),
            'translok_berjalan' => $qTranslokBerjalan->count(),
            'translok_pending' => $qTranslokPending->count(),
            'realisasi_honor' => $persentaseHonor,
            'mitra_terlibat' => $qMitra->distinct()->count('kp.mitra_id'),
        ];
    }

    private function kegiatanTerkini(int $tahun, ?array $timIds): array
    {
        $query = DB::table('tb_kegiatan_translok as k')
            ->leftJoin('tb_tim as t', 't.id', '=', 'k.tim_id')
            ->where('k.tahun', (string) $tahun)
            ->select('k.id', 'k.ur_giat', 'k.tanggal_selesai', 'k.status', 't.nama_tim');

        if ($timIds !== null) {
            $query->whereIn('k.tim_id', $timIds);
        }

        return $query
            ->orderByDesc('k.created_at')
            ->orderByDesc('k.id')
            ->limit(30)
            ->get()
            ->map(fn ($kegiatan) => [
                'id' => $kegiatan->id,
                'nama' => $kegiatan->ur_giat,
                'tim' => $kegiatan->nama_tim ?? '',
                'tenggat' => $kegiatan->tanggal_selesai
                    ? Carbon::parse($kegiatan->tanggal_selesai)
                        ->locale('id')
                        ->translatedFormat('d F Y')
                    : 'Belum ditentukan',
                'status' => match ($kegiatan->status) {
                    'berjalan' => 'Berjalan',
                    'selesai' => 'Selesai',
                    default => 'Draft',
                },
                'status_color' => match ($kegiatan->status) {
                    'berjalan' => 'emerald',
                    'selesai' => 'blue',
                    default => 'amber',
                },
            ])
            ->all();
    }

    private function ringkasanHonor(int $tahun, ?array $timIds): array
    {
        $query = DB::table('tb_kegiatan_petugas as kp')
            ->join('tb_kegiatan_translok as k', 'k.id', '=', 'kp.kegiatan_id')
            ->where('kp.tahun', (string) $tahun);

        if ($timIds !== null) {
            $query->whereIn('k.tim_id', $timIds);
        }

        $hasil = $query
            ->selectRaw("COALESCE(SUM(CASE WHEN kp.status IN ('disetujui', 'dibayar') THEN kp.jml_hr ELSE 0 END), 0) AS total_disetujui")
            ->selectRaw("COALESCE(SUM(CASE WHEN kp.status = 'dibayar' THEN kp.jml_hr ELSE 0 END), 0) AS total_dibayar")
            ->first();

        return [
            'persentase' => $this->persentase((float) $hasil->total_dibayar, (float) $hasil->total_disetujui),
        ];
    }

    private function ringkasanTranslok(int $tahun, ?array $timIds): array
    {
        $tahunString = (string) $tahun;

        $qPagu = DB::table('tb_translok_master')->where('tahun', $tahunString);
        $qAlokasi = DB::table('tb_translok_alokasi as alokasi')
            ->join('tb_translok_master as master', 'master.id', '=', 'alokasi.translok_master_id')
            ->where('master.tahun', $tahunString)
            ->whereIn('alokasi.status', ['disetujui', 'selesai']);

        if ($timIds !== null) {
            $qPagu->whereIn('tim_id', $timIds);
            $qAlokasi->whereIn('master.tim_id', $timIds);
        }

        $pagu = (float) $qPagu->selectRaw('COALESCE(SUM(vol_a * rate), 0) AS total_pagu')->value('total_pagu');
        $teralokasi = (float) $qAlokasi->selectRaw('COALESCE(SUM(alokasi.volume * master.rate), 0) AS nilai_teralokasi')->value('nilai_teralokasi');

        return [
            'persentase' => $this->persentase($teralokasi, $pagu),
        ];
    }

    private function persentase(float $nilai, float $total): int
    {
        return $total > 0 ? min(100, max(0, (int) round($nilai / $total * 100))) : 0;
    }
}

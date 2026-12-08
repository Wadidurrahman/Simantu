<?php

namespace App\Http\Controllers;

use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Inertia\Inertia;
use Inertia\Response;

class PenilaianKinerjaController extends Controller
{
    private function hitungPredikat(?float $rataRata): string
    {
        if ($rataRata === null) {
            return '-';
        }

        return match (true) {
            $rataRata >= 91 => 'Sangat Baik',
            $rataRata >= 76 => 'Baik',
            $rataRata >= 61 => 'Cukup',
            default => 'Kurang',
        };
    }

    private function hitungNilaiAkhir(float $disiplin, float $kinerja, float $kerjasama): float
    {
        return round(($disiplin * 0.2) + ($kinerja * 0.6) + ($kerjasama * 0.2), 2);
    }

    private function getMasterTahunId(int $tahun): ?int
    {
        if (!Schema::hasTable('master_tahun')) {
            return null;
        }

        $row = DB::table('master_tahun')->where('tahun', $tahun)->first();
        return $row ? (int) $row->id : null;
    }

    public function input(Request $request): Response
    {
        $user = $request->user();
        $tahun = (int) $request->session()->get('tahun_aktif', now('Asia/Jakarta')->year);
        $now = now('Asia/Jakarta');

        $defaultBulan = $tahun === $now->year ? max(1, $now->month - 1) : 12;
        $bulan = (int) $request->input('bulan', $defaultBulan);

        $isPimpinan = in_array($user->role, ['pimpinan', 'ketua', 'kepala_bps'], true);
        $isAdmin = in_array($user->role, ['super_admin', 'operator', 'admin'], true);
        $isBulanTerlewati = ($tahun < $now->year) || ($tahun === $now->year && $bulan < $now->month);

        $timQuery = DB::table('tb_tim as t')
            ->leftJoin('users as k', 'k.id', '=', 't.ketua_id')
            ->where('t.tahun', (string) $tahun)
            ->orderBy('t.id');

        if (!$isPimpinan && !$isAdmin) {
            $timQuery->where('t.ketua_id', $user->id);
        }

        $daftarTim = $timQuery->get([
            't.id',
            't.nama_tim',
            't.ketua_id',
            'k.name as nama_ketua',
            'k.nip as nip_ketua',
        ]);

        $timId = (int) $request->input('tim_id', $daftarTim->first()->id ?? 0);

        $nilaiTersimpan = DB::table('tb_penilaian_kinerja')
            ->where('periode_tahun', $tahun)
            ->where('periode_bulan', $bulan)
            ->where('evaluator_id', $user->id)
            ->get()
            ->keyBy('anggota_id');

        if ($isPimpinan) {
            $daftarAnggota = $daftarTim
                ->filter(fn ($t) => !empty($t->ketua_id) && (int) $t->ketua_id !== (int) $user->id)
                ->unique('ketua_id')
                ->values()
                ->map(function ($tim) use ($nilaiTersimpan, $daftarTim) {
                    $semuaTimDipimpin = $daftarTim
                        ->where('ketua_id', $tim->ketua_id)
                        ->pluck('nama_tim')
                        ->implode(', ');

                    $nilai = $nilaiTersimpan->get($tim->ketua_id);

                    return [
                        'anggota_id' => (int) $tim->ketua_id,
                        'tim_id' => (int) $tim->id,
                        'nama' => $tim->nama_ketua,
                        'nip' => $tim->nip_ketua,
                        'nama_tim' => $semuaTimDipimpin,
                        'penilaian_id' => $nilai->id ?? null,
                        'nilai_kedisiplinan' => $nilai ? (string) $nilai->nilai_kedisiplinan : '',
                        'nilai_kinerja' => $nilai ? (string) $nilai->nilai_kinerja : '',
                        'nilai_kerjasama' => $nilai ? (string) $nilai->nilai_kerjasama : '',
                        'rata_rata' => $nilai ? (float) $nilai->rata_rata : null,
                        'catatan' => $nilai->catatan ?? '',
                        'sudah_dinilai' => (bool) $nilai,
                    ];
                });
        } else {
            $selectedTim = $daftarTim->firstWhere('id', $timId);
            $ketuaTimId = $selectedTim->ketua_id ?? $user->id;

            $anggotaQuery = DB::table('users as u')
                ->where('u.status', 'aktif')
                ->where('u.role', '!=', 'mitra')
                ->where('u.id', '!=', $ketuaTimId)
                ->orderBy('u.name');

            if ($timId > 0) {
                if (Schema::hasTable('tb_anggota_tim')) {
                    $kolomAnggota = Schema::hasColumn('tb_anggota_tim', 'pegawai_id') ? 'pegawai_id' : 'user_id';
                    $anggotaQuery->join('tb_anggota_tim as ta', "ta.{$kolomAnggota}", '=', 'u.id')
                        ->where('ta.tim_id', $timId);
                } elseif (Schema::hasTable('tb_tim_anggota')) {
                    $kolomAnggota = Schema::hasColumn('tb_tim_anggota', 'pegawai_id') ? 'pegawai_id' : 'user_id';
                    $anggotaQuery->join('tb_tim_anggota as ta', "ta.{$kolomAnggota}", '=', 'u.id')
                        ->where('ta.tim_id', $timId);
                }
            }

            $daftarAnggota = $anggotaQuery->get(['u.id', 'u.name', 'u.nip'])->map(function ($peg) use ($nilaiTersimpan, $selectedTim) {
                $nilai = $nilaiTersimpan->get($peg->id);

                return [
                    'anggota_id' => (int) $peg->id,
                    'tim_id' => $selectedTim->id ?? null,
                    'nama' => $peg->name,
                    'nip' => $peg->nip,
                    'nama_tim' => $selectedTim->nama_tim ?? '-',
                    'penilaian_id' => $nilai->id ?? null,
                    'nilai_kedisiplinan' => $nilai ? (string) $nilai->nilai_kedisiplinan : '',
                    'nilai_kinerja' => $nilai ? (string) $nilai->nilai_kinerja : '',
                    'nilai_kerjasama' => $nilai ? (string) $nilai->nilai_kerjasama : '',
                    'rata_rata' => $nilai ? (float) $nilai->rata_rata : null,
                    'catatan' => $nilai->catatan ?? '',
                    'sudah_dinilai' => (bool) $nilai,
                ];
            });
        }

        return Inertia::render('Penilaian/InputPenilaian', [
            'tahun' => $tahun,
            'bulan' => $bulan,
            'timId' => $timId,
            'isPimpinan' => $isPimpinan,
            'isBulanTerlewati' => $isBulanTerlewati,
            'daftarTim' => $daftarTim,
            'daftarAnggota' => $daftarAnggota,
        ]);
    }

    public function simpan(Request $request): RedirectResponse
    {
        $user = $request->user();
        $tahun = (int) $request->session()->get('tahun_aktif', now('Asia/Jakarta')->year);
        $now = now('Asia/Jakarta');

        $data = $request->validate([
            'bulan' => ['required', 'integer', 'min:1', 'max:12'],
            'tim_id' => ['nullable', 'integer', 'exists:tb_tim,id'],
            'anggota_id' => ['required', 'integer', 'exists:users,id'],
            'nilai_kedisiplinan' => ['required', 'numeric', 'min:0', 'max:100'],
            'nilai_kinerja' => ['required', 'numeric', 'min:0', 'max:100'],
            'nilai_kerjasama' => ['required', 'numeric', 'min:0', 'max:100'],
            'catatan' => ['nullable', 'string', 'max:500'],
        ]);

        $isBulanTerlewati = ($tahun < $now->year) || ($tahun === $now->year && (int) $data['bulan'] < $now->month);
        abort_unless($isBulanTerlewati, 422, 'Penilaian hanya dapat dilakukan setelah bulan berjalan selesai.');

        $isPimpinan = in_array($user->role, ['pimpinan', 'ketua', 'kepala_bps'], true);
        $isAdmin = in_array($user->role, ['super_admin', 'operator', 'admin'], true);

        if ($isPimpinan) {
            $isKetuaTim = DB::table('tb_tim')
                ->where('tahun', (string) $tahun)
                ->where('ketua_id', $data['anggota_id'])
                ->exists();

            abort_unless($isKetuaTim, 403, 'Pimpinan hanya dapat menilai pegawai yang terdaftar sebagai Ketua Tim.');
        } else {
            $hasTim = DB::table('tb_tim')
                ->where('id', $data['tim_id'])
                ->where('tahun', (string) $tahun)
                ->when(!$isAdmin, fn ($q) => $q->where('ketua_id', $user->id))
                ->exists();

            abort_unless($hasTim, 403, 'Anda tidak memiliki akses untuk menilai tim ini.');
        }

        $d = (float) $data['nilai_kedisiplinan'];
        $k = (float) $data['nilai_kinerja'];
        $s = (float) $data['nilai_kerjasama'];
        $rataRata = $this->hitungNilaiAkhir($d, $k, $s);
        $masterTahunId = $this->getMasterTahunId($tahun);

        DB::table('tb_penilaian_kinerja')->updateOrInsert(
            [
                'periode_tahun' => $tahun,
                'periode_bulan' => (int) $data['bulan'],
                'evaluator_id' => $user->id,
                'anggota_id' => (int) $data['anggota_id'],
            ],
            [
                'master_tahun_id' => $masterTahunId,
                'nilai_kedisiplinan' => $d,
                'nilai_kinerja' => $k,
                'nilai_kerjasama' => $s,
                'rata_rata' => $rataRata,
                'catatan' => $data['catatan'] ?? null,
                'updated_at' => now(),
                'created_at' => now(),
            ]
        );

        return back()->with('success', 'Nilai penilaian berhasil disimpan.');
    }

    public function hapus(Request $request, int $id): RedirectResponse
    {
        $user = $request->user();
        $isAdmin = in_array($user->role, ['super_admin', 'operator', 'admin'], true);

        $penilaian = DB::table('tb_penilaian_kinerja')->where('id', $id)->first();
        abort_unless($penilaian, 404);
        abort_unless($isAdmin || (int) $penilaian->evaluator_id === (int) $user->id, 403);

        DB::table('tb_penilaian_kinerja')->where('id', $id)->delete();

        return back()->with('success', 'Nilai penilaian berhasil direset.');
    }

    public function rekap(Request $request): Response
    {
        $user = $request->user();
        $tahun = (int) $request->session()->get('tahun_aktif', now('Asia/Jakarta')->year);
        $bulan = $request->input('bulan', 'all');
        $evaluatorId = $request->input('evaluator_id', 'all');
        $kategori = $request->input('kategori', 'all');

        $isPimpinan = in_array($user->role, ['pimpinan', 'ketua', 'kepala_bps'], true);
        $isAdmin = in_array($user->role, ['super_admin', 'operator', 'admin'], true);

        $timRows = DB::table('tb_tim as t')
            ->join('users as u', 'u.id', '=', 't.ketua_id')
            ->where('t.tahun', (string) $tahun)
            ->orderBy('t.nama_tim')
            ->get(['u.id', 'u.name', 't.nama_tim']);

        $timByKetua = $timRows
            ->groupBy('id')
            ->map(fn ($items) => $items->pluck('nama_tim')->implode(', '));

        $daftarKetua = $timRows
            ->unique('id')
            ->values()
            ->map(fn ($item) => [
                'id' => $item->id,
                'name' => $item->name,
                'nama_tim' => $timByKetua->get($item->id, $item->nama_tim),
            ]);

        $query = DB::table('tb_penilaian_kinerja as pk')
            ->join('users as anggota', 'anggota.id', '=', 'pk.anggota_id')
            ->join('users as evaluator', 'evaluator.id', '=', 'pk.evaluator_id')
            ->where('pk.periode_tahun', $tahun);

        if (!$isPimpinan && !$isAdmin) {
            $query->where('pk.evaluator_id', $user->id);
        }

        if ($bulan !== 'all') {
            $query->where('pk.periode_bulan', (int) $bulan);
        }

        if ($evaluatorId !== 'all') {
            $query->where('pk.evaluator_id', (int) $evaluatorId);
        }

        if ($kategori === 'ketua_tim') {
            $query->whereIn('evaluator.role', ['pimpinan', 'ketua', 'kepala_bps']);
        } elseif ($kategori === 'anggota') {
            $query->whereNotIn('evaluator.role', ['pimpinan', 'ketua', 'kepala_bps']);
        }

        $hasil = $query
            ->orderByDesc('pk.periode_bulan')
            ->orderBy('anggota.name')
            ->get([
                'pk.id',
                'pk.periode_bulan',
                'pk.evaluator_id',
                'pk.anggota_id',
                'pk.nilai_kedisiplinan',
                'pk.nilai_kinerja',
                'pk.nilai_kerjasama',
                'pk.rata_rata',
                'pk.catatan',
                'anggota.name as nama_anggota',
                'anggota.nip as nip_anggota',
                'evaluator.name as nama_ketua',
                'evaluator.role as role_penilai',
            ])
            ->map(function ($row) use ($timByKetua) {
                $isOlehPimpinan = in_array(
                    strtolower((string) $row->role_penilai),
                    ['pimpinan', 'ketua', 'kepala_bps'],
                    true
                );

                $namaTim = $isOlehPimpinan
                    ? ($timByKetua->get($row->anggota_id) ?? '-')
                    : ($timByKetua->get($row->evaluator_id) ?? '-');

                $nilaiAkhir = $this->hitungNilaiAkhir(
                    (float) $row->nilai_kedisiplinan,
                    (float) $row->nilai_kinerja,
                    (float) $row->nilai_kerjasama
                );

                return [
                    'id' => $row->id,
                    'periode_bulan' => $row->periode_bulan,
                    'nilai_kedisiplinan' => $row->nilai_kedisiplinan,
                    'nilai_kinerja' => $row->nilai_kinerja,
                    'nilai_kerjasama' => $row->nilai_kerjasama,
                    'rata_rata' => $nilaiAkhir,
                    'predikat' => $this->hitungPredikat($nilaiAkhir),
                    'catatan' => $row->catatan,
                    'nama_tim' => $namaTim,
                    'nama_anggota' => $row->nama_anggota,
                    'nip_anggota' => $row->nip_anggota,
                    'nama_ketua' => $row->nama_ketua,
                    'role_penilai' => $row->role_penilai,
                ];
            });

        return Inertia::render('Penilaian/RekapPenilaian', [
            'tahun' => $tahun,
            'bulan' => (string) $bulan,
            'evaluatorId' => (string) $evaluatorId,
            'kategori' => (string) $kategori,
            'isPimpinanAtauAdmin' => ($isPimpinan || $isAdmin),
            'daftarKetua' => $daftarKetua,
            'hasil' => $hasil,
        ]);
    }
}

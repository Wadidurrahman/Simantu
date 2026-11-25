<?php

namespace App\Http\Controllers;

use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;

class PenilaianKinerjaController extends Controller
{
    public function input(Request $request): Response
    {
        $pengguna = $request->user();
        $role = strtolower((string) ($pengguna->role ?? ''));
        $adalahAdmin = in_array($role, ['super_admin', 'admin', 'operator'], true);
        $tahun = $this->tahunAktif($request);
        $bulan = max(1, min(12, (int) $request->input('bulan', now('Asia/Jakarta')->month)));

        $daftarTim = DB::table('tb_tim')
            ->where('tahun', (string) $tahun)
            ->when(!$adalahAdmin, fn ($q) => $q->where('ketua_id', $pengguna->id))
            ->orderBy('nama_tim')
            ->get(['id', 'nama_tim', 'ketua_id']);

        abort_if(!$adalahAdmin && $daftarTim->isEmpty(), 403, 'Anda tidak terdaftar sebagai Ketua Tim pada tahun anggaran ini.');

        $timTerpilih = (int) $request->input('tim_id', $daftarTim->first()?->id ?? 0);
        if (!$daftarTim->contains('id', $timTerpilih)) {
            $timTerpilih = (int) ($daftarTim->first()?->id ?? 0);
        }

        $timAktif = $daftarTim->firstWhere('id', $timTerpilih);
        $evaluatorId = $timAktif ? (int) $timAktif->ketua_id : (int) $pengguna->id;

        $penilaianTersimpan = DB::table('tb_penilaian_kinerja')
            ->where('periode_tahun', $tahun)
            ->where('periode_bulan', $bulan)
            ->where('evaluator_id', $evaluatorId)
            ->get()
            ->keyBy('anggota_id');

        $daftarAnggota = $timTerpilih > 0
            ? DB::table('tb_anggota_tim as at')
                ->join('users as u', 'u.id', '=', 'at.pegawai_id')
                ->where('at.tim_id', $timTerpilih)
                ->where('u.id', '!=', $evaluatorId)
                ->orderBy('u.name')
                ->get(['u.id', 'u.name', 'u.nip', 'u.username'])
                ->map(function ($anggota) use ($penilaianTersimpan) {
                    $nilai = $penilaianTersimpan->get($anggota->id);
                    return [
                        'penilaian_id' => $nilai?->id ?? null,
                        'anggota_id' => $anggota->id,
                        'nama' => $anggota->name,
                        'nip' => $anggota->nip ?: ($anggota->username ?: '-'),
                        'nilai_kedisiplinan' => $nilai ? (float) $nilai->nilai_kedisiplinan : '',
                        'nilai_kinerja' => $nilai ? (float) $nilai->nilai_kinerja : '',
                        'nilai_kerjasama' => $nilai ? (float) $nilai->nilai_kerjasama : '',
                        'rata_rata' => $nilai ? (float) $nilai->rata_rata : null,
                        'catatan' => $nilai?->catatan ?? '',
                        'sudah_dinilai' => (bool) $nilai,
                    ];
                })
                ->values()
            : collect();

        return Inertia::render('Penilaian/InputPenilaian', [
            'tahun' => $tahun,
            'bulan' => $bulan,
            'timId' => $timTerpilih,
            'daftarTim' => $daftarTim,
            'daftarAnggota' => $daftarAnggota,
        ]);
    }

    public function simpan(Request $request): RedirectResponse
    {
        $pengguna = $request->user();
        $role = strtolower((string) ($pengguna->role ?? ''));
        $adalahAdmin = in_array($role, ['super_admin', 'admin', 'operator'], true);

        $data = $request->validate([
            'tahun' => ['required', 'integer', 'min:2020', 'max:2100'],
            'bulan' => ['required', 'integer', 'min:1', 'max:12'],
            'tim_id' => ['required', 'integer', 'exists:tb_tim,id'],
            'anggota_id' => ['required', 'integer', 'exists:users,id'],
            'nilai_kedisiplinan' => ['required', 'numeric', 'min:0', 'max:100'],
            'nilai_kinerja' => ['required', 'numeric', 'min:0', 'max:100'],
            'nilai_kerjasama' => ['required', 'numeric', 'min:0', 'max:100'],
            'catatan' => ['nullable', 'string', 'max:500'],
        ]);

        $tim = DB::table('tb_tim')->where('id', $data['tim_id'])->first();
        abort_if(!$tim, 404);
        abort_if(!$adalahAdmin && (int) $tim->ketua_id !== (int) $pengguna->id, 403, 'Anda hanya dapat menilai anggota tim Anda sendiri.');

        $adalahAnggota = DB::table('tb_anggota_tim')
            ->where('tim_id', $tim->id)
            ->where('pegawai_id', $data['anggota_id'])
            ->exists();
        abort_unless($adalahAnggota, 422, 'Pegawai bukan merupakan anggota pada tim ini.');

        $evaluatorId = (int) ($tim->ketua_id ?: $pengguna->id);
        abort_if($evaluatorId === (int) $data['anggota_id'], 422, 'Ketua tim tidak dapat menilai dirinya sendiri.');

        $masterTahunId = DB::table('master_tahun')->where('tahun', (string) $data['tahun'])->value('id')
            ?? DB::table('master_tahun')->value('id')
            ?? 1;

        $rataRata = round(
            ((float) $data['nilai_kedisiplinan'] + (float) $data['nilai_kinerja'] + (float) $data['nilai_kerjasama']) / 3,
            2
        );

        $kondisi = [
            'periode_tahun' => (int) $data['tahun'],
            'periode_bulan' => (int) $data['bulan'],
            'evaluator_id' => $evaluatorId,
            'anggota_id' => (int) $data['anggota_id'],
        ];

        $payload = [
            'master_tahun_id' => $masterTahunId,
            'nilai_kedisiplinan' => $data['nilai_kedisiplinan'],
            'nilai_kinerja' => $data['nilai_kinerja'],
            'nilai_kerjasama' => $data['nilai_kerjasama'],
            'rata_rata' => $rataRata,
            'catatan' => $data['catatan'] ?? null,
            'updated_at' => now(),
        ];

        $ada = DB::table('tb_penilaian_kinerja')->where($kondisi)->exists();
        if ($ada) {
            DB::table('tb_penilaian_kinerja')->where($kondisi)->update($payload);
        } else {
            DB::table('tb_penilaian_kinerja')->insert(array_merge($kondisi, $payload, [
                'created_at' => now(),
            ]));
        }

        return back()->with('success', 'Penilaian kinerja berhasil disimpan.');
    }

    public function hapus(Request $request, int $id): RedirectResponse
    {
        $pengguna = $request->user();
        $role = strtolower((string) ($pengguna->role ?? ''));
        $adalahAdmin = in_array($role, ['super_admin', 'admin', 'operator'], true);

        $penilaian = DB::table('tb_penilaian_kinerja')->where('id', $id)->first();
        abort_if(!$penilaian, 404);
        abort_if(!$adalahAdmin && (int) $penilaian->evaluator_id !== (int) $pengguna->id, 403, 'Anda tidak berhak mereset penilaian ini.');

        DB::table('tb_penilaian_kinerja')->where('id', $id)->delete();

        return back()->with('success', 'Nilai penilaian berhasil direset.');
    }

    public function rekap(Request $request): Response
    {
        $pengguna = $request->user();
        $role = strtolower((string) ($pengguna->role ?? ''));

        abort_unless(
            in_array($role, ['pimpinan', 'ketua', 'kepala_bps', 'super_admin', 'admin'], true),
            403,
            'Hanya Pimpinan yang berwenang melihat rekapitulasi penilaian kinerja.'
        );

        $tahun = $this->tahunAktif($request);
        $bulan = (string) $request->input('bulan', now('Asia/Jakarta')->month);
        $evaluatorFilter = (string) $request->input('evaluator_id', 'all');

        $daftarKetua = DB::table('tb_tim as t')
            ->join('users as u', 'u.id', '=', 't.ketua_id')
            ->where('t.tahun', (string) $tahun)
            ->select('u.id', 'u.name', 't.nama_tim')
            ->orderBy('t.nama_tim')
            ->get();

        $query = DB::table('tb_penilaian_kinerja as pk')
            ->join('users as anggota', 'anggota.id', '=', 'pk.anggota_id')
            ->join('users as ketua', 'ketua.id', '=', 'pk.evaluator_id')
            ->leftJoin('tb_tim as tim', function ($join) use ($tahun) {
                $join->on('tim.ketua_id', '=', 'pk.evaluator_id')
                    ->where('tim.tahun', '=', (string) $tahun);
            })
            ->where('pk.periode_tahun', $tahun);

        if ($bulan !== 'all' && $bulan !== '') {
            $query->where('pk.periode_bulan', (int) $bulan);
        }

        if ($evaluatorFilter !== 'all' && $evaluatorFilter !== '') {
            $query->where('pk.evaluator_id', (int) $evaluatorFilter);
        }

        $hasil = $query
            ->select(
                'pk.id',
                'pk.periode_bulan',
                'anggota.name as nama_anggota',
                'anggota.nip as nip_anggota',
                'ketua.name as nama_ketua',
                'tim.nama_tim',
                'pk.nilai_kedisiplinan',
                'pk.nilai_kinerja',
                'pk.nilai_kerjasama',
                'pk.rata_rata',
                'pk.catatan'
            )
            ->orderByDesc('pk.rata_rata')
            ->orderBy('anggota.name')
            ->get()
            ->map(function ($row) {
                $row->predikat = $this->predikat((float) $row->rata_rata);
                return $row;
            });

        return Inertia::render('Penilaian/RekapPenilaian', [
            'tahun' => $tahun,
            'bulan' => $bulan,
            'evaluatorId' => $evaluatorFilter,
            'daftarKetua' => $daftarKetua,
            'hasil' => $hasil,
        ]);
    }

    private function predikat(float $nilai): string
    {
        if ($nilai >= 91) return 'Sangat Baik';
        if ($nilai >= 76) return 'Baik';
        if ($nilai >= 61) return 'Cukup';
        return 'Kurang';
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
}

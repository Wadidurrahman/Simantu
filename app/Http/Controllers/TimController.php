<?php

namespace App\Http\Controllers;

use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class TimController extends Controller
{
    public function index(Request $request): Response
    {
        $this->otorisasiLihat($request);

        $tahun = $this->tahunAktif($request);
        $pengguna = $request->user();

        $teams = DB::table('tb_tim as t')
            ->leftJoin('users as u', 'u.id', '=', 't.ketua_id')
            ->where('t.tahun', (string) $tahun)
            ->orderBy('t.id')
            ->get([
                't.id',
                't.tahun',
                't.nama_tim',
                't.ketua_id',
                'u.name as nama_ketua',
                'u.nip as nip_ketua',
            ]);

        $pegawai = DB::table('users')
            ->where('status', 'aktif')
            ->where('role', '!=', 'mitra')
            ->orderBy('name')
            ->get(['id', 'name', 'nip', 'role']);

        return Inertia::render('Tim/Index', [
            'teams' => $teams,
            'pegawai' => $pegawai,
            'tahun' => $tahun,
            'canManage' => in_array($pengguna->role, ['super_admin', 'operator'], true),
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $this->otorisasiKelola($request);
        $tahun = $this->tahunAktif($request);

        $data = $request->validate([
            'nama_tim' => [
                'required',
                'string',
                'max:150',
                Rule::unique('tb_tim', 'nama_tim')->where('tahun', (string) $tahun),
            ],
            'ketua_id' => ['required', 'integer', 'exists:users,id'],
        ]);

        $payload = [
            'tahun' => (string) $tahun,
            'nama_tim' => trim($data['nama_tim']),
            'ketua_id' => (int) $data['ketua_id'],
        ];

        if (Schema::hasColumn('tb_tim', 'created_at')) {
            $payload['created_at'] = now();
        }
        if (Schema::hasColumn('tb_tim', 'updated_at')) {
            $payload['updated_at'] = now();
        }

        DB::table('tb_tim')->insert($payload);

        return back()->with('success', 'Master Tim berhasil ditambahkan.');
    }

    public function update(Request $request, int $id): RedirectResponse
    {
        $this->otorisasiKelola($request);
        $tahun = $this->tahunAktif($request);

        $tim = DB::table('tb_tim')
            ->where('id', $id)
            ->where('tahun', (string) $tahun)
            ->first();

        abort_unless($tim, 404);

        $data = $request->validate([
            'nama_tim' => [
                'required',
                'string',
                'max:150',
                Rule::unique('tb_tim', 'nama_tim')->where('tahun', (string) $tahun)->ignore($id),
            ],
            'ketua_id' => ['required', 'integer', 'exists:users,id'],
        ]);

        $payload = [
            'nama_tim' => trim($data['nama_tim']),
            'ketua_id' => (int) $data['ketua_id'],
        ];

        if (Schema::hasColumn('tb_tim', 'updated_at')) {
            $payload['updated_at'] = now();
        }

        DB::table('tb_tim')->where('id', $id)->update($payload);

        return back()->with('success', 'Master Tim berhasil diperbarui.');
    }

    public function destroy(Request $request, int $id): RedirectResponse
    {
        $this->otorisasiKelola($request);
        $tahun = $this->tahunAktif($request);

        $tim = DB::table('tb_tim')
            ->where('id', $id)
            ->where('tahun', (string) $tahun)
            ->first();

        abort_unless($tim, 404);

        $dipakaiTranslok = Schema::hasTable('tb_translok_master') &&
            DB::table('tb_translok_master')->where('tim_id', $id)->exists();

        $dipakaiKegiatan = Schema::hasTable('tb_kegiatan') &&
            DB::table('tb_kegiatan')->where('tim_id', $id)->exists();

        abort_if($dipakaiTranslok || $dipakaiKegiatan, 422, 'Tim tidak dapat dihapus karena masih digunakan pada data kegiatan atau translok.');

        DB::table('tb_tim')->where('id', $id)->delete();

        return back()->with('success', 'Master Tim berhasil dihapus.');
    }

    private function tahunAktif(Request $request): int
    {
        $tahun = (int) $request->session()->get('tahun_aktif', 0);
        abort_unless($tahun >= 2020 && $tahun <= now('Asia/Jakarta')->year + 1, 403);
        return $tahun;
    }

    private function otorisasiLihat(Request $request): void
    {
        abort_unless(
            $request->user()->status === 'aktif' &&
            in_array($request->user()->role, ['super_admin', 'pimpinan', 'operator', 'ketua_tim'], true),
            403
        );
    }

    private function otorisasiKelola(Request $request): void
    {
        abort_unless(
            $request->user()->status === 'aktif' &&
            in_array($request->user()->role, ['super_admin', 'operator'], true),
            403
        );
    }
}

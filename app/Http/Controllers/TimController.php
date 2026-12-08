<?php

namespace App\Http\Controllers;

use App\Models\Tim;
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

        $teams = Tim::query()
            ->from('tb_tim as t')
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

        $daftarNamaTim = Tim::query()
            ->whereNotNull('nama_tim')
            ->where('nama_tim', '!=', '')
            ->distinct()
            ->orderBy('nama_tim')
            ->pluck('nama_tim')
            ->values();

        $pegawai = DB::table('users')
            ->where('status', 'aktif')
            ->where('role', '!=', 'mitra')
            ->orderBy('name')
            ->get(['id', 'name', 'nip', 'role']);

        return Inertia::render('Tim/Index', [
            'teams' => $teams,
            'daftarNamaTim' => $daftarNamaTim,
            'pegawai' => $pegawai,
            'tahun' => $tahun,
            'canManage' => in_array($pengguna->role, ['super_admin', 'operator'], true),
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $this->otorisasiKelola($request);
        $tahun = $this->tahunAktif($request);

        $request->merge([
            'nama_tim' => trim((string) $request->input('nama_tim', '')),
        ]);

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
            'nama_tim' => $data['nama_tim'],
            'ketua_id' => (int) $data['ketua_id'],
        ];

        if (Schema::hasColumn('tb_tim', 'status')) {
            $payload['status'] = 'aktif';
        }

        Tim::create($payload);

        return back()->with('success', 'Master Tim berhasil ditambahkan.');
    }

    public function update(Request $request, int $id): RedirectResponse
    {
        $this->otorisasiKelola($request);
        $tahun = $this->tahunAktif($request);

        $tim = Tim::tahun($tahun)->findOrFail($id);

        $request->merge([
            'nama_tim' => trim((string) $request->input('nama_tim', '')),
        ]);

        $data = $request->validate([
            'nama_tim' => [
                'required',
                'string',
                'max:150',
                Rule::unique('tb_tim', 'nama_tim')->where('tahun', (string) $tahun)->ignore($tim->id),
            ],
            'ketua_id' => ['required', 'integer', 'exists:users,id'],
        ]);

        $tim->update([
            'nama_tim' => $data['nama_tim'],
            'ketua_id' => (int) $data['ketua_id'],
        ]);

        return back()->with('success', 'Master Tim berhasil diperbarui.');
    }

    public function destroy(Request $request, int $id): RedirectResponse
    {
        $this->otorisasiKelola($request);
        $tahun = $this->tahunAktif($request);

        $tim = Tim::tahun($tahun)->findOrFail($id);

        $dipakaiTranslok = Schema::hasTable('tb_translok_master') &&
            DB::table('tb_translok_master')->where('tim_id', $tim->id)->exists();

        $dipakaiKegiatan = Schema::hasTable('tb_kegiatan_translok') &&
            $tim->kegiatan()->exists();

        abort_if(
            $dipakaiTranslok || $dipakaiKegiatan,
            422,
            'Tim tidak dapat dihapus karena masih digunakan pada data kegiatan atau translok.'
        );

        $tim->delete();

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
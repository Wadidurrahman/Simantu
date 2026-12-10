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
    private function isAdminOrOperator(?object $user): bool
    {
        if (!$user) {
            return false;
        }
        $role = strtolower((string) ($user->effective_role ?? $user->role ?? ''));
        return in_array($role, ['super_admin', 'superadmin', 'admin', 'operator'], true);
    }

    private function canManageTim(?object $user): bool
    {
        if (!$user) {
            return false;
        }
        $role = strtolower((string) ($user->effective_role ?? $user->role ?? ''));
        return in_array($role, ['super_admin', 'superadmin', 'admin', 'operator', 'ketua_tim'], true);
    }

    private function canManageMembersForTeam(?object $user, object $tim): bool
    {
        if (!$user) {
            return false;
        }
        if ($this->isAdminOrOperator($user)) {
            return true;
        }
        return (int) ($tim->ketua_id ?? 0) === (int) $user->id;
    }

    private function tahunAktif(Request $request): string
    {
        $sekarang = now('Asia/Jakarta')->year;
        $tahun = (int) $request->session()->get('tahun_aktif', $sekarang);

        if (!$request->session()->has('tahun_aktif') || $tahun < 2020 || $tahun > $sekarang + 1) {
            $tahun = $sekarang;
            $request->session()->put('tahun_aktif', $tahun);
        }

        return (string) $tahun;
    }

    public function index(Request $request): Response
    {
        $tahun = $this->tahunAktif($request);
        $user = $request->user();

        $teamsRaw = DB::table('tb_tim as t')
            ->leftJoin('users as u', 'u.id', '=', 't.ketua_id')
            ->where('t.tahun', $tahun)
            ->orderBy('t.nama_tim')
            ->get([
                't.id',
                't.tahun',
                't.nama_tim',
                't.ketua_id',
                'u.name as nama_ketua',
                'u.nip as nip_ketua',
            ]);

        $anggotaByTim = collect();
        if (Schema::hasTable('tb_anggota_tim') && $teamsRaw->isNotEmpty()) {
            $anggotaByTim = DB::table('tb_anggota_tim as a')
                ->join('users as u', 'u.id', '=', 'a.pegawai_id')
                ->whereIn('a.tim_id', $teamsRaw->pluck('id'))
                ->orderBy('u.name')
                ->get([
                    'a.tim_id',
                    'u.id',
                    'u.name',
                    'u.nip',
                ])
                ->groupBy('tim_id');
        }

        $teams = $teamsRaw->map(function ($tim) use ($anggotaByTim, $user) {
            $anggota = $anggotaByTim->get($tim->id, collect())
                ->map(fn ($a) => [
                    'id' => (int) $a->id,
                    'name' => $a->name,
                    'nip' => $a->nip,
                ])
                ->values()
                ->all();

            $tim->anggota_list = $anggota;
            $tim->anggota_ids = array_column($anggota, 'id');
            $tim->jumlah_anggota = count($anggota);
            $tim->can_manage_members = $this->canManageMembersForTeam($user, $tim);

            return $tim;
        })->values();

        $daftarNamaTim = DB::table('tb_tim')
            ->whereNotNull('nama_tim')
            ->where('nama_tim', '!=', '')
            ->distinct()
            ->orderBy('nama_tim')
            ->pluck('nama_tim')
            ->values();

        $pegawai = DB::table('users')
            ->whereIn('role', ['super_admin', 'admin', 'pimpinan', 'operator', 'ketua_tim', 'pegawai'])
            ->where('is_active', 1)
            ->orderBy('name')
            ->get(['id', 'name', 'nip']);

        return Inertia::render('Tim/Index', [
            'teams' => $teams,
            'daftarNamaTim' => $daftarNamaTim,
            'pegawai' => $pegawai,
            'tahun' => (int) $tahun,
            'canManage' => $this->canManageTim($user),
            'canManageAnyMembers' => $teams->contains(fn ($t) => $t->can_manage_members),
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        abort_unless($this->canManageTim($request->user()), 403);
        $tahun = $this->tahunAktif($request);

        $validated = $request->validate([
            'nama_tim' => [
                'required',
                'string',
                'max:150',
                Rule::unique('tb_tim', 'nama_tim')->where(fn ($q) => $q->where('tahun', $tahun)),
            ],
            'ketua_id' => ['required', 'integer', 'exists:users,id'],
        ], [
            'nama_tim.unique' => "Nama tim sudah terdaftar pada tahun {$tahun}.",
            'ketua_id.required' => 'Ketua tim wajib dipilih.',
        ]);

        DB::table('tb_tim')->insert([
            'tahun' => $tahun,
            'nama_tim' => trim($validated['nama_tim']),
            'ketua_id' => (int) $validated['ketua_id'],
            'created_at' => now('Asia/Jakarta'),
            'updated_at' => now('Asia/Jakarta'),
        ]);

        return back()->with('success', 'Master tim berhasil ditambahkan.');
    }

    public function update(Request $request, int $id): RedirectResponse
    {
        abort_unless($this->canManageTim($request->user()), 403);
        $tahun = $this->tahunAktif($request);

        $tim = DB::table('tb_tim')->where('id', $id)->where('tahun', $tahun)->first();
        abort_unless($tim, 404);

        $validated = $request->validate([
            'nama_tim' => [
                'required',
                'string',
                'max:150',
                Rule::unique('tb_tim', 'nama_tim')
                    ->where(fn ($q) => $q->where('tahun', $tahun))
                    ->ignore($id),
            ],
            'ketua_id' => ['required', 'integer', 'exists:users,id'],
        ], [
            'nama_tim.unique' => "Nama tim sudah terdaftar pada tahun {$tahun}.",
            'ketua_id.required' => 'Ketua tim wajib dipilih.',
        ]);

        $ketuaBaruId = (int) $validated['ketua_id'];

        DB::transaction(function () use ($id, $validated, $ketuaBaruId) {
            DB::table('tb_tim')->where('id', $id)->update([
                'nama_tim' => trim($validated['nama_tim']),
                'ketua_id' => $ketuaBaruId,
                'updated_at' => now('Asia/Jakarta'),
            ]);

            if (Schema::hasTable('tb_anggota_tim')) {
                DB::table('tb_anggota_tim')
                    ->where('tim_id', $id)
                    ->where('pegawai_id', $ketuaBaruId)
                    ->delete();
            }
        });

        return back()->with('success', 'Master tim berhasil diperbarui.');
    }

    public function syncAnggota(Request $request, int $id): RedirectResponse
    {
        $tahun = $this->tahunAktif($request);

        $tim = DB::table('tb_tim')->where('id', $id)->where('tahun', $tahun)->first();
        abort_unless($tim, 404);
        abort_unless($this->canManageMembersForTeam($request->user(), $tim), 403);

        $validated = $request->validate([
            'pegawai_ids' => ['nullable', 'array'],
            'pegawai_ids.*' => ['integer', 'exists:users,id'],
        ]);

        $ketuaId = (int) ($tim->ketua_id ?? 0);
        $pegawaiIds = collect($validated['pegawai_ids'] ?? [])
            ->map(fn ($val) => (int) $val)
            ->filter(fn ($val) => $val > 0 && $val !== $ketuaId)
            ->unique()
            ->values();

        DB::transaction(function () use ($id, $pegawaiIds) {
            DB::table('tb_anggota_tim')->where('tim_id', $id)->delete();

            if ($pegawaiIds->isNotEmpty()) {
                $now = now('Asia/Jakarta');
                $rows = $pegawaiIds->map(fn ($pegawaiId) => [
                    'tim_id' => $id,
                    'pegawai_id' => $pegawaiId,
                    'created_at' => $now,
                    'updated_at' => $now,
                ])->all();

                DB::table('tb_anggota_tim')->insert($rows);
            }
        });

        return back()->with('success', "Daftar anggota tim {$tim->nama_tim} berhasil diperbarui ({$pegawaiIds->count()} anggota).");
    }

    public function destroy(Request $request, int $id): RedirectResponse
    {
        abort_unless($this->canManageTim($request->user()), 403);
        $tahun = $this->tahunAktif($request);

        $tim = DB::table('tb_tim')->where('id', $id)->where('tahun', $tahun)->first();
        abort_unless($tim, 404);

        $dipakaiKegiatan = Schema::hasTable('tb_kegiatan_translok')
            && DB::table('tb_kegiatan_translok')->where('tim_id', $id)->exists();

        $dipakaiTranslok = Schema::hasTable('tb_translok_master')
            && DB::table('tb_translok_master')->where('tim_id', $id)->exists();

        if ($dipakaiKegiatan || $dipakaiTranslok) {
            return back()->withErrors([
                'delete' => 'Tim tidak dapat dihapus karena sudah terhubung dengan data kegiatan atau pagu translok.',
            ]);
        }

        DB::transaction(function () use ($id) {
            if (Schema::hasTable('tb_anggota_tim')) {
                DB::table('tb_anggota_tim')->where('tim_id', $id)->delete();
            }
            DB::table('tb_tim')->where('id', $id)->delete();
        });

        return back()->with('success', 'Master tim berhasil dihapus.');
    }
}

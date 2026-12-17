<?php

namespace App\Http\Controllers;

use App\Http\Requests\PegawaiRequest;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

class PegawaiController extends Controller
{
    private const GOLONGAN_LIST = [
        'I/a', 'I/b', 'I/c', 'I/d',
        'II/a', 'II/b', 'II/c', 'II/d',
        'III/a', 'III/b', 'III/c', 'III/d',
        'IV/a', 'IV/b', 'IV/c', 'IV/d', 'IV/e',
    ];

    private const ROLE_OPTIONS = [
        ['value' => 'pegawai', 'label' => 'Pegawai'],
        ['value' => 'ketua_tim', 'label' => 'Ketua Tim'],
        ['value' => 'operator', 'label' => 'Operator'],
        ['value' => 'pimpinan', 'label' => 'Pimpinan'],
        ['value' => 'super_admin', 'label' => 'Super Admin'],
    ];

    private const ALLOWED_ROLES = [
        'pegawai',
        'ketua_tim',
        'operator',
        'pimpinan',
        'super_admin',
    ];

    public function index(Request $request): Response
    {
        $activeRole = $request->user()->effectiveRole();

        abort_unless(in_array($activeRole, [
            'super_admin',
            'pimpinan',
            'operator',
            'ketua_tim',
        ], true), 403);

        $extraRolesByUser = [];
        if (Schema::hasTable('user_roles')) {
            $extraRolesByUser = DB::table('user_roles')
                ->get(['user_id', 'role'])
                ->groupBy('user_id')
                ->map(fn ($rows) => $rows->pluck('role')->values()->all())
                ->all();
        }

        $pegawai = DB::table('users as pengguna')
            ->leftJoin('jabatan as j', 'j.id', '=', 'pengguna.id_jabatan')
            ->whereIn('pengguna.role', self::ALLOWED_ROLES)
            ->select(
                'pengguna.id',
                'pengguna.name',
                'pengguna.username',
                'pengguna.nip',
                'pengguna.id_jabatan',
                'pengguna.golongan',
                'pengguna.jenis_kelamin',
                'pengguna.role',
                'pengguna.no_hp',
                'pengguna.email',
                'pengguna.status',
                'pengguna.created_at',
                'j.nama_jabatan as jabatan'
            )
            ->orderBy('pengguna.name')
            ->get()
            ->map(fn ($item) => [
                'id' => $item->id,
                'nip' => $item->nip,
                'nama_lengkap' => $item->name,
                'name' => $item->name,
                'username' => $item->username,
                'jabatan' => $item->jabatan,
                'id_jabatan' => $item->id_jabatan,
                'golongan' => $item->golongan,
                'jenis_kelamin' => $item->jenis_kelamin,
                'role' => $item->role,
                'extra_roles' => array_values(array_filter(
                    $extraRolesByUser[$item->id] ?? [],
                    fn ($r) => $r !== $item->role
                )),
                'nomor_hp' => $item->no_hp,
                'no_hp' => $item->no_hp,
                'email' => $item->email,
                'is_active' => $item->status === 'aktif',
                'status' => $item->status,
                'created_at' => $item->created_at,
            ])
            ->all();

        $jabatan = DB::table('jabatan')
            ->where('status', 'aktif')
            ->orderBy('nama_jabatan')
            ->get(['id', 'nama_jabatan'])
            ->map(fn ($item) => [
                'id' => $item->id,
                'value' => $item->nama_jabatan,
                'label' => $item->nama_jabatan,
            ])
            ->all();

        return Inertia::render('Pegawai/Index', [
            'pegawai' => $pegawai,
            'jabatanOptions' => $jabatan,
            'golonganOptions' => self::GOLONGAN_LIST,
            'roleOptions' => self::ROLE_OPTIONS,
            'permissions' => [
                'canCreate' => in_array($activeRole, ['super_admin', 'operator'], true),
                'canUpdate' => in_array($activeRole, ['super_admin', 'operator'], true),
                'canDelete' => in_array($activeRole, ['super_admin', 'operator'], true),
                'canManageRoles' => $activeRole === 'super_admin',
            ],
        ]);
    }

    public function searchNip(Request $request): JsonResponse
    {
        abort_unless(in_array($request->user()?->effectiveRole(), [
            'super_admin',
            'pimpinan',
            'operator',
            'ketua_tim',
        ], true), 403);

        $keyword = trim((string) $request->query('q', ''));
        if (strlen($keyword) < 2) {
            return response()->json([]);
        }

        $results = DB::table('users as u')
            ->leftJoin('jabatan as j', 'j.id', '=', 'u.id_jabatan')
            ->whereNotNull('u.nip')
            ->where(function ($query) use ($keyword) {
                $query->where('u.nip', 'like', "%{$keyword}%")
                    ->orWhere('u.name', 'like', "%{$keyword}%");
            })
            ->select(
                'u.id',
                'u.nip',
                'u.name as nama_lengkap',
                'u.username',
                'j.nama_jabatan as jabatan',
                'u.golongan',
                'u.jenis_kelamin',
                'u.role',
                'u.no_hp as nomor_hp',
                'u.email'
            )
            ->orderBy('u.nip')
            ->limit(10)
            ->get();

        return response()->json($results);
    }

    public function store(PegawaiRequest $request): RedirectResponse
    {
        $data = $request->validated();
        $isSuperAdmin = $request->user()->effectiveRole() === 'super_admin';
        $extraRoles = $request->input('extra_roles', []);

        DB::transaction(function () use ($data, $isSuperAdmin, $extraRoles) {
            $username = trim((string) ($data['username'] ?? ''));

            if ($username === '') {
                $username = 'pegawai_' . $data['nip'];
            }

            $this->pastikanIdentitasUnik($username, $data['nip']);

            $email = strtolower(trim((string) ($data['email'] ?? '')));
            if ($email === '') {
                $email = $username . '@bps.go.id';
            }

            $pegawai = new User();

            $pegawai->name = trim($data['nama_lengkap']);
            $pegawai->username = $username;
            $pegawai->nip = $data['nip'];
            $pegawai->email = $email;
            $pegawai->verifikasi_email = '';
            $pegawai->password = $data['password'];
            $pegawai->must_change_password = true;
            $pegawai->id_jabatan = $this->cariJabatan($data['jabatan']);
            $pegawai->golongan = $data['golongan'] ?: null;
            $pegawai->jenis_kelamin = $data['jenis_kelamin'] ?: null;
            $pegawai->no_hp = $data['nomor_hp'] ?? null;
            $pegawai->role = $data['role'] ?: 'pegawai';
            $pegawai->status = ($data['is_active'] ?? true) ? 'aktif' : 'nonaktif';

            $pegawai->save();

            if ($isSuperAdmin) {
                $this->syncExtraRoles($pegawai->id, $pegawai->role, $extraRoles);
            }
        });

        return redirect()
            ->route('pegawai.index')
            ->with('success', 'Pegawai dan akun berhasil ditambahkan.');
    }

    public function update(
        PegawaiRequest $request,
        User $pegawai
    ): RedirectResponse {
        $this->pastikanPegawai($pegawai);

        $data = $request->validated();
        $isSuperAdmin = $request->user()->effectiveRole() === 'super_admin';
        $hasExtraRolesInput = $request->has('extra_roles');
        $extraRoles = $request->input('extra_roles', []);

        DB::transaction(function () use ($pegawai, $data, $isSuperAdmin, $hasExtraRolesInput, $extraRoles) {
            $username = trim((string) ($data['username'] ?? ''));

            if ($username === '') {
                $username = $pegawai->username;
            }

            $this->pastikanIdentitasUnik(
                $username,
                $data['nip'],
                $pegawai->id
            );

            $pegawai->name = trim($data['nama_lengkap']);
            $pegawai->username = $username;
            $pegawai->nip = $data['nip'];

            $email = strtolower(trim((string) ($data['email'] ?? '')));
            if ($email !== '') {
                $pegawai->email = $email;
            }

            $pegawai->id_jabatan = $this->cariJabatan($data['jabatan']);
            $pegawai->golongan = $data['golongan'] ?: null;
            $pegawai->jenis_kelamin = $data['jenis_kelamin'] ?: null;
            $pegawai->no_hp = $data['nomor_hp'] ?? null;

            if (!empty($data['role'])) {
                $pegawai->role = $data['role'];
            }

            if (array_key_exists('is_active', $data)) {
                $pegawai->status = $data['is_active'] ? 'aktif' : 'nonaktif';
            }

            if (!empty($data['password'])) {
                $pegawai->password = $data['password'];
            }

            $pegawai->save();

            if ($isSuperAdmin && $hasExtraRolesInput) {
                $this->syncExtraRoles($pegawai->id, $pegawai->role, $extraRoles);
            }
        });

        return redirect()
            ->route('pegawai.index')
            ->with('success', 'Data pegawai berhasil diperbarui.');
    }

    public function destroy(
        Request $request,
        User $pegawai
    ): RedirectResponse {
        abort_unless(in_array($request->user()?->effectiveRole(), [
            'super_admin',
            'operator',
        ], true), 403);

        $this->pastikanPegawai($pegawai);

        $pegawai->status = 'nonaktif';
        $pegawai->save();

        return redirect()
            ->route('pegawai.index')
            ->with('success', 'Akun pegawai berhasil dinonaktifkan.');
    }

    private function syncExtraRoles(int $userId, string $primaryRole, mixed $extraRoles): void
    {
        if (!Schema::hasTable('user_roles')) {
            return;
        }

        $roles = is_array($extraRoles) ? $extraRoles : [];
        $cleanRoles = array_values(array_unique(array_filter(
            $roles,
            fn ($r) => is_string($r)
                && in_array($r, self::ALLOWED_ROLES, true)
                && $r !== $primaryRole
        )));

        DB::table('user_roles')->where('user_id', $userId)->delete();

        if (!empty($cleanRoles)) {
            $now = now('Asia/Jakarta');
            $rows = array_map(fn ($role) => [
                'user_id' => $userId,
                'role' => $role,
                'created_at' => $now,
                'updated_at' => $now,
            ], $cleanRoles);

            DB::table('user_roles')->insert($rows);
        }
    }

    private function pastikanPegawai(User $pegawai): void
    {
        abort_unless(in_array($pegawai->role, self::ALLOWED_ROLES, true), 404);
    }

    private function cariJabatan(string $namaJabatan): int
    {
        $id = DB::table('jabatan')
            ->where('nama_jabatan', $namaJabatan)
            ->where('status', 'aktif')
            ->value('id');

        if ($id === null) {
            throw ValidationException::withMessages([
                'jabatan' => 'Jabatan tidak ditemukan atau tidak aktif.',
            ]);
        }

        return (int) $id;
    }

    private function pastikanIdentitasUnik(
        string $username,
        string $nip,
        ?int $kecualiId = null
    ): void {
        $cekUsername = User::query()
            ->where('nip', $username);

        $cekNip = User::query()
            ->where('username', $nip);

        if ($kecualiId !== null) {
            $cekUsername->where('id', '!=', $kecualiId);
            $cekNip->where('id', '!=', $kecualiId);
        }

        if ($cekUsername->exists()) {
            throw ValidationException::withMessages([
                'username' => 'Username berbenturan dengan NIP pengguna lain.',
            ]);
        }

        if ($cekNip->exists()) {
            throw ValidationException::withMessages([
                'nip' => 'NIP berbenturan dengan username pengguna lain.',
            ]);
        }
    }
}

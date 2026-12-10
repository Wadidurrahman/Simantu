<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Inertia\Inertia;

class MasterMitraController extends Controller
{
    private const DEFAULT_MITRA_PASSWORD = '12345678';

    public function index(Request $request)
    {
        $search = trim((string) $request->query('search', ''));
        $status = trim((string) $request->query('status', ''));

        $query = DB::table('tb_mitra as m')
            ->leftJoin('users as u', 'u.id', '=', 'm.user_id')
            ->select(
                'm.id',
                'm.id_sobat',
                'm.user_id',
                'm.nama',
                'm.email',
                'm.no_hp',
                'm.jenis_kelamin',
                'm.status',
                'm.created_at',
                'u.username as akun_username'
            );

        if ($search !== '') {
            $query->where(function ($q) use ($search) {
                $q->where('m.nama', 'like', "%{$search}%")
                    ->orWhere('m.id_sobat', 'like', "%{$search}%")
                    ->orWhere('m.email', 'like', "%{$search}%")
                    ->orWhere('m.no_hp', 'like', "%{$search}%")
                    ->orWhere('u.username', 'like', "%{$search}%");
            });
        }

        if ($status !== '' && in_array($status, ['aktif', 'nonaktif'], true)) {
            $query->where('m.status', $status);
        }

        $mitras = $query->orderBy('m.nama')->get();

        return Inertia::render('Mitra/MasterMitra', [
            'mitras' => $mitras,
            'filters' => [
                'search' => $search,
                'status' => $status,
            ],
        ]);
    }

    public function store(Request $request)
    {
        $validated = $request->validate([
            'id_sobat' => ['nullable', 'string', 'max:30', Rule::unique('tb_mitra', 'id_sobat')],
            'nama' => ['required', 'string', 'max:255'],
            'email' => ['nullable', 'email', 'max:255'],
            'no_hp' => ['nullable', 'string', 'max:30'],
            'jenis_kelamin' => ['nullable', Rule::in(['laki-laki', 'perempuan'])],
            'status' => ['required', Rule::in(['aktif', 'nonaktif'])],
        ]);

        $provisioned = DB::transaction(function () use ($validated) {
            $account = $this->findOrCreateMitraUser(
                $validated['nama'],
                $validated['id_sobat'] ?? null,
                $validated['email'] ?? null,
                $validated['no_hp'] ?? null,
                $validated['jenis_kelamin'] ?? null,
                $validated['status']
            );

            DB::table('tb_mitra')->insert([
                'id_sobat' => $validated['id_sobat'] ?: null,
                'user_id' => $account['id'],
                'nama' => $validated['nama'],
                'email' => $validated['email'] ?: null,
                'no_hp' => $validated['no_hp'] ?: null,
                'jenis_kelamin' => $validated['jenis_kelamin'] ?: null,
                'status' => $validated['status'],
                'created_at' => now('Asia/Jakarta'),
                'updated_at' => now('Asia/Jakarta'),
            ]);

            return $account;
        });

        $infoAkun = $provisioned['is_new']
            ? " Akun login otomatis dibuat (Username: {$provisioned['username']}, Password awal: " . self::DEFAULT_MITRA_PASSWORD . ').'
            : " Tertaut ke akun login: {$provisioned['username']}.";

        return back()->with('success', 'Data mitra berhasil ditambahkan.' . $infoAkun);
    }

    public function update(Request $request, int $id)
    {
        $mitra = DB::table('tb_mitra')->where('id', $id)->first();
        abort_if(!$mitra, 404);

        $validated = $request->validate([
            'id_sobat' => ['nullable', 'string', 'max:30', Rule::unique('tb_mitra', 'id_sobat')->ignore($id)],
            'nama' => ['required', 'string', 'max:255'],
            'email' => ['nullable', 'email', 'max:255'],
            'no_hp' => ['nullable', 'string', 'max:30'],
            'jenis_kelamin' => ['nullable', Rule::in(['laki-laki', 'perempuan'])],
            'status' => ['required', Rule::in(['aktif', 'nonaktif'])],
        ]);

        $provisioned = DB::transaction(function () use ($id, $mitra, $validated) {
            $userId = $mitra->user_id;
            $account = null;

            if ($userId) {
                $userUpdates = [
                    'name' => $validated['nama'],
                    'jenis_kelamin' => $validated['jenis_kelamin'] ?: null,
                    'no_hp' => $validated['no_hp'] ?: null,
                    'status' => $validated['status'],
                    'updated_at' => now('Asia/Jakarta'),
                ];
                if (!empty($validated['email'])) {
                    $emailDipakai = DB::table('users')
                        ->where('email', $validated['email'])
                        ->where('id', '!=', $userId)
                        ->exists();
                    if (!$emailDipakai) {
                        $userUpdates['email'] = $validated['email'];
                        if (Schema::hasColumn('users', 'verifikasi_email')) {
                            $userUpdates['verifikasi_email'] = $validated['email'];
                        }
                    }
                }
                DB::table('users')->where('id', $userId)->update($userUpdates);
            } else {
                $account = $this->findOrCreateMitraUser(
                    $validated['nama'],
                    $validated['id_sobat'] ?? null,
                    $validated['email'] ?? null,
                    $validated['no_hp'] ?? null,
                    $validated['jenis_kelamin'] ?? null,
                    $validated['status']
                );
                $userId = $account['id'];
            }

            DB::table('tb_mitra')->where('id', $id)->update([
                'id_sobat' => $validated['id_sobat'] ?: null,
                'user_id' => $userId,
                'nama' => $validated['nama'],
                'email' => $validated['email'] ?: null,
                'no_hp' => $validated['no_hp'] ?: null,
                'jenis_kelamin' => $validated['jenis_kelamin'] ?: null,
                'status' => $validated['status'],
                'updated_at' => now('Asia/Jakarta'),
            ]);

            return $account;
        });

        $infoAkun = ($provisioned && $provisioned['is_new'])
            ? " Akun login otomatis dibuat (Username: {$provisioned['username']}, Password awal: " . self::DEFAULT_MITRA_PASSWORD . ').'
            : '';

        return back()->with('success', 'Data mitra berhasil diperbarui.' . $infoAkun);
    }

    public function destroy(int $id)
    {
        $mitra = DB::table('tb_mitra')->where('id', $id)->first();
        abort_if(!$mitra, 404);

        $dipakai = DB::table('tb_kegiatan_petugas')->where('mitra_id', $id)->exists();
        if ($dipakai) {
            return back()->withErrors([
                'error' => 'Mitra tidak dapat dihapus karena sudah terdaftar pada penugasan/honor kegiatan.',
            ]);
        }

        DB::transaction(function () use ($id, $mitra) {
            DB::table('tb_mitra')->where('id', $id)->delete();

            if ($mitra->user_id) {
                $masihDipakaiMitraLain = DB::table('tb_mitra')
                    ->where('user_id', $mitra->user_id)
                    ->exists();

                if (!$masihDipakaiMitraLain) {
                    DB::table('users')
                        ->where('id', $mitra->user_id)
                        ->where('role', 'mitra')
                        ->delete();
                }
            }
        });

        return back()->with('success', 'Data mitra berhasil dihapus.');
    }

    private function findOrCreateMitraUser(
        string $nama,
        ?string $idSobat,
        ?string $email,
        ?string $noHp = null,
        ?string $jenisKelamin = null,
        string $status = 'aktif'
    ): array {
        $cleanSobat = trim((string) $idSobat);
        $cleanEmail = trim((string) $email);

        if ($cleanSobat !== '') {
            $existingBySobat = DB::table('users')
                ->where('username', $cleanSobat)
                ->where('role', 'mitra')
                ->first();

            if ($existingBySobat && !DB::table('tb_mitra')->where('user_id', $existingBySobat->id)->exists()) {
                return [
                    'id' => (int) $existingBySobat->id,
                    'username' => $existingBySobat->username,
                    'is_new' => false,
                ];
            }
        }

        if ($cleanEmail !== '') {
            $existingByEmail = DB::table('users')
                ->where('email', $cleanEmail)
                ->where('role', 'mitra')
                ->first();

            if ($existingByEmail && !DB::table('tb_mitra')->where('user_id', $existingByEmail->id)->exists()) {
                return [
                    'id' => (int) $existingByEmail->id,
                    'username' => $existingByEmail->username,
                    'is_new' => false,
                ];
            }
        }

        $baseUsername = $cleanSobat !== ''
            ? preg_replace('/[^a-zA-Z0-9._-]/', '', $cleanSobat)
            : ($cleanEmail !== ''
                ? Str::slug(Str::before($cleanEmail, '@'), '.')
                : Str::slug($nama, '.'));

        if ($baseUsername === '') {
            $baseUsername = 'mitra';
        }

        $username = $baseUsername;
        $counter = 1;
        while (DB::table('users')->where('username', $username)->exists()) {
            $username = "{$baseUsername}{$counter}";
            $counter++;
        }

        $finalEmail = $cleanEmail !== '' && !DB::table('users')->where('email', $cleanEmail)->exists()
            ? $cleanEmail
            : "{$username}@mitra.bps3574.local";

        while (DB::table('users')->where('email', $finalEmail)->exists()) {
            $finalEmail = "{$username}_" . Str::random(4) . '@mitra.bps3574.local';
        }

        $payload = [
            'name' => $nama,
            'username' => $username,
            'email' => $finalEmail,
            'password' => Hash::make(self::DEFAULT_MITRA_PASSWORD),
            'jenis_kelamin' => $jenisKelamin ?: null,
            'role' => 'mitra',
            'nip' => $cleanSobat !== '' ? $cleanSobat : null,
            'no_hp' => $noHp ?: null,
            'status' => $status,
            'created_at' => now('Asia/Jakarta'),
            'updated_at' => now('Asia/Jakarta'),
        ];

        if (Schema::hasColumn('users', 'verifikasi_email')) {
            $payload['verifikasi_email'] = $finalEmail;
        }
        if (Schema::hasColumn('users', 'email_verified_at')) {
            $payload['email_verified_at'] = now('Asia/Jakarta');
        }
        if (Schema::hasColumn('users', 'must_change_password')) {
            $payload['must_change_password'] = 1;
        }

        $newUserId = DB::table('users')->insertGetId($payload);

        return [
            'id' => (int) $newUserId,
            'username' => $username,
            'is_new' => true,
        ];
    }
}

<?php

namespace App\Http\Controllers;

use App\Traits\SpreadsheetTemplateTrait;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Symfony\Component\HttpFoundation\StreamedResponse;

class MasterMitraController extends Controller
{
    use SpreadsheetTemplateTrait;

    private const DEFAULT_MITRA_PASSWORD = '12345678';

    public function index(Request $request)
    {
        $search = trim((string) $request->query('search', ''));
        $status = trim((string) $request->query('status', ''));

        $query = DB::table('tb_mitra as m')
            ->leftJoin('users as u', 'u.id', '=', 'm.user_id')
            ->leftJoin('users as creator', 'creator.id', '=', 'm.created_by')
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
                'u.username as akun_username',
                'creator.name as created_by_name'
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

        $creatorId = $request->user()?->id;

        $provisioned = DB::transaction(function () use ($validated, $creatorId) {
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
                'created_by' => $creatorId,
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
        abort_if(! $mitra, 404);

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
                if (! empty($validated['email'])) {
                    $emailDipakai = DB::table('users')
                        ->where('email', $validated['email'])
                        ->where('id', '!=', $userId)
                        ->exists();
                    if (! $emailDipakai) {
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
        abort_if(! $mitra, 404);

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

                if (! $masihDipakaiMitraLain) {
                    DB::table('users')
                        ->where('id', $mitra->user_id)
                        ->where('role', 'mitra')
                        ->delete();
                }
            }
        });

        return back()->with('success', 'Data mitra berhasil dihapus.');
    }

    public function downloadTemplate(): StreamedResponse
    {
        return $this->streamXlsxTemplate(
            'template_master_mitra.xlsx',
            'Master_Mitra',
            ['id_sobat', 'nama', 'email', 'no_hp', 'jenis_kelamin', 'status'],
            ['357423010001', 'Ahmad Fauzi', 'ahmad.mitra@example.com', '081234567890', 'laki-laki', 'aktif'],
            [],
            [
                'Hapus baris ke-2 (baris contoh) sebelum mengunggah file.',
                'Kolom id_sobat dan no_hp otomatis tersimpan sebagai teks agar angka 0 di depan tidak hilang.',
                'Kolom nama wajib diisi.',
                'Kolom jenis_kelamin diisi: laki-laki atau perempuan.',
                'Kolom status diisi: aktif atau nonaktif.',
            ]
        );
    }

    public function importExcel(Request $request)
    {
        $pengguna = $request->user();
        abort_unless(
            $pengguna && $pengguna->status === 'aktif'
                && in_array($pengguna->role, ['super_admin', 'operator', 'ketua_tim'], true),
            403
        );

        $request->validate([
            'file' => ['required', 'file', 'mimes:xlsx,xls,csv,txt', 'max:5120'],
        ]);

        $rows = $this->parseSpreadsheetRows($request->file('file'));
        if (count($rows) < 2) {
            return back()->withErrors(['file' => 'File kosong atau tidak memiliki baris data.']);
        }

        $header = array_map(fn ($h) => mb_strtolower(trim((string) $h)), $rows[0]);
        $creatorId = $pengguna->id;

        $seenSobat = [];
        $prepared = [];
        $rowErrors = [];

        foreach (array_slice($rows, 1) as $idx => $row) {
            $excelRow = $idx + 2;

            if (empty(array_filter($row, fn ($v) => trim((string) $v) !== ''))) {
                continue;
            }

            $item = array_combine($header, array_pad($row, count($header), null));
            $nama = trim((string) ($item['nama'] ?? ''));
            $idSobat = trim((string) ($item['id_sobat'] ?? ''));

            if ($nama === '') {
                $rowErrors[] = "Baris {$excelRow}: kolom nama wajib diisi.";
                continue;
            }

            if ($idSobat !== '') {
                if (isset($seenSobat[$idSobat])) {
                    $rowErrors[] = "Baris {$excelRow}: id_sobat '{$idSobat}' ganda di dalam file Excel (sama dengan baris {$seenSobat[$idSobat]}).";
                    continue;
                }
                $seenSobat[$idSobat] = $excelRow;
            }

            $email = trim((string) ($item['email'] ?? '')) ?: null;
            if ($email !== null && ! filter_var($email, FILTER_VALIDATE_EMAIL)) {
                $rowErrors[] = "Baris {$excelRow}: format email '{$email}' tidak valid.";
                continue;
            }

            $jkRaw = mb_strtolower(trim((string) ($item['jenis_kelamin'] ?? '')));
            $jk = in_array($jkRaw, ['l', 'laki-laki', 'laki', 'pria'], true) ? 'laki-laki'
                : (in_array($jkRaw, ['p', 'perempuan', 'wanita'], true) ? 'perempuan' : null);

            $status = mb_strtolower(trim((string) ($item['status'] ?? 'aktif'))) === 'nonaktif' ? 'nonaktif' : 'aktif';
            $noHp = trim((string) ($item['no_hp'] ?? '')) ?: null;

            $prepared[] = [
                'id_sobat' => $idSobat,
                'nama' => $nama,
                'email' => $email,
                'no_hp' => $noHp,
                'jk' => $jk,
                'status' => $status,
            ];
        }

        if (! empty($rowErrors)) {
            return back()->withErrors([
                'file' => 'Import dibatalkan karena ditemukan kesalahan: ' . implode(' | ', array_slice($rowErrors, 0, 5)),
            ]);
        }

        if (empty($prepared)) {
            return back()->withErrors(['file' => 'Tidak ada baris data valid untuk diimpor.']);
        }

        DB::transaction(function () use ($prepared, $creatorId) {
            foreach ($prepared as $row) {
                $existing = $row['id_sobat'] !== ''
                    ? DB::table('tb_mitra')->where('id_sobat', $row['id_sobat'])->first()
                    : null;

                if ($existing) {
                    DB::table('tb_mitra')->where('id', $existing->id)->update([
                        'nama' => $row['nama'],
                        'email' => $row['email'] ?? $existing->email,
                        'no_hp' => $row['no_hp'] ?? $existing->no_hp,
                        'jenis_kelamin' => $row['jk'] ?? $existing->jenis_kelamin,
                        'status' => $row['status'],
                        'updated_at' => now('Asia/Jakarta'),
                    ]);

                    if ($existing->user_id) {
                        DB::table('users')->where('id', $existing->user_id)->update([
                            'name' => $row['nama'],
                            'jenis_kelamin' => $row['jk'] ?? $existing->jenis_kelamin,
                            'no_hp' => $row['no_hp'] ?? $existing->no_hp,
                            'status' => $row['status'],
                            'updated_at' => now('Asia/Jakarta'),
                        ]);
                    }
                } else {
                    $account = $this->findOrCreateMitraUser(
                        $row['nama'],
                        $row['id_sobat'] !== '' ? $row['id_sobat'] : null,
                        $row['email'],
                        $row['no_hp'],
                        $row['jk'],
                        $row['status']
                    );

                    DB::table('tb_mitra')->insert([
                        'id_sobat' => $row['id_sobat'] !== '' ? $row['id_sobat'] : null,
                        'user_id' => $account['id'],
                        'nama' => $row['nama'],
                        'email' => $row['email'],
                        'no_hp' => $row['no_hp'],
                        'jenis_kelamin' => $row['jk'],
                        'status' => $row['status'],
                        'created_by' => $creatorId,
                        'created_at' => now('Asia/Jakarta'),
                        'updated_at' => now('Asia/Jakarta'),
                    ]);
                }
            }
        });

        return back()->with('success', 'Berhasil memproses ' . count($prepared) . ' data Mitra.');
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

            if ($existingBySobat && ! DB::table('tb_mitra')->where('user_id', $existingBySobat->id)->exists()) {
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

            if ($existingByEmail && ! DB::table('tb_mitra')->where('user_id', $existingByEmail->id)->exists()) {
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

        $finalEmail = $cleanEmail !== '' && ! DB::table('users')->where('email', $cleanEmail)->exists()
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

<?php

namespace App\Http\Controllers;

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
        $headers = [
            'Content-Type' => 'text/csv; charset=UTF-8',
            'Content-Disposition' => 'attachment; filename="template_master_mitra.csv"',
        ];

        $callback = function () {
            $file = fopen('php://output', 'w');
            fprintf($file, chr(0xEF) . chr(0xBB) . chr(0xBF));
            fputcsv($file, ['id_sobat', 'nama', 'email', 'no_hp', 'jenis_kelamin', 'status'], ';');
            fputcsv($file, ['357423010001', 'Ahmad Fauzi', 'ahmad.mitra@example.com', '081234567890', 'laki-laki', 'aktif'], ';');
            fclose($file);
        };

        return response()->stream($callback, 200, $headers);
    }

    public function importExcel(Request $request)
    {
        $request->validate([
            'file' => ['required', 'file', 'mimes:csv,txt,xlsx,xls', 'max:5120'],
        ]);

        $rows = $this->parseSpreadsheetFile($request->file('file'));
        if (count($rows) < 2) {
            return back()->withErrors(['file' => 'File kosong atau tidak memiliki baris data.']);
        }

        $header = array_map(fn ($h) => mb_strtolower(trim((string) $h)), $rows[0]);
        $creatorId = $request->user()?->id;
        $processed = 0;

        DB::transaction(function () use ($rows, $header, $creatorId, &$processed) {
            foreach (array_slice($rows, 1) as $row) {
                if (empty(array_filter($row))) {
                    continue;
                }

                $item = array_combine($header, array_pad($row, count($header), null));
                $nama = trim((string) ($item['nama'] ?? ''));
                $idSobat = trim((string) ($item['id_sobat'] ?? ''));

                if ($nama === '') {
                    continue;
                }

                $jkRaw = mb_strtolower(trim((string) ($item['jenis_kelamin'] ?? '')));
                $jk = in_array($jkRaw, ['l', 'laki-laki', 'laki', 'pria'], true) ? 'laki-laki'
                    : (in_array($jkRaw, ['p', 'perempuan', 'wanita'], true) ? 'perempuan' : null);

                $status = mb_strtolower(trim((string) ($item['status'] ?? 'aktif'))) === 'nonaktif' ? 'nonaktif' : 'aktif';
                $email = trim((string) ($item['email'] ?? '')) ?: null;
                $noHp = trim((string) ($item['no_hp'] ?? '')) ?: null;

                $existing = $idSobat !== '' ? DB::table('tb_mitra')->where('id_sobat', $idSobat)->first() : null;

                if ($existing) {
                    DB::table('tb_mitra')->where('id', $existing->id)->update([
                        'nama' => $nama,
                        'email' => $email ?? $existing->email,
                        'no_hp' => $noHp ?? $existing->no_hp,
                        'jenis_kelamin' => $jk ?? $existing->jenis_kelamin,
                        'status' => $status,
                        'updated_at' => now('Asia/Jakarta'),
                    ]);

                    if ($existing->user_id) {
                        DB::table('users')->where('id', $existing->user_id)->update([
                            'name' => $nama,
                            'jenis_kelamin' => $jk ?? $existing->jenis_kelamin,
                            'no_hp' => $noHp ?? $existing->no_hp,
                            'status' => $status,
                            'updated_at' => now('Asia/Jakarta'),
                        ]);
                    }
                } else {
                    $account = $this->findOrCreateMitraUser(
                        $nama,
                        $idSobat !== '' ? $idSobat : null,
                        $email,
                        $noHp,
                        $jk,
                        $status
                    );

                    DB::table('tb_mitra')->insert([
                        'id_sobat' => $idSobat !== '' ? $idSobat : null,
                        'user_id' => $account['id'],
                        'nama' => $nama,
                        'email' => $email,
                        'no_hp' => $noHp,
                        'jenis_kelamin' => $jk,
                        'status' => $status,
                        'created_by' => $creatorId,
                        'created_at' => now('Asia/Jakarta'),
                        'updated_at' => now('Asia/Jakarta'),
                    ]);
                }

                $processed++;
            }
        });

        return back()->with('success', "Berhasil memproses {$processed} data Mitra.");
    }

    private function parseSpreadsheetFile($file): array
    {
        $ext = strtolower($file->getClientOriginalExtension());
        if (in_array($ext, ['xlsx', 'xls'], true) && class_exists(\PhpOffice\PhpSpreadsheet\IOFactory::class)) {
            $spreadsheet = \PhpOffice\PhpSpreadsheet\IOFactory::load($file->getRealPath());

            return $spreadsheet->getActiveSheet()->toArray(null, true, true, false);
        }

        $content = preg_replace('/^\xEF\xBB\xBF/', '', file_get_contents($file->getRealPath()));
        $lines = preg_split('/\r\n|\r|\n/', trim($content));
        $delimiter = substr_count($lines[0] ?? '', ';') >= substr_count($lines[0] ?? '', ',') ? ';' : ',';

        return array_map(fn ($line) => str_getcsv($line, $delimiter), $lines);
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

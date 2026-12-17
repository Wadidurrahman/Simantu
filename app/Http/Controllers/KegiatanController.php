<?php

namespace App\Http\Controllers;

use App\Http\Requests\KegiatanRequest;
use App\Models\Kegiatan;
use App\Models\User;
use App\Traits\SpreadsheetTemplateTrait;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpFoundation\StreamedResponse;

class KegiatanController extends Controller
{
    use SpreadsheetTemplateTrait;

    public function index(Request $request): Response
    {
        $pengguna = $request->user();
        $tahun = $this->tahunAktif($request);

        abort_if($pengguna->role === 'mitra', 403);

        $semuaTim = in_array($pengguna->role, [
            'super_admin',
            'pimpinan',
            'operator',
        ], true);

        $queryTim = DB::table('tb_tim')
            ->where('tahun', (string) $tahun)
            ->where('status', 'aktif');

        if ($pengguna->role === 'ketua_tim') {
            $queryTim->where('ketua_id', $pengguna->id);
        } elseif (! $semuaTim) {
            $queryTim->where(function ($query) use ($pengguna) {
                $query->where('ketua_id', $pengguna->id)
                    ->orWhereExists(function ($subquery) use ($pengguna) {
                        $subquery->selectRaw('1')
                            ->from('tb_anggota_tim')
                            ->whereColumn('tb_anggota_tim.tim_id', 'tb_tim.id')
                            ->where('tb_anggota_tim.pegawai_id', $pengguna->id);
                    });
            });
        }

        $daftarTim = $queryTim
            ->orderBy('nama_tim')
            ->get();

        $idTim = $daftarTim->pluck('id')->all();
        $namaTim = $daftarTim->pluck('nama_tim', 'id');

        $queryKegiatan = Kegiatan::query()
            ->leftJoin('users as creator', 'creator.id', '=', 'tb_kegiatan_translok.created_by')
            ->select('tb_kegiatan_translok.*', 'creator.name as created_by_name')
            ->tahun($tahun);

        if (! $semuaTim) {
            $queryKegiatan->whereIn('tb_kegiatan_translok.tim_id', $idTim);
        }

        $kegiatan = $queryKegiatan
            ->orderBy('tb_kegiatan_translok.kd_tim')
            ->orderBy('tb_kegiatan_translok.kd_giat')
            ->get()
            ->map(fn ($item) => [
                'id' => $item->id,
                'tahun' => $item->tahun,
                'tim_id' => $item->tim_id,
                'nama_tim' => $namaTim[$item->tim_id] ?? null,
                'kd_tim' => $item->kd_tim,
                'kd_giat' => $item->kd_giat,
                'ur_giat' => $item->ur_giat,
                'satuan' => $item->satuan,
                'hr_satuan' => $item->hr_satuan,
                'tanggal_mulai' => $item->tanggal_mulai,
                'tanggal_selesai' => $item->tanggal_selesai,
                'status' => $item->status,
                'is_active' => $item->is_active,
                'created_by_name' => $item->created_by_name,
            ])
            ->values()
            ->all();

        $timOptions = $daftarTim
            ->map(fn ($tim) => [
                'id' => $tim->id,
                'value' => $tim->id,
                'label' => $tim->nama_tim,
                'nama_tim' => $tim->nama_tim,
                'kd_tim' => $this->kodeTim($tim),
                'tahun' => $tim->tahun,
            ])
            ->values()
            ->all();

        $bolehMengelola = in_array($pengguna->role, [
            'super_admin',
            'operator',
            'ketua_tim',
        ], true);

        return Inertia::render('Kegiatan/Index', [
            'giats' => $kegiatan,
            'timOptions' => $timOptions,
            'tahunOptions' => [$tahun],
            'tahunAktif' => $tahun,
            'filters' => [
                'tahun' => $tahun,
            ],
            'permissions' => [
                'canCreate' => $bolehMengelola && count($timOptions) > 0,
                'canUpdate' => $bolehMengelola,
                'canDelete' => $bolehMengelola,
            ],
        ]);
    }

    public function store(KegiatanRequest $request): RedirectResponse
    {
        $tahun = $this->tahunAktif($request);
        $pengguna = $request->user();
        $data = $request->validated();

        DB::transaction(function () use ($tahun, $pengguna, $data) {
            $tim = DB::table('tb_tim')
                ->where('id', $data['tim_id'])
                ->where('tahun', (string) $tahun)
                ->where('status', 'aktif')
                ->lockForUpdate()
                ->first();

            if (! $tim) {
                throw ValidationException::withMessages([
                    'tim_id' => 'Tim tidak ditemukan pada tahun anggaran aktif.',
                ]);
            }

            $this->pastikanBolehMengelola($pengguna, $tim);

            $kodeTim = $this->kodeTim($tim);
            $kodeKegiatan = $this->kodeKegiatanBaru($tahun, $kodeTim);

            Kegiatan::create([
                'tahun' => (string) $tahun,
                'tim_id' => $tim->id,
                'kd_tim' => $kodeTim,
                'kd_giat' => $kodeKegiatan,
                'ur_giat' => $data['ur_giat'],
                'satuan' => $data['satuan'] ?? null,
                'hr_satuan' => $data['hr_satuan'] ?? 0,
                'tanggal_mulai' => $data['tanggal_mulai'] ?? null,
                'tanggal_selesai' => $data['tanggal_selesai'] ?? null,
                'status' => $data['status'] ?? 'draft',
                'is_active' => $data['is_active'] ?? true,
                'created_by' => $pengguna->id,
            ]);
        }, 3);

        return back()->with('success', 'Kegiatan berhasil ditambahkan.');
    }

    public function update(
        KegiatanRequest $request,
        Kegiatan $kegiatan
    ): RedirectResponse {
        $tahun = $this->tahunAktif($request);
        $pengguna = $request->user();
        $data = $request->validated();

        DB::transaction(function () use ($tahun, $pengguna, $data, $kegiatan) {
            $item = Kegiatan::query()
                ->whereKey($kegiatan->id)
                ->tahun($tahun)
                ->lockForUpdate()
                ->firstOrFail();

            $timLama = DB::table('tb_tim')
                ->where('id', $item->tim_id)
                ->first();

            abort_unless($timLama, 404);

            $this->pastikanBolehMengelola($pengguna, $timLama);

            $idTimBaru = (int) ($data['tim_id'] ?? $item->tim_id);

            if ($idTimBaru !== (int) $item->tim_id) {
                if ($this->memilikiRelasi($item->id)) {
                    throw ValidationException::withMessages([
                        'tim_id' => 'Tim tidak dapat diubah karena kegiatan sudah digunakan.',
                    ]);
                }

                $timBaru = DB::table('tb_tim')
                    ->where('id', $idTimBaru)
                    ->where('tahun', (string) $tahun)
                    ->where('status', 'aktif')
                    ->lockForUpdate()
                    ->first();

                if (! $timBaru) {
                    throw ValidationException::withMessages([
                        'tim_id' => 'Tim tujuan tidak tersedia.',
                    ]);
                }

                $this->pastikanBolehMengelola($pengguna, $timBaru);

                $kodeTim = $this->kodeTim($timBaru);

                $data['tim_id'] = $timBaru->id;
                $data['kd_tim'] = $kodeTim;
                $data['kd_giat'] = $this->kodeKegiatanBaru(
                    $tahun,
                    $kodeTim
                );
            } else {
                unset($data['tim_id']);
            }

            $item->fill($data);
            $item->save();
        }, 3);

        return back()->with('success', 'Kegiatan berhasil diperbarui.');
    }

    public function destroy(
        Request $request,
        Kegiatan $kegiatan
    ): RedirectResponse {
        $tahun = $this->tahunAktif($request);
        $pengguna = $request->user();

        DB::transaction(function () use ($tahun, $pengguna, $kegiatan) {
            $item = Kegiatan::query()
                ->whereKey($kegiatan->id)
                ->tahun($tahun)
                ->lockForUpdate()
                ->firstOrFail();

            $tim = DB::table('tb_tim')
                ->where('id', $item->tim_id)
                ->first();

            abort_unless($tim, 404);

            $this->pastikanBolehMengelola($pengguna, $tim);

            if ($this->memilikiRelasi($item->id)) {
                throw ValidationException::withMessages([
                    'hapus' => 'Kegiatan tidak dapat dihapus karena sudah memiliki data petugas atau translok.',
                ]);
            }

            $item->delete();
        }, 3);

        return back()->with('success', 'Kegiatan berhasil dihapus.');
    }

    public function downloadTemplate(Request $request): StreamedResponse
    {
        $tahun = $this->tahunAktif($request);
        $pengguna = $request->user();

        $queryTim = DB::table('tb_tim')
            ->where('tahun', (string) $tahun)
            ->where('status', 'aktif');

        if ($pengguna->role === 'ketua_tim') {
            $queryTim->where('ketua_id', $pengguna->id);
        }

        $timNames = $queryTim
            ->orderBy('nama_tim')
            ->pluck('nama_tim')
            ->all();

        $contohTim = $timNames[0] ?? 'Tim Statistik Sosial';

        return $this->streamXlsxTemplate(
            "template_master_kegiatan_{$tahun}.xlsx",
            'Master_Kegiatan',
            ['tim_kerja', 'uraian_kegiatan', 'satuan', 'rate_honor', 'tanggal_mulai', 'tanggal_selesai', 'status'],
            [$contohTim, 'Honor petugas pencacahan lapangan (PCL)', 'O-B', '3500000', "{$tahun}-05-01", "{$tahun}-05-31", 'aktif'],
            $timNames,
            [
                'Hapus baris ke-2 (baris contoh) sebelum mengunggah file.',
                'Kolom tim_kerja wajib persis sama dengan daftar nama tim pada sheet ini.',
                'Kolom rate_honor diisi angka murni tanpa titik, koma, atau Rp.',
                'Format tanggal: YYYY-MM-DD (boleh dikosongkan).',
                'Kolom status diisi: aktif atau nonaktif.',
            ]
        );
    }

    public function importExcel(Request $request): RedirectResponse
    {
        $pengguna = $request->user();
        abort_unless(in_array($pengguna->role, ['super_admin', 'operator', 'ketua_tim'], true), 403);

        $request->validate([
            'file' => ['required', 'file', 'mimes:xlsx,xls,csv,txt', 'max:5120'],
        ]);

        $tahun = $this->tahunAktif($request);
        $rows = $this->parseSpreadsheetRows($request->file('file'));

        if (count($rows) < 2) {
            return back()->withErrors(['file' => 'File kosong atau tidak memiliki baris data.']);
        }

        $header = array_map(fn ($h) => mb_strtolower(trim((string) $h)), $rows[0]);
        $timList = DB::table('tb_tim')
            ->where('tahun', (string) $tahun)
            ->where('status', 'aktif')
            ->get();

        $existingKeys = DB::table('tb_kegiatan_translok')
            ->where('tahun', (string) $tahun)
            ->get(['tim_id', 'ur_giat'])
            ->map(fn ($r) => $r->tim_id . '|' . $this->normalisasiTeks((string) $r->ur_giat))
            ->flip()
            ->all();

        $seenInFile = [];
        $prepared = [];
        $rowErrors = [];

        foreach (array_slice($rows, 1) as $idx => $row) {
            $excelRow = $idx + 2;

            if (empty(array_filter($row, fn ($v) => trim((string) $v) !== ''))) {
                continue;
            }

            $item = array_combine($header, array_pad($row, count($header), null));
            $timKey = mb_strtolower(trim((string) ($item['tim_kerja'] ?? '')));
            $uraian = trim((string) ($item['uraian_kegiatan'] ?? ''));

            if ($timKey === '' || $uraian === '') {
                $rowErrors[] = "Baris {$excelRow}: kolom tim_kerja dan uraian_kegiatan wajib diisi.";
                continue;
            }

            $tim = $timList->first(fn ($t) => mb_strtolower(trim($t->nama_tim)) === $timKey);

            if (! $tim) {
                $rowErrors[] = "Baris {$excelRow}: Tim Kerja '{$item['tim_kerja']}' tidak ditemukan pada TA {$tahun}.";
                continue;
            }

            if ($pengguna->role === 'ketua_tim' && (int) $tim->ketua_id !== (int) $pengguna->id) {
                $rowErrors[] = "Baris {$excelRow}: Anda tidak memiliki akses ke Tim Kerja '{$tim->nama_tim}'.";
                continue;
            }

            $isActive = mb_strtolower(trim((string) ($item['status'] ?? 'aktif'))) !== 'nonaktif';
            $rateHonor = $this->parseAngkaRupiah($item['rate_honor'] ?? null);

            if ($isActive && $rateHonor <= 0) {
                $rowErrors[] = "Baris {$excelRow}: rate_honor harus lebih dari 0 untuk status aktif.";
                continue;
            }

            $dupKey = $tim->id . '|' . $this->normalisasiTeks($uraian);

            if (isset($existingKeys[$dupKey])) {
                $rowErrors[] = "Baris {$excelRow}: Kegiatan sudah terdaftar untuk '{$tim->nama_tim}' (duplikat database).";
                continue;
            }

            if (isset($seenInFile[$dupKey])) {
                $rowErrors[] = "Baris {$excelRow}: Kegiatan ganda di dalam file Excel (sama dengan baris {$seenInFile[$dupKey]}).";
                continue;
            }

            $seenInFile[$dupKey] = $excelRow;

            $prepared[] = [
                'tim' => $tim,
                'ur_giat' => $uraian,
                'satuan' => trim((string) ($item['satuan'] ?? 'O-B')) ?: 'O-B',
                'hr_satuan' => $rateHonor,
                'tanggal_mulai' => $this->normalizeDate($item['tanggal_mulai'] ?? null),
                'tanggal_selesai' => $this->normalizeDate($item['tanggal_selesai'] ?? null),
                'status' => $isActive ? 'berjalan' : 'draft',
                'is_active' => $isActive,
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

        DB::transaction(function () use ($prepared, $tahun, $pengguna) {
            foreach ($prepared as $row) {
                $kodeTim = $this->kodeTim($row['tim']);
                $kodeKegiatan = $this->kodeKegiatanBaru($tahun, $kodeTim);

                Kegiatan::create([
                    'tahun' => (string) $tahun,
                    'tim_id' => $row['tim']->id,
                    'kd_tim' => $kodeTim,
                    'kd_giat' => $kodeKegiatan,
                    'ur_giat' => $row['ur_giat'],
                    'satuan' => $row['satuan'],
                    'hr_satuan' => $row['hr_satuan'],
                    'tanggal_mulai' => $row['tanggal_mulai'],
                    'tanggal_selesai' => $row['tanggal_selesai'],
                    'status' => $row['status'],
                    'is_active' => $row['is_active'],
                    'created_by' => $pengguna->id,
                ]);
            }
        }, 3);

        return back()->with('success', 'Berhasil mengimpor ' . count($prepared) . ' data Master Honor Kegiatan.');
    }

    private function normalizeDate($raw): ?string
    {
        $val = trim((string) $raw);
        if ($val === '') {
            return null;
        }

        try {
            if (is_numeric($val)) {
                return \PhpOffice\PhpSpreadsheet\Shared\Date::excelToDateTimeObject((float) $val)->format('Y-m-d');
            }

            return \Carbon\Carbon::parse($val)->format('Y-m-d');
        } catch (\Throwable) {
            return null;
        }
    }

    private function tahunAktif(Request $request): int
    {
        $tahun = (int) $request->session()->get('tahun_aktif', 0);
        $tahunMaksimal = now('Asia/Jakarta')->year + 1;

        abort_unless(
            $tahun >= 2020 && $tahun <= $tahunMaksimal,
            403,
            'Tahun anggaran tidak valid. Silakan login kembali.'
        );

        return $tahun;
    }

    private function pastikanBolehMengelola(
        User $pengguna,
        object $tim
    ): void {
        if (in_array($pengguna->role, [
            'super_admin',
            'operator',
        ], true)) {
            return;
        }

        abort_unless(
            $pengguna->role === 'ketua_tim'
            && (int) $tim->ketua_id === (int) $pengguna->id,
            403,
            'Anda tidak memiliki akses mengelola kegiatan tim ini.'
        );
    }

    private function kodeTim(object $tim): string
    {
        $kode = trim((string) ($tim->kd_tim ?? ''));

        return $kode !== ''
            ? $kode
            : str_pad((string) $tim->id, 3, '0', STR_PAD_LEFT);
    }

    private function kodeKegiatanBaru(
        int $tahun,
        string $kodeTim
    ): string {
        $kodeTerakhir = Kegiatan::query()
            ->tahun($tahun)
            ->where('kd_tim', $kodeTim)
            ->lockForUpdate()
            ->pluck('kd_giat')
            ->filter(fn ($kode) => ctype_digit((string) $kode))
            ->map(fn ($kode) => (int) $kode)
            ->max();

        return str_pad(
            (string) (($kodeTerakhir ?? 0) + 1),
            3,
            '0',
            STR_PAD_LEFT
        );
    }

    private function memilikiRelasi(int $kegiatanId): bool
    {
        return DB::table('tb_kegiatan_petugas')
            ->where('kegiatan_id', $kegiatanId)
            ->exists()
            || DB::table('tb_translok_master')
                ->where('kegiatan_id', $kegiatanId)
                ->exists()
            || DB::table('tb_translok_alokasi')
                ->where('kegiatan_id', $kegiatanId)
                ->exists();
    }
}

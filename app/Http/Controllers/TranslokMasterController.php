<?php

namespace App\Http\Controllers;

use Illuminate\Database\QueryException;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Validator;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpFoundation\StreamedResponse;

class TranslokMasterController extends Controller
{
    public function index(Request $request): Response
    {
        $pengguna = $request->user();

        abort_unless(
            $pengguna->status === 'aktif' && $pengguna->role !== 'mitra',
            403
        );

        $tahun = $this->tahunAktif($request);

        $alokasiSub = DB::table('tb_translok_alokasi')
            ->where('status', '!=', 'dibatalkan')
            ->selectRaw('translok_master_id, COALESCE(SUM(volume), 0) as volume_teralokasi')
            ->groupBy('translok_master_id');

        $realisasiSub = DB::table('tb_translok_detail as d')
            ->join('tb_translok_alokasi as a', 'a.id', '=', 'd.translok_alokasi_id')
            ->where('d.status', 'realisasi')
            ->selectRaw('a.translok_master_id, COUNT(d.id) as total_tanggal_realisasi')
            ->groupBy('a.translok_master_id');

        $query = DB::table('tb_translok_master as m')
            ->leftJoin('tb_tim as t', 't.id', '=', 'm.tim_id')
            ->leftJoin('tb_kegiatan_translok as k', 'k.id', '=', 'm.kegiatan_id')
            ->leftJoin('users as creator', 'creator.id', '=', 'm.created_by')
            ->leftJoinSub($alokasiSub, 'alok', fn ($join) => $join->on('alok.translok_master_id', '=', 'm.id'))
            ->leftJoinSub($realisasiSub, 'real', fn ($join) => $join->on('real.translok_master_id', '=', 'm.id'))
            ->where('m.tahun', (string) $tahun)
            ->select(
                'm.*',
                't.nama_tim as tim_nama',
                'k.ur_giat as kegiatan_nama',
                'k.kd_giat as kegiatan_kode',
                'k.kd_tim as kegiatan_kd_tim',
                'creator.name as created_by_name',
                DB::raw('COALESCE(alok.volume_teralokasi, 0) as volume_teralokasi'),
                DB::raw('COALESCE(real.total_tanggal_realisasi, 0) as total_tanggal_realisasi')
            );

        $this->batasiTim($query, $request, 'm.tim_id');

        $giat = $query
            ->orderBy('m.kd_translok')
            ->get()
            ->map(function ($item) {
                $volAwal = (int) $item->vol_a;
                $rate = (float) $item->rate;
                $pagu = $volAwal * $rate;
                $teralokasi = (int) ($item->volume_teralokasi ?? 0);
                $sisaVol = max(0, $volAwal - $teralokasi);

                return [
                    'id' => $item->id,
                    'tahun' => $item->tahun,
                    'tim_id' => $item->tim_id,
                    'kd_tim' => $item->kegiatan_kd_tim ?? '',
                    'nama_tim' => $item->tim_nama,
                    'kegiatan_id' => $item->kegiatan_id,
                    'kd_translok' => $item->kd_translok,
                    'uraian' => $item->uraian,
                    'vol_a' => $volAwal,
                    'satuan' => $item->satuan,
                    'rate' => $rate,
                    'pagu_anggaran' => $pagu,
                    'volume_teralokasi' => $teralokasi,
                    'sisa_volume' => $sisaVol,
                    'sisa_anggaran' => max(0, $sisaVol * $rate),
                    'total_tanggal_realisasi' => (int) ($item->total_tanggal_realisasi ?? 0),
                    'status' => $item->status,
                    'created_by_name' => $item->created_by_name,
                    'kegiatan' => $item->kegiatan_id ? [
                        'id' => $item->kegiatan_id,
                        'ur_giat' => $item->kegiatan_nama,
                        'kd_giat' => $item->kegiatan_kode,
                        'kd_tim' => $item->kegiatan_kd_tim,
                    ] : null,
                ];
            })
            ->values()
            ->all();

        $queryKegiatan = DB::table('tb_kegiatan_translok')
            ->where('tahun', (string) $tahun)
            ->where('is_active', true);

        $this->batasiTim($queryKegiatan, $request, 'tim_id');

        $masterKegiatan = $queryKegiatan
            ->orderBy('kd_tim')
            ->orderBy('kd_giat')
            ->get(['id', 'tim_id', 'kd_tim', 'kd_giat', 'ur_giat'])
            ->all();

        $queryTim = DB::table('tb_tim')
            ->where('tahun', (string) $tahun)
            ->where('status', 'aktif');

        $this->batasiTim($queryTim, $request, 'id');

        $timOptions = $queryTim
            ->orderBy('nama_tim')
            ->get(['id', 'nama_tim'])
            ->map(fn ($tim) => [
                'id' => $tim->id,
                'kd_tim' => '',
                'nama_tim' => $tim->nama_tim,
            ])
            ->all();

        return Inertia::render('Translok/Master/Index', [
            'giat' => $giat,
            'masterKegiatan' => $masterKegiatan,
            'timOptions' => $timOptions,
            'tahun' => $tahun,
            'tahunAktif' => $tahun,
            'canManage' => $this->bolehMengelola($request),
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $this->authorizeManage($request);

        $tahun = $this->tahunAktif($request);
        $data = $this->validasiMasukan($request, $tahun);
        $namaKunci = 'simantu_translok_master_' . $tahun;

        $kunci = DB::selectOne('SELECT GET_LOCK(?, 10) AS berhasil', [$namaKunci]);

        if ((int) ($kunci->berhasil ?? 0) !== 1) {
            throw ValidationException::withMessages([
                'translok' => 'Pembuatan kode translok sedang diproses. Silakan coba kembali.',
            ]);
        }

        try {
            DB::transaction(function () use ($request, $tahun, $data) {
                $maksimal = DB::table('tb_translok_master')
                    ->where('tahun', (string) $tahun)
                    ->whereRaw("kd_translok REGEXP '^[0-9]+$'")
                    ->selectRaw('MAX(CAST(kd_translok AS UNSIGNED)) AS maksimal')
                    ->value('maksimal');

                $kodeBaru = str_pad((string) (((int) $maksimal) + 1), 3, '0', STR_PAD_LEFT);

                DB::table('tb_translok_master')->insert([
                    'tahun' => (string) $tahun,
                    'tim_id' => $data['tim_id'],
                    'kegiatan_id' => $data['kegiatan_id'],
                    'kd_translok' => $kodeBaru,
                    'uraian' => $data['uraian'],
                    'vol_a' => $data['vol_a'],
                    'satuan' => $data['satuan'],
                    'rate' => $data['rate'],
                    'status' => $data['status'],
                    'created_by' => $request->user()->id,
                    'created_at' => now(),
                    'updated_at' => now(),
                ]);
            }, 3);
        } finally {
            DB::selectOne('SELECT RELEASE_LOCK(?) AS dilepas', [$namaKunci]);
        }

        return back()->with('success', 'Master translok berhasil ditambahkan.');
    }

    public function update(Request $request, int $id): RedirectResponse
    {
        $this->authorizeManage($request);

        $tahun = $this->tahunAktif($request);

        DB::transaction(function () use ($request, $tahun, $id) {
            $master = DB::table('tb_translok_master')
                ->where('id', $id)
                ->where('tahun', (string) $tahun)
                ->lockForUpdate()
                ->first();

            abort_unless($master, 404);

            $this->pastikanAksesTim($request, (int) $master->tim_id, $tahun);
            $data = $this->validasiMasukan($request, $tahun, $master);

            $alokasiStats = DB::table('tb_translok_alokasi')
                ->where('translok_master_id', $master->id)
                ->selectRaw("
                    COUNT(*) as total_alokasi,
                    COALESCE(SUM(CASE WHEN status != 'dibatalkan' THEN volume ELSE 0 END), 0) as jumlah_dialokasikan,
                    SUM(CASE WHEN status IN ('disetujui', 'selesai') THEN 1 ELSE 0 END) as jumlah_disetujui
                ")
                ->first();

            $jumlahDialokasikan = (int) ($alokasiStats->jumlah_dialokasikan ?? 0);

            if ($data['vol_a'] < $jumlahDialokasikan) {
                throw ValidationException::withMessages([
                    'vol_a' => 'Volume tidak boleh lebih kecil dari jumlah volume yang sudah dialokasikan (' . $jumlahDialokasikan . ').',
                ]);
            }

            $timBerubah = (int) $master->tim_id !== (int) $data['tim_id'];
            $kegiatanBerubah = (int) ($master->kegiatan_id ?? 0) !== (int) ($data['kegiatan_id'] ?? 0);

            if ((int) ($alokasiStats->total_alokasi ?? 0) > 0 && ($timBerubah || $kegiatanBerubah)) {
                throw ValidationException::withMessages([
                    'kegiatan_id' => 'Tim dan kegiatan tidak dapat diubah karena master translok sudah memiliki alokasi.',
                ]);
            }

            $rateBerubah = number_format((float) $master->rate, 2, '.', '') !== number_format((float) $data['rate'], 2, '.', '');
            $satuanBerubah = $master->satuan !== $data['satuan'];

            if ($rateBerubah || $satuanBerubah) {
                $memilikiRealisasi = (int) ($alokasiStats->jumlah_disetujui ?? 0) > 0
                    || DB::table('tb_translok_detail as d')
                        ->join('tb_translok_alokasi as a', 'a.id', '=', 'd.translok_alokasi_id')
                        ->where('a.translok_master_id', $master->id)
                        ->where('d.status', 'realisasi')
                        ->exists();

                if ($memilikiRealisasi) {
                    throw ValidationException::withMessages([
                        'rate' => 'Rate dan satuan tidak dapat diubah setelah terdapat persetujuan atau realisasi.',
                    ]);
                }
            }

            DB::table('tb_translok_master')
                ->where('id', $master->id)
                ->where('tahun', (string) $tahun)
                ->update([
                    'tim_id' => $data['tim_id'],
                    'kegiatan_id' => $data['kegiatan_id'],
                    'uraian' => $data['uraian'],
                    'vol_a' => $data['vol_a'],
                    'satuan' => $data['satuan'],
                    'rate' => $data['rate'],
                    'status' => $data['status'],
                    'updated_at' => now(),
                ]);
        }, 3);

        return back()->with('success', 'Master translok berhasil diperbarui.');
    }

    public function destroy(Request $request, int $id): RedirectResponse
    {
        $this->authorizeManage($request);

        $tahun = $this->tahunAktif($request);

        try {
            DB::transaction(function () use ($request, $tahun, $id) {
                $master = DB::table('tb_translok_master')
                    ->where('id', $id)
                    ->where('tahun', (string) $tahun)
                    ->lockForUpdate()
                    ->first();

                abort_unless($master, 404);

                $this->pastikanAksesTim($request, (int) $master->tim_id, $tahun);

                if (DB::table('tb_translok_alokasi')->where('translok_master_id', $master->id)->exists()) {
                    throw ValidationException::withMessages([
                        'translok' => 'Master translok tidak dapat dihapus karena sudah digunakan dalam alokasi.',
                    ]);
                }

                DB::table('tb_translok_master')
                    ->where('id', $master->id)
                    ->delete();
            }, 3);
        } catch (QueryException $exception) {
            if (in_array((string) $exception->getCode(), ['23000', '23503'], true)) {
                return back()->withErrors([
                    'translok' => 'Master translok tidak dapat dihapus karena masih memiliki relasi data.',
                ]);
            }

            throw $exception;
        }

        return back()->with('success', 'Master translok berhasil dihapus.');
    }

    public function downloadTemplate(): StreamedResponse
    {
        $headers = [
            'Content-Type' => 'text/csv; charset=UTF-8',
            'Content-Disposition' => 'attachment; filename="template_master_translok.csv"',
        ];

        $callback = function () {
            $file = fopen('php://output', 'w');
            fprintf($file, chr(0xEF) . chr(0xBB) . chr(0xBF));
            fputcsv($file, ['tim_kerja', 'uraian', 'vol_awal', 'satuan', 'rate', 'status'], ';');
            fputcsv($file, ['Tim Statistik Sosial', 'Perjalanan dinas pengawasan lapangan survei', '20', 'O-K', '150000', 'aktif'], ';');
            fclose($file);
        };

        return response()->stream($callback, 200, $headers);
    }

    public function importExcel(Request $request): RedirectResponse
    {
        $this->authorizeManage($request);

        $request->validate([
            'file' => ['required', 'file', 'mimes:csv,txt,xlsx,xls', 'max:5120'],
        ]);

        $tahun = $this->tahunAktif($request);
        $pengguna = $request->user();
        $rows = $this->parseSpreadsheetFile($request->file('file'));

        if (count($rows) < 2) {
            return back()->withErrors(['file' => 'File kosong atau tidak memiliki baris data.']);
        }

        $header = array_map(fn ($h) => mb_strtolower(trim((string) $h)), $rows[0]);
        $timList = DB::table('tb_tim')
            ->where('tahun', (string) $tahun)
            ->where('status', 'aktif')
            ->get();

        $namaKunci = 'simantu_translok_master_' . $tahun;
        $kunci = DB::selectOne('SELECT GET_LOCK(?, 10) AS berhasil', [$namaKunci]);

        if ((int) ($kunci->berhasil ?? 0) !== 1) {
            return back()->withErrors(['file' => 'Proses kode translok sedang sibuk. Silakan coba beberapa detik lagi.']);
        }

        $inserted = 0;

        try {
            DB::transaction(function () use ($rows, $header, $tahun, $timList, $pengguna, &$inserted) {
                $maksimal = (int) DB::table('tb_translok_master')
                    ->where('tahun', (string) $tahun)
                    ->whereRaw("kd_translok REGEXP '^[0-9]+$'")
                    ->selectRaw('MAX(CAST(kd_translok AS UNSIGNED)) AS maksimal')
                    ->value('maksimal');

                foreach (array_slice($rows, 1) as $row) {
                    if (empty(array_filter($row))) {
                        continue;
                    }

                    $item = array_combine($header, array_pad($row, count($header), null));
                    $timKey = mb_strtolower(trim((string) ($item['tim_kerja'] ?? '')));
                    $uraian = trim((string) ($item['uraian'] ?? ''));

                    if ($timKey === '' || $uraian === '') {
                        continue;
                    }

                    $tim = $timList->first(fn ($t) => mb_strtolower(trim($t->nama_tim)) === $timKey)
                        ?? $timList->first(fn ($t) => str_contains(mb_strtolower(trim($t->nama_tim)), $timKey));

                    if (! $tim) {
                        continue;
                    }

                    if ($pengguna->role === 'ketua_tim' && (int) $tim->ketua_id !== (int) $pengguna->id) {
                        continue;
                    }

                    $maksimal++;
                    $kodeBaru = str_pad((string) $maksimal, 3, '0', STR_PAD_LEFT);
                    $statusRaw = mb_strtolower(trim((string) ($item['status'] ?? 'aktif')));
                    $status = in_array($statusRaw, ['draft', 'aktif', 'ditutup'], true) ? $statusRaw : 'aktif';

                    DB::table('tb_translok_master')->insert([
                        'tahun' => (string) $tahun,
                        'tim_id' => $tim->id,
                        'kegiatan_id' => null,
                        'kd_translok' => $kodeBaru,
                        'uraian' => $uraian,
                        'vol_a' => max(1, (int) preg_replace('/\D/', '', (string) ($item['vol_awal'] ?? 1))),
                        'satuan' => trim((string) ($item['satuan'] ?? 'O-K')) ?: 'O-K',
                        'rate' => (float) preg_replace('/[^\d.]/', '', (string) ($item['rate'] ?? 0)),
                        'status' => $status,
                        'created_by' => $pengguna->id,
                        'created_at' => now(),
                        'updated_at' => now(),
                    ]);

                    $inserted++;
                }
            }, 3);
        } finally {
            DB::selectOne('SELECT RELEASE_LOCK(?) AS dilepas', [$namaKunci]);
        }

        return back()->with('success', "Berhasil mengimpor {$inserted} data Master Translok.");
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

    private function tahunAktif(Request $request): int
    {
        $tahun = (int) $request->session()->get('tahun_aktif', 0);

        abort_unless(
            $tahun >= 2020 && $tahun <= now('Asia/Jakarta')->year + 1,
            403,
            'Tahun anggaran tidak valid. Silakan login kembali.'
        );

        return $tahun;
    }

    private function bolehMengelola(Request $request): bool
    {
        return $request->user()->status === 'aktif'
            && in_array($request->user()->role, ['super_admin', 'operator', 'ketua_tim'], true);
    }

    private function authorizeManage(Request $request): void
    {
        abort_unless($this->bolehMengelola($request), 403);
    }

    private function batasiTim($query, Request $request, string $kolomTim): void
    {
        $pengguna = $request->user();
        $tahun = $this->tahunAktif($request);

        if (in_array($pengguna->role, ['super_admin', 'pimpinan', 'operator'], true)) {
            return;
        }

        if ($pengguna->role === 'ketua_tim') {
            $query->whereIn(
                $kolomTim,
                DB::table('tb_tim')
                    ->where('tahun', (string) $tahun)
                    ->where('ketua_id', $pengguna->id)
                    ->select('id')
            );
            return;
        }

        if ($pengguna->role === 'pegawai') {
            $query->whereIn(
                $kolomTim,
                DB::table('tb_anggota_tim as a')
                    ->join('tb_tim as t', 't.id', '=', 'a.tim_id')
                    ->where('t.tahun', (string) $tahun)
                    ->where('a.pegawai_id', $pengguna->id)
                    ->select('a.tim_id')
            );
            return;
        }

        $query->whereRaw('1 = 0');
    }

    private function pastikanAksesTim(Request $request, int $timId, int $tahun): void
    {
        $tim = DB::table('tb_tim')
            ->where('id', $timId)
            ->where('tahun', (string) $tahun)
            ->first();

        if (! $tim) {
            throw ValidationException::withMessages([
                'tim_id' => 'Tim tidak tersedia pada tahun anggaran aktif.',
            ]);
        }

        if ($request->user()->role === 'ketua_tim') {
            abort_unless(
                (int) $tim->ketua_id === (int) $request->user()->id,
                403,
                'Anda tidak memiliki akses pada tim ini.'
            );
        }
    }

    private function validasiMasukan(Request $request, int $tahun, ?object $master = null): array
    {
        $input = $request->all();

        if (! isset($input['vol_a']) || $input['vol_a'] === '') {
            $input['vol_a'] = $input['vol_awal'] ?? null;
        }

        $data = Validator::make($input, [
            'tim_id' => ['nullable', 'integer', Rule::exists('tb_tim', 'id')],
            'kegiatan_id' => ['nullable', 'integer', Rule::exists('tb_kegiatan_translok', 'id')],
            'uraian' => ['nullable', 'string'],
            'vol_a' => ['required', 'integer', 'min:1', 'max:4294967295'],
            'satuan' => ['required', 'string', 'max:30'],
            'rate' => ['required', 'numeric', 'min:0', 'max:9999999999999.99', 'decimal:0,2'],
            'status' => ['sometimes', Rule::in(['draft', 'aktif', 'ditutup'])],
        ])->validate();

        $kegiatanId = array_key_exists('kegiatan_id', $input)
            ? ($data['kegiatan_id'] ?? null)
            : ($master->kegiatan_id ?? null);

        $timId = array_key_exists('tim_id', $input)
            ? ($data['tim_id'] ?? null)
            : ($master->tim_id ?? null);

        $kegiatan = null;

        if ($kegiatanId !== null) {
            $kegiatan = DB::table('tb_kegiatan_translok')
                ->where('id', $kegiatanId)
                ->where('tahun', (string) $tahun)
                ->where('is_active', true)
                ->first();

            if (! $kegiatan) {
                throw ValidationException::withMessages([
                    'kegiatan_id' => 'Kegiatan tidak tersedia pada tahun anggaran aktif.',
                ]);
            }

            if ($timId !== null && (int) $timId !== (int) $kegiatan->tim_id) {
                throw ValidationException::withMessages([
                    'tim_id' => 'Tim yang dipilih tidak sesuai dengan kegiatan.',
                ]);
            }

            $timId = $kegiatan->tim_id;
        }

        if ($timId === null) {
            throw ValidationException::withMessages([
                'tim_id' => 'Tim atau kegiatan wajib dipilih.',
            ]);
        }

        $tim = DB::table('tb_tim')
            ->where('id', $timId)
            ->where('tahun', (string) $tahun)
            ->where('status', 'aktif')
            ->first();

        if (! $tim) {
            throw ValidationException::withMessages([
                'tim_id' => 'Tim tidak tersedia atau tidak aktif.',
            ]);
        }

        $this->pastikanAksesTim($request, (int) $timId, $tahun);

        $uraian = trim((string) ($data['uraian'] ?? ''));

        if ($uraian === '' && $master !== null) {
            $uraian = trim((string) $master->uraian);
        }

        if ($uraian === '' && $kegiatan !== null) {
            $uraian = trim((string) $kegiatan->ur_giat);
        }

        if ($uraian === '') {
            throw ValidationException::withMessages([
                'uraian' => 'Uraian translok wajib diisi.',
            ]);
        }

        if ((float) $data['vol_a'] * (float) $data['rate'] >= 10000000000000000) {
            throw ValidationException::withMessages([
                'rate' => 'Pagu anggaran melebihi batas penyimpanan.',
            ]);
        }

        return [
            'tim_id' => (int) $timId,
            'kegiatan_id' => $kegiatanId === null ? null : (int) $kegiatanId,
            'uraian' => $uraian,
            'vol_a' => (int) $data['vol_a'],
            'satuan' => $data['satuan'],
            'rate' => $data['rate'],
            'status' => $data['status'] ?? ($master->status ?? 'aktif'),
        ];
    }
}

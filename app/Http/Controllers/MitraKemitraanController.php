<?php

namespace App\Http\Controllers;

use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

class MitraKemitraanController extends Controller
{
    private const GLOBAL_ROLES = ['super_admin', 'admin', 'pimpinan', 'kepala_bps', 'operator'];

    private function resolveTahun(Request $request): string
    {
        return (string) ($request->input('tahun')
            ?? session('tahun_aktif')
            ?? session('tahun_anggaran')
            ?? now()->format('Y'));
    }

    private function getBatasSbm(string $tahun): float
    {
        if (Schema::hasTable('master_tahun') && Schema::hasColumn('master_tahun', 'batas_sbm')) {
            $val = DB::table('master_tahun')->where('tahun', $tahun)->value('batas_sbm');
            if ($val !== null && (float) $val > 0) {
                return (float) $val;
            }
        }
        return 3300000.0;
    }

    private function mitraTable(): ?string
    {
        foreach (['tb_mitra', 'mitra', 'mitras'] as $table) {
            if (Schema::hasTable($table)) {
                return $table;
            }
        }
        return null;
    }

    private function isJmlHrGenerated(): bool
    {
        $col = collect(DB::select("SHOW COLUMNS FROM tb_kegiatan_petugas WHERE Field = 'jml_hr'"))->first();
        return str_contains(strtoupper((string) ($col->Extra ?? '')), 'GENERATED');
    }

    private function allowedTimIds(object $user, string $tahun): array
    {
        if (in_array($user->role, self::GLOBAL_ROLES, true)) {
            return DB::table('tb_tim')->where('tahun', $tahun)->pluck('id')->map(fn ($id) => (int) $id)->all();
        }

        $ketuaTimIds = DB::table('tb_tim')
            ->where('tahun', $tahun)
            ->where('ketua_id', $user->id)
            ->pluck('id')
            ->all();

        $anggotaTimIds = [];
        $tabelAnggota = Schema::hasTable('tb_anggota_tim') ? 'tb_anggota_tim' : (Schema::hasTable('tb_tim_anggota') ? 'tb_tim_anggota' : null);
        if ($tabelAnggota) {
            $kolomUser = Schema::hasColumn($tabelAnggota, 'pegawai_id') ? 'pegawai_id' : 'user_id';
            $anggotaTimIds = DB::table($tabelAnggota . ' as ta')
                ->join('tb_tim as t', 't.id', '=', 'ta.tim_id')
                ->where('t.tahun', $tahun)
                ->where("ta.{$kolomUser}", $user->id)
                ->pluck('t.id')
                ->all();
        }

        return array_values(array_unique(array_map('intval', array_merge($ketuaTimIds, $anggotaTimIds))));
    }

    private function canApprovePembayaran(object $user, string $tahun): bool
    {
        if (in_array($user->role, ['super_admin', 'admin', 'operator'], true)) {
            return true;
        }

        return DB::table('tb_tim')
            ->where('tahun', $tahun)
            ->where('ketua_id', $user->id)
            ->where(function ($q) {
                $q->where('nama_tim', 'like', '%administrasi%')
                    ->orWhere('nama_tim', 'like', '%umum%')
                    ->orWhere('nama_tim', 'like', '%tata usaha%');
            })
            ->exists();
    }

    public function index(Request $request): Response
    {
        $user = $request->user();
        $tahun = $this->resolveTahun($request);
        $bulan = (int) ($request->input('bulan') ?: now()->month);
        $timId = $request->filled('tim_id') ? (int) $request->input('tim_id') : null;
        $batasSbm = $this->getBatasSbm($tahun);

        $isGlobal = in_array($user->role, self::GLOBAL_ROLES, true);
        $allowedTimIds = $this->allowedTimIds($user, $tahun);

        if ($timId && !$isGlobal && !in_array($timId, $allowedTimIds, true)) {
            $timId = null;
        }

        $timList = DB::table('tb_tim')
            ->where('tahun', $tahun)
            ->where('status', 'aktif')
            ->when(!$isGlobal, fn ($q) => $q->whereIn('id', $allowedTimIds))
            ->orderBy('id')
            ->get(['id', 'nama_tim']);

        $volColumn = collect(['target_vol', 'target_volume', 'vol', 'volume'])
            ->first(fn ($col) => Schema::hasColumn('tb_kegiatan_translok', $col));

        $kegiatanList = DB::table('tb_kegiatan_translok as k')
            ->where('k.tahun', $tahun)
            ->where('k.is_active', 1)
            ->when(!$isGlobal, fn ($q) => $q->whereIn('k.tim_id', $allowedTimIds))
            ->when($timId, fn ($q) => $q->where('k.tim_id', $timId))
            ->orderBy('k.kd_giat')
            ->get([
                'k.id',
                'k.tim_id',
                'k.kd_tim',
                'k.kd_giat',
                'k.ur_giat',
                'k.satuan',
                'k.hr_satuan',
                $volColumn ? DB::raw("COALESCE(k.{$volColumn}, 0) as target_vol") : DB::raw('0 as target_vol'),
                DB::raw("(SELECT COALESCE(SUM(kp.vol), 0) FROM tb_kegiatan_petugas kp WHERE kp.kegiatan_id = k.id AND kp.tahun = k.tahun AND kp.status != 'dibatalkan') as teralokasi_vol"),
            ]);

        $mitraTable = $this->mitraTable();
        $mitraList = $mitraTable
            ? DB::table($mitraTable)
                ->when(Schema::hasColumn($mitraTable, 'status'), fn ($q) => $q->where('status', 'aktif'))
                ->orderBy('nama')
                ->get()
            : collect();

        $pegawaiList = DB::table('users')
            ->whereNotIn('role', ['mitra'])
            ->where('status', 'aktif')
            ->orderBy('name')
            ->get(['id', 'name', 'nip', 'username']);

        $query = DB::table('tb_kegiatan_petugas as kp')
            ->join('tb_kegiatan_translok as k', 'k.id', '=', 'kp.kegiatan_id')
            ->leftJoin('tb_tim as t', 't.id', '=', 'k.tim_id')
            ->leftJoin('users as u', 'u.id', '=', 'kp.user_id')
            ->where('kp.tahun', $tahun)
            ->where('kp.bulan', $bulan)
            ->when(!$isGlobal, fn ($q) => $q->whereIn('k.tim_id', $allowedTimIds))
            ->when($timId, fn ($q) => $q->where('k.tim_id', $timId));

        $selects = [
            'kp.id', 'kp.kegiatan_id', 'kp.user_id', 'kp.mitra_id', 'kp.tahun', 'kp.bulan',
            'kp.sebagai', 'kp.satuan', 'kp.hr_satuan', 'kp.vol', 'kp.jml_hr',
            'kp.no_spt', 'kp.tgl_spt', 'kp.no_bast', 'kp.tgl_bast', 'kp.status',
            'k.tim_id', 'k.kd_tim', 'k.kd_giat', 'k.ur_giat', 't.nama_tim',
            'u.name as nama_user', 'u.nip as nip_user',
        ];

        if ($mitraTable) {
            $query->leftJoin("{$mitraTable} as m", 'm.id', '=', 'kp.mitra_id');
            $selects[] = 'm.nama as nama_mitra';
            $selects[] = Schema::hasColumn($mitraTable, 'id_sobat') ? 'm.id_sobat' : DB::raw('NULL as id_sobat');
            $selects[] = Schema::hasColumn($mitraTable, 'kecamatan') ? 'm.kecamatan as asal_kecamatan' : DB::raw('NULL as asal_kecamatan');
        } else {
            $selects[] = DB::raw('NULL as nama_mitra, NULL as id_sobat, NULL as asal_kecamatan');
        }

        $items = $query->orderByDesc('kp.id')->get($selects)->map(function ($row) {
            $isMitra = !empty($row->mitra_id);
            $row->tipe_petugas = $isMitra ? 'mitra' : 'organik';
            $row->nama_petugas = $isMitra ? ($row->nama_mitra ?? '-') : ($row->nama_user ?? '-');
            $row->kode_identitas = $isMitra ? ($row->id_sobat ?? '-') : ($row->nip_user ?? '-');
            return $row;
        });

        return Inertia::render('Mitra/InputKemitraan', [
            'filters' => ['tahun' => $tahun, 'bulan' => $bulan, 'tim_id' => $timId],
            'batasSbm' => $batasSbm,
            'timList' => $timList,
            'kegiatanList' => $kegiatanList,
            'mitraList' => $mitraList,
            'pegawaiList' => $pegawaiList,
            'items' => $items,
            'ppkDefault' => [
                'nm_ppk' => config('app.nm_ppk', ''),
                'nip_ppk' => config('app.nip_ppk', ''),
            ],
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $user = $request->user();
        $validated = $request->validate([
            'tahun' => ['required', 'string', 'size:4'],
            'bulan' => ['required', 'integer', 'min:1', 'max:12'],
            'kegiatan_id' => ['required', 'integer', 'exists:tb_kegiatan_translok,id'],
            'tipe_petugas' => ['required', 'in:mitra,organik'],
            'mitra_id' => ['nullable', 'required_if:tipe_petugas,mitra', 'integer'],
            'user_id' => ['nullable', 'required_if:tipe_petugas,organik', 'integer', 'exists:users,id'],
            'sebagai' => ['nullable', 'string', 'max:100'],
            'satuan' => ['required', 'string', 'max:50'],
            'hr_satuan' => ['required', 'numeric', 'min:0'],
            'vol' => ['required', 'numeric', 'min:1'],
        ]);

        $kegiatan = DB::table('tb_kegiatan_translok')->where('id', $validated['kegiatan_id'])->first();
        abort_if(!$kegiatan, 404);

        if (!in_array($user->role, self::GLOBAL_ROLES, true)) {
            $allowed = $this->allowedTimIds($user, $validated['tahun']);
            abort_unless(in_array((int) $kegiatan->tim_id, $allowed, true), 403, 'Anda tidak memiliki akses pada tim kegiatan ini.');
        }

        $batasSbm = $this->getBatasSbm($validated['tahun']);
        $jmlHr = (float) $validated['hr_satuan'] * (float) $validated['vol'];
        $isMitra = $validated['tipe_petugas'] === 'mitra';
        $generated = $this->isJmlHrGenerated();

        DB::transaction(function () use ($validated, $jmlHr, $isMitra, $generated, $batasSbm, $request) {
            if ($isMitra) {
                $mitraTable = $this->mitraTable();
                if ($mitraTable && Schema::hasColumn($mitraTable, 'status')) {
                    $isAktif = DB::table($mitraTable)->where('id', $validated['mitra_id'])->where('status', 'aktif')->exists();
                    if (!$isAktif) {
                        throw ValidationException::withMessages(['mitra_id' => 'Mitra berstatus nonaktif tidak dapat ditugaskan.']);
                    }
                }

                $totalSbm = (float) DB::table('tb_kegiatan_petugas')
                    ->where('tahun', $validated['tahun'])
                    ->where('bulan', $validated['bulan'])
                    ->where('mitra_id', $validated['mitra_id'])
                    ->where('status', '!=', 'dibatalkan')
                    ->sum('jml_hr');

                if (($totalSbm + $jmlHr) > $batasSbm) {
                    throw ValidationException::withMessages([
                        'vol' => 'Total honor mitra bulan ini melebihi batas SBM (Rp ' . number_format($batasSbm, 0, ',', '.') . '). Sisa kuota: Rp ' . number_format(max(0, $batasSbm - $totalSbm), 0, ',', '.'),
                    ]);
                }
            }

            $exists = DB::table('tb_kegiatan_petugas')
                ->where('tahun', $validated['tahun'])
                ->where('bulan', $validated['bulan'])
                ->where('kegiatan_id', $validated['kegiatan_id'])
                ->where('status', '!=', 'dibatalkan')
                ->when($isMitra, fn ($q) => $q->where('mitra_id', $validated['mitra_id']))
                ->when(!$isMitra, fn ($q) => $q->where('user_id', $validated['user_id']))
                ->exists();

            if ($exists) {
                throw ValidationException::withMessages([
                    $isMitra ? 'mitra_id' : 'user_id' => 'Petugas sudah terdaftar pada kegiatan ini di bulan yang sama.',
                ]);
            }

            $payload = [
                'kegiatan_id' => $validated['kegiatan_id'],
                'mitra_id' => $isMitra ? $validated['mitra_id'] : null,
                'user_id' => !$isMitra ? $validated['user_id'] : null,
                'tahun' => $validated['tahun'],
                'bulan' => $validated['bulan'],
                'sebagai' => $validated['sebagai'] ?: 'Petugas Pendataan',
                'satuan' => $validated['satuan'],
                'hr_satuan' => $validated['hr_satuan'],
                'vol' => $validated['vol'],
                'status' => 'aktif',
                'created_by' => $request->user()?->id,
                'created_at' => now(),
                'updated_at' => now(),
            ];

            if (!$generated) {
                $payload['jml_hr'] = $jmlHr;
            }

            DB::table('tb_kegiatan_petugas')->insert($payload);
        }, 3);

        return back()->with('success', 'Data kemitraan berhasil ditambahkan.');
    }

    public function update(Request $request, int $id): RedirectResponse
    {
        $user = $request->user();
        $row = DB::table('tb_kegiatan_petugas as kp')
            ->join('tb_kegiatan_translok as k', 'k.id', '=', 'kp.kegiatan_id')
            ->where('kp.id', $id)
            ->first(['kp.*', 'k.tim_id']);

        abort_if(!$row, 404);

        $isAdminOrOp = in_array($user->role, ['super_admin', 'admin', 'operator'], true);
        if (!in_array($user->role, self::GLOBAL_ROLES, true)) {
            $allowed = $this->allowedTimIds($user, (string) $row->tahun);
            abort_unless(in_array((int) $row->tim_id, $allowed, true), 403);
        }

        if (!empty($row->no_bast) && !$isAdminOrOp) {
            throw ValidationException::withMessages([
                'vol' => 'Data terkunci karena BAST sudah diterbitkan (' . $row->no_bast . '). Buka kunci BAST terlebih dahulu untuk merevisi.',
            ]);
        }

        $validated = $request->validate([
            'sebagai' => ['nullable', 'string', 'max:100'],
            'satuan' => ['required', 'string', 'max:50'],
            'hr_satuan' => ['required', 'numeric', 'min:0'],
            'vol' => ['required', 'numeric', 'min:1'],
        ]);

        $batasSbm = $this->getBatasSbm((string) $row->tahun);
        $jmlHr = (float) $validated['hr_satuan'] * (float) $validated['vol'];
        $generated = $this->isJmlHrGenerated();

        DB::transaction(function () use ($row, $validated, $jmlHr, $generated, $batasSbm) {
            if (!empty($row->mitra_id)) {
                $totalSbmLain = (float) DB::table('tb_kegiatan_petugas')
                    ->where('tahun', $row->tahun)
                    ->where('bulan', $row->bulan)
                    ->where('mitra_id', $row->mitra_id)
                    ->where('id', '!=', $row->id)
                    ->where('status', '!=', 'dibatalkan')
                    ->sum('jml_hr');

                if (($totalSbmLain + $jmlHr) > $batasSbm) {
                    throw ValidationException::withMessages([
                        'vol' => 'Total honor mitra bulan ini melebihi batas SBM (Rp ' . number_format($batasSbm, 0, ',', '.') . ').',
                    ]);
                }
            }

            $payload = [
                'sebagai' => $validated['sebagai'] ?: $row->sebagai,
                'satuan' => $validated['satuan'],
                'hr_satuan' => $validated['hr_satuan'],
                'vol' => $validated['vol'],
                'updated_at' => now(),
            ];

            if (!$generated) {
                $payload['jml_hr'] = $jmlHr;
            }

            DB::table('tb_kegiatan_petugas')->where('id', $row->id)->update($payload);
        }, 3);

        return back()->with('success', 'Data kemitraan berhasil diperbarui.');
    }

    public function unlockBast(Request $request, int $id): RedirectResponse
    {
        $user = $request->user();
        $row = DB::table('tb_kegiatan_petugas as kp')
            ->join('tb_kegiatan_translok as k', 'k.id', '=', 'kp.kegiatan_id')
            ->where('kp.id', $id)
            ->first(['kp.*', 'k.tim_id']);

        abort_if(!$row, 404);

        if (!in_array($user->role, self::GLOBAL_ROLES, true)) {
            $allowed = $this->allowedTimIds($user, (string) $row->tahun);
            abort_unless(in_array((int) $row->tim_id, $allowed, true), 403);
        }

        abort_if($row->status === 'dibayar', 422, 'Data yang sudah berstatus dibayar tidak dapat dibuka kuncinya.');

        $update = [
            'no_bast' => null,
            'tgl_bast' => null,
            'updated_at' => now(),
        ];

        if (Schema::hasColumn('tb_kegiatan_petugas', 'nomor_bast')) {
            $update['nomor_bast'] = null;
        }
        if (Schema::hasColumn('tb_kegiatan_petugas', 'tanggal_bast')) {
            $update['tanggal_bast'] = null;
        }

        DB::table('tb_kegiatan_petugas')->where('id', $id)->update($update);

        return back()->with('success', 'Kunci BAST berhasil dibuka. Data penugasan dapat direvisi kembali.');
    }

    public function tandaiDibayar(Request $request): RedirectResponse
    {
        $user = $request->user();
        $tahun = $this->resolveTahun($request);
        abort_unless($this->canApprovePembayaran($user, $tahun), 403, 'Hanya Operator atau Tim Administrasi yang berhak menandai pembayaran.');

        $data = $request->validate([
            'ids' => ['required', 'array', 'min:1'],
            'ids.*' => ['integer'],
            'status' => ['required', 'in:dibayar,aktif'],
        ]);

        DB::table('tb_kegiatan_petugas')
            ->whereIn('id', $data['ids'])
            ->update([
                'status' => $data['status'],
                'updated_at' => now(),
            ]);

        return back()->with('success', 'Status pembayaran honor berhasil diperbarui.');
    }

    public function destroy(Request $request, int $id): RedirectResponse
    {
        $user = $request->user();
        $row = DB::table('tb_kegiatan_petugas as kp')
            ->join('tb_kegiatan_translok as k', 'k.id', '=', 'kp.kegiatan_id')
            ->where('kp.id', $id)
            ->first(['kp.*', 'k.tim_id']);

        abort_if(!$row, 404);

        $isAdminOrOp = in_array($user->role, ['super_admin', 'admin', 'operator'], true);
        if (!in_array($user->role, self::GLOBAL_ROLES, true)) {
            $allowed = $this->allowedTimIds($user, (string) $row->tahun);
            abort_unless(in_array((int) $row->tim_id, $allowed, true), 403);
        }

        if ((!empty($row->no_bast) || $row->status === 'dibayar') && !$isAdminOrOp) {
            return back()->with('error', 'Penugasan yang sudah terbit BAST atau dibayar tidak dapat dihapus sebelum dibuka kuncinya.');
        }

        DB::table('tb_kegiatan_petugas')->where('id', $id)->delete();

        return back()->with('success', 'Data kemitraan berhasil dihapus.');
    }

    public function copy(Request $request): RedirectResponse
    {
        $user = $request->user();
        $validated = $request->validate([
            'tahun' => ['required', 'string', 'size:4'],
            'dari_bulan' => ['required', 'integer', 'min:1', 'max:12'],
            'ke_bulan' => ['required', 'integer', 'min:1', 'max:12', 'different:dari_bulan'],
            'tim_id' => ['required', 'integer', 'exists:tb_tim,id'],
            'kegiatan_id' => ['nullable', 'integer', 'exists:tb_kegiatan_translok,id'],
        ]);

        if (!in_array($user->role, self::GLOBAL_ROLES, true)) {
            $allowed = $this->allowedTimIds($user, $validated['tahun']);
            abort_unless(in_array((int) $validated['tim_id'], $allowed, true), 403);
        }

        $copied = 0;
        $generated = $this->isJmlHrGenerated();
        $batasSbm = $this->getBatasSbm($validated['tahun']);
        $mitraTable = $this->mitraTable();
        $mitraAktifIds = ($mitraTable && Schema::hasColumn($mitraTable, 'status'))
            ? DB::table($mitraTable)->where('status', 'aktif')->pluck('id')->map(fn ($id) => (int) $id)->all()
            : null;

        DB::transaction(function () use ($validated, $request, &$copied, $generated, $batasSbm, $mitraAktifIds) {
            $sumber = DB::table('tb_kegiatan_petugas as kp')
                ->join('tb_kegiatan_translok as k', 'k.id', '=', 'kp.kegiatan_id')
                ->where('kp.tahun', $validated['tahun'])
                ->where('kp.bulan', $validated['dari_bulan'])
                ->where('k.tim_id', $validated['tim_id'])
                ->where('kp.status', '!=', 'dibatalkan')
                ->when($validated['kegiatan_id'] ?? null, fn ($q, $kegId) => $q->where('kp.kegiatan_id', $kegId))
                ->get(['kp.*']);

            if ($sumber->isEmpty()) {
                throw ValidationException::withMessages([
                    'dari_bulan' => 'Tidak ada data petugas pada bulan sumber yang dipilih.',
                ]);
            }

            $existing = DB::table('tb_kegiatan_petugas')
                ->where('tahun', $validated['tahun'])
                ->where('bulan', $validated['ke_bulan'])
                ->where('status', '!=', 'dibatalkan')
                ->get(['kegiatan_id', 'mitra_id', 'user_id', 'jml_hr']);

            $sudahAdaKey = [];
            $sbmPerMitra = [];

            foreach ($existing as $ex) {
                if ($ex->mitra_id) {
                    $sudahAdaKey["{$ex->kegiatan_id}:m:{$ex->mitra_id}"] = true;
                    $sbmPerMitra[$ex->mitra_id] = ($sbmPerMitra[$ex->mitra_id] ?? 0.0) + (float) $ex->jml_hr;
                } elseif ($ex->user_id) {
                    $sudahAdaKey["{$ex->kegiatan_id}:u:{$ex->user_id}"] = true;
                }
            }

            $now = now();
            $createdBy = $request->user()?->id;
            $batchInsert = [];

            foreach ($sumber as $item) {
                $key = $item->mitra_id
                    ? "{$item->kegiatan_id}:m:{$item->mitra_id}"
                    : "{$item->kegiatan_id}:u:{$item->user_id}";

                if (isset($sudahAdaKey[$key])) {
                    continue;
                }

                $nilaiHonor = (float) ($item->jml_hr ?? ($item->hr_satuan * $item->vol));

                if ($item->mitra_id) {
                    if ($mitraAktifIds !== null && !in_array((int) $item->mitra_id, $mitraAktifIds, true)) {
                        continue;
                    }
                    $akumulasi = ($sbmPerMitra[$item->mitra_id] ?? 0.0) + $nilaiHonor;
                    if ($akumulasi > $batasSbm) {
                        continue;
                    }
                    $sbmPerMitra[$item->mitra_id] = $akumulasi;
                }

                $sudahAdaKey[$key] = true;
                $rowInsert = [
                    'kegiatan_id' => $item->kegiatan_id,
                    'user_id' => $item->user_id,
                    'mitra_id' => $item->mitra_id,
                    'pengawas_user_id' => $item->pengawas_user_id,
                    'tahun' => $validated['tahun'],
                    'bulan' => $validated['ke_bulan'],
                    'sebagai' => $item->sebagai,
                    'satuan' => $item->satuan,
                    'hr_satuan' => $item->hr_satuan,
                    'vol' => $item->vol,
                    'status' => 'aktif',
                    'created_by' => $createdBy,
                    'created_at' => $now,
                    'updated_at' => $now,
                ];

                if (!$generated) {
                    $rowInsert['jml_hr'] = $nilaiHonor;
                }

                $batchInsert[] = $rowInsert;
            }

            if (!empty($batchInsert)) {
                DB::table('tb_kegiatan_petugas')->insert($batchInsert);
                $copied = count($batchInsert);
            }
        }, 3);

        return back()->with('success', "Berhasil menyalin {$copied} data petugas ke bulan tujuan.");
    }

    public function rekapMitra(Request $request): Response
    {
        $user = $request->user();
        $tahun = $this->resolveTahun($request);
        $bulan = (int) ($request->input('bulan') ?: now()->month);
        $mitraTable = $this->mitraTable();
        $batasSbm = $this->getBatasSbm($tahun);

        $rekap = $mitraTable
            ? DB::table('tb_kegiatan_petugas as kp')
                ->join("{$mitraTable} as m", 'm.id', '=', 'kp.mitra_id')
                ->join('tb_kegiatan_translok as k', 'k.id', '=', 'kp.kegiatan_id')
                ->where('kp.tahun', $tahun)
                ->where('kp.bulan', $bulan)
                ->where('kp.status', '!=', 'dibatalkan')
                ->whereNotNull('kp.mitra_id')
                ->groupBy('m.id', 'm.nama')
                ->select([
                    'm.id as mitra_id',
                    'm.nama',
                    Schema::hasColumn($mitraTable, 'id_sobat') ? DB::raw('MAX(m.id_sobat) as id_sobat') : DB::raw('NULL as id_sobat'),
                    Schema::hasColumn($mitraTable, 'kecamatan') ? DB::raw('MAX(m.kecamatan) as asal_kecamatan') : DB::raw('NULL as asal_kecamatan'),
                    DB::raw('COUNT(kp.id) as jml_kegiatan'),
                    DB::raw('SUM(kp.jml_hr) as total_honor'),
                ])
                ->orderByDesc('total_honor')
                ->orderBy('m.nama')
                ->get()
            : collect();

        return Inertia::render('Mitra/RekapMitra', [
            'filters' => ['tahun' => $tahun, 'bulan' => $bulan],
            'batasSbm' => $batasSbm,
            'canApprovePembayaran' => $this->canApprovePembayaran($user, $tahun),
            'rekap' => $rekap,
        ]);
    }

    public function rekapKegiatan(Request $request): Response
    {
        $tahun = $this->resolveTahun($request);
        $bulan = (int) ($request->input('bulan') ?: now()->month);

        $rekap = DB::table('tb_kegiatan_petugas as kp')
            ->join('tb_kegiatan_translok as k', 'k.id', '=', 'kp.kegiatan_id')
            ->leftJoin('tb_tim as t', 't.id', '=', 'k.tim_id')
            ->where('kp.tahun', $tahun)
            ->where('kp.bulan', $bulan)
            ->where('kp.status', '!=', 'dibatalkan')
            ->groupBy('k.id', 'k.kd_giat', 'k.ur_giat', 't.nama_tim')
            ->select([
                'k.id as kegiatan_id',
                'k.kd_giat',
                'k.ur_giat',
                't.nama_tim',
                DB::raw('COUNT(kp.id) as jml_petugas'),
                DB::raw('SUM(kp.jml_hr) as total_honor'),
            ])
            ->orderByDesc('total_honor')
            ->orderBy('k.kd_giat')
            ->get();

        return Inertia::render('Mitra/RekapKegiatan', [
            'filters' => ['tahun' => $tahun, 'bulan' => $bulan],
            'rekap' => $rekap,
        ]);
    }
}

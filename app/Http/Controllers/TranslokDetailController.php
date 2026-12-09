<?php

namespace App\Http\Controllers;

use Carbon\Carbon;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

class TranslokDetailController extends Controller
{
    public function index(Request $request): Response
    {
        $this->otorisasiLihat($request);

        $tahun = $this->tahunAktif($request);
        $bulan = (int) $request->input('bulan', now('Asia/Jakarta')->month);

        abort_unless($bulan >= 1 && $bulan <= 12, 422);

        [$awalBulan, $akhirBulan] = $this->batasBulan($tahun, $bulan);

        $queryAlokasi = DB::table('tb_translok_alokasi as a')
            ->join('tb_translok_master as m', 'm.id', '=', 'a.translok_master_id')
            ->join('users as p', 'p.id', '=', 'a.pegawai_id')
            ->join('tb_tim as t', 't.id', '=', 'm.tim_id')
            ->where('a.status', '!=', 'dibatalkan')
            ->where('m.tahun', (string) $tahun)
            ->whereBetween('a.tanggal_mulai', [$awalBulan, $akhirBulan])
            ->select([
                'a.id',
                'a.translok_master_id',
                'a.pegawai_id',
                'a.tanggal_mulai',
                'a.tanggal_selesai',
                'a.volume',
                'm.kd_translok',
                'm.uraian',
                'm.tim_id',
                't.nama_tim',
                'p.name as nama_pegawai',
                'p.nip',
            ]);

        if ($request->user()->role === 'pegawai') {
            $queryAlokasi->where('a.pegawai_id', $request->user()->id);
        } else {
            $this->batasiTim($queryAlokasi, $request, 'm.tim_id');
        }

        $alokasi = $queryAlokasi
            ->orderBy('a.tanggal_mulai')
            ->orderBy('p.name')
            ->get();

        $ids = $alokasi->pluck('id')->all();
        $pegawaiIds = $alokasi->pluck('pegawai_id')->unique()->all();

        $details = !empty($ids)
            ? DB::table('tb_translok_detail')
                ->whereIn('translok_alokasi_id', $ids)
                ->where('status', '!=', 'dibatalkan')
                ->orderBy('tanggal')
                ->get(['id', 'translok_alokasi_id', 'tanggal', 'catatan', 'status'])
                ->groupBy('translok_alokasi_id')
            : collect();

        $androidTasksByUser = !empty($pegawaiIds)
            ? DB::table('tb_penugasan as p')
                ->join('tb_kegiatan as k', 'k.id', '=', 'p.kegiatan_id')
                ->whereIn('p.ditugaskan_kepada', $pegawaiIds)
                ->whereNotIn('p.status', ['dibatalkan', 'ditolak'])
                ->whereNotIn('k.status', ['dibatalkan'])
                ->get(['p.ditugaskan_kepada as pegawai_id', 'k.nama_kegiatan', 'k.tanggal_mulai', 'k.tanggal_selesai'])
                ->groupBy('pegawai_id')
            : collect();

        $items = $alokasi->map(function ($item) use ($details, $androidTasksByUser) {
            $rows = $details->get($item->id, collect());
            $androidTask = $androidTasksByUser->get($item->pegawai_id)?->first();

            return [
                'id' => $item->id,
                'pegawai_id' => $item->pegawai_id,
                'nip' => $item->nip,
                'nama' => $item->nama_pegawai,
                'uraian' => $item->uraian ?: 'Translok',
                'kd_translok' => $item->kd_translok,
                'tim' => $item->nama_tim,
                'tanggal_mulai' => $item->tanggal_mulai,
                'tanggal_selesai' => $item->tanggal_selesai,
                'volume' => (int) $item->volume,
                'jumlah_detail' => $rows->count(),
                'has_android_task' => $androidTask !== null,
                'android_task_info' => $androidTask
                    ? "{$androidTask->nama_kegiatan} ({$androidTask->tanggal_mulai} s.d. {$androidTask->tanggal_selesai})"
                    : null,
                'details' => $rows->map(fn ($detail) => [
                    'id' => $detail->id,
                    'tanggal' => $detail->tanggal,
                    'catatan' => $detail->catatan,
                    'status' => $detail->status,
                ])->values(),
            ];
        });

        $tanggalOff = Schema::hasTable('tb_translok_tgl_off')
            ? DB::table('tb_translok_tgl_off')
                ->whereBetween('tanggal', [$awalBulan, $akhirBulan])
                ->get(['tanggal', 'keterangan'])
            : collect();

        $liburNasional = Schema::hasTable('tb_libur_nasional')
            ? DB::table('tb_libur_nasional')
                ->whereBetween('tanggal', [$awalBulan, $akhirBulan])
                ->get(['tanggal', 'keterangan'])
            : collect();

        return Inertia::render('Translok/Detail/Index', [
            'alokasi' => $items,
            'liburNasional' => $liburNasional,
            'tanggalOff' => $tanggalOff,
            'tahun' => $tahun,
            'bulan' => sprintf('%02d', $bulan),
            'canManage' => $this->bolehMengelola($request),
        ]);
    }

    public function availability(Request $request): JsonResponse
    {
        $this->otorisasiLihat($request);

        $data = $request->validate([
            'translok_alokasi_id' => ['required', 'integer'],
        ]);

        $tahun = $this->tahunAktif($request);
        $alokasi = $this->kunciAlokasi($request, $data['translok_alokasi_id'], $tahun, false);

        $androidTask = $this->cekPenugasanAktifAndroid((int) $alokasi->pegawai_id);

        $first = $this->bolehKelolaHistoris($request)
            ? $alokasi->tanggal_mulai
            : max($alokasi->tanggal_mulai, now('Asia/Jakarta')->toDateString());
        $last = $alokasi->tanggal_selesai;
        $dates = [];

        if ($first <= $last) {
            $takenDates = DB::table('tb_translok_detail as d')
                ->join('tb_translok_alokasi as a', 'a.id', '=', 'd.translok_alokasi_id')
                ->where('a.pegawai_id', $alokasi->pegawai_id)
                ->where('a.status', '!=', 'dibatalkan')
                ->where('d.status', '!=', 'dibatalkan')
                ->whereBetween('d.tanggal', [$first, $last])
                ->pluck('d.tanggal')
                ->flip();

            $offDates = Schema::hasTable('tb_translok_tgl_off')
                ? DB::table('tb_translok_tgl_off')
                    ->whereBetween('tanggal', [$first, $last])
                    ->pluck('keterangan', 'tanggal')
                : collect();

            $liburDates = Schema::hasTable('tb_libur_nasional')
                ? DB::table('tb_libur_nasional')
                    ->whereBetween('tanggal', [$first, $last])
                    ->pluck('keterangan', 'tanggal')
                : collect();

            for ($day = Carbon::parse($first); $day->toDateString() <= $last; $day->addDay()) {
                $date = $day->toDateString();

                if ($day->isWeekend()) {
                    continue;
                }

                $isOff = $offDates->has($date);
                $isLibur = $liburDates->has($date);

                $dates[] = [
                    'date' => $date,
                    'taken' => $takenDates->has($date) || ($androidTask !== null),
                    'off' => $isOff,
                    'off_reason' => $isOff ? $offDates->get($date) : null,
                    'libur' => $isLibur,
                    'libur_reason' => $isLibur ? $liburDates->get($date) : null,
                    'android_blocked' => $androidTask !== null,
                    'android_reason' => $androidTask,
                ];
            }
        }

        return response()->json([
            'dates' => $dates,
            'android_blocked' => $androidTask !== null,
            'android_reason' => $androidTask,
            'server_time' => now('Asia/Jakarta')->format('Y-m-d H:i:s'),
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $this->otorisasiKelola($request);

        $data = $request->validate([
            'translok_alokasi_id' => ['required', 'integer'],
            'tanggal' => ['required', 'date_format:Y-m-d'],
            'catatan' => ['nullable', 'string'],
        ]);

        $tahun = $this->tahunAktif($request);

        DB::transaction(function () use ($request, $data, $tahun) {
            $alokasi = $this->kunciAlokasi($request, $data['translok_alokasi_id'], $tahun, true);

            $androidTask = $this->cekPenugasanAktifAndroid((int) $alokasi->pegawai_id);
            if ($androidTask !== null) {
                throw ValidationException::withMessages([
                    'tanggal' => "Pegawai sedang terdaftar pada kegiatan Android \"{$androidTask}\" sehingga tidak diperbolehkan mengajukan perjalanan dinas/translok.",
                ]);
            }

            if ($alokasi->status !== 'draft') {
                throw ValidationException::withMessages([
                    'tanggal' => 'Alokasi ini tidak dapat ditambah detail karena statusnya bukan draft.',
                ]);
            }

            if ($data['tanggal'] < $alokasi->tanggal_mulai || $data['tanggal'] > $alokasi->tanggal_selesai) {
                throw ValidationException::withMessages([
                    'tanggal' => 'Tanggal berada di luar periode alokasi.',
                ]);
            }

            if (Carbon::parse($data['tanggal'])->isWeekend()) {
                throw ValidationException::withMessages([
                    'tanggal' => 'Detail perjalanan tidak dapat dilakukan pada hari libur akhir pekan.',
                ]);
            }

            if (Schema::hasTable('tb_libur_nasional')) {
                $tglLibur = DB::table('tb_libur_nasional')
                    ->where('tanggal', $data['tanggal'])
                    ->value('keterangan');

                if ($tglLibur !== null) {
                    throw ValidationException::withMessages([
                        'tanggal' => "Tanggal ini merupakan Libur Nasional ({$tglLibur}).",
                    ]);
                }
            }

            if (Schema::hasTable('tb_translok_tgl_off')) {
                $tglOff = DB::table('tb_translok_tgl_off')
                    ->where('tanggal', $data['tanggal'])
                    ->value('keterangan');

                if ($tglOff !== null) {
                    throw ValidationException::withMessages([
                        'tanggal' => "Tanggal ini ditetapkan sebagai Tanggal OFF ({$tglOff}).",
                    ]);
                }
            }

            $cekDetail = DB::table('tb_translok_detail as d')
                ->join('tb_translok_alokasi as a', 'a.id', '=', 'd.translok_alokasi_id')
                ->where('d.status', '!=', 'dibatalkan')
                ->where('a.status', '!=', 'dibatalkan')
                ->where(function ($q) use ($alokasi, $data) {
                    $q->where('d.translok_alokasi_id', $alokasi->id)
                        ->orWhere(function ($q2) use ($alokasi, $data) {
                            $q2->where('a.pegawai_id', $alokasi->pegawai_id)
                                ->where('d.tanggal', $data['tanggal']);
                        });
                })
                ->get(['d.translok_alokasi_id', 'd.tanggal']);

            if ($cekDetail->where('translok_alokasi_id', $alokasi->id)->count() >= (int) $alokasi->volume) {
                throw ValidationException::withMessages([
                    'tanggal' => 'Kuota volume alokasi sudah habis.',
                ]);
            }

            if ($cekDetail->where('translok_alokasi_id', $alokasi->id)->where('tanggal', $data['tanggal'])->isNotEmpty()) {
                throw ValidationException::withMessages([
                    'tanggal' => 'Detail perjalanan pada tanggal ini sudah ada.',
                ]);
            }

            if ($cekDetail->where('tanggal', $data['tanggal'])->isNotEmpty()) {
                throw ValidationException::withMessages([
                    'tanggal' => 'Pegawai sudah memiliki detail perjalanan di alokasi lain pada tanggal ini.',
                ]);
            }

            DB::table('tb_translok_detail')->insert([
                'translok_alokasi_id' => $alokasi->id,
                'tanggal' => $data['tanggal'],
                'status' => 'rencana',
                'catatan' => $data['catatan'],
                'created_at' => now(),
                'updated_at' => now(),
            ]);
        }, 3);

        return back()->with('success', 'Detail perjalanan berhasil ditambahkan.');
    }

    public function destroy(Request $request, int $id): RedirectResponse
    {
        $this->otorisasiKelola($request);
        $tahun = $this->tahunAktif($request);

        DB::transaction(function () use ($request, $id, $tahun) {
            $detail = DB::table('tb_translok_detail')
                ->where('id', $id)
                ->lockForUpdate()
                ->first();

            abort_unless($detail, 404);

            if ($detail->status !== 'rencana') {
                throw ValidationException::withMessages([
                    'detail' => 'Hanya detail dengan status rencana yang dapat dibatalkan.',
                ]);
            }

            $this->kunciAlokasi($request, $detail->translok_alokasi_id, $tahun, true);

            if (Carbon::parse($detail->tanggal)->isPast() && !$this->bolehKelolaHistoris($request)) {
                throw ValidationException::withMessages([
                    'detail' => 'Detail yang sudah terlewat hanya bisa dibatalkan oleh Ketua Tim atau Operator.',
                ]);
            }

            DB::table('tb_translok_detail')
                ->where('id', $id)
                ->update([
                    'status' => 'dibatalkan',
                    'updated_at' => now(),
                ]);
        }, 3);

        return back()->with('success', 'Detail perjalanan dibatalkan. Volume tersedia kembali.');
    }

    public function view(Request $request): Response
    {
        $this->otorisasiLihat($request);

        $tahun = $this->tahunAktif($request);
        $bulan = (int) $request->input('bulan', now('Asia/Jakarta')->month);

        abort_unless($bulan >= 1 && $bulan <= 12, 422);

        [$awalBulan, $akhirBulan] = $this->batasBulan($tahun, $bulan);

        $rows = DB::table('tb_translok_detail as d')
            ->join('tb_translok_alokasi as a', 'a.id', '=', 'd.translok_alokasi_id')
            ->join('tb_translok_master as m', 'm.id', '=', 'a.translok_master_id')
            ->join('users as p', 'p.id', '=', 'a.pegawai_id')
            ->join('tb_tim as t', 't.id', '=', 'm.tim_id')
            ->where('m.tahun', (string) $tahun)
            ->where('a.status', '!=', 'dibatalkan')
            ->where('d.status', '!=', 'dibatalkan')
            ->whereBetween('d.tanggal', [$awalBulan, $akhirBulan])
            ->orderBy('d.tanggal')
            ->orderBy('p.name')
            ->get([
                'd.id',
                'd.tanggal',
                'd.catatan',
                'p.name as nama',
                'p.nip',
                'm.kd_translok',
                'm.uraian',
                'm.rate',
                't.nama_tim as tim',
            ])
            ->map(fn ($r) => [
                'id' => $r->id,
                'tanggal' => $r->tanggal,
                'catatan' => $r->catatan,
                'nama' => $r->nama,
                'nip' => $r->nip,
                'kd_translok' => $r->kd_translok,
                'uraian' => $r->uraian,
                'rate' => (float) $r->rate,
                'tim' => $r->tim,
            ])
            ->all();

        return Inertia::render('Translok/View/Index', [
            'rows' => $rows,
            'tahun' => $tahun,
            'bulan' => sprintf('%02d', $bulan),
        ]);
    }

    private function cekPenugasanAktifAndroid(int $pegawaiId): ?string
    {
        $task = DB::table('tb_penugasan as p')
            ->join('tb_kegiatan as k', 'k.id', '=', 'p.kegiatan_id')
            ->where('p.ditugaskan_kepada', $pegawaiId)
            ->whereNotIn('p.status', ['dibatalkan', 'ditolak'])
            ->whereNotIn('k.status', ['dibatalkan'])
            ->select(['k.nama_kegiatan', 'k.tanggal_mulai', 'k.tanggal_selesai'])
            ->first();

        if (!$task) {
            return null;
        }

        return "{$task->nama_kegiatan} ({$task->tanggal_mulai} s.d. {$task->tanggal_selesai})";
    }

    private function kunciAlokasi(Request $request, int $id, int $tahun, bool $lock): object
    {
        $query = DB::table('tb_translok_alokasi as a')
            ->join('tb_translok_master as m', 'm.id', '=', 'a.translok_master_id')
            ->where('a.id', $id)
            ->where('a.status', '!=', 'dibatalkan')
            ->where('m.tahun', (string) $tahun)
            ->select('a.*', 'm.tim_id');

        if ($lock) {
            $query->lockForUpdate();
        }

        $alokasi = $query->first();
        abort_unless($alokasi, 404);

        if ($request->user()->role === 'pegawai') {
            abort_unless($alokasi->pegawai_id === $request->user()->id, 403);
        } else {
            $this->pastikanAksesTim($request, $alokasi->tim_id, $tahun);
        }

        return $alokasi;
    }

    private function batasiTim($query, Request $request, string $kolom): void
    {
        $pengguna = $request->user();
        $tahun = $this->tahunAktif($request);

        if (in_array($pengguna->role, ['super_admin', 'pimpinan', 'operator'], true)) {
            return;
        }

        if ($pengguna->role === 'ketua_tim') {
            $query->whereIn(
                $kolom,
                DB::table('tb_tim')
                    ->where('tahun', (string) $tahun)
                    ->where('ketua_id', $pengguna->id)
                    ->select('id')
            );
            return;
        }

        $query->where($kolom, 0);
    }

    private function pastikanAksesTim(Request $request, int $timId, int $tahun): void
    {
        if ($request->user()->role !== 'ketua_tim') {
            return;
        }

        abort_unless(
            DB::table('tb_tim')
                ->where('id', $timId)
                ->where('tahun', (string) $tahun)
                ->where('ketua_id', $request->user()->id)
                ->exists(),
            403
        );
    }

    private function batasBulan(int $tahun, int $bulan): array
    {
        $awal = Carbon::create($tahun, $bulan, 1, 0, 0, 0, 'Asia/Jakarta');
        return [
            $awal->toDateString(),
            $awal->copy()->endOfMonth()->toDateString(),
        ];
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
            $request->user()->role !== 'mitra',
            403
        );
    }

    private function otorisasiKelola(Request $request): void
    {
        abort_unless($this->bolehMengelola($request), 403);
    }

    private function bolehMengelola(Request $request): bool
    {
        return $request->user()->status === 'aktif' &&
            in_array($request->user()->role, [
                'super_admin',
                'operator',
                'ketua_tim',
                'pegawai',
            ], true);
    }

    private function bolehKelolaHistoris(Request $request): bool
    {
        return in_array($request->user()->role, [
            'super_admin',
            'operator',
            'ketua_tim',
        ], true);
    }
}

<?php

namespace App\Http\Controllers;

use App\Http\Requests\RealisasiKegiatanRequest;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\Storage;
use Inertia\Inertia;
use Inertia\Response;

class RealisasiKegiatanController extends Controller
{
    private const GLOBAL_ROLES = ['super_admin', 'admin', 'pimpinan', 'kepala_bps', 'operator'];
    private const KETUA_ROLES = ['ketua', 'ketua_tim'];

    private function allowedTimIds(object $user, int $tahun): array
    {
        if (in_array($user->role, self::GLOBAL_ROLES, true)) {
            return DB::table('tb_tim')
                ->where('tahun', (string) $tahun)
                ->pluck('id')
                ->all();
        }

        if (in_array($user->role, self::KETUA_ROLES, true)) {
            return DB::table('tb_tim')
                ->where('tahun', (string) $tahun)
                ->where('ketua_id', $user->id)
                ->pluck('id')
                ->all();
        }

        $tabelAnggota = Schema::hasTable('tb_anggota_tim') ? 'tb_anggota_tim' : 'tb_tim_anggota';
        if (!Schema::hasTable($tabelAnggota)) {
            return [];
        }

        $kolomUser = Schema::hasColumn($tabelAnggota, 'pegawai_id') ? 'pegawai_id' : 'user_id';

        return DB::table($tabelAnggota . ' as ta')
            ->join('tb_tim as t', 't.id', '=', 'ta.tim_id')
            ->where('t.tahun', (string) $tahun)
            ->where("ta.{$kolomUser}", $user->id)
            ->pluck('t.id')
            ->all();
    }

    public function index(Request $request): Response
    {
        $user = $request->user();
        $tahun = (int) $request->session()->get('tahun_aktif', now('Asia/Jakarta')->year);
        $timId = $request->filled('tim_id') ? (int) $request->input('tim_id') : null;
        $status = $request->input('status', 'all');

        $isGlobalRole = in_array($user->role, self::GLOBAL_ROLES, true);
        $allowedTimIds = $this->allowedTimIds($user, $tahun);

        $timList = DB::table('tb_tim')
            ->where('tahun', (string) $tahun)
            ->when(!$isGlobalRole, fn ($q) => $q->whereIn('id', $allowedTimIds))
            ->orderBy('id')
            ->get(['id', 'nama_tim']);

        $kegiatans = DB::table('tb_kegiatan_translok as k')
            ->leftJoin('tb_tim as t', 't.id', '=', 'k.tim_id')
            ->where('k.tahun', (string) $tahun)
            ->where('k.is_active', 1)
            ->when(!$isGlobalRole, fn ($q) => $q->whereIn('k.tim_id', $allowedTimIds))
            ->when($timId, fn ($q) => $q->where('k.tim_id', $timId))
            ->when($status !== 'all', fn ($q) => $q->where('k.status', $status))
            ->orderBy('t.id')
            ->orderBy('k.kd_giat')
            ->get([
                'k.*',
                't.nama_tim',
                't.ketua_id',
            ]);

        return Inertia::render('Kegiatan/Realisasi', [
            'tahun' => $tahun,
            'filters' => [
                'tim_id' => $timId,
                'status' => $status,
            ],
            'timList' => $timList,
            'kegiatans' => $kegiatans,
        ]);
    }

    public function store(RealisasiKegiatanRequest $request): RedirectResponse
    {
        $user = $request->user();
        $tahun = (int) $request->session()->get('tahun_aktif', now('Asia/Jakarta')->year);
        $validated = $request->validated();
        $kegiatanId = (int) ($validated['kegiatan_id'] ?? $request->input('id'));

        $kegiatan = DB::table('tb_kegiatan_translok')->where('id', $kegiatanId)->first();
        abort_unless($kegiatan, 404);

        if (!in_array($user->role, self::GLOBAL_ROLES, true)) {
            $allowedTimIds = $this->allowedTimIds($user, $tahun);
            abort_unless(in_array((int) $kegiatan->tim_id, array_map('intval', $allowedTimIds), true), 403);
        }

        $updateData = [
            'updated_at' => now(),
        ];

        $candidateFields = [
            'realisasi_vol',
            'realisasi_volume',
            'vol_realisasi',
            'persentase_realisasi',
            'progres',
            'status',
            'tanggal_realisasi',
            'tanggal_selesai',
            'kendala',
            'keterangan',
            'catatan',
            'link_bukti',
        ];

        foreach ($candidateFields as $field) {
            if (array_key_exists($field, $validated) && Schema::hasColumn('tb_kegiatan_translok', $field)) {
                $updateData[$field] = $validated[$field];
            }
        }

        if ($request->hasFile('bukti_dukung') && Schema::hasColumn('tb_kegiatan_translok', 'bukti_dukung')) {
            if (!empty($kegiatan->bukti_dukung)) {
                Storage::disk('public')->delete($kegiatan->bukti_dukung);
            }
            $updateData['bukti_dukung'] = $request->file('bukti_dukung')->store('realisasi-kegiatan', 'public');
        }

        DB::table('tb_kegiatan_translok')->where('id', $kegiatanId)->update($updateData);

        return back()->with('success', 'Realisasi kegiatan berhasil disimpan.');
    }

    public function update(RealisasiKegiatanRequest $request, int $id): RedirectResponse
    {
        $request->merge(['kegiatan_id' => $id]);
        return $this->store($request);
    }
}

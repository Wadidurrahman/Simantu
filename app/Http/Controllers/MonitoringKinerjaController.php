<?php

namespace App\Http\Controllers;

use App\Models\Iki;
use App\Models\Iku;
use App\Models\Proyek;
use App\Models\RkAnggota;
use App\Models\RkKetua;
use App\Models\Tim;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Inertia\Inertia;

class MonitoringKinerjaController extends Controller
{
    private const ALLOWED_ROLES = ['super_admin', 'admin', 'operator', 'pimpinan', 'kepala_bps', 'ketua', 'ketua_tim'];
    private const ALLOWED_ENTITIES = ['iku', 'rk_ketua', 'proyek', 'rk_anggota', 'iki'];

    private function authorizeAccess(Request $request): void
    {
        $user = $request->user();
        $role = method_exists($user, 'effectiveRole')
            ? strtolower((string) $user->effectiveRole())
            : strtolower((string) ($user->role ?? ''));

        abort_unless(in_array($role, self::ALLOWED_ROLES, true), 403, 'Anda tidak memiliki akses ke menu Monitoring Kinerja.');
    }

    public function index(Request $request)
    {
        $this->authorizeAccess($request);

        $tab = $request->get('tab', 'iku');
        if (!in_array($tab, self::ALLOWED_ENTITIES, true)) {
            $tab = 'iku';
        }

        $timId = $request->get('tim_id');
        $status = $request->get('status');
        $search = trim((string) $request->get('search', ''));

        // Data referensi ringkas untuk dropdown & modal transfer
        $tims = Tim::query()->select('id', 'nama_tim')->orderBy('nama_tim')->get();
        $users = User::query()->select('id', 'name', 'username')->orderBy('name')->get();

        // Referensi cascading (dipakai di modal Tambah Data)
        $refIku = Iku::query()->select('id_iku', 'uraian_iku', 'tim_id', 'ketua_id')->orderBy('id_iku')->get();
        $refRkKetua = RkKetua::query()->select('id_rk_ketua', 'id_iku', 'kd_rk_ketua', 'rk_ketua', 'tim_id', 'ketua_id')->orderBy('id_rk_ketua')->get();
        $refProyek = Proyek::query()->select('id_proyek', 'id_rk_ketua', 'kd_proyek', 'uraian_proyek')->orderBy('id_proyek')->get();
        $refRkAnggota = RkAnggota::query()->select('id', 'id_proyek', 'tim_id', 'user_id', 'rk_anggota')->orderBy('id')->get();

        // Ambil data tabel sesuai tab aktif
        $records = match ($tab) {
            'iku' => Iku::query()
                ->with(['tim:id,nama_tim', 'ketua:id,name'])
                ->withCount('rkKetuas')
                ->when($timId, fn ($q) => $q->where('tim_id', $timId))
                ->when($search !== '', fn ($q) => $q->where(function ($sub) use ($search) {
                    $sub->where('uraian_iku', 'like', "%{$search}%")
                        ->orWhere('id_iku', 'like', "%{$search}%");
                }))
                ->orderBy('id_iku')
                ->paginate(15)
                ->withQueryString(),

            'rk_ketua' => RkKetua::query()
                ->with(['iku:id_iku,uraian_iku', 'tim:id,nama_tim', 'ketua:id,name'])
                ->withCount('proyeks')
                ->when($timId, fn ($q) => $q->where('tim_id', $timId))
                ->when($search !== '', fn ($q) => $q->where(function ($sub) use ($search) {
                    $sub->where('rk_ketua', 'like', "%{$search}%")
                        ->orWhere('id_rk_ketua', 'like', "%{$search}%")
                        ->orWhere('kd_rk_ketua', 'like', "%{$search}%");
                }))
                ->orderBy('id_rk_ketua')
                ->paginate(15)
                ->withQueryString(),

            'proyek' => Proyek::query()
                ->with(['rkKetua:id_rk_ketua,kd_rk_ketua,rk_ketua,tim_id', 'rkKetua.tim:id,nama_tim'])
                ->withCount(['rkAnggotas', 'ikis'])
                ->when($timId, fn ($q) => $q->whereHas('rkKetua', fn ($rq) => $rq->where('tim_id', $timId)))
                ->when($search !== '', fn ($q) => $q->where(function ($sub) use ($search) {
                    $sub->where('uraian_proyek', 'like', "%{$search}%")
                        ->orWhere('id_proyek', 'like', "%{$search}%")
                        ->orWhere('kd_proyek', 'like', "%{$search}%");
                }))
                ->orderBy('id_proyek')
                ->paginate(15)
                ->withQueryString(),

            'rk_anggota' => RkAnggota::query()
                ->with(['proyek:id_proyek,kd_proyek,uraian_proyek', 'tim:id,nama_tim', 'user:id,name'])
                ->withCount('ikis')
                ->when($timId, fn ($q) => $q->where('tim_id', $timId))
                ->when($search !== '', fn ($q) => $q->where('rk_anggota', 'like', "%{$search}%"))
                ->orderByDesc('id')
                ->paginate(15)
                ->withQueryString(),

            'iki' => Iki::query()
                ->with(['user:id,name', 'proyek:id_proyek,kd_proyek,uraian_proyek', 'rkAnggota:id,rk_anggota,tim_id'])
                ->when($timId, fn ($q) => $q->whereHas('rkAnggota', fn ($rq) => $rq->where('tim_id', $timId)))
                ->when($status, fn ($q) => $q->where('status', $status))
                ->when($search !== '', fn ($q) => $q->where(function ($sub) use ($search) {
                    $sub->where('rencana_kinerja', 'like', "%{$search}%")
                        ->orWhere('iki', 'like', "%{$search}%");
                }))
                ->orderByDesc('id')
                ->paginate(15)
                ->withQueryString(),
        };

        return Inertia::render('MonitoringKinerja/Index', [
            'activeTab' => $tab,
            'records' => $records,
            'filters' => [
                'tim_id' => $timId,
                'status' => $status,
                'search' => $search,
            ],
            'options' => [
                'tims' => $tims,
                'users' => $users,
                'ikus' => $refIku,
                'rk_ketuas' => $refRkKetua,
                'proyeks' => $refProyek,
                'rk_anggotas' => $refRkAnggota,
            ],
        ]);
    }

    public function store(Request $request, string $entitas)
    {
        $this->authorizeAccess($request);

        switch ($entitas) {
            case 'iku':
                $validated = $request->validate([
                    'id_iku'     => ['required', 'integer', 'min:1', 'unique:tb_iku,id_iku'],
                    'uraian_iku' => ['required', 'string'],
                    'target'     => ['required', 'numeric', 'min:0'],
                    'satuan'     => ['required', 'string', 'max:50'],
                    'tim_id'     => ['required', 'integer', 'exists:tb_tim,id'],
                    'ketua_id'   => ['nullable', 'integer', 'exists:users,id'],
                ]);
                Iku::create($validated);
                break;

            case 'rk_ketua':
                $validated = $request->validate([
                    'id_rk_ketua' => ['required', 'integer', 'min:1', 'unique:tb_rk_ketua,id_rk_ketua'],
                    'id_iku'      => ['required', 'integer', 'exists:tb_iku,id_iku'],
                    'kd_rk_ketua' => ['required', 'integer', 'min:1'],
                    'rk_ketua'    => ['required', 'string'],
                    'tim_id'      => ['required', 'integer', 'exists:tb_tim,id'],
                    'ketua_id'    => ['nullable', 'integer', 'exists:users,id'],
                ]);
                RkKetua::create($validated);
                break;

            case 'proyek':
                $validated = $request->validate([
                    'id_proyek'      => ['required', 'integer', 'min:1', 'unique:tb_proyek,id_proyek'],
                    'id_rk_ketua'    => ['required', 'integer', 'exists:tb_rk_ketua,id_rk_ketua'],
                    'kd_proyek'      => ['required', 'integer', 'min:1'],
                    'uraian_proyek'  => ['required', 'string'],
                    'jumlah_anggota' => ['required', 'integer', 'min:0'],
                ]);
                Proyek::create($validated);
                break;

            case 'rk_anggota':
                $validated = $request->validate([
                    'id_proyek'  => ['required', 'integer', 'exists:tb_proyek,id_proyek'],
                    'tim_id'     => ['required', 'integer', 'exists:tb_tim,id'],
                    'user_id'    => ['nullable', 'integer', 'exists:users,id'],
                    'rk_anggota' => ['required', 'string'],
                ]);
                RkAnggota::create($validated);
                break;

            case 'iki':
                $validated = $request->validate([
                    'user_id'         => ['nullable', 'integer', 'exists:users,id'],
                    'id_proyek'       => ['nullable', 'integer', 'exists:tb_proyek,id_proyek'],
                    'id_rk_anggota'   => ['nullable', 'integer', 'exists:tb_rk_anggota,id'],
                    'rencana_kinerja' => ['required', 'string'],
                    'iki'             => ['required', 'string'],
                    'status'          => ['required', Rule::in(['draft', 'proses', 'selesai'])],
                ]);
                Iki::create($validated);
                break;
        }

        return back()->with('success', 'Data berhasil ditambahkan.');
    }

    public function update(Request $request, string $entitas, int $id)
    {
        $this->authorizeAccess($request);

        // Catatan: PK dan ketua_id/user_id dikunci di sini.
        // Perubahan penanggung jawab hanya melalui aksi transfer().
        switch ($entitas) {
            case 'iku':
                $item = Iku::findOrFail($id);
                $validated = $request->validate([
                    'uraian_iku' => ['required', 'string'],
                    'target'     => ['required', 'numeric', 'min:0'],
                    'satuan'     => ['required', 'string', 'max:50'],
                    'tim_id'     => ['required', 'integer', 'exists:tb_tim,id'],
                ]);
                $item->update($validated);
                break;

            case 'rk_ketua':
                $item = RkKetua::findOrFail($id);
                $validated = $request->validate([
                    'kd_rk_ketua' => ['required', 'integer', 'min:1'],
                    'rk_ketua'    => ['required', 'string'],
                    'tim_id'      => ['required', 'integer', 'exists:tb_tim,id'],
                ]);
                $item->update($validated);
                break;

            case 'proyek':
                $item = Proyek::findOrFail($id);
                $validated = $request->validate([
                    'kd_proyek'      => ['required', 'integer', 'min:1'],
                    'uraian_proyek'  => ['required', 'string'],
                    'jumlah_anggota' => ['required', 'integer', 'min:0'],
                ]);
                $item->update($validated);
                break;

            case 'rk_anggota':
                $item = RkAnggota::findOrFail($id);
                $validated = $request->validate([
                    'tim_id'     => ['required', 'integer', 'exists:tb_tim,id'],
                    'rk_anggota' => ['required', 'string'],
                ]);
                $item->update($validated);
                break;

            case 'iki':
                $item = Iki::findOrFail($id);
                $validated = $request->validate([
                    'rencana_kinerja' => ['required', 'string'],
                    'iki'             => ['required', 'string'],
                    'status'          => ['required', Rule::in(['draft', 'proses', 'selesai'])],
                ]);
                $item->update($validated);
                break;
        }

        return back()->with('success', 'Data berhasil diperbarui.');
    }

    public function destroy(Request $request, string $entitas, int $id)
    {
        $this->authorizeAccess($request);

        switch ($entitas) {
            case 'iku':
                $item = Iku::withCount('rkKetuas')->findOrFail($id);
                if ($item->rk_ketuas_count > 0) {
                    return back()->withErrors([
                        'delete' => "Tidak dapat menghapus IKU #{$id} karena masih memiliki {$item->rk_ketuas_count} RK Ketua.",
                    ]);
                }
                break;

            case 'rk_ketua':
                $item = RkKetua::withCount('proyeks')->findOrFail($id);
                if ($item->proyeks_count > 0) {
                    return back()->withErrors([
                        'delete' => "Tidak dapat menghapus RK Ketua #{$id} karena masih memiliki {$item->proyeks_count} Proyek.",
                    ]);
                }
                break;

            case 'proyek':
                $item = Proyek::withCount(['rkAnggotas', 'ikis'])->findOrFail($id);
                $totalAnak = $item->rk_anggotas_count + $item->ikis_count;
                if ($totalAnak > 0) {
                    return back()->withErrors([
                        'delete' => "Tidak dapat menghapus Proyek #{$id} karena masih memiliki {$totalAnak} data turunan.",
                    ]);
                }
                break;

            case 'rk_anggota':
                $item = RkAnggota::withCount('ikis')->findOrFail($id);
                if ($item->ikis_count > 0) {
                    return back()->withErrors([
                        'delete' => "Tidak dapat menghapus RK Anggota #{$id} karena masih terhubung dengan {$item->ikis_count} IKI.",
                    ]);
                }
                break;

            case 'iki':
                $item = Iki::findOrFail($id);
                break;
        }

        DB::transaction(fn () => $item->delete());

        return back()->with('success', 'Data berhasil dihapus.');
    }

    public function transfer(Request $request)
    {
        $this->authorizeAccess($request);

        $validated = $request->validate([
            'entitas'       => ['required', Rule::in(['iku', 'rk_ketua', 'rk_anggota', 'iki'])],
            'ids'           => ['required', 'array', 'min:1'],
            'ids.*'         => ['required', 'integer'],
            'to_user_id'    => ['required', 'integer', 'exists:users,id'],
            'to_tim_id'     => ['nullable', 'integer', 'exists:tb_tim,id'],
        ]);

        $affected = 0;

        DB::transaction(function () use ($validated, &$affected) {
            switch ($validated['entitas']) {
                case 'iku':
                    $payload = ['ketua_id' => $validated['to_user_id']];
                    if (!empty($validated['to_tim_id'])) {
                        $payload['tim_id'] = $validated['to_tim_id'];
                    }
                    $affected = Iku::whereIn('id_iku', $validated['ids'])->update($payload);
                    break;

                case 'rk_ketua':
                    $payload = ['ketua_id' => $validated['to_user_id']];
                    if (!empty($validated['to_tim_id'])) {
                        $payload['tim_id'] = $validated['to_tim_id'];
                    }
                    $affected = RkKetua::whereIn('id_rk_ketua', $validated['ids'])->update($payload);
                    break;

                case 'rk_anggota':
                    $payload = ['user_id' => $validated['to_user_id']];
                    if (!empty($validated['to_tim_id'])) {
                        $payload['tim_id'] = $validated['to_tim_id'];
                    }
                    $affected = RkAnggota::whereIn('id', $validated['ids'])->update($payload);
                    break;

                case 'iki':
                    $affected = Iki::whereIn('id', $validated['ids'])->update([
                        'user_id' => $validated['to_user_id'],
                    ]);
                    break;
            }
        });

        return back()->with('success', "Transfer berhasil. {$affected} data telah dialihkan ke penanggung jawab baru.");
    }
}

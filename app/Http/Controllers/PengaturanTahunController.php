<?php

namespace App\Http\Controllers;

use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class PengaturanTahunController extends Controller
{
    public function index(Request $request): Response
    {
        $this->authorizeAdmin($request);

        $hasStatus = Schema::hasColumn('master_tahun', 'status');
        $hasKeterangan = Schema::hasColumn('master_tahun', 'keterangan');

        $tahunList = DB::table('master_tahun')
            ->orderByDesc('tahun')
            ->get()
            ->map(fn ($row) => [
                'id' => $row->id ?? $row->tahun,
                'tahun' => (string) $row->tahun,
                'batas_sbm' => (float) ($row->batas_sbm ?? 3300000),
                'status' => $hasStatus ? ($row->status ?? 'aktif') : 'aktif',
                'keterangan' => $hasKeterangan ? ($row->keterangan ?? null) : null,
            ])
            ->values()
            ->all();

        return Inertia::render('Pengaturan/TahunSbm', [
            'tahunList' => $tahunList,
            'tahunAktif' => $this->getTahunAktif($request),
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $this->authorizeAdmin($request);

        $validated = $request->validate([
            'tahun' => ['required', 'integer', 'min:2020', 'max:2035', Rule::unique('master_tahun', 'tahun')],
            'batas_sbm' => ['required', 'numeric', 'min:0', 'max:999999999999.99'],
            'status' => ['nullable', Rule::in(['aktif', 'nonaktif'])],
            'keterangan' => ['nullable', 'string', 'max:255'],
        ]);

        $payload = [
            'tahun' => (string) $validated['tahun'],
            'batas_sbm' => (float) $validated['batas_sbm'],
        ];

        if (Schema::hasColumn('master_tahun', 'status')) {
            $payload['status'] = $validated['status'] ?? 'aktif';
        }
        if (Schema::hasColumn('master_tahun', 'keterangan')) {
            $payload['keterangan'] = $validated['keterangan'] ?? null;
        }
        if (Schema::hasColumn('master_tahun', 'created_at')) {
            $payload['created_at'] = now('Asia/Jakarta');
        }
        if (Schema::hasColumn('master_tahun', 'updated_at')) {
            $payload['updated_at'] = now('Asia/Jakarta');
        }

        DB::table('master_tahun')->insert($payload);

        return back()->with('success', "Tahun anggaran {$validated['tahun']} berhasil ditambahkan.");
    }

    public function update(Request $request, string $tahun): RedirectResponse
    {
        $this->authorizeAdmin($request);

        $existing = DB::table('master_tahun')->where('tahun', $tahun)->first();
        abort_unless($existing, 404);

        $validated = $request->validate([
            'batas_sbm' => ['required', 'numeric', 'min:0', 'max:999999999999.99'],
            'status' => ['nullable', Rule::in(['aktif', 'nonaktif'])],
            'keterangan' => ['nullable', 'string', 'max:255'],
        ]);

        $payload = [
            'batas_sbm' => (float) $validated['batas_sbm'],
        ];

        if (Schema::hasColumn('master_tahun', 'status') && isset($validated['status'])) {
            $payload['status'] = $validated['status'];
        }
        if (Schema::hasColumn('master_tahun', 'keterangan')) {
            $payload['keterangan'] = $validated['keterangan'] ?? null;
        }
        if (Schema::hasColumn('master_tahun', 'updated_at')) {
            $payload['updated_at'] = now('Asia/Jakarta');
        }

        DB::table('master_tahun')->where('tahun', $tahun)->update($payload);

        return back()->with('success', "Batas SBM tahun {$tahun} berhasil diperbarui.");
    }

    public function destroy(Request $request, string $tahun): RedirectResponse
    {
        $this->authorizeAdmin($request);

        if ((int) $tahun === $this->getTahunAktif($request)) {
            return back()->withErrors([
                'delete' => "TA {$tahun} sedang menjadi sesi aktif dan tidak dapat dihapus.",
            ]);
        }

        $existing = DB::table('master_tahun')->where('tahun', $tahun)->first();
        abort_unless($existing, 404);

        try {
            DB::table('master_tahun')->where('tahun', $tahun)->delete();
        } catch (\Throwable $e) {
            return back()->withErrors([
                'delete' => "TA {$tahun} tidak dapat dihapus karena masih digunakan oleh data lain.",
            ]);
        }

        return back()->with('success', "TA {$tahun} berhasil dihapus.");
    }

    public function bulkDestroy(Request $request): RedirectResponse
    {
        $this->authorizeAdmin($request);

        $validated = $request->validate([
            'tahuns' => ['required', 'array', 'min:1'],
            'tahuns.*' => ['required'],
        ]);

        $tahunAktif = $this->getTahunAktif($request);
        $targets = collect($validated['tahuns'])
            ->map(fn ($tahun) => (string) (int) $tahun)
            ->reject(fn ($tahun) => (int) $tahun === $tahunAktif)
            ->unique()
            ->values();

        if ($targets->isEmpty()) {
            return back()->withErrors([
                'delete' => 'Tidak ada tahun yang dapat dihapus (sesi aktif dikunci).',
            ]);
        }

        try {
            $deleted = DB::table('master_tahun')->whereIn('tahun', $targets->all())->delete();
        } catch (\Throwable $e) {
            return back()->withErrors([
                'delete' => 'Sebagian tahun tidak dapat dihapus karena masih digunakan oleh data lain.',
            ]);
        }

        return back()->with('success', "{$deleted} tahun anggaran berhasil dihapus.");
    }

    private function getTahunAktif(Request $request): int
    {
        return (int) $request->session()->get('tahun_aktif', now('Asia/Jakarta')->year);
    }

    private function authorizeAdmin(Request $request): void
    {
        $user = $request->user();
        abort_unless(
            $user && $user->status === 'aktif'
                && in_array($user->role, ['super_admin', 'operator'], true),
            403,
            'Hanya Super Admin dan Operator yang dapat mengakses pengaturan ini.'
        );
    }
}

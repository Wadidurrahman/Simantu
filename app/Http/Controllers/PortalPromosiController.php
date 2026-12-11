<?php

namespace App\Http\Controllers;

use App\Http\Requests\PortalPromosiRequest;
use App\Models\PortalPromosi;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Str;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpFoundation\StreamedResponse;

class PortalPromosiController extends Controller
{
    public function index(): Response
    {
        $promosi = PortalPromosi::withTrashed()
            ->orderByRaw('deleted_at IS NOT NULL')
            ->orderByDesc('created_at')
            ->orderByDesc('id')
            ->get()
            ->map(function (PortalPromosi $item) {
                return [
                    'id' => $item->id,
                    'judul' => $item->judul,
                    'gambar' => $item->gambar,
                    'deskripsi' => $item->deskripsi,
                    'tautan' => $item->tautan,
                    'aktif' => (bool) $item->aktif,
                    'created_at_label' => $item->created_at?->timezone('Asia/Jakarta')->translatedFormat('d M Y H:i'),
                    'deleted_at' => $item->deleted_at?->toIso8601String(),
                    'updated_at' => $item->updated_at?->timestamp,
                    'status_tayang' => $item->trashed()
                        ? 'terhapus'
                        : ($item->aktif ? 'ditayangkan' : 'nonaktif'),
                ];
            });

        return Inertia::render('Portal/KelolaPromosi', [
            'promosi' => $promosi,
        ]);
    }

    public function gambar(string $filename): StreamedResponse
    {
        $safeName = basename($filename);
        $candidates = [
            storage_path('app/public/portal-promosi/' . $safeName),
            public_path('portal-promosi/' . $safeName),
        ];

        $foundPath = null;
        foreach ($candidates as $path) {
            if (is_file($path) && is_readable($path)) {
                $foundPath = $path;
                break;
            }
        }

        if (! $foundPath) {
            abort(404);
        }

        $ext = strtolower(pathinfo($foundPath, PATHINFO_EXTENSION));
        $mime = match ($ext) {
            'png' => 'image/png',
            'webp' => 'image/webp',
            'gif' => 'image/gif',
            default => 'image/jpeg',
        };

        $size = filesize($foundPath);

        return response()->stream(function () use ($foundPath) {
            readfile($foundPath);
        }, 200, array_filter([
            'Content-Type' => $mime,
            'Content-Length' => $size !== false ? (string) $size : null,
            'Cache-Control' => 'public, max-age=86400',
        ]));
    }

    public function store(PortalPromosiRequest $request): RedirectResponse
    {
        $validated = $request->validated();
        $gambarPath = $this->simpanGambar($request->file('gambar'));

        PortalPromosi::create([
            'judul' => $validated['judul'],
            'gambar' => $gambarPath,
            'deskripsi' => $validated['deskripsi'] ?? null,
            'tautan' => $validated['tautan'] ?? null,
            'aktif' => (bool) ($validated['aktif'] ?? true),
        ]);

        return back()->with('success', 'Poster promosi berhasil ditambahkan.');
    }

    public function update(PortalPromosiRequest $request, int $id): RedirectResponse
    {
        $promosi = PortalPromosi::withTrashed()->findOrFail($id);
        $validated = $request->validated();

        $gambarPath = $promosi->gambar;
        if ($request->hasFile('gambar')) {
            $gambarBaru = $this->simpanGambar($request->file('gambar'));
            $this->hapusFileGambar($promosi->gambar);
            $gambarPath = $gambarBaru;
        }

        $promosi->update([
            'judul' => $validated['judul'],
            'gambar' => $gambarPath,
            'deskripsi' => $validated['deskripsi'] ?? null,
            'tautan' => $validated['tautan'] ?? null,
            'aktif' => (bool) ($validated['aktif'] ?? false),
        ]);

        return back()->with('success', 'Poster promosi berhasil diperbarui.');
    }

    public function toggleActive(int $id): RedirectResponse
    {
        $promosi = PortalPromosi::findOrFail($id);
        $promosi->update(['aktif' => ! $promosi->aktif]);

        return back()->with('success', $promosi->aktif ? 'Poster promosi diaktifkan.' : 'Poster promosi dinonaktifkan.');
    }

    public function destroy(int $id): RedirectResponse
    {
        $promosi = PortalPromosi::findOrFail($id);
        $promosi->delete();

        return back()->with('success', 'Poster promosi dipindahkan ke arsip terhapus.');
    }

    public function restore(int $id): RedirectResponse
    {
        $promosi = PortalPromosi::onlyTrashed()->findOrFail($id);
        $promosi->restore();

        return back()->with('success', 'Poster promosi berhasil dipulihkan.');
    }

    private function simpanGambar(UploadedFile $file): string
    {
        $folder = storage_path('app/public/portal-promosi');
        if (! File::isDirectory($folder)) {
            File::makeDirectory($folder, 0755, true);
        }

        $ext = strtolower($file->getClientOriginalExtension() ?: 'webp');
        $filename = Str::uuid()->toString() . '.' . $ext;
        $file->move($folder, $filename);

        return '/portal-promosi/' . $filename;
    }

    private function hapusFileGambar(?string $relativePath): void
    {
        if (! $relativePath || ! str_starts_with($relativePath, '/portal-promosi/')) {
            return;
        }

        $safeName = basename($relativePath);
        foreach ([
            storage_path('app/public/portal-promosi/' . $safeName),
            public_path('portal-promosi/' . $safeName),
        ] as $fullPath) {
            if (is_file($fullPath)) {
                @unlink($fullPath);
            }
        }
    }
}

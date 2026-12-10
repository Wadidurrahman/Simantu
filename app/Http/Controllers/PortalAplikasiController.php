<?php

namespace App\Http\Controllers;

use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Inertia\Inertia;
use Inertia\Response;

class PortalAplikasiController extends Controller
{
    private function authorizeSuperAdmin(Request $request): void
    {
        $user = $request->user();
        $roles = array_filter([
            strtolower(trim((string) ($user?->role ?? ''))),
            strtolower(trim((string) ($user?->effective_role ?? ''))),
            strtolower(trim((string) ($user?->role_name ?? ''))),
        ]);
        $username = strtolower(trim((string) ($user?->username ?? '')));

        $allowed = !empty(array_intersect($roles, ['super_admin', 'superadmin', 'super-admin', 'super admin']))
            || $username === 'superadmin'
            || (bool) ($user?->is_super_admin ?? false);

        abort_unless($allowed, 403, 'Akses khusus Super Admin.');
    }

    private function mirrorLogoToPublicDirs(string $sourcePath, string $filename): void
    {
        $targets = [
            '/home/bpsp4112/public_html/portal-logos',
            '/home/bpsp4112/public_html/simantu.bps3574.my.id/portal-logos',
        ];

        foreach ($targets as $targetDir) {
            if (is_dir($targetDir) && realpath($targetDir) !== realpath(dirname($sourcePath))) {
                @copy($sourcePath, $targetDir . '/' . $filename);
                @chmod($targetDir . '/' . $filename, 0644);
            }
        }
    }

    private function storeOptimizedLogo(UploadedFile $file): string
    {
        $dir = public_path('portal-logos');
        if (!is_dir($dir)) {
            mkdir($dir, 0755, true);
        }

        $extension = strtolower($file->getClientOriginalExtension());
        $uuid = (string) Str::uuid();

        if ($extension === 'svg' || $file->getMimeType() === 'image/svg+xml') {
            $filename = $uuid . '.svg';
            $fullPath = $dir . '/' . $filename;
            $file->move($dir, $filename);
            @chmod($fullPath, 0644);
            $this->mirrorLogoToPublicDirs($fullPath, $filename);
            return '/portal-logos/' . $filename;
        }

        $raw = file_get_contents($file->getRealPath());
        $source = $raw !== false ? @imagecreatefromstring($raw) : false;

        if ($source !== false && function_exists('imagewebp')) {
            $origW = imagesx($source);
            $origH = imagesy($source);
            $maxDim = 512;

            if ($origW > $maxDim || $origH > $maxDim) {
                $ratio = min($maxDim / $origW, $maxDim / $origH);
                $newW = max(1, (int) round($origW * $ratio));
                $newH = max(1, (int) round($origH * $ratio));

                $canvas = imagecreatetruecolor($newW, $newH);
                imagealphablending($canvas, false);
                imagesavealpha($canvas, true);
                $transparent = imagecolorallocatealpha($canvas, 0, 0, 0, 127);
                imagefilledrectangle($canvas, 0, 0, $newW, $newH, $transparent);
                imagecopyresampled($canvas, $source, 0, 0, 0, 0, $newW, $newH, $origW, $origH);
                imagedestroy($source);
                $target = $canvas;
            } else {
                imagealphablending($source, false);
                imagesavealpha($source, true);
                $target = $source;
            }

            ob_start();
            imagewebp($target, null, 88);
            $webpData = ob_get_clean();
            imagedestroy($target);

            if ($webpData !== false) {
                $filename = $uuid . '.webp';
                $fullPath = $dir . '/' . $filename;
                file_put_contents($fullPath, $webpData);
                @chmod($fullPath, 0644);
                $this->mirrorLogoToPublicDirs($fullPath, $filename);
                return '/portal-logos/' . $filename;
            }
        }

        $fallbackExt = $extension ?: 'png';
        $filename = $uuid . '.' . $fallbackExt;
        $fullPath = $dir . '/' . $filename;
        $file->move($dir, $filename);
        @chmod($fullPath, 0644);
        $this->mirrorLogoToPublicDirs($fullPath, $filename);
        return '/portal-logos/' . $filename;
    }

    private function deleteStoredLogo(?string $logoUrl): void
    {
        if (!$logoUrl) {
            return;
        }

        if (str_starts_with($logoUrl, '/portal-logos/')) {
            $rel = ltrim($logoUrl, '/');
            $paths = [
                public_path($rel),
                '/home/bpsp4112/public_html/' . $rel,
                '/home/bpsp4112/public_html/simantu.bps3574.my.id/' . $rel,
            ];

            foreach ($paths as $targetPath) {
                if (is_file($targetPath)) {
                    @unlink($targetPath);
                }
            }
            return;
        }

        $prefix = '/storage/portal-logos/';
        if (str_starts_with($logoUrl, $prefix)) {
            $relative = 'portal-logos/' . substr($logoUrl, strlen($prefix));
            Storage::disk('public')->delete($relative);
        }
    }

    public function index(Request $request): Response
    {
        $this->authorizeSuperAdmin($request);

        $aplikasi = Schema::hasTable('portal_aplikasi')
            ? DB::table('portal_aplikasi')->orderBy('urutan')->orderBy('id')->get()
            : collect();

        return Inertia::render('Portal/KelolaAplikasi', [
            'aplikasi' => $aplikasi,
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $this->authorizeSuperAdmin($request);

        $validated = $request->validate([
            'name' => ['required', 'string', 'max:150'],
            'category' => ['required', 'in:internal,official'],
            'description' => ['required', 'string', 'max:1000'],
            'url' => ['required', 'string', 'max:500'],
            'external' => ['boolean'],
            'is_active' => ['boolean'],
            'is_maintenance' => ['boolean'],
            'maintenance_note' => ['required_if:is_maintenance,1,true', 'nullable', 'string', 'max:500'],
            'urutan' => ['required', 'integer', 'min:1'],
            'logo_url' => ['required_without:logo_file', 'nullable', 'string', 'max:500'],
            'logo_file' => ['required_without:logo_url', 'nullable', 'file', 'mimes:jpg,jpeg,png,webp,gif,bmp,svg', 'max:5120'],
        ], [
            'name.required' => 'Nama aplikasi wajib diisi.',
            'description.required' => 'Deskripsi aplikasi wajib diisi.',
            'url.required' => 'URL tujuan wajib diisi.',
            'urutan.required' => 'Urutan tampil wajib diisi.',
            'maintenance_note.required_if' => 'Pesan pemberitahuan wajib diisi saat mode pengembangan aktif.',
            'logo_url.required_without' => 'Logo aplikasi wajib diunggah atau diisi URL/path-nya.',
            'logo_file.required_without' => 'Logo aplikasi wajib diunggah atau diisi URL/path-nya.',
            'logo_file.mimes' => 'Format gambar harus JPG, PNG, WebP, GIF, BMP, atau SVG.',
            'logo_file.max' => 'Ukuran file logo maksimal 5 MB.',
        ]);

        $logoPath = $validated['logo_url'] ?? null;

        if ($request->hasFile('logo_file')) {
            $logoPath = $this->storeOptimizedLogo($request->file('logo_file'));
        }

        DB::table('portal_aplikasi')->insert([
            'name' => $validated['name'],
            'category' => $validated['category'],
            'role' => 'all',
            'description' => $validated['description'],
            'url' => $validated['url'],
            'logo' => $logoPath,
            'audience' => null,
            'external' => $request->boolean('external', true),
            'is_active' => $request->boolean('is_active', true),
            'is_maintenance' => $request->boolean('is_maintenance', false),
            'maintenance_note' => $request->boolean('is_maintenance') ? ($validated['maintenance_note'] ?? null) : null,
            'urutan' => $validated['urutan'],
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        return back()->with('success', 'Aplikasi portal berhasil ditambahkan.');
    }

    public function update(Request $request, int $id): RedirectResponse
    {
        $this->authorizeSuperAdmin($request);

        $existing = DB::table('portal_aplikasi')->where('id', $id)->first();
        abort_unless((bool) $existing, 404);

        $validated = $request->validate([
            'name' => ['required', 'string', 'max:150'],
            'category' => ['required', 'in:internal,official'],
            'description' => ['required', 'string', 'max:1000'],
            'url' => ['required', 'string', 'max:500'],
            'external' => ['boolean'],
            'is_active' => ['boolean'],
            'is_maintenance' => ['boolean'],
            'maintenance_note' => ['required_if:is_maintenance,1,true', 'nullable', 'string', 'max:500'],
            'urutan' => ['required', 'integer', 'min:1'],
            'logo_url' => ['required_without:logo_file', 'nullable', 'string', 'max:500'],
            'logo_file' => ['required_without:logo_url', 'nullable', 'file', 'mimes:jpg,jpeg,png,webp,gif,bmp,svg', 'max:5120'],
        ], [
            'name.required' => 'Nama aplikasi wajib diisi.',
            'description.required' => 'Deskripsi aplikasi wajib diisi.',
            'url.required' => 'URL tujuan wajib diisi.',
            'urutan.required' => 'Urutan tampil wajib diisi.',
            'maintenance_note.required_if' => 'Pesan pemberitahuan wajib diisi saat mode pengembangan aktif.',
            'logo_url.required_without' => 'Logo aplikasi wajib diunggah atau diisi URL/path-nya.',
            'logo_file.required_without' => 'Logo aplikasi wajib diunggah atau diisi URL/path-nya.',
            'logo_file.mimes' => 'Format gambar harus JPG, PNG, WebP, GIF, BMP, atau SVG.',
            'logo_file.max' => 'Ukuran file logo maksimal 5 MB.',
        ]);

        $logoPath = $validated['logo_url'] ?? $existing->logo;

        if ($request->hasFile('logo_file')) {
            $this->deleteStoredLogo($existing->logo);
            $logoPath = $this->storeOptimizedLogo($request->file('logo_file'));
        }

        DB::table('portal_aplikasi')->where('id', $id)->update([
            'name' => $validated['name'],
            'category' => $validated['category'],
            'description' => $validated['description'],
            'url' => $validated['url'],
            'logo' => $logoPath,
            'external' => $request->boolean('external'),
            'is_active' => $request->boolean('is_active'),
            'is_maintenance' => $request->boolean('is_maintenance'),
            'maintenance_note' => $request->boolean('is_maintenance') ? ($validated['maintenance_note'] ?? null) : null,
            'urutan' => $validated['urutan'],
            'updated_at' => now(),
        ]);

        return back()->with('success', 'Aplikasi portal berhasil diperbarui.');
    }

    public function toggleActive(Request $request, int $id): RedirectResponse
    {
        $this->authorizeSuperAdmin($request);

        $existing = DB::table('portal_aplikasi')->where('id', $id)->first();
        abort_unless((bool) $existing, 404);

        DB::table('portal_aplikasi')->where('id', $id)->update([
            'is_active' => !((bool) $existing->is_active),
            'updated_at' => now(),
        ]);

        return back()->with('success', 'Status tampilan aplikasi diperbarui.');
    }

    public function toggleMaintenance(Request $request, int $id): RedirectResponse
    {
        $this->authorizeSuperAdmin($request);

        $existing = DB::table('portal_aplikasi')->where('id', $id)->first();
        abort_unless((bool) $existing, 404);

        DB::table('portal_aplikasi')->where('id', $id)->update([
            'is_maintenance' => !((bool) $existing->is_maintenance),
            'updated_at' => now(),
        ]);

        return back()->with('success', 'Status pengembangan aplikasi diperbarui.');
    }

    public function destroy(Request $request, int $id): RedirectResponse
    {
        $this->authorizeSuperAdmin($request);

        $existing = DB::table('portal_aplikasi')->where('id', $id)->first();
        if ($existing) {
            $this->deleteStoredLogo($existing->logo);
            DB::table('portal_aplikasi')->where('id', $id)->delete();
        }

        return back()->with('success', 'Aplikasi portal berhasil dihapus.');
    }
}

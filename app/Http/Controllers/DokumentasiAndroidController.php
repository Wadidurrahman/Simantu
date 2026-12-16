<?php

namespace App\Http\Controllers;

use App\Services\GoogleDriveService;
use Barryvdh\DomPDF\Facade\Pdf;
use Illuminate\Database\Query\Builder;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Throwable;
use ZipArchive;

class DokumentasiAndroidController extends Controller
{
    public function index(Request $request)
    {
        $user = $request->user();
        $tahun = (int) session('tahun_aktif', now()->year);

        $query = $this->baseLaporanQuery($user)
            ->whereYear('l.tanggal_laporan', $tahun)
            ->select(
                'l.id',
                'l.penugasan_id',
                'l.translok_alokasi_id',
                DB::raw('CASE WHEN l.translok_alokasi_id IS NOT NULL THEN 1 ELSE 0 END as is_translok'),
                'l.catatan',
                'l.dilaporkan_oleh',
                'l.tanggal_laporan',
                DB::raw('COALESCE(k.id, kt.id) as kegiatan_id'),
                DB::raw('COALESCE(k.nama_kegiatan, kt.ur_giat, tm.uraian, "Kegiatan Translok") as nama_kegiatan'),
                DB::raw('COALESCE(k.uraian_kegiatan, tm.uraian) as uraian_kegiatan'),
                'k.lokasi as lokasi',
                DB::raw('COALESCE(k.tanggal_mulai, ta.tanggal_mulai, kt.tanggal_mulai) as tanggal_mulai'),
                DB::raw('COALESCE(k.tanggal_selesai, ta.tanggal_selesai, kt.tanggal_selesai) as tanggal_selesai'),
                DB::raw('COALESCE(t.id, tt.id) as tim_id'),
                DB::raw('COALESCE(t.nama_tim, tt.nama_tim) as nama_tim'),
                'u.name as nama_pelapor',
                'u.nip as nip_pelapor'
            );

        $laporanList = $query->orderByDesc('l.tanggal_laporan')->get();
        $laporanIds = $laporanList->pluck('id')->all();

        $dokumenByLaporan = empty($laporanIds)
            ? collect()
            : DB::table('tb_dokumen_kegiatan')
                ->whereIn('laporan_kegiatan_id', $laporanIds)
                ->select(
                    'id',
                    'laporan_kegiatan_id',
                    'nama_file',
                    'mime_type',
                    'ukuran_file',
                    'latitude',
                    'longitude',
                    'created_at'
                )
                ->orderBy('id')
                ->get()
                ->groupBy('laporan_kegiatan_id');

        $laporans = $laporanList->map(function ($item) use ($dokumenByLaporan) {
            $docs = ($dokumenByLaporan->get($item->id) ?? collect())->map(function ($doc) {
                return [
                    'id' => $doc->id,
                    'nama_file' => $doc->nama_file,
                    'mime_type' => $doc->mime_type,
                    'ukuran_file' => (int) $doc->ukuran_file,
                    'latitude' => $doc->latitude,
                    'longitude' => $doc->longitude,
                    'is_pdf' => str_contains(strtolower((string) $doc->mime_type), 'pdf'),
                    'preview_url' => route('laporan.dokumentasi-android.download', ['id' => $doc->id, 'inline' => 1]),
                    'download_url' => route('laporan.dokumentasi-android.download', ['id' => $doc->id]),
                ];
            })->values();

            return [
                'id' => $item->id,
                'is_translok' => (bool) $item->is_translok,
                'catatan' => $item->catatan,
                'tanggal_laporan' => $item->tanggal_laporan,
                'kegiatan_id' => $item->kegiatan_id,
                'nama_kegiatan' => $item->nama_kegiatan,
                'uraian_kegiatan' => $item->uraian_kegiatan,
                'lokasi' => $item->lokasi,
                'tanggal_mulai' => $item->tanggal_mulai,
                'tanggal_selesai' => $item->tanggal_selesai,
                'tim_id' => $item->tim_id,
                'nama_tim' => $item->nama_tim,
                'nama_pelapor' => $item->nama_pelapor,
                'nip_pelapor' => $item->nip_pelapor,
                'dokumen' => $docs,
                'zip_url' => route('laporan.dokumentasi-android.zip', $item->id),
                'pdf_url' => route('laporan.dokumentasi-android.pdf', $item->id),
            ];
        })->values();

        $timOptions = DB::table('tb_tim')
            ->where('tahun', (string) $tahun)
            ->orderBy('kd_tim')
            ->orderBy('nama_tim')
            ->get(['id', 'kd_tim', 'nama_tim']);

        return Inertia::render('Laporan/DokumentasiAndroid', [
            'laporans' => $laporans,
            'timOptions' => $timOptions,
            'tahunAktif' => $tahun,
        ]);
    }

    public function downloadFile(Request $request, $id)
    {
        $query = DB::table('tb_dokumen_kegiatan as d')
            ->join('tb_laporan_kegiatan as l', 'l.id', '=', 'd.laporan_kegiatan_id')
            ->leftJoin('tb_penugasan as p', 'p.id', '=', 'l.penugasan_id')
            ->leftJoin('tb_kegiatan as k', 'k.id', '=', 'p.kegiatan_id')
            ->leftJoin('tb_translok_alokasi as ta', 'ta.id', '=', 'l.translok_alokasi_id')
            ->leftJoin('tb_translok_master as tm', 'tm.id', '=', 'ta.translok_master_id')
            ->leftJoin('tb_kegiatan_translok as kt', 'kt.id', '=', DB::raw('COALESCE(ta.kegiatan_id, tm.kegiatan_id)'))
            ->where('d.id', $id)
            ->select('d.id', 'd.nama_file', 'd.path_file', 'd.mime_type');

        $this->terapkanHakAkses($query, $request->user());
        $dokumen = $query->first();

        abort_if(! $dokumen, 404, 'Dokumen tidak ditemukan.');

        try {
            $stream = app(GoogleDriveService::class)->download($dokumen->path_file);
            $namaFile = $this->sanitizeFilename($dokumen->nama_file ?: "dokumen_{$dokumen->id}");
            $disposition = $request->boolean('inline') ? 'inline' : 'attachment';

            return response()->stream(function () use ($stream) {
                echo $stream->getBody()->getContents();
            }, 200, [
                'Content-Type' => $dokumen->mime_type ?: 'application/octet-stream',
                'Content-Disposition' => "{$disposition}; filename=\"{$namaFile}\"",
                'Cache-Control' => 'private, max-age=300',
            ]);
        } catch (Throwable $e) {
            report($e);
            abort(502, 'Gagal mengambil file dari Google Drive: ' . $e->getMessage());
        }
    }

    public function exportPdf(Request $request, $laporanId)
    {
        $laporan = $this->baseLaporanQuery($request->user())
            ->where('l.id', $laporanId)
            ->select(
                'l.*',
                DB::raw('CASE WHEN l.translok_alokasi_id IS NOT NULL THEN 1 ELSE 0 END as is_translok'),
                DB::raw('COALESCE(k.nama_kegiatan, kt.ur_giat, tm.uraian, "Kegiatan Translok") as nama_kegiatan'),
                DB::raw('COALESCE(k.uraian_kegiatan, tm.uraian) as uraian_kegiatan'),
                'k.lokasi as lokasi',
                DB::raw('COALESCE(k.tanggal_mulai, ta.tanggal_mulai, kt.tanggal_mulai) as tanggal_mulai'),
                DB::raw('COALESCE(k.tanggal_selesai, ta.tanggal_selesai, kt.tanggal_selesai) as tanggal_selesai'),
                DB::raw('COALESCE(t.nama_tim, tt.nama_tim) as nama_tim'),
                'u.name as nama_pelapor',
                'u.nip as nip_pelapor'
            )
            ->first();

        abort_if(! $laporan, 404, 'Laporan tidak ditemukan.');

        $dokumenRaw = DB::table('tb_dokumen_kegiatan')
            ->where('laporan_kegiatan_id', $laporanId)
            ->orderBy('id')
            ->get();

        $drive = $dokumenRaw->isNotEmpty() ? app(GoogleDriveService::class) : null;
        $fotos = [];

        foreach ($dokumenRaw as $doc) {
            if (! str_starts_with(strtolower((string) $doc->mime_type), 'image/')) {
                continue;
            }

            try {
                $rawBytes = $drive->download($doc->path_file)->getBody()->getContents();
                $fotos[] = [
                    'nama_file' => $doc->nama_file,
                    'latitude' => $doc->latitude,
                    'longitude' => $doc->longitude,
                    'data_uri' => 'data:' . ($doc->mime_type ?: 'image/jpeg') . ';base64,' . base64_encode($rawBytes),
                ];
            } catch (Throwable $e) {
                report($e);
            }
        }

        $pdf = Pdf::loadView('cetak.laporan_android', [
            'laporan' => $laporan,
            'fotos' => $fotos,
        ])->setPaper('a4', 'portrait');

        $slug = $this->slugify($laporan->nama_kegiatan ?: 'laporan');
        $filename = "Laporan_Kegiatan_{$slug}_{$laporan->id}.pdf";

        return $request->boolean('inline')
            ? $pdf->stream($filename)
            : $pdf->download($filename);
    }

    public function downloadZip(Request $request, $laporanId)
    {
        $laporan = $this->baseLaporanQuery($request->user())
            ->where('l.id', $laporanId)
            ->select(
                'l.id',
                DB::raw('COALESCE(k.nama_kegiatan, kt.ur_giat, tm.uraian, "Kegiatan_Translok") as nama_kegiatan')
            )
            ->first();

        abort_if(! $laporan, 404, 'Laporan tidak ditemukan.');

        $dokumens = DB::table('tb_dokumen_kegiatan')
            ->where('laporan_kegiatan_id', $laporanId)
            ->orderBy('id')
            ->get();

        abort_if($dokumens->isEmpty(), 404, 'Tidak ada file dokumentasi pada laporan ini.');

        $tmpZip = tempnam(sys_get_temp_dir(), 'simantu_zip_');
        $zip = new ZipArchive();
        abort_if($zip->open($tmpZip, ZipArchive::OVERWRITE) !== true, 500, 'Gagal membuat arsip ZIP.');

        $drive = app(GoogleDriveService::class);
        foreach ($dokumens as $idx => $doc) {
            try {
                $content = $drive->download($doc->path_file)->getBody()->getContents();
                $safeName = sprintf(
                    '%02d_%s',
                    $idx + 1,
                    preg_replace('/[^A-Za-z0-9._-]+/', '_', $doc->nama_file ?: "foto_{$doc->id}.jpg")
                );
                $zip->addFromString($safeName, $content);
            } catch (Throwable $e) {
                report($e);
            }
        }
        $zip->close();

        $slug = $this->slugify($laporan->nama_kegiatan ?: 'kegiatan');
        $zipName = "Dokumentasi_{$slug}.zip";

        return response()->download($tmpZip, $zipName)->deleteFileAfterSend(true);
    }

    private function baseLaporanQuery($user): Builder
    {
        $query = DB::table('tb_laporan_kegiatan as l')
            ->leftJoin('tb_penugasan as p', 'p.id', '=', 'l.penugasan_id')
            ->leftJoin('tb_kegiatan as k', 'k.id', '=', 'p.kegiatan_id')
            ->leftJoin('tb_tim as t', 't.id', '=', 'k.tim_id')
            ->leftJoin('tb_translok_alokasi as ta', 'ta.id', '=', 'l.translok_alokasi_id')
            ->leftJoin('tb_translok_master as tm', 'tm.id', '=', 'ta.translok_master_id')
            ->leftJoin('tb_kegiatan_translok as kt', 'kt.id', '=', DB::raw('COALESCE(ta.kegiatan_id, tm.kegiatan_id)'))
            ->leftJoin('tb_tim as tt', 'tt.id', '=', DB::raw('COALESCE(tm.tim_id, kt.tim_id)'))
            ->join('users as u', 'u.id', '=', 'l.dilaporkan_oleh');

        $this->terapkanHakAkses($query, $user);

        return $query;
    }

    private function terapkanHakAkses(Builder $query, $user): void
    {
        if (in_array($user->role, ['super_admin', 'admin', 'pimpinan', 'operator'], true)) {
            return;
        }

        if ($user->role === 'ketua_tim') {
            $query->where(function ($q) use ($user) {
                $q->where('p.ditugaskan_kepada', $user->id)
                    ->orWhere('ta.pegawai_id', $user->id)
                    ->orWhereExists(function ($sub) use ($user) {
                        $sub->select(DB::raw(1))
                            ->from('tb_tim as tim_akses')
                            ->whereColumn('tim_akses.id', DB::raw('COALESCE(k.tim_id, tm.tim_id, kt.tim_id)'))
                            ->where('tim_akses.ketua_id', $user->id);
                    });
            });

            return;
        }

        $query->where(function ($q) use ($user) {
            $q->where('p.ditugaskan_kepada', $user->id)
                ->orWhere('ta.pegawai_id', $user->id);
        });
    }

    private function sanitizeFilename(string $filename): string
    {
        return str_replace(["\r", "\n", '"'], '', $filename);
    }

    private function slugify(string $text): string
    {
        return preg_replace('/[^A-Za-z0-9_-]+/', '_', $text);
    }
}
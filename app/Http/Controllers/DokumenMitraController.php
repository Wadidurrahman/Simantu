<?php

namespace App\Http\Controllers;

use Carbon\Carbon;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Inertia\Inertia;
use Inertia\Response;
use PhpOffice\PhpWord\TemplateProcessor;
use Symfony\Component\HttpFoundation\BinaryFileResponse;

class DokumenMitraController extends Controller
{
    public function index(Request $request): Response
    {
        $this->otorisasiLihat($request);

        $pengguna = $request->user();
        $tahun = $this->tahunAktif($request);
        $bulan = (int) $request->input('bulan', now('Asia/Jakarta')->month);

        abort_unless($bulan >= 1 && $bulan <= 12, 422);

        return Inertia::render('DokumenMitra/Index', [
            'items' => $this->ambilDataKemitraan($request, $tahun, $bulan),
            'ppk' => $this->ambilDataPpk($tahun),
            'tahun' => $tahun,
            'bulan' => sprintf('%02d', $bulan),
            'canEdit' => in_array($pengguna->role, ['super_admin', 'operator', 'ketua_tim'], true),
        ]);
    }

    public function simpanPenyesuaian(Request $request): RedirectResponse
    {
        $pengguna = $request->user();
        abort_unless(
            $pengguna->status === 'aktif' &&
            in_array($pengguna->role, ['super_admin', 'operator', 'ketua_tim'], true),
            403
        );

        $data = $request->validate([
            'alokasi_ids' => ['required', 'array', 'min:1'],
            'alokasi_ids.*' => ['integer'],
            'jobdesk_map' => ['nullable', 'array'],
            'nomor_kontrak' => ['nullable', 'string', 'max:100'],
            'tanggal_kontrak' => ['nullable', 'date_format:Y-m-d'],
            'nomor_bast' => ['nullable', 'string', 'max:100'],
            'tanggal_bast' => ['nullable', 'date_format:Y-m-d'],
        ]);

        $tabel = $this->tabelKemitraan();
        abort_unless((bool) $tabel, 404);

        DB::transaction(function () use ($data, $tabel) {
            foreach ($data['alokasi_ids'] as $id) {
                $payload = [
                    'nomor_kontrak' => $data['nomor_kontrak'] ?? null,
                    'tanggal_kontrak' => $data['tanggal_kontrak'] ?? null,
                    'nomor_bast' => $data['nomor_bast'] ?? null,
                    'tanggal_bast' => $data['tanggal_bast'] ?? null,
                    'updated_at' => now(),
                ];

                if (isset($data['jobdesk_map'][$id]) && Schema::hasColumn($tabel, 'jobdesk')) {
                    $payload['jobdesk'] = $data['jobdesk_map'][$id];
                }

                DB::table($tabel)->where('id', $id)->update($payload);
            }
        });

        return back()->with('success', 'Penyesuaian kontrak mitra & BAST berhasil disimpan.');
    }

    public function cetak(Request $request, int $id_a)
    {
        $this->otorisasiLihat($request);

        $tabel = $this->tabelKemitraan();
        abort_unless((bool) $tabel, 404);

        $row = DB::table($tabel)->where('id', $id_a)->first();
        abort_unless($row, 404);

        $request->merge([
            'jenis' => 'bast',
            'mode' => 'kegiatan',
            'mitra_id' => $row->mitra_id ?? $row->user_id ?? 0,
            'alokasi_id' => $id_a,
            'bulan' => (int) ($row->bulan ?? now('Asia/Jakarta')->month),
        ]);

        return $this->cetakDokumen($request);
    }

    public function cetakDokumen(Request $request)
    {
        $this->otorisasiLihat($request);

        return view('cetak.dokumen_mitra', $this->siapkanPayloadDokumen($request));
    }

    public function exportWord(Request $request): BinaryFileResponse
    {
        $this->otorisasiLihat($request);

        $dokumen = $this->siapkanPayloadDokumen($request);

        $templateKontrak = storage_path('app/templates/template_kontrak_mitra.docx');
        $templateBast = storage_path('app/templates/template_bast.docx');

        $templateFile = ($dokumen['jenis'] === 'kontrak' && file_exists($templateKontrak))
            ? $templateKontrak
            : $templateBast;

        abort_unless(file_exists($templateFile), 404, 'File template_bast.docx tidak ditemukan di storage/app/templates/.');

        $template = new TemplateProcessor($templateFile);
        $carbonTanggal = Carbon::parse($dokumen['tanggal_surat'])->locale('id');

        $nomorSurat = $dokumen['jenis'] === 'kontrak'
            ? ($dokumen['nomor_kontrak'] ?: '..../35740/SPK/....')
            : ($dokumen['nomor_bast'] ?: '..../35740/BAST/....');

        $template->setValues([
            'nomor_surat' => $nomorSurat,
            'hari_surat' => $carbonTanggal->translatedFormat('l'),
            'tanggal_surat' => $carbonTanggal->translatedFormat('d F Y'),
            'bulan_surat' => $carbonTanggal->translatedFormat('F'),
            'tahun_surat' => $carbonTanggal->format('Y'),
            'ppk_nama' => $dokumen['ppk']['nama'],
            'ppk_nip' => $dokumen['ppk']['nip'],
            'ppk_jabatan' => $dokumen['ppk']['jabatan'],
            'mitra_nama' => $dokumen['mitra']['nama'],
            'mitra_nik' => $dokumen['mitra']['nik'],
            'mitra_alamat' => $dokumen['mitra']['alamat'],
            'mitra_rekening' => $dokumen['mitra']['no_rekening'],
            'total_honor' => number_format($dokumen['total_honor'], 0, ',', '.'),
        ]);

        $rows = [];
        foreach ($dokumen['rincian'] as $idx => $item) {
            $rows[] = [
                'no' => $idx + 1,
                'nama_kegiatan' => $item['nama_kegiatan'],
                'jobdesk' => $item['jobdesk'] ?: '-',
                'volume' => $item['volume'],
                'satuan' => $item['satuan'],
                'rate' => number_format($item['rate'], 0, ',', '.'),
                'subtotal' => number_format($item['subtotal'], 0, ',', '.'),
            ];
        }

        try {
            $template->cloneRowAndSetValues('no', $rows);
        } catch (\Throwable $e) {
            $pertama = $rows[0] ?? [];
            $template->setValues([
                'no' => '1',
                'nama_kegiatan' => collect($rows)->pluck('nama_kegiatan')->implode(', '),
                'jobdesk' => collect($rows)->pluck('jobdesk')->implode("\n"),
                'volume' => $pertama['volume'] ?? '',
                'satuan' => $pertama['satuan'] ?? '',
                'rate' => $pertama['rate'] ?? '',
                'subtotal' => number_format($dokumen['total_honor'], 0, ',', '.'),
            ]);
        }

        $namaFile = strtoupper($dokumen['jenis']) . '_' . preg_replace('/[^A-Za-z0-9]/', '_', $dokumen['mitra']['nama']) . '.docx';
        $outputPath = storage_path('app/' . $namaFile);

        $template->saveAs($outputPath);

        return response()->download($outputPath, $namaFile)->deleteFileAfterSend(true);
    }

    private function siapkanPayloadDokumen(Request $request): array
    {
        $data = $request->validate([
            'jenis' => ['required', 'in:kontrak,bast'],
            'mode' => ['required', 'in:kegiatan,bulanan'],
            'mitra_id' => ['required', 'integer'],
            'alokasi_id' => ['nullable', 'integer'],
            'bulan' => ['required', 'integer', 'between:1,12'],
        ]);

        $tahun = $this->tahunAktif($request);
        $semuaItem = collect($this->ambilDataKemitraan($request, $tahun, (int) $data['bulan']))
            ->where('mitra_id', (int) $data['mitra_id']);

        if ($data['mode'] === 'kegiatan' && !empty($data['alokasi_id'])) {
            $semuaItem = $semuaItem->where('id', (int) $data['alokasi_id']);
        }

        $rincian = $semuaItem->values()->all();
        abort_if(empty($rincian), 404);

        $pertama = $rincian[0];

        return [
            'jenis' => $data['jenis'],
            'mode' => $data['mode'],
            'tahun' => $tahun,
            'bulan' => (int) $data['bulan'],
            'ppk' => $this->ambilDataPpk($tahun),
            'mitra' => [
                'id' => $pertama['mitra_id'],
                'nama' => $pertama['nama_mitra'],
                'nik' => $pertama['nik'] ?? '-',
                'alamat' => $pertama['alamat'] ?? 'Kota Probolinggo',
                'no_rekening' => $pertama['no_rekening'] ?? '-',
            ],
            'nomor_kontrak' => $pertama['nomor_kontrak'],
            'nomor_bast' => $pertama['nomor_bast'],
            'tanggal_surat' => $data['jenis'] === 'kontrak'
                ? ($pertama['tanggal_kontrak'] ?: now('Asia/Jakarta')->toDateString())
                : ($pertama['tanggal_bast'] ?: now('Asia/Jakarta')->toDateString()),
            'rincian' => $rincian,
            'total_honor' => array_sum(array_column($rincian, 'subtotal')),
        ];
    }

    private function ambilDataKemitraan(Request $request, int $tahun, int $bulan): array
    {
        $tabel = $this->tabelKemitraan();
        if (!$tabel) {
            return [];
        }

        $pengguna = $request->user();
        $kolomMitra = Schema::hasColumn($tabel, 'mitra_id') ? 'mitra_id' : 'user_id';
        $kolomKegiatan = Schema::hasColumn($tabel, 'kegiatan_id') ? 'kegiatan_id' : 'honor_master_id';
        $tabelMaster = Schema::hasTable('tb_kegiatan_translok') ? 'tb_kegiatan_translok' : 'tb_honor_master';

        $query = DB::table($tabel . ' as a')
            ->join($tabelMaster . ' as m', 'm.id', '=', 'a.' . $kolomKegiatan)
            ->join('users as u', 'u.id', '=', 'a.' . $kolomMitra)
            ->leftJoin('tb_tim as t', 't.id', '=', 'm.tim_id')
            ->where('m.tahun', (string) $tahun);

        if (Schema::hasColumn($tabel, 'bulan')) {
            $query->where('a.bulan', $bulan);
        } elseif (Schema::hasColumn($tabelMaster, 'bulan')) {
            $query->where('m.bulan', $bulan);
        }

        if ($pengguna->role === 'ketua_tim') {
            $query->where('t.ketua_id', $pengguna->id);
        }

        $kolomNamaKegiatan = Schema::hasColumn($tabelMaster, 'nama_kegiatan') ? 'nama_kegiatan' : 'uraian';
        $kolomRate = Schema::hasColumn($tabelMaster, 'rate') ? 'rate' : 'honor';

        return $query
            ->orderBy('u.name')
            ->get([
                'a.id',
                "a.{$kolomMitra} as mitra_id",
                'a.volume',
                Schema::hasColumn($tabel, 'jobdesk') ? 'a.jobdesk' : DB::raw("'' as jobdesk"),
                Schema::hasColumn($tabel, 'nomor_kontrak') ? 'a.nomor_kontrak' : DB::raw('null as nomor_kontrak'),
                Schema::hasColumn($tabel, 'tanggal_kontrak') ? 'a.tanggal_kontrak' : DB::raw('null as tanggal_kontrak'),
                Schema::hasColumn($tabel, 'nomor_bast') ? 'a.nomor_bast' : DB::raw('null as nomor_bast'),
                Schema::hasColumn($tabel, 'tanggal_bast') ? 'a.tanggal_bast' : DB::raw('null as tanggal_bast'),
                'u.name as nama_mitra',
                Schema::hasColumn('users', 'nik') ? 'u.nik' : DB::raw("'-' as nik"),
                Schema::hasColumn('users', 'alamat') ? 'u.alamat' : DB::raw("'Kota Probolinggo' as alamat"),
                Schema::hasColumn('users', 'no_rekening') ? 'u.no_rekening' : DB::raw("'-' as no_rekening"),
                "m.{$kolomNamaKegiatan} as nama_kegiatan",
                Schema::hasColumn($tabelMaster, 'satuan') ? 'm.satuan' : DB::raw("'Dokumen' as satuan"),
                "m.{$kolomRate} as rate",
                't.nama_tim',
            ])
            ->map(function ($r) {
                $subtotal = (float) $r->volume * (float) $r->rate;

                return [
                    'id' => $r->id,
                    'mitra_id' => $r->mitra_id,
                    'nama_mitra' => $r->nama_mitra,
                    'nik' => $r->nik,
                    'alamat' => $r->alamat,
                    'no_rekening' => $r->no_rekening,
                    'nama_tim' => $r->nama_tim ?? '-',
                    'nama_kegiatan' => $r->nama_kegiatan,
                    'jobdesk' => $r->jobdesk ?? '',
                    'volume' => (int) $r->volume,
                    'satuan' => $r->satuan ?? 'Dokumen',
                    'rate' => (float) $r->rate,
                    'subtotal' => $subtotal,
                    'nomor_kontrak' => $r->nomor_kontrak,
                    'tanggal_kontrak' => $r->tanggal_kontrak,
                    'nomor_bast' => $r->nomor_bast,
                    'tanggal_bast' => $r->tanggal_bast,
                ];
            })
            ->all();
    }

    private function tabelKemitraan(): ?string
    {
        foreach (['tb_mitra_kemitraan', 'tb_kemitraan', 'tb_honor_alokasi', 'tb_kegiatan_mitra'] as $nama) {
            if (Schema::hasTable($nama)) {
                return $nama;
            }
        }
        return null;
    }

    private function ambilDataPpk(int $tahun): array
    {
        $row = Schema::hasTable('master_tahun')
            ? DB::table('master_tahun')->where('tahun', (string) $tahun)->first()
            : null;

        return [
            'nama' => $row->ppk_nama ?? 'Pejabat Pembuat Komitmen',
            'nip' => $row->ppk_nip ?? '-',
            'jabatan' => $row->ppk_jabatan ?? 'Pejabat Pembuat Komitmen BPS Kota Probolinggo',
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
            in_array($request->user()->role, ['super_admin', 'pimpinan', 'operator', 'ketua_tim'], true),
            403
        );
    }
}

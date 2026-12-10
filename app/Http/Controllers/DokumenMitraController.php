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
                $payload = ['updated_at' => now('Asia/Jakarta')];

                if (Schema::hasColumn($tabel, 'nomor_kontrak')) {
                    $payload['nomor_kontrak'] = $data['nomor_kontrak'] ?? null;
                }
                if (Schema::hasColumn($tabel, 'tanggal_kontrak')) {
                    $payload['tanggal_kontrak'] = $data['tanggal_kontrak'] ?? null;
                }
                if (Schema::hasColumn($tabel, 'nomor_bast')) {
                    $payload['nomor_bast'] = $data['nomor_bast'] ?? null;
                } elseif (Schema::hasColumn($tabel, 'no_bast')) {
                    $payload['no_bast'] = $data['nomor_bast'] ?? null;
                }
                if (Schema::hasColumn($tabel, 'tanggal_bast')) {
                    $payload['tanggal_bast'] = $data['tanggal_bast'] ?? null;
                } elseif (Schema::hasColumn($tabel, 'tgl_bast')) {
                    $payload['tgl_bast'] = $data['tanggal_bast'] ?? null;
                }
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

        $tahun = (int) ($row->tahun ?? $this->tahunAktif($request));
        $bulan = (int) ($row->bulan ?? now('Asia/Jakarta')->month);
        $petugasKey = !empty($row->mitra_id) ? 'mitra_' . $row->mitra_id : 'user_' . ($row->user_id ?? 0);

        $simpanMetadata = [];
        if ($request->filled('no_spt') && Schema::hasColumn($tabel, 'no_spt')) {
            $simpanMetadata['no_spt'] = $request->input('no_spt');
        }
        if ($request->filled('tgl_spt') && Schema::hasColumn($tabel, 'tgl_spt')) {
            $simpanMetadata['tgl_spt'] = $request->input('tgl_spt');
        }
        if ($request->filled('tgl_bast')) {
            if (Schema::hasColumn($tabel, 'tgl_bast')) {
                $simpanMetadata['tgl_bast'] = $request->input('tgl_bast');
            }
            if (Schema::hasColumn($tabel, 'tanggal_bast')) {
                $simpanMetadata['tanggal_bast'] = $request->input('tgl_bast');
            }
        }

        if (!empty($simpanMetadata)) {
            $simpanMetadata['updated_at'] = now('Asia/Jakarta');
            $queryUpdate = DB::table($tabel);

            if (Schema::hasColumn($tabel, 'tahun')) {
                $queryUpdate->where('tahun', $tahun);
            }
            if (Schema::hasColumn($tabel, 'bulan')) {
                $queryUpdate->where('bulan', $bulan);
            }

            if (!empty($row->mitra_id) && Schema::hasColumn($tabel, 'mitra_id')) {
                $queryUpdate->where('mitra_id', $row->mitra_id);
            } elseif (!empty($row->user_id) && Schema::hasColumn($tabel, 'user_id')) {
                $queryUpdate->where('user_id', $row->user_id);
            } else {
                $queryUpdate->where('id', $id_a);
            }

            $queryUpdate->update($simpanMetadata);
        }

        $request->merge([
            'jenis' => $request->input('jenis', 'bast'),
            'mode' => $request->input('mode', 'bulanan'),
            'petugas_key' => $petugasKey,
            'mitra_id' => $row->mitra_id ?? $row->user_id ?? 0,
            'alokasi_id' => $id_a,
            'tahun' => $tahun,
            'bulan' => $bulan,
        ]);

        if ($request->input('format') === 'docx') {
            return $this->exportWord($request);
        }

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

        abort_unless(file_exists($templateFile), 404, 'File template dokumen (.docx) tidak ditemukan di storage/app/templates/.');

        $template = new TemplateProcessor($templateFile);
        $carbonTanggal = Carbon::parse($dokumen['tanggal_surat'])->locale('id');

        $nomorSurat = $dokumen['jenis'] === 'kontrak'
            ? ($dokumen['nomor_kontrak'] ?: '..../35740/SPK/....')
            : ($dokumen['nomor_bast'] ?: '..../35740/BAST/....');

        $template->setValues([
            'nomor_surat' => $nomorSurat,
            'no_spt' => $dokumen['no_spt'] ?: '..../35740/SPT/....',
            'tgl_spt' => $dokumen['tgl_spt'] ? Carbon::parse($dokumen['tgl_spt'])->locale('id')->translatedFormat('d F Y') : '-',
            'hari_surat' => $dokumen['hari'] ?: $carbonTanggal->translatedFormat('l'),
            'hari' => $dokumen['hari'] ?: $carbonTanggal->translatedFormat('l'),
            'tanggalindo' => $dokumen['tanggalindo'] ?: $this->terbilangTanggal((int) $carbonTanggal->format('j')),
            'tanggal_surat' => $carbonTanggal->translatedFormat('d F Y'),
            'bulan_surat' => $dokumen['ur_bulan'] ?: $carbonTanggal->translatedFormat('F'),
            'ur_bulan' => $dokumen['ur_bulan'] ?: $carbonTanggal->translatedFormat('F'),
            'tahun_surat' => $carbonTanggal->format('Y'),
            'nm_katim' => $dokumen['nm_katim'] ?: '-',
            'ppk_nama' => $dokumen['ppk']['nama'],
            'nm_ppk' => $dokumen['ppk']['nama'],
            'ppk_nip' => $dokumen['ppk']['nip'],
            'nip_ppk' => $dokumen['ppk']['nip'],
            'ppk_jabatan' => $dokumen['ppk']['jabatan'],
            'mitra_nama' => $dokumen['mitra']['nama'],
            'nama_mitra' => $dokumen['mitra']['nama'],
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
                'ur_giat' => $item['nama_kegiatan'],
                'jobdesk' => $item['jobdesk'] ?: '-',
                'volume' => $item['volume'],
                'vol' => $item['volume'],
                'satuan' => $item['satuan'],
                'rate' => number_format($item['rate'], 0, ',', '.'),
                'hr_satuan' => number_format($item['rate'], 0, ',', '.'),
                'subtotal' => number_format($item['subtotal'], 0, ',', '.'),
                'jml_hr' => number_format($item['subtotal'], 0, ',', '.'),
            ];
        }

        try {
            $template->cloneRowAndSetValues('no', $rows);
        } catch (\Throwable $e) {
            $pertama = $rows[0] ?? [];
            $template->setValues([
                'no' => '1',
                'nama_kegiatan' => collect($rows)->pluck('nama_kegiatan')->implode(', '),
                'ur_giat' => collect($rows)->pluck('nama_kegiatan')->implode(', '),
                'jobdesk' => collect($rows)->pluck('jobdesk')->implode("\n"),
                'volume' => $pertama['volume'] ?? '',
                'vol' => $pertama['volume'] ?? '',
                'satuan' => $pertama['satuan'] ?? '',
                'rate' => $pertama['rate'] ?? '',
                'hr_satuan' => $pertama['rate'] ?? '',
                'subtotal' => number_format($dokumen['total_honor'], 0, ',', '.'),
                'jml_hr' => number_format($dokumen['total_honor'], 0, ',', '.'),
            ]);
        }

        $safeNama = trim((string) preg_replace('/[^A-Za-z0-9]+/', '_', $dokumen['mitra']['nama']), '_') ?: 'MITRA';
        $namaFile = strtoupper($dokumen['jenis']) . '_' . $safeNama . '_' . now('Asia/Jakarta')->format('YmdHis') . '.docx';
        $outputPath = storage_path('app/' . $namaFile);

        $template->saveAs($outputPath);

        return response()->download($outputPath, $namaFile)->deleteFileAfterSend(true);
    }

    private function siapkanPayloadDokumen(Request $request): array
    {
        $data = $request->validate([
            'jenis' => ['required', 'in:kontrak,bast'],
            'mode' => ['required', 'in:kegiatan,bulanan'],
            'petugas_key' => ['nullable', 'string'],
            'mitra_id' => ['nullable', 'integer'],
            'alokasi_id' => ['nullable', 'integer'],
            'tahun' => ['nullable', 'integer'],
            'bulan' => ['required', 'integer', 'between:1,12'],
            'no_spt' => ['nullable', 'string'],
            'tgl_spt' => ['nullable', 'string'],
            'hari' => ['nullable', 'string'],
            'tanggalindo' => ['nullable', 'string'],
            'ur_bulan' => ['nullable', 'string'],
            'tgl_bast' => ['nullable', 'string'],
            'nm_katim' => ['nullable', 'string'],
            'nm_ppk' => ['nullable', 'string'],
            'nip_ppk' => ['nullable', 'string'],
        ]);

        $tahun = !empty($data['tahun']) ? (int) $data['tahun'] : $this->tahunAktif($request);
        $semuaItem = collect($this->ambilDataKemitraan($request, $tahun, (int) $data['bulan']));

        if (!empty($data['petugas_key'])) {
            $semuaItem = $semuaItem->where('petugas_key', $data['petugas_key']);
        } elseif (!empty($data['mitra_id'])) {
            $semuaItem = $semuaItem->where('mitra_id', (int) $data['mitra_id']);
        }

        if ($data['mode'] === 'kegiatan' && !empty($data['alokasi_id'])) {
            $semuaItem = $semuaItem->where('id', (int) $data['alokasi_id']);
        }

        $rincian = $semuaItem->values()->all();
        abort_if(empty($rincian), 404);

        $pertama = $rincian[0];
        $ppk = $this->ambilDataPpk($tahun);

        if (!empty($data['nm_ppk'])) {
            $ppk['nama'] = $data['nm_ppk'];
        }
        if (!empty($data['nip_ppk'])) {
            $ppk['nip'] = $data['nip_ppk'];
        }

        $tanggalSurat = $data['jenis'] === 'kontrak'
            ? ($pertama['tanggal_kontrak'] ?: now('Asia/Jakarta')->toDateString())
            : ($data['tgl_bast'] ?: ($pertama['tanggal_bast'] ?: now('Asia/Jakarta')->toDateString()));

        return [
            'jenis' => $data['jenis'],
            'mode' => $data['mode'],
            'tahun' => $tahun,
            'bulan' => (int) $data['bulan'],
            'ppk' => $ppk,
            'mitra' => [
                'id' => $pertama['mitra_id'],
                'petugas_key' => $pertama['petugas_key'],
                'nama' => $pertama['nama_mitra'],
                'nik' => $pertama['nik'] ?? '-',
                'alamat' => $pertama['alamat'] ?? 'Kota Probolinggo',
                'no_rekening' => $pertama['no_rekening'] ?? '-',
            ],
            'nomor_kontrak' => $pertama['nomor_kontrak'],
            'nomor_bast' => $pertama['nomor_bast'],
            'no_spt' => $data['no_spt'] ?? ($pertama['no_spt'] ?? ''),
            'tgl_spt' => $data['tgl_spt'] ?? ($pertama['tgl_spt'] ?? ''),
            'hari' => $data['hari'] ?? '',
            'tanggalindo' => $data['tanggalindo'] ?? '',
            'ur_bulan' => $data['ur_bulan'] ?? '',
            'nm_katim' => $data['nm_katim'] ?? ($pertama['nama_ketua_tim'] ?? ''),
            'tanggal_surat' => $tanggalSurat,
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
        $tabelMaster = Schema::hasTable('tb_kegiatan_translok') ? 'tb_kegiatan_translok' : 'tb_honor_master';
        if (!Schema::hasTable($tabelMaster)) {
            return [];
        }

        $tabelMitra = $this->tabelMasterMitra();
        $hasMitraId = Schema::hasColumn($tabel, 'mitra_id');
        $hasUserId = Schema::hasColumn($tabel, 'user_id');

        $query = DB::table($tabel . ' as a')
            ->join($tabelMaster . ' as m', 'm.id', '=', 'a.kegiatan_id')
            ->leftJoin('tb_tim as t', 't.id', '=', 'm.tim_id')
            ->leftJoin('users as kt', 'kt.id', '=', 't.ketua_id');

        if ($hasUserId) {
            $query->leftJoin('users as u', 'u.id', '=', 'a.user_id');
        }

        if ($tabelMitra && $hasMitraId) {
            $query->leftJoin($tabelMitra . ' as mt', 'mt.id', '=', 'a.mitra_id');
        }

        if (Schema::hasColumn($tabel, 'status')) {
            $query->where('a.status', '!=', 'dibatalkan');
        }

        if (Schema::hasColumn($tabel, 'tahun')) {
            $query->where('a.tahun', $tahun);
        } elseif (Schema::hasColumn($tabelMaster, 'tahun')) {
            $query->where('m.tahun', (string) $tahun);
        }

        if (Schema::hasColumn($tabel, 'bulan')) {
            $query->where('a.bulan', $bulan);
        } elseif (Schema::hasColumn($tabelMaster, 'bulan')) {
            $query->where('m.bulan', $bulan);
        }

        if ($pengguna->role === 'ketua_tim') {
            $query->where('t.ketua_id', $pengguna->id);
        } elseif ($pengguna->role === 'mitra') {
            if ($tabelMitra && $hasMitraId && Schema::hasColumn($tabelMitra, 'user_id')) {
                $query->where('mt.user_id', $pengguna->id);
            } elseif ($hasUserId) {
                $query->where('a.user_id', $pengguna->id);
            }
        }

        $kolomNamaKegiatan = Schema::hasColumn($tabelMaster, 'ur_giat')
            ? 'ur_giat'
            : (Schema::hasColumn($tabelMaster, 'nama_kegiatan') ? 'nama_kegiatan' : 'uraian');

        $kolomRate = Schema::hasColumn($tabel, 'hr_satuan')
            ? 'a.hr_satuan'
            : (Schema::hasColumn($tabelMaster, 'hr_satuan') ? 'm.hr_satuan' : 'm.rate');

        $kolomVol = Schema::hasColumn($tabel, 'vol') ? 'a.vol' : 'a.volume';

        $kolomNamaMitra = ($tabelMitra && $hasMitraId && Schema::hasColumn($tabelMitra, 'nama'))
            ? ($hasUserId ? "COALESCE(mt.nama, u.name, 'Petugas')" : "COALESCE(mt.nama, 'Petugas')")
            : (($tabelMitra && $hasMitraId && Schema::hasColumn($tabelMitra, 'nama_mitra'))
                ? ($hasUserId ? "COALESCE(mt.nama_mitra, u.name, 'Petugas')" : "COALESCE(mt.nama_mitra, 'Petugas')")
                : ($hasUserId ? "COALESCE(u.name, 'Petugas')" : "'Petugas'"));

        $nipUserExpr = ($hasUserId && Schema::hasColumn('users', 'nip')) ? 'u.nip' : "'-'";
        $kolomNik = ($tabelMitra && $hasMitraId && Schema::hasColumn($tabelMitra, 'nik'))
            ? "COALESCE(mt.nik, mt.id_sobat, {$nipUserExpr}, '-')"
            : (($tabelMitra && $hasMitraId && Schema::hasColumn($tabelMitra, 'id_sobat'))
                ? "COALESCE(mt.id_sobat, {$nipUserExpr}, '-')"
                : "COALESCE({$nipUserExpr}, '-')");

        $kolomAlamat = ($tabelMitra && $hasMitraId && Schema::hasColumn($tabelMitra, 'alamat'))
            ? "COALESCE(mt.alamat, 'Kota Probolinggo')"
            : "'Kota Probolinggo'";

        $kolomRekening = ($tabelMitra && $hasMitraId && Schema::hasColumn($tabelMitra, 'no_rekening'))
            ? "COALESCE(mt.no_rekening, '-')"
            : "'-'";

        $kolomNomorBast = Schema::hasColumn($tabel, 'nomor_bast')
            ? 'a.nomor_bast'
            : (Schema::hasColumn($tabel, 'no_bast') ? 'a.no_bast' : DB::raw('null'));

        $kolomTanggalBast = Schema::hasColumn($tabel, 'tanggal_bast')
            ? 'a.tanggal_bast'
            : (Schema::hasColumn($tabel, 'tgl_bast') ? 'a.tgl_bast' : DB::raw('null'));

        return $query
            ->orderByRaw($kolomNamaMitra)
            ->orderBy('m.' . $kolomNamaKegiatan)
            ->get([
                'a.id',
                $hasMitraId ? 'a.mitra_id' : DB::raw('null as mitra_id'),
                $hasUserId ? 'a.user_id' : DB::raw('null as user_id'),
                DB::raw("{$kolomVol} as volume"),
                Schema::hasColumn($tabel, 'jobdesk') ? 'a.jobdesk' : (Schema::hasColumn($tabel, 'sebagai') ? 'a.sebagai as jobdesk' : DB::raw("'' as jobdesk")),
                Schema::hasColumn($tabel, 'nomor_kontrak') ? 'a.nomor_kontrak' : DB::raw('null as nomor_kontrak'),
                Schema::hasColumn($tabel, 'tanggal_kontrak') ? 'a.tanggal_kontrak' : DB::raw('null as tanggal_kontrak'),
                DB::raw("{$kolomNomorBast} as nomor_bast"),
                DB::raw("{$kolomTanggalBast} as tanggal_bast"),
                Schema::hasColumn($tabel, 'no_spt') ? 'a.no_spt' : DB::raw('null as no_spt'),
                Schema::hasColumn($tabel, 'tgl_spt') ? 'a.tgl_spt' : DB::raw('null as tgl_spt'),
                DB::raw("{$kolomNamaMitra} as nama_mitra"),
                DB::raw("{$kolomNik} as nik"),
                DB::raw("{$kolomAlamat} as alamat"),
                DB::raw("{$kolomRekening} as no_rekening"),
                "m.{$kolomNamaKegiatan} as nama_kegiatan",
                Schema::hasColumn($tabel, 'satuan') ? 'a.satuan' : (Schema::hasColumn($tabelMaster, 'satuan') ? 'm.satuan' : DB::raw("'Dokumen' as satuan")),
                DB::raw("{$kolomRate} as rate"),
                't.nama_tim',
                'kt.name as nama_ketua_tim',
            ])
            ->map(function ($r) {
                $subtotal = (float) $r->volume * (float) $r->rate;
                $petugasKey = !empty($r->mitra_id) ? 'mitra_' . $r->mitra_id : 'user_' . ($r->user_id ?? 0);

                return [
                    'id' => $r->id,
                    'petugas_key' => $petugasKey,
                    'mitra_id' => $r->mitra_id ?: $r->user_id,
                    'nama_mitra' => $r->nama_mitra,
                    'nik' => $r->nik,
                    'alamat' => $r->alamat,
                    'no_rekening' => $r->no_rekening,
                    'nama_tim' => $r->nama_tim ?? '-',
                    'nama_ketua_tim' => $r->nama_ketua_tim ?? '',
                    'nama_kegiatan' => $r->nama_kegiatan,
                    'jobdesk' => $r->jobdesk ?? '',
                    'volume' => (float) $r->volume,
                    'satuan' => $r->satuan ?? 'Dokumen',
                    'rate' => (float) $r->rate,
                    'subtotal' => $subtotal,
                    'nomor_kontrak' => $r->nomor_kontrak,
                    'tanggal_kontrak' => $r->tanggal_kontrak,
                    'nomor_bast' => $r->nomor_bast,
                    'tanggal_bast' => $r->tanggal_bast,
                    'no_spt' => $r->no_spt,
                    'tgl_spt' => $r->tgl_spt,
                ];
            })
            ->all();
    }

    private function tabelKemitraan(): ?string
    {
        foreach (['tb_kegiatan_petugas', 'tb_mitra_kemitraan', 'tb_kemitraan', 'tb_honor_alokasi', 'tb_kegiatan_mitra'] as $nama) {
            if (Schema::hasTable($nama)) {
                return $nama;
            }
        }
        return null;
    }

    private function tabelMasterMitra(): ?string
    {
        foreach (['tb_mitra', 'mitras', 'master_mitra'] as $nama) {
            if (Schema::hasTable($nama)) {
                return $nama;
            }
        }
        return null;
    }

    private function terbilangTanggal(int $angka): string
    {
        $satuan = ['', 'Satu', 'Dua', 'Tiga', 'Empat', 'Lima', 'Enam', 'Tujuh', 'Delapan', 'Sembilan', 'Sepuluh', 'Sebelas'];

        if ($angka < 12) {
            return $satuan[$angka];
        }
        if ($angka < 20) {
            return $satuan[$angka - 10] . ' Belas';
        }
        if ($angka < 32) {
            $puluh = intdiv($angka, 10);
            $sisa = $angka % 10;
            return trim($satuan[$puluh] . ' Puluh ' . ($sisa > 0 ? $satuan[$sisa] : ''));
        }

        return (string) $angka;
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
        $tahun = (int) $request->session()->get('tahun_aktif', now('Asia/Jakarta')->year);
        return ($tahun >= 2020 && $tahun <= now('Asia/Jakarta')->year + 1) ? $tahun : now('Asia/Jakarta')->year;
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

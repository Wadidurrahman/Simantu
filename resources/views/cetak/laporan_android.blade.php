<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="UTF-8">
    <title>Laporan Dokumentasi Kegiatan</title>
    <style>
        body { font-family: DejaVu Sans, sans-serif; font-size: 11px; color: #1e293b; line-height: 1.45; }
        .kop { border-bottom: 2px solid #0f172a; padding-bottom: 8px; margin-bottom: 14px; }
        .kop h1 { font-size: 14px; margin: 0; text-transform: uppercase; letter-spacing: 0.4px; }
        .kop p { font-size: 10px; margin: 2px 0 0; color: #475569; }
        table.meta { width: 100%; border-collapse: collapse; margin-bottom: 14px; }
        table.meta td { padding: 5px 6px; vertical-align: top; border-bottom: 1px solid #e2e8f0; }
        table.meta td.label { width: 150px; font-weight: bold; color: #334155; }
        .box { background: #f8fafc; border: 1px solid #cbd5e1; border-radius: 4px; padding: 10px; margin-bottom: 16px; }
        .box-title { font-weight: bold; font-size: 11px; margin-bottom: 4px; color: #0f172a; }
        .foto-card { border: 1px solid #cbd5e1; padding: 8px; margin-bottom: 12px; page-break-inside: avoid; text-align: center; }
        .foto-card img { max-width: 100%; max-height: 330px; object-fit: contain; }
        .foto-caption { margin-top: 6px; font-size: 9.5px; color: #475569; }
    </style>
</head>
<body>
    <div class="kop">
        <h1>Badan Pusat Statistik Kota Probolinggo</h1>
        <p>Laporan Pelaksanaan Kegiatan &amp; Dokumentasi Lapangan (Aplikasi Koproda / SIMANTU)</p>
    </div>

    <table class="meta">
        <tr>
            <td class="label">Nama Kegiatan</td>
            <td>: {{ $laporan->nama_kegiatan }}</td>
        </tr>
        <tr>
            <td class="label">Tim Kerja</td>
            <td>: {{ $laporan->nama_tim ?? '-' }}</td>
        </tr>
        <tr>
            <td class="label">Jenis Penugasan</td>
            <td>: {{ $laporan->is_translok ? 'Perjalanan Dinas / Translok' : 'Penugasan Kegiatan' }}</td>
        </tr>
        <tr>
            <td class="label">Lokasi</td>
            <td>: {{ $laporan->lokasi ?? '-' }}</td>
        </tr>
        <tr>
            <td class="label">Pelaksana / Pelapor</td>
            <td>: {{ $laporan->nama_pelapor }} {{ $laporan->nip_pelapor ? "(NIP. {$laporan->nip_pelapor})" : '' }}</td>
        </tr>
        <tr>
            <td class="label">Waktu Pelaporan</td>
            <td>: {{ \Carbon\Carbon::parse($laporan->tanggal_laporan)->translatedFormat('d F Y H:i') }} WIB</td>
        </tr>
    </table>

    <div class="box">
        <div class="box-title">Catatan / Ringkasan Hasil Kegiatan:</div>
        <div>{!! nl2br(e($laporan->catatan)) !!}</div>
    </div>

    @if(count($fotos) > 0)
        <div class="box-title" style="margin-bottom: 8px;">Lampiran Dokumentasi Foto ({{ count($fotos) }} file):</div>
        @foreach($fotos as $idx => $foto)
            <div class="foto-card">
                <img src="{{ $foto['data_uri'] }}" alt="{{ $foto['nama_file'] }}">
                <div class="foto-caption">
                    <strong>Foto {{ $idx + 1 }}:</strong> {{ $foto['nama_file'] }}
                    @if($foto['latitude'] && $foto['longitude'])
                        | Koordinat GPS: {{ $foto['latitude'] }}, {{ $foto['longitude'] }}
                    @endif
                </div>
            </div>
        @endforeach
    @endif
</body>
</html>
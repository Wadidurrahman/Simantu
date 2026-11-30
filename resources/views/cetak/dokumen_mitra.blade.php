<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="UTF-8">
    <title>{{ strtoupper($jenis) }} - {{ $mitra['nama'] }}</title>
    <style>
        @page { size: F4 portrait; margin: 1.5cm 2cm; }
        body { font-family: "Times New Roman", Times, serif; font-size: 11pt; line-height: 1.45; color: #000; }
        .no-print { background: #1e3a8a; color: #fff; padding: 10px 16px; margin-bottom: 16px; display: flex; justify-content: space-between; align-items: center; border-radius: 6px; font-family: sans-serif; font-size: 13px; }
        .no-print button { background: #f97316; color: #fff; border: none; padding: 8px 14px; border-radius: 4px; cursor: pointer; font-weight: bold; }
        @media print { .no-print { display: none; } }
        .kop { text-align: center; border-bottom: 3px double #000; padding-bottom: 8px; margin-bottom: 16px; }
        .kop h2 { margin: 0; font-size: 14pt; letter-spacing: 0.5px; }
        .kop p { margin: 2px 0 0; font-size: 10pt; }
        .judul { text-align: center; margin-bottom: 16px; }
        .judul h3 { margin: 0; text-decoration: underline; font-size: 12pt; }
        .judul p { margin: 2px 0 0; font-weight: bold; }
        table.data { width: 100%; border-collapse: collapse; margin: 12px 0; }
        table.data th, table.data td { border: 1px solid #000; padding: 6px 8px; vertical-align: top; }
        table.data th { background: #f3f4f6; text-align: center; }
        .right { text-align: right; }
        .center { text-align: center; }
        .ttd { width: 100%; margin-top: 28px; border-collapse: collapse; }
        .ttd td { width: 50%; text-align: center; vertical-align: top; }
        .spasi-ttd { height: 65px; }
    </style>
</head>
<body>
    <div class="no-print">
        <span>Pratinjau {{ $jenis === 'kontrak' ? 'Surat Perjanjian Kerja (Kontrak Mitra)' : 'Berita Acara Serah Terima (BAST)' }} — Mode {{ ucfirst($mode) }}</span>
        <button onclick="window.print()">Print / Simpan PDF</button>
    </div>

    <div class="kop">
        <h2>BADAN PUSAT STATISTIK KOTA PROBOLINGGO</h2>
        <p>Jl. Mastrip No. 139 Kota Probolinggo, Jawa Timur</p>
    </div>

    <div class="judul">
        <h3>{{ $jenis === 'kontrak' ? 'SURAT PERJANJIAN KERJA MITRA STATISTIK' : 'BERITA ACARA SERAH TERIMA HASIL PEKERJAAN' }}</h3>
        <p>Nomor: {{ $jenis === 'kontrak' ? ($nomor_kontrak ?: '..../35740/SPK/....') : ($nomor_bast ?: '..../35740/BAST/....') }}</p>
    </div>

    <p style="text-align: justify;">
        Pada hari ini, tanggal {{ \Carbon\Carbon::parse($tanggal_surat)->locale('id')->translatedFormat('d F Y') }}, yang bertanda tangan di bawah ini:
    </p>

    <table style="width: 100%; margin-bottom: 10px;">
        <tr>
            <td style="width: 24px; vertical-align: top;">1.</td>
            <td style="width: 140px; vertical-align: top;">Nama / NIP</td>
            <td style="vertical-align: top;">: <strong>{{ $ppk['nama'] }}</strong> / NIP. {{ $ppk['nip'] }}</td>
        </tr>
        <tr>
            <td></td>
            <td style="vertical-align: top;">Jabatan</td>
            <td style="vertical-align: top;">: {{ $ppk['jabatan'] }}, selanjutnya disebut sebagai <strong>PIHAK PERTAMA</strong>.</td>
        </tr>
        <tr>
            <td style="vertical-align: top; padding-top: 6px;">2.</td>
            <td style="vertical-align: top; padding-top: 6px;">Nama / NIK</td>
            <td style="vertical-align: top; padding-top: 6px;">: <strong>{{ $mitra['nama'] }}</strong> / NIK. {{ $mitra['nik'] }}</td>
        </tr>
        <tr>
            <td></td>
            <td style="vertical-align: top;">Alamat</td>
            <td style="vertical-align: top;">: {{ $mitra['alamat'] }}, selanjutnya disebut sebagai <strong>PIHAK KEDUA</strong>.</td>
        </tr>
    </table>

    <p style="text-align: justify;">
        {{ $jenis === 'kontrak'
            ? 'PIHAK PERTAMA memberikan tugas kepada PIHAK KEDUA dan PIHAK KEDUA menerima tugas untuk melaksanakan pekerjaan dengan rincian kegiatan dan uraian tugas (jobdesk) sebagai berikut:'
            : 'PIHAK KEDUA telah menyelesaikan dan menyerahkan hasil pekerjaan kepada PIHAK PERTAMA, dan PIHAK PERTAMA telah menerima hasil pekerjaan tersebut dengan rincian sebagai berikut:' }}
    </p>

    <table class="data">
        <thead>
            <tr>
                <th style="width: 32px;">No</th>
                <th>Kegiatan &amp; Uraian Tugas (Jobdesk)</th>
                <th style="width: 90px;">Volume</th>
                <th style="width: 110px;">Harga Satuan</th>
                <th style="width: 120px;">Jumlah (Rp)</th>
            </tr>
        </thead>
        <tbody>
            @foreach($rincian as $idx => $row)
                <tr>
                    <td class="center">{{ $idx + 1 }}</td>
                    <td>
                        <strong>{{ $row['nama_kegiatan'] }}</strong>
                        @if(!empty($row['jobdesk']))
                            <div style="margin-top: 4px; font-size: 10pt; white-space: pre-line;">{{ $row['jobdesk'] }}</div>
                        @endif
                    </td>
                    <td class="center">{{ $row['volume'] }} {{ $row['satuan'] }}</td>
                    <td class="right">{{ number_format($row['rate'], 0, ',', '.') }}</td>
                    <td class="right">{{ number_format($row['subtotal'], 0, ',', '.') }}</td>
                </tr>
            @endforeach
            <tr>
                <td colspan="4" class="right"><strong>TOTAL HONORARIUM</strong></td>
                <td class="right"><strong>{{ number_format($total_honor, 0, ',', '.') }}</strong></td>
            </tr>
        </tbody>
    </table>

    <p style="text-align: justify;">
        Demikian {{ $jenis === 'kontrak' ? 'Surat Perjanjian Kerja' : 'Berita Acara Serah Terima' }} ini dibuat dan ditandatangani oleh kedua belah pihak untuk dipergunakan sebagaimana mestinya.
    </p>

    <table class="ttd">
        <tr>
            <td>
                <strong>PIHAK KEDUA,</strong>
                <div class="spasi-ttd"></div>
                <strong><u>{{ $mitra['nama'] }}</u></strong>
            </td>
            <td>
                <strong>PIHAK PERTAMA,</strong>
                <div class="spasi-ttd"></div>
                <strong><u>{{ $ppk['nama'] }}</u></strong><br>
                NIP. {{ $ppk['nip'] }}
            </td>
        </tr>
    </table>
</body>
</html>

import React, { useMemo, useState } from 'react';
import { Head, router, useForm } from '@inertiajs/react';

export default function Index({ items = [], ppk, tahun, bulan, canEdit }) {
    const [mode, setMode] = useState('kegiatan');
    const [modalData, setModalData] = useState(null);

    const { data, setData, post, processing } = useForm({
        alokasi_ids: [],
        jobdesk_map: {},
        nomor_kontrak: '',
        tanggal_kontrak: '',
        nomor_bast: '',
        tanggal_bast: '',
    });

    const daftarTampil = useMemo(() => {
        if (mode === 'kegiatan') {
            return items.map((item) => ({
                key: `keg-${item.id}`,
                mitra_id: item.mitra_id,
                alokasi_id: item.id,
                alokasi_ids: [item.id],
                nama_mitra: item.nama_mitra,
                nik: item.nik,
                nama_tim: item.nama_tim,
                judul_kegiatan: item.nama_kegiatan,
                rincian: [item],
                total_honor: item.subtotal,
                nomor_kontrak: item.nomor_kontrak || '',
                tanggal_kontrak: item.tanggal_kontrak || '',
                nomor_bast: item.nomor_bast || '',
                tanggal_bast: item.tanggal_bast || '',
            }));
        }

        const grouped = {};
        items.forEach((item) => {
            if (!grouped[item.mitra_id]) {
                grouped[item.mitra_id] = {
                    key: `bln-${item.mitra_id}`,
                    mitra_id: item.mitra_id,
                    alokasi_id: null,
                    alokasi_ids: [],
                    nama_mitra: item.nama_mitra,
                    nik: item.nik,
                    nama_tim: item.nama_tim,
                    judul_kegiatan: [],
                    rincian: [],
                    total_honor: 0,
                    nomor_kontrak: item.nomor_kontrak || '',
                    tanggal_kontrak: item.tanggal_kontrak || '',
                    nomor_bast: item.nomor_bast || '',
                    tanggal_bast: item.tanggal_bast || '',
                };
            }
            grouped[item.mitra_id].alokasi_ids.push(item.id);
            grouped[item.mitra_id].judul_kegiatan.push(item.nama_kegiatan);
            grouped[item.mitra_id].rincian.push(item);
            grouped[item.mitra_id].total_honor += Number(item.subtotal || 0);
        });

        return Object.values(grouped).map((g) => ({
            ...g,
            judul_kegiatan: g.judul_kegiatan.join(' + '),
        }));
    }, [items, mode]);

    const bukaModalSesuaikan = (row) => {
        const jobdeskMap = {};
        row.rincian.forEach((r) => {
            jobdeskMap[r.id] = r.jobdesk || '';
        });

        setData({
            alokasi_ids: row.alokasi_ids,
            jobdesk_map: jobdeskMap,
            nomor_kontrak: row.nomor_kontrak,
            tanggal_kontrak: row.tanggal_kontrak,
            nomor_bast: row.nomor_bast,
            tanggal_bast: row.tanggal_bast,
        });
        setModalData(row);
    };

    const simpanModal = (e) => {
        e.preventDefault();
        post(route('dokumen-mitra.simpan'), {
            preserveScroll: true,
            onSuccess: () => setModalData(null),
        });
    };

    const urlDokumen = (endpoint, jenis, row) => {
        const params = new URLSearchParams({
            jenis,
            mode,
            mitra_id: row.mitra_id,
            bulan,
        });
        if (mode === 'kegiatan' && row.alokasi_id) {
            params.append('alokasi_id', row.alokasi_id);
        }
        return `${route(endpoint)}?${params.toString()}`;
    };

    const gantiBulan = (e) => {
        router.get(route('dokumen-mitra.index'), { bulan: e.target.value }, { preserveState: true });
    };

    return (
        <div className="p-4 bg-slate-50 min-h-screen">
            <Head title="Kontrak Mitra & BAST" />

            <div className="bg-white border border-slate-200 rounded-lg p-4 mb-4 flex flex-wrap items-center justify-between gap-3">
                <div>
                    <h1 className="text-lg font-bold text-slate-800">Kontrak Mitra &amp; BAST ({tahun})</h1>
                    <p className="text-xs text-slate-500">PPK Aktif: {ppk?.nama} ({ppk?.nip})</p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                    <select value={bulan} onChange={gantiBulan} className="border border-slate-300 rounded px-3 py-1.5 text-sm">
                        {Array.from({ length: 12 }, (_, i) => {
                            const val = String(i + 1).padStart(2, '0');
                            return <option key={val} value={val}>Bulan {val}</option>;
                        })}
                    </select>

                    <div className="inline-flex rounded border border-slate-300 overflow-hidden text-xs font-medium">
                        <button
                            type="button"
                            onClick={() => setMode('kegiatan')}
                            className={`px-3 py-1.5 ${mode === 'kegiatan' ? 'bg-blue-900 text-white' : 'bg-white text-slate-700'}`}
                        >
                            Per Kegiatan
                        </button>
                        <button
                            type="button"
                            onClick={() => setMode('bulanan')}
                            className={`px-3 py-1.5 ${mode === 'bulanan' ? 'bg-blue-900 text-white' : 'bg-white text-slate-700'}`}
                        >
                            Gabungan Bulanan
                        </button>
                    </div>
                </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-lg overflow-x-auto">
                <table className="w-full text-sm text-left">
                    <thead className="bg-blue-900 text-white text-xs uppercase">
                        <tr>
                            <th className="px-3 py-2.5">Mitra</th>
                            <th className="px-3 py-2.5">Kegiatan &amp; Jobdesk</th>
                            <th className="px-3 py-2.5 text-right">Total Honor</th>
                            <th className="px-3 py-2.5 text-center">Penyesuaian</th>
                            <th className="px-3 py-2.5 text-center">Kontrak (SPK)</th>
                            <th className="px-3 py-2.5 text-center">BAST</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                        {daftarTampil.map((row) => (
                            <tr key={row.key} className="hover:bg-slate-50">
                                <td className="px-3 py-2.5">
                                    <div className="font-semibold text-slate-800">{row.nama_mitra}</div>
                                    <div className="text-xs text-slate-500">NIK: {row.nik || '-'}</div>
                                </td>
                                <td className="px-3 py-2.5">
                                    <div className="font-medium text-slate-700">{row.judul_kegiatan}</div>
                                    <div className="text-xs text-slate-500 line-clamp-2">
                                        {row.rincian.map((r) => r.jobdesk).filter(Boolean).join(' | ') || 'Belum ada uraian jobdesk'}
                                    </div>
                                </td>
                                <td className="px-3 py-2.5 text-right font-semibold text-slate-800">
                                    Rp {Number(row.total_honor).toLocaleString('id-ID')}
                                </td>
                                <td className="px-3 py-2.5 text-center">
                                    {canEdit ? (
                                        <button
                                            type="button"
                                            onClick={() => bukaModalSesuaikan(row)}
                                            className="px-2.5 py-1 text-xs rounded bg-orange-500 text-white hover:bg-orange-600"
                                        >
                                            Sesuaikan
                                        </button>
                                    ) : (
                                        <span className="text-xs text-slate-400">Read-only</span>
                                    )}
                                </td>
                                <td className="px-3 py-2.5 text-center space-x-1">
                                    <a href={urlDokumen('dokumen-mitra.cetak', 'kontrak', row)} target="_blank" rel="noreferrer" className="inline-block px-2 py-1 text-xs rounded bg-blue-900 text-white">
                                        PDF/Print
                                    </a>
                                    <a href={urlDokumen('dokumen-mitra.word', 'kontrak', row)} className="inline-block px-2 py-1 text-xs rounded bg-slate-700 text-white">
                                        Word
                                    </a>
                                </td>
                                <td className="px-3 py-2.5 text-center space-x-1">
                                    <a href={urlDokumen('dokumen-mitra.cetak', 'bast', row)} target="_blank" rel="noreferrer" className="inline-block px-2 py-1 text-xs rounded bg-blue-900 text-white">
                                        PDF/Print
                                    </a>
                                    <a href={urlDokumen('dokumen-mitra.word', 'bast', row)} className="inline-block px-2 py-1 text-xs rounded bg-slate-700 text-white">
                                        Word
                                    </a>
                                </td>
                            </tr>
                        ))}
                        {daftarTampil.length === 0 && (
                            <tr>
                                <td colSpan="6" className="px-4 py-6 text-center text-slate-500">
                                    Tidak ada data alokasi mitra pada bulan ini.
                                </td>
                            </tr>
                        )}
                    </tbody>
                </table>
            </div>

            {modalData && (
                <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
                    <form onSubmit={simpanModal} className="bg-white rounded-lg max-w-xl w-full p-5 space-y-3 max-h-[90vh] overflow-y-auto">
                        <h2 className="text-base font-bold text-slate-800">Sesuaikan Dokumen — {modalData.nama_mitra}</h2>

                        <div className="grid grid-cols-2 gap-3 text-xs">
                            <div>
                                <label className="block font-medium mb-1">Nomor Kontrak (SPK)</label>
                                <input
                                    type="text"
                                    value={data.nomor_kontrak}
                                    onChange={(e) => setData('nomor_kontrak', e.target.value)}
                                    className="w-full border border-slate-300 rounded px-2.5 py-1.5"
                                    placeholder="001/35740/SPK/2026"
                                />
                            </div>
                            <div>
                                <label className="block font-medium mb-1">Tanggal Kontrak</label>
                                <input
                                    type="date"
                                    value={data.tanggal_kontrak}
                                    onChange={(e) => setData('tanggal_kontrak', e.target.value)}
                                    className="w-full border border-slate-300 rounded px-2.5 py-1.5"
                                />
                            </div>
                            <div>
                                <label className="block font-medium mb-1">Nomor BAST</label>
                                <input
                                    type="text"
                                    value={data.nomor_bast}
                                    onChange={(e) => setData('nomor_bast', e.target.value)}
                                    className="w-full border border-slate-300 rounded px-2.5 py-1.5"
                                    placeholder="001/35740/BAST/2026"
                                />
                            </div>
                            <div>
                                <label className="block font-medium mb-1">Tanggal BAST</label>
                                <input
                                    type="date"
                                    value={data.tanggal_bast}
                                    onChange={(e) => setData('tanggal_bast', e.target.value)}
                                    className="w-full border border-slate-300 rounded px-2.5 py-1.5"
                                />
                            </div>
                        </div>

                        {modalData.rincian.map((r) => (
                            <div key={r.id} className="text-xs">
                                <label className="block font-semibold text-slate-700 mb-1">
                                    Uraian Tugas / Jobdesk: {r.nama_kegiatan}
                                </label>
                                <textarea
                                    rows="3"
                                    value={data.jobdesk_map[r.id] || ''}
                                    onChange={(e) =>
                                        setData('jobdesk_map', {
                                            ...data.jobdesk_map,
                                            [r.id]: e.target.value,
                                        })
                                    }
                                    className="w-full border border-slate-300 rounded px-2.5 py-1.5"
                                    placeholder="1. Melakukan pencacahan lapangan...&#10;2. Memastikan kelengkapan dokumen..."
                                />
                            </div>
                        ))}

                        <div className="flex justify-end gap-2 pt-2">
                            <button type="button" onClick={() => setModalData(null)} className="px-3 py-1.5 text-xs border rounded">
                                Batal
                            </button>
                            <button type="submit" disabled={processing} className="px-3 py-1.5 text-xs bg-blue-900 text-white rounded font-semibold">
                                Simpan Penyesuaian
                            </button>
                        </div>
                    </form>
                </div>
            )}
        </div>
    );
}

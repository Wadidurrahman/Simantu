import { useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { Head } from '@inertiajs/react';
import AuthenticatedLayout from '@/Components/Layout/AuthenticatedLayout';
import CustomSelect from '@/Components/CustomSelect';
import {
    Search, Smartphone, Image as ImageIcon, FileText, Download,
    Eye, X, MapPin, Calendar, User, RotateCcw, FolderArchive, ExternalLink,
} from 'lucide-react';

const formatTanggal = (tgl) => {
    if (!tgl) return '-';
    return new Date(tgl).toLocaleDateString('id-ID', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
    });
};

export default function DokumentasiAndroid({ auth, laporans = [], timOptions = [], tahunAktif }) {
    const [pencarian, setPencarian] = useState('');
    const [filterTim, setFilterTim] = useState('');
    const [filterJenis, setFilterJenis] = useState('semua');
    const [selectedLaporan, setSelectedLaporan] = useState(null);
    const [previewMedia, setPreviewMedia] = useState(null); // { url, downloadUrl, title, isPdf, lat, lng }

    const filterTimList = useMemo(() => [
        { value: '', label: 'Semua Tim Kerja' },
        ...timOptions.map(t => ({ value: String(t.id), label: `${t.kd_tim}. ${t.nama_tim}` })),
    ], [timOptions]);

    const jenisOptions = [
        { value: 'semua', label: 'Semua Jenis' },
        { value: 'translok', label: 'Translok' },
        { value: 'non_translok', label: 'Penugasan Biasa' },
    ];

    const daftar = useMemo(() => {
        const q = pencarian.trim().toLowerCase();
        return laporans.filter(item => {
            const matchQ = !q || [item.nama_kegiatan, item.nama_pelapor, item.lokasi, item.catatan, item.nama_tim]
                .some(v => String(v ?? '').toLowerCase().includes(q));
            const matchTim = !filterTim || String(item.tim_id) === String(filterTim);
            const matchJenis = filterJenis === 'semua'
                || (filterJenis === 'translok' ? item.is_translok : !item.is_translok);
            return matchQ && matchTim && matchJenis;
        });
    }, [laporans, pencarian, filterTim, filterJenis]);

    return (
        <AuthenticatedLayout user={auth?.user}>
            <Head title="Dokumentasi Pelaporan Android" />

            <div className="flex h-[calc(100vh-5.75rem)] min-h-[420px] w-full max-w-full flex-col gap-3">
                <div className="flex shrink-0 flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                        <div className="flex items-center gap-2">
                            <h1 className="text-base font-semibold tracking-tight text-slate-900">Dokumentasi Pelaporan Android</h1>
                            {tahunAktif && <span className="rounded bg-blue-50 px-2 py-0.5 font-mono text-[11px] font-bold text-blue-700">TA {tahunAktif}</span>}
                        </div>
                        <p className="mt-0.5 text-xs text-slate-500">Tinjau laporan lapangan dari aplikasi Android serta unduh bukti foto (Image) atau laporan PDF</p>
                    </div>
                </div>

                <section className="relative flex min-h-0 w-full flex-1 flex-col overflow-hidden rounded-lg border border-slate-200 bg-white shadow-sm">
                    <div className="flex shrink-0 flex-col gap-2.5 border-b border-slate-200 p-3 sm:flex-row sm:items-center sm:justify-between">
                        <div className="flex min-w-0 flex-1 flex-col gap-2 sm:flex-row sm:items-center">
                            <div className="relative min-w-0 flex-1">
                                <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                                <input
                                    type="search"
                                    value={pencarian}
                                    onChange={e => setPencarian(e.target.value)}
                                    placeholder="Cari nama kegiatan, pelapor, lokasi, atau catatan..."
                                    className="h-8 w-full min-w-0 rounded-md border border-slate-300 bg-white pl-8 pr-2.5 text-xs font-medium text-slate-800 outline-none focus:border-blue-600 focus:ring-1 focus:ring-blue-600"
                                />
                            </div>
                            <CustomSelect value={filterTim} onChange={setFilterTim} options={filterTimList} placeholder="Semua Tim Kerja" className="sm:w-52" searchable />
                            <CustomSelect value={filterJenis} onChange={setFilterJenis} options={jenisOptions} placeholder="Semua Jenis" className="sm:w-40" />
                        </div>

                        <button
                            type="button"
                            onClick={() => { setPencarian(''); setFilterTim(''); setFilterJenis('semua'); }}
                            className="inline-flex h-8 items-center gap-1.5 rounded-md border border-slate-300 bg-white px-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                        >
                            <RotateCcw className="h-3.5 w-3.5" />
                            <span>Reset</span>
                        </button>
                    </div>

                    <div className="min-h-0 w-full flex-1 overflow-auto">
                        <table className="w-full table-auto border-collapse text-left text-xs">
                            <thead className="sticky top-0 z-10 border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-600">
                                <tr>
                                    <th className="w-12 px-3 py-2.5 text-center whitespace-nowrap">No</th>
                                    <th className="px-3 py-2.5 whitespace-nowrap">Waktu Lapor</th>
                                    <th className="px-3 py-2.5">Kegiatan &amp; Lokasi</th>
                                    <th className="px-3 py-2.5 whitespace-nowrap">Pelapor</th>
                                    <th className="px-3 py-2.5 text-center whitespace-nowrap">Lampiran</th>
                                    <th className="px-3 py-2.5 text-right whitespace-nowrap">Download &amp; Aksi</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                                {daftar.length === 0 ? (
                                    <tr>
                                        <td colSpan={6} className="px-4 py-16 text-center">
                                            <Smartphone className="mx-auto h-8 w-8 text-slate-300" />
                                            <p className="mt-2 text-xs font-semibold text-slate-600">Belum ada data pelaporan dari Android</p>
                                            <p className="mt-0.5 text-[11px] text-slate-400">Laporan yang dikirim pegawai melalui aplikasi mobile akan tampil otomatis di sini.</p>
                                        </td>
                                    </tr>
                                ) : daftar.map((item, idx) => (
                                    <tr key={item.id} className="hover:bg-slate-50/80">
                                        <td className="px-3 py-2.5 text-center font-mono text-[11px] font-semibold text-slate-500">{idx + 1}</td>
                                        <td className="px-3 py-2.5 whitespace-nowrap text-[11px] text-slate-600">
                                            <div>{formatTanggal(item.tanggal_laporan)}</div>
                                            <span className={`mt-1 inline-block rounded px-1.5 py-0.5 text-[10px] font-semibold ${item.is_translok ? 'bg-amber-100 text-amber-800' : 'bg-blue-50 text-blue-700'}`}>
                                                {item.is_translok ? 'Translok' : 'Penugasan'}
                                            </span>
                                        </td>
                                        <td className="px-3 py-2.5">
                                            <div className="font-semibold text-slate-800">{item.nama_kegiatan}</div>
                                            <div className="mt-0.5 flex flex-wrap items-center gap-2 text-[11px] text-slate-500">
                                                {item.nama_tim && <span className="rounded bg-slate-100 px-1.5 py-0.5 font-medium text-slate-700">{item.nama_tim}</span>}
                                                {item.lokasi && (
                                                    <span className="inline-flex items-center gap-1">
                                                        <MapPin className="h-3 w-3 text-slate-400" />
                                                        {item.lokasi}
                                                    </span>
                                                )}
                                            </div>
                                            <p className="mt-1 line-clamp-2 text-[11px] text-slate-600">{item.catatan}</p>
                                        </td>
                                        <td className="px-3 py-2.5 whitespace-nowrap">
                                            <div className="font-medium text-slate-800">{item.nama_pelapor}</div>
                                            {item.nip_pelapor && <div className="font-mono text-[10px] text-slate-400">{item.nip_pelapor}</div>}
                                        </td>
                                        <td className="px-3 py-2.5 text-center whitespace-nowrap">
                                            <button
                                                type="button"
                                                onClick={() => setSelectedLaporan(item)}
                                                className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-100"
                                            >
                                                <ImageIcon className="h-3.5 w-3.5 text-blue-600" />
                                                <span>{item.dokumen.length} File</span>
                                            </button>
                                        </td>
                                        <td className="px-3 py-2.5 text-right whitespace-nowrap">
                                            <div className="inline-flex items-center justify-end gap-1.5">
                                                <button
                                                    type="button"
                                                    onClick={() => setSelectedLaporan(item)}
                                                    className="inline-flex h-7 items-center gap-1 rounded-md border border-slate-300 bg-white px-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                                                    title="Lihat Detail & Preview Foto"
                                                >
                                                    <Eye className="h-3 w-3" />
                                                    <span>Detail</span>
                                                </button>

                                                <a
                                                    href={item.pdf_url}
                                                    className="inline-flex h-7 items-center gap-1 rounded-md border border-rose-200 bg-rose-50 px-2.5 text-xs font-semibold text-rose-700 hover:bg-rose-100"
                                                    title="Download Laporan & Foto dalam Format PDF"
                                                >
                                                    <FileText className="h-3 w-3" />
                                                    <span>PDF</span>
                                                </a>

                                                {item.dokumen.length === 1 && (
                                                    <a
                                                        href={item.dokumen[0].download_url}
                                                        className="inline-flex h-7 items-center gap-1 rounded-md border border-emerald-200 bg-emerald-50 px-2.5 text-xs font-semibold text-emerald-700 hover:bg-emerald-100"
                                                        title="Download Gambar"
                                                    >
                                                        <Download className="h-3 w-3" />
                                                        <span>Image</span>
                                                    </a>
                                                )}

                                                {item.dokumen.length > 1 && (
                                                    <a
                                                        href={item.zip_url}
                                                        className="inline-flex h-7 items-center gap-1 rounded-md border border-emerald-200 bg-emerald-50 px-2.5 text-xs font-semibold text-emerald-700 hover:bg-emerald-100"
                                                        title="Download Semua Gambar (ZIP)"
                                                    >
                                                        <FolderArchive className="h-3 w-3" />
                                                        <span>ZIP ({item.dokumen.length})</span>
                                                    </a>
                                                )}
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>

                    <div className="flex shrink-0 items-center justify-between rounded-b-lg border-t border-slate-200 bg-slate-50/50 px-3 py-2 text-xs text-slate-600">
                        <span>Menampilkan {daftar.length} dari {laporans.length} laporan</span>
                    </div>
                </section>
            </div>

            {/* Modal Detail Laporan & Galeri Image/PDF */}
            {selectedLaporan && typeof document !== 'undefined' && createPortal(
                <div className="fixed inset-0 z-[9990] flex items-center justify-center bg-slate-950/50 p-3 backdrop-blur-xs">
                    <section className="flex max-h-[90vh] w-full max-w-4xl flex-col rounded-lg border border-slate-200 bg-white shadow-xl">
                        <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3">
                            <div>
                                <h2 className="text-sm font-semibold text-slate-900">{selectedLaporan.nama_kegiatan}</h2>
                                <p className="text-[11px] text-slate-500">
                                    Dilaporkan oleh <strong>{selectedLaporan.nama_pelapor}</strong> pada {formatTanggal(selectedLaporan.tanggal_laporan)}
                                </p>
                            </div>
                            <div className="flex items-center gap-2">
                                <a
                                    href={`${selectedLaporan.pdf_url}?inline=1`}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="inline-flex h-7 items-center gap-1 rounded-md border border-slate-300 bg-white px-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                                >
                                    <ExternalLink className="h-3 w-3" />
                                    <span>Preview PDF</span>
                                </a>
                                <a
                                    href={selectedLaporan.pdf_url}
                                    className="inline-flex h-7 items-center gap-1 rounded-md bg-rose-600 px-2.5 text-xs font-semibold text-white hover:bg-rose-700"
                                >
                                    <FileText className="h-3 w-3" />
                                    <span>Download PDF</span>
                                </a>
                                <button
                                    type="button"
                                    onClick={() => setSelectedLaporan(null)}
                                    className="rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                                >
                                    <X className="h-4 w-4" />
                                </button>
                            </div>
                        </div>

                        <div className="flex-1 space-y-4 overflow-y-auto p-4 text-xs">
                            <div className="grid grid-cols-1 gap-2 rounded-md border border-slate-200 bg-slate-50 p-3 sm:grid-cols-3">
                                <div className="flex items-start gap-2">
                                    <User className="mt-0.5 h-3.5 w-3.5 text-slate-400" />
                                    <div>
                                        <div className="text-[10px] font-semibold uppercase text-slate-400">Tim / Pelapor</div>
                                        <div className="font-semibold text-slate-800">{selectedLaporan.nama_pelapor}</div>
                                        <div className="text-[11px] text-slate-500">{selectedLaporan.nama_tim || '-'}</div>
                                    </div>
                                </div>
                                <div className="flex items-start gap-2">
                                    <MapPin className="mt-0.5 h-3.5 w-3.5 text-slate-400" />
                                    <div>
                                        <div className="text-[10px] font-semibold uppercase text-slate-400">Lokasi Kegiatan</div>
                                        <div className="font-semibold text-slate-800">{selectedLaporan.lokasi || '-'}</div>
                                    </div>
                                </div>
                                <div className="flex items-start gap-2">
                                    <Calendar className="mt-0.5 h-3.5 w-3.5 text-slate-400" />
                                    <div>
                                        <div className="text-[10px] font-semibold uppercase text-slate-400">Periode Kegiatan</div>
                                        <div className="font-semibold text-slate-800">
                                            {selectedLaporan.tanggal_mulai || '-'} s.d. {selectedLaporan.tanggal_selesai || '-'}
                                        </div>
                                    </div>
                                </div>
                            </div>

                            <div>
                                <h3 className="mb-1 text-[11px] font-semibold uppercase text-slate-500">Catatan Laporan</h3>
                                <div className="whitespace-pre-line rounded-md border border-slate-200 bg-white p-3 text-slate-800">
                                    {selectedLaporan.catatan || '-'}
                                </div>
                            </div>

                            <div>
                                <div className="mb-2 flex items-center justify-between">
                                    <h3 className="text-[11px] font-semibold uppercase text-slate-500">
                                        Dokumentasi Lampiran ({selectedLaporan.dokumen.length} File)
                                    </h3>
                                    {selectedLaporan.dokumen.length > 1 && (
                                        <a
                                            href={selectedLaporan.zip_url}
                                            className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 hover:underline"
                                        >
                                            <FolderArchive className="h-3.5 w-3.5" />
                                            <span>Download Semua (ZIP)</span>
                                        </a>
                                    )}
                                </div>

                                {selectedLaporan.dokumen.length === 0 ? (
                                    <p className="rounded-md border border-dashed border-slate-200 py-8 text-center text-slate-400">
                                        Tidak ada file foto/dokumen yang dilampirkan.
                                    </p>
                                ) : (
                                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-3">
                                        {selectedLaporan.dokumen.map((doc) => (
                                            <div key={doc.id} className="flex flex-col overflow-hidden rounded-lg border border-slate-200 bg-white">
                                                <button
                                                    type="button"
                                                    onClick={() => setPreviewMedia(doc)}
                                                    className="group relative flex h-44 w-full items-center justify-center overflow-hidden bg-slate-100"
                                                >
                                                    {doc.is_pdf ? (
                                                        <div className="flex flex-col items-center gap-1 text-rose-600">
                                                            <FileText className="h-10 w-10" />
                                                            <span className="text-[11px] font-semibold">Dokumen PDF</span>
                                                        </div>
                                                    ) : (
                                                        <img
                                                            src={doc.preview_url}
                                                            alt={doc.nama_file}
                                                            loading="lazy"
                                                            className="h-full w-full object-cover transition group-hover:scale-105"
                                                        />
                                                    )}
                                                    <span className="absolute bottom-2 right-2 rounded bg-slate-900/75 px-2 py-0.5 text-[10px] font-semibold text-white opacity-0 transition group-hover:opacity-100">
                                                        Klik Perbesar
                                                    </span>
                                                </button>

                                                <div className="flex flex-1 flex-col justify-between p-2.5">
                                                    <div>
                                                        <p className="truncate font-semibold text-slate-800" title={doc.nama_file}>{doc.nama_file}</p>
                                                        {doc.latitude && doc.longitude && (
                                                            <a
                                                                href={`https://www.google.com/maps?q=${doc.latitude},${doc.longitude}`}
                                                                target="_blank"
                                                                rel="noreferrer"
                                                                className="mt-0.5 inline-flex items-center gap-1 text-[10px] text-blue-600 hover:underline"
                                                            >
                                                                <MapPin className="h-3 w-3" />
                                                                <span>{Number(doc.latitude).toFixed(5)}, {Number(doc.longitude).toFixed(5)}</span>
                                                            </a>
                                                        )}
                                                    </div>

                                                    <div className="mt-2.5 flex items-center gap-1.5 border-t border-slate-100 pt-2">
                                                        <button
                                                            type="button"
                                                            onClick={() => setPreviewMedia(doc)}
                                                            className="inline-flex h-7 flex-1 items-center justify-center gap-1 rounded border border-slate-300 bg-white text-[11px] font-semibold text-slate-700 hover:bg-slate-50"
                                                        >
                                                            <Eye className="h-3 w-3" />
                                                            <span>Lihat</span>
                                                        </button>
                                                        <a
                                                            href={doc.download_url}
                                                            className="inline-flex h-7 flex-1 items-center justify-center gap-1 rounded bg-blue-600 text-[11px] font-semibold text-white hover:bg-blue-700"
                                                        >
                                                            <Download className="h-3 w-3" />
                                                            <span>Download</span>
                                                        </a>
                                                    </div>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                        </div>
                    </section>
                </div>,
                document.body
            )}

            {/* Modal Lightbox Preview Full Image / PDF */}
            {previewMedia && typeof document !== 'undefined' && createPortal(
                <div className="fixed inset-0 z-[9999] flex flex-col bg-slate-950/90 p-3">
                    <div className="flex items-center justify-between border-b border-slate-800 pb-2.5 text-white">
                        <span className="truncate text-xs font-semibold">{previewMedia.nama_file}</span>
                        <div className="flex items-center gap-2">
                            <a
                                href={previewMedia.download_url}
                                className="inline-flex h-8 items-center gap-1.5 rounded-md bg-blue-600 px-3 text-xs font-semibold text-white hover:bg-blue-700"
                            >
                                <Download className="h-3.5 w-3.5" />
                                <span>Download File</span>
                            </a>
                            <button
                                type="button"
                                onClick={() => setPreviewMedia(null)}
                                className="rounded-md bg-slate-800 p-1.5 text-slate-300 hover:bg-slate-700 hover:text-white"
                            >
                                <X className="h-4 w-4" />
                            </button>
                        </div>
                    </div>
                    <div className="flex min-h-0 flex-1 items-center justify-center pt-3">
                        {previewMedia.is_pdf ? (
                            <iframe
                                src={previewMedia.preview_url}
                                title={previewMedia.nama_file}
                                className="h-full w-full max-w-5xl rounded bg-white"
                            />
                        ) : (
                            <img
                                src={previewMedia.preview_url}
                                alt={previewMedia.nama_file}
                                className="max-h-full max-w-full rounded object-contain"
                            />
                        )}
                    </div>
                </div>,
                document.body
            )}
        </AuthenticatedLayout>
    );
}
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Head, router } from '@inertiajs/react';
import { AlertTriangle, CheckCircle2, ChevronLeft, ChevronRight, Lock, RotateCcw, Save, Search, Users, X } from 'lucide-react';
import AuthenticatedLayout from '@/Components/Layout/AuthenticatedLayout';
import CustomSelect from '@/Components/CustomSelect';

const DAFTAR_BULAN = [
    { value: '1', label: '01 - Januari' },
    { value: '2', label: '02 - Februari' },
    { value: '3', label: '03 - Maret' },
    { value: '4', label: '04 - April' },
    { value: '5', label: '05 - Mei' },
    { value: '6', label: '06 - Juni' },
    { value: '7', label: '07 - Juli' },
    { value: '8', label: '08 - Agustus' },
    { value: '9', label: '09 - September' },
    { value: '10', label: '10 - Oktober' },
    { value: '11', label: '11 - November' },
    { value: '12', label: '12 - Desember' },
];

const TINGGI_HEADER = 38;
const TINGGI_BARIS = 46;

const hitungPredikat = (nilai) => {
    if (nilai === null || nilai === '' || Number.isNaN(Number(nilai))) return null;
    const angka = Number(nilai);
    if (angka >= 91) return { label: 'Sangat Baik', kelas: 'bg-emerald-50 text-emerald-700 border-emerald-200' };
    if (angka >= 76) return { label: 'Baik', kelas: 'bg-blue-50 text-blue-700 border-blue-200' };
    if (angka >= 61) return { label: 'Cukup', kelas: 'bg-amber-50 text-amber-700 border-amber-200' };
    return { label: 'Kurang', kelas: 'bg-rose-50 text-rose-700 border-rose-200' };
};

const buatHalaman = (aktif, total) => {
    if (total <= 5) return Array.from({ length: total }, (_, i) => i + 1);
    if (aktif <= 3) return [1, 2, 3, 4, '...', total];
    if (aktif >= total - 2) return [1, '...', total - 3, total - 2, total - 1, total];
    return [1, '...', aktif - 1, aktif, aktif + 1, '...', total];
};

export default function InputPenilaian({
    tahun,
    bulan,
    timId,
    isPimpinan = false,
    isBulanTerlewati = true,
    daftarTim = [],
    daftarAnggota = [],
}) {
    const [baris, setBaris] = useState(daftarAnggota);
    const [cari, setCari] = useState('');
    const [halaman, setHalaman] = useState(1);
    const [perHalaman, setPerHalaman] = useState(10);
    const [menyimpanId, setMenyimpanId] = useState(null);
    const [targetReset, setTargetReset] = useState(null);
    const [mereset, setMereset] = useState(false);
    const areaTabelRef = useRef(null);

    useEffect(() => {
        setBaris(daftarAnggota);
    }, [daftarAnggota]);

    useLayoutEffect(() => {
        const el = areaTabelRef.current;
        if (!el) return;

        const hitungBaris = () => {
            const muat = Math.floor((el.clientHeight - TINGGI_HEADER) / TINGGI_BARIS);
            setPerHalaman(Math.max(1, muat));
        };

        hitungBaris();
        const observer = new ResizeObserver(hitungBaris);
        observer.observe(el);
        return () => observer.disconnect();
    }, []);

    const opsiTim = daftarTim.map((t) => ({ value: String(t.id), label: t.nama_tim }));

    const ubahFilter = (paramBaru) => {
        setHalaman(1);
        router.get(
            route('penilaian.input'),
            { bulan, tim_id: timId, ...paramBaru },
            { preserveState: true, preserveScroll: true }
        );
    };

    const ubahNilai = (anggotaId, kolom, nilai) => {
        setBaris((prev) =>
            prev.map((item) => {
                if (item.anggota_id !== anggotaId) return item;
                const diperbarui = { ...item, [kolom]: nilai };
                const d = parseFloat(diperbarui.nilai_kedisiplinan);
                const k = parseFloat(diperbarui.nilai_kinerja);
                const s = parseFloat(diperbarui.nilai_kerjasama);
                diperbarui.rata_rata =
                    !Number.isNaN(d) && !Number.isNaN(k) && !Number.isNaN(s)
                        ? Number((d * 0.2) + (k * 0.6) + (s * 0.2)).toFixed(2)
                        : null;
                return diperbarui;
            })
        );
    };

    const simpanBaris = (item) => {
        if (!isBulanTerlewati) return;
        setMenyimpanId(item.anggota_id);
        router.post(
            route('penilaian.simpan'),
            {
                tahun,
                bulan,
                tim_id: isPimpinan ? item.tim_id : timId,
                anggota_id: item.anggota_id,
                nilai_kedisiplinan: item.nilai_kedisiplinan,
                nilai_kinerja: item.nilai_kinerja,
                nilai_kerjasama: item.nilai_kerjasama,
                catatan: item.catatan,
            },
            {
                preserveScroll: true,
                onFinish: () => setMenyimpanId(null),
            }
        );
    };

    const konfirmasiReset = () => {
        if (!targetReset?.penilaian_id) return;
        setMereset(true);
        router.delete(route('penilaian.hapus', targetReset.penilaian_id), {
            preserveScroll: true,
            onSuccess: () => setTargetReset(null),
            onFinish: () => setMereset(false),
        });
    };

    const tersaring = baris.filter((item) => {
        const q = cari.trim().toLowerCase();
        if (!q) return true;
        return [item.nama, item.nip, item.nama_tim].filter(Boolean).some((v) => String(v).toLowerCase().includes(q));
    });

    const total = tersaring.length;
    const totalHalaman = Math.max(1, Math.ceil(total / perHalaman));
    const halamanAktif = Math.min(halaman, totalHalaman);
    const indeksAwal = (halamanAktif - 1) * perHalaman;
    const barisTampil = tersaring.slice(indeksAwal, indeksAwal + perHalaman);
    const barisKosong = total > 0 ? Math.max(0, perHalaman - barisTampil.length) : 0;

    const thHeader = 'border-y border-r border-slate-300 bg-slate-100 last:border-r-0';
    const tombolHal =
        'inline-flex h-7 min-w-7 items-center justify-center rounded-md px-2 text-xs font-medium tabular-nums transition-colors';
    const sudahDinilai = baris.filter((b) => b.sudah_dinilai).length;
    const labelTarget = isPimpinan ? 'Ketua Tim' : 'Anggota';

    return (
        <AuthenticatedLayout>
            <Head title={isPimpinan ? 'Input Penilaian Ketua Tim' : 'Input Penilaian Tim'} />

            <div className="flex h-full min-h-0 w-full flex-col gap-3 overflow-hidden">
                <div className="flex shrink-0 flex-wrap items-center justify-between gap-2">
                    <div>
                        <div className="flex items-center gap-2">
                            <h1 className="text-lg font-semibold leading-none tracking-tight text-slate-900">
                                {isPimpinan ? 'Penilaian Kinerja Ketua Tim' : 'Penilaian Kinerja Anggota Tim'}
                            </h1>
                            <span className="rounded bg-blue-50 px-2 py-0.5 font-mono text-[11px] font-bold text-blue-700">
                                TA {tahun}
                            </span>
                        </div>
                        <p className="mt-1 text-xs text-slate-500">
                            {isPimpinan
                                ? 'Evaluasi kinerja bulanan khusus Ketua Tim berdasarkan daftar Tim Kerja aktif'
                                : 'Penilaian bersifat rahasia antar ketua tim dan langsung diteruskan ke Pimpinan'}
                        </p>
                    </div>

                    <div className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs shadow-xs">
                        <Users className="h-3.5 w-3.5 text-blue-600" />
                        <span className="font-medium text-slate-600">Progres Dinilai:</span>
                        <span className="font-bold text-slate-900 tabular-nums">
                            {sudahDinilai} / {baris.length} {labelTarget}
                        </span>
                    </div>
                </div>

                {!isBulanTerlewati && (
                    <div className="flex shrink-0 items-center gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-2 text-xs text-amber-800">
                        <Lock className="h-4 w-4 shrink-0 text-amber-600" />
                        <span>
                            Periode bulan ini belum selesai. Input atau perubahan nilai hanya dapat dilakukan untuk bulan yang sudah terlewati.
                        </span>
                    </div>
                )}

                <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-lg border border-slate-200 bg-white shadow-xs">
                    <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 px-3.5 py-2.5">
                        <div className="flex flex-wrap items-center gap-2">
                            <div className="w-44">
                                <CustomSelect
                                    value={String(bulan)}
                                    onChange={(val) => ubahFilter({ bulan: Number(val) })}
                                    options={DAFTAR_BULAN}
                                    placeholder="Pilih Bulan"
                                />
                            </div>
                            {!isPimpinan && opsiTim.length > 1 && (
                                <div className="w-56">
                                    <CustomSelect
                                        value={String(timId)}
                                        onChange={(val) => ubahFilter({ tim_id: Number(val) })}
                                        options={opsiTim}
                                        placeholder="Pilih Tim"
                                    />
                                </div>
                            )}
                            <div className="relative w-56 sm:w-64">
                                <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                                <input
                                    type="text"
                                    value={cari}
                                    onChange={(e) => {
                                        setCari(e.target.value);
                                        setHalaman(1);
                                    }}
                                    placeholder={isPimpinan ? 'Cari nama ketua atau tim...' : 'Cari nama atau NIP anggota...'}
                                    className="h-9 w-full rounded-md border border-slate-300 bg-white pl-8 pr-7 text-xs text-slate-800 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-1 focus:ring-blue-600"
                                />
                                {cari && (
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setCari('');
                                            setHalaman(1);
                                        }}
                                        className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-0.5 text-slate-400 hover:text-slate-700"
                                    >
                                        <X className="h-3.5 w-3.5" />
                                    </button>
                                )}
                            </div>
                        </div>

                        <div className="hidden flex-wrap items-center gap-1.5 text-[11px] xl:flex">
                            <span className="rounded border border-emerald-200 bg-emerald-50 px-2 py-0.5 font-medium text-emerald-700">91–100: Sangat Baik</span>
                            <span className="rounded border border-blue-200 bg-blue-50 px-2 py-0.5 font-medium text-blue-700">76–90: Baik</span>
                            <span className="rounded border border-amber-200 bg-amber-50 px-2 py-0.5 font-medium text-amber-700">61–75: Cukup</span>
                            <span className="rounded border border-rose-200 bg-rose-50 px-2 py-0.5 font-medium text-rose-700">≤60: Kurang</span>
                        </div>
                    </div>

                    <div ref={areaTabelRef} className="min-h-0 flex-1 overflow-x-auto overflow-y-hidden">
                        <table className="w-full min-w-[960px] border-collapse text-left text-xs text-slate-700">
                            <thead>
                                <tr className="text-[11px] font-semibold uppercase tracking-wider text-slate-700" style={{ height: TINGGI_HEADER }}>
                                    <th className={`${thHeader} w-12 px-3 text-center`}>No</th>
                                    <th className={`${thHeader} px-3`}>{isPimpinan ? 'Nama Ketua Tim & Tim Kerja' : 'Nama Anggota Tim'}</th>
                                    <th className={`${thHeader} w-28 px-2 text-center`}>Disiplin (20%)</th>
                                    <th className={`${thHeader} w-28 px-2 text-center`}>Kinerja (60%)</th>
                                    <th className={`${thHeader} w-28 px-2 text-center`}>Kerja Sama (20%)</th>
                                    <th className={`${thHeader} w-36 px-3 text-center`}>Nilai Akhir & Predikat</th>
                                    <th className={`${thHeader} w-48 px-3`}>Catatan</th>
                                    <th className={`${thHeader} w-32 px-3 text-center`}>Aksi</th>
                                </tr>
                            </thead>
                            <tbody>
                                {total > 0 ? (
                                    <>
                                        {barisTampil.map((item, idx) => {
                                            const predikat = hitungPredikat(item.rata_rata);
                                            const lengkap =
                                                item.nilai_kedisiplinan !== '' &&
                                                item.nilai_kinerja !== '' &&
                                                item.nilai_kerjasama !== '';

                                            return (
                                                <tr
                                                    key={item.anggota_id}
                                                    style={{ height: TINGGI_BARIS }}
                                                    className="transition-colors odd:bg-white even:bg-slate-100/80 hover:bg-blue-50/60 focus-within:bg-blue-50/70"
                                                >
                                                    <td className="px-3 text-center font-mono text-[11px] text-slate-500 tabular-nums">
                                                        {indeksAwal + idx + 1}
                                                    </td>
                                                    <td className="px-3">
                                                        <div className="flex items-center gap-1.5">
                                                            <span className="truncate font-semibold text-slate-900">{item.nama}</span>
                                                            {item.sudah_dinilai && (
                                                                <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
                                                            )}
                                                        </div>
                                                        <div className="flex items-center gap-1.5 text-[10px] leading-tight text-slate-500">
                                                            <span className="font-mono">{item.nip || '-'}</span>
                                                            {isPimpinan && item.nama_tim && (
                                                                <>
                                                                    <span>•</span>
                                                                    <span className="truncate font-medium text-blue-700">{item.nama_tim}</span>
                                                                </>
                                                            )}
                                                        </div>
                                                    </td>
                                                    <td className="px-2 text-center">
                                                        <input
                                                            type="number"
                                                            min={0}
                                                            max={100}
                                                            step="0.01"
                                                            disabled={!isBulanTerlewati}
                                                            value={item.nilai_kedisiplinan}
                                                            onChange={(e) => ubahNilai(item.anggota_id, 'nilai_kedisiplinan', e.target.value)}
                                                            placeholder="0-100"
                                                            className="h-8 w-20 rounded border border-slate-300 bg-white px-2 text-center text-xs font-semibold tabular-nums focus:border-blue-600 focus:outline-none focus:ring-1 focus:ring-blue-600 disabled:bg-slate-100 disabled:text-slate-400"
                                                        />
                                                    </td>
                                                    <td className="px-2 text-center">
                                                        <input
                                                            type="number"
                                                            min={0}
                                                            max={100}
                                                            step="0.01"
                                                            disabled={!isBulanTerlewati}
                                                            value={item.nilai_kinerja}
                                                            onChange={(e) => ubahNilai(item.anggota_id, 'nilai_kinerja', e.target.value)}
                                                            placeholder="0-100"
                                                            className="h-8 w-20 rounded border border-slate-300 bg-white px-2 text-center text-xs font-semibold tabular-nums focus:border-blue-600 focus:outline-none focus:ring-1 focus:ring-blue-600 disabled:bg-slate-100 disabled:text-slate-400"
                                                        />
                                                    </td>
                                                    <td className="px-2 text-center">
                                                        <input
                                                            type="number"
                                                            min={0}
                                                            max={100}
                                                            step="0.01"
                                                            disabled={!isBulanTerlewati}
                                                            value={item.nilai_kerjasama}
                                                            onChange={(e) => ubahNilai(item.anggota_id, 'nilai_kerjasama', e.target.value)}
                                                            placeholder="0-100"
                                                            className="h-8 w-20 rounded border border-slate-300 bg-white px-2 text-center text-xs font-semibold tabular-nums focus:border-blue-600 focus:outline-none focus:ring-1 focus:ring-blue-600 disabled:bg-slate-100 disabled:text-slate-400"
                                                        />
                                                    </td>
                                                    <td className="px-3 text-center">
                                                        {predikat ? (
                                                            <div className="inline-flex items-center gap-1.5">
                                                                <span className="font-bold text-slate-900 tabular-nums">{item.rata_rata}</span>
                                                                <span className={`rounded border px-1.5 py-0.5 text-[10px] font-semibold ${predikat.kelas}`}>
                                                                    {predikat.label}
                                                                </span>
                                                            </div>
                                                        ) : (
                                                            <span className="text-slate-400">-</span>
                                                        )}
                                                    </td>
                                                    <td className="px-2">
                                                        <input
                                                            type="text"
                                                            disabled={!isBulanTerlewati}
                                                            value={item.catatan}
                                                            onChange={(e) => ubahNilai(item.anggota_id, 'catatan', e.target.value)}
                                                            placeholder="Catatan evaluasi..."
                                                            className="h-8 w-full rounded border border-slate-300 bg-white px-2.5 text-xs focus:border-blue-600 focus:outline-none focus:ring-1 focus:ring-blue-600 disabled:bg-slate-100 disabled:text-slate-400"
                                                        />
                                                    </td>
                                                    <td className="px-2 text-center">
                                                        <div className="inline-flex items-center justify-center gap-1.5">
                                                            <button
                                                                type="button"
                                                                disabled={!isBulanTerlewati || !lengkap || menyimpanId === item.anggota_id}
                                                                onClick={() => simpanBaris(item)}
                                                                className="inline-flex h-8 items-center gap-1 rounded-md bg-blue-600 px-2.5 text-xs font-semibold text-white transition-colors hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-400"
                                                            >
                                                                <Save className="h-3.5 w-3.5" />
                                                                <span>{menyimpanId === item.anggota_id ? '...' : 'Simpan'}</span>
                                                            </button>

                                                            {isBulanTerlewati && item.sudah_dinilai && item.penilaian_id && (
                                                                <button
                                                                    type="button"
                                                                    onClick={() => setTargetReset(item)}
                                                                    className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-slate-300 bg-white text-slate-600 transition-colors hover:border-rose-300 hover:bg-rose-50 hover:text-rose-600"
                                                                    title="Reset Nilai"
                                                                >
                                                                    <RotateCcw className="h-3.5 w-3.5" />
                                                                </button>
                                                            )}
                                                        </div>
                                                    </td>
                                                </tr>
                                            );
                                        })}
                                        {Array.from({ length: barisKosong }).map((_, idx) => (
                                            <tr
                                                key={`kosong-${idx}`}
                                                style={{ height: TINGGI_BARIS }}
                                                className={(barisTampil.length + idx) % 2 === 0 ? 'bg-white' : 'bg-slate-100/80'}
                                            >
                                                <td colSpan={8} />
                                            </tr>
                                        ))}
                                    </>
                                ) : (
                                    <tr style={{ height: TINGGI_BARIS * Math.max(3, perHalaman) }}>
                                        <td colSpan={8} className="bg-white px-4 text-center text-xs text-slate-400">
                                            {isPimpinan
                                                ? 'Belum ada Ketua Tim terdaftar pada Master Tim tahun ini.'
                                                : 'Belum ada anggota terdaftar pada tim ini.'}
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>

                    <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-t border-slate-200 bg-white px-4 py-2">
                        <p className="text-xs font-medium text-slate-500 tabular-nums">
                            Menampilkan {total === 0 ? 0 : indeksAwal + 1} sampai {indeksAwal + barisTampil.length} dari {total} {labelTarget.toLowerCase()}
                        </p>

                        <nav className="flex items-center gap-1" aria-label="Navigasi halaman">
                            <button
                                type="button"
                                onClick={() => setHalaman(Math.max(1, halamanAktif - 1))}
                                disabled={halamanAktif === 1}
                                className={`${tombolHal} text-slate-600 hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40`}
                            >
                                <ChevronLeft className="h-3.5 w-3.5" />
                            </button>
                            {buatHalaman(halamanAktif, totalHalaman).map((p, i) =>
                                p === '...' ? (
                                    <span key={`jeda-${i}`} className="select-none px-1 text-xs text-slate-400">
                                        …
                                    </span>
                                ) : (
                                    <button
                                        key={p}
                                        type="button"
                                        onClick={() => setHalaman(p)}
                                        className={`${tombolHal} ${
                                            p === halamanAktif ? 'bg-blue-600 text-white' : 'text-slate-600 hover:bg-slate-100'
                                        }`}
                                    >
                                        {p}
                                    </button>
                                )
                            )}
                            <button
                                type="button"
                                onClick={() => setHalaman(Math.min(totalHalaman, halamanAktif + 1))}
                                disabled={halamanAktif === totalHalaman}
                                className={`${tombolHal} text-slate-600 hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40`}
                            >
                                <ChevronRight className="h-3.5 w-3.5" />
                            </button>
                        </nav>
                    </div>
                </div>
            </div>

            {targetReset &&
                typeof document !== 'undefined' &&
                createPortal(
                    <div
                        className="fixed inset-0 z-[9999] flex items-center justify-center bg-slate-950/45 p-4 backdrop-blur-[1px]"
                        onClick={() => !mereset && setTargetReset(null)}
                    >
                        <div
                            className="w-full max-w-md overflow-hidden rounded-xl border border-slate-200 bg-white shadow-2xl"
                            onClick={(e) => e.stopPropagation()}
                        >
                            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3.5">
                                <div className="flex items-center gap-2 text-rose-600">
                                    <AlertTriangle className="h-4 w-4 shrink-0" />
                                    <h3 className="text-sm font-bold text-slate-900">Reset Nilai Penilaian</h3>
                                </div>
                                <button
                                    type="button"
                                    disabled={mereset}
                                    onClick={() => setTargetReset(null)}
                                    className="rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 disabled:opacity-40"
                                >
                                    <X className="h-4 w-4" />
                                </button>
                            </div>

                            <div className="px-5 py-4 text-xs leading-relaxed text-slate-600">
                                Kosongkan kembali nilai penilaian untuk{' '}
                                <span className="font-semibold text-slate-900">{targetReset.nama}</span> pada bulan{' '}
                                <span className="font-semibold text-slate-900">
                                    {DAFTAR_BULAN.find((b) => b.value === String(bulan))?.label}
                                </span>
                                ?
                            </div>

                            <div className="flex items-center justify-end gap-2 border-t border-slate-100 bg-slate-50/70 px-5 py-3">
                                <button
                                    type="button"
                                    disabled={mereset}
                                    onClick={() => setTargetReset(null)}
                                    className="inline-flex h-8 items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                                >
                                    <X className="h-3.5 w-3.5" />
                                    <span>Batal</span>
                                </button>
                                <button
                                    type="button"
                                    disabled={mereset}
                                    onClick={konfirmasiReset}
                                    className="inline-flex h-8 items-center gap-1.5 rounded-md bg-rose-600 px-3.5 text-xs font-semibold text-white hover:bg-rose-700 disabled:opacity-50"
                                >
                                    <RotateCcw className="h-3.5 w-3.5" />
                                    <span>{mereset ? 'Mereset...' : 'Ya, Reset Nilai'}</span>
                                </button>
                            </div>
                        </div>
                    </div>,
                    document.body
                )}
        </AuthenticatedLayout>
    );
}

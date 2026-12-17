import { useMemo, useState } from 'react';
import { Head } from '@inertiajs/react';
import AuthenticatedLayout from '@/Components/Layout/AuthenticatedLayout';
import {
    Search,
    Star,
    MessageSquareText,
    RotateCcw,
    CheckCircle2,
    Users,
    Clock,
} from 'lucide-react';

const ROLE_LABELS = {
    super_admin: 'Super Admin',
    pimpinan: 'Pimpinan',
    operator: 'Operator',
    ketua_tim: 'Ketua Tim',
    pegawai: 'Pegawai',
    mitra: 'Mitra',
};

const SESUAI_CONFIG = {
    ya: {
        label: 'Sudah Sesuai',
        className: 'bg-emerald-100 text-emerald-800',
    },
    sebagian: {
        label: 'Sebagian',
        className: 'bg-amber-100 text-amber-800',
    },
    tidak: {
        label: 'Belum Sesuai',
        className: 'bg-rose-100 text-rose-800',
    },
};

const formatWaktu = (raw) => {
    if (!raw) return '-';
    const date = new Date(raw.replace(' ', 'T'));
    if (Number.isNaN(date.getTime())) return raw;
    return date.toLocaleString('id-ID', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
    });
};

export default function PenilaianAplikasi({ auth, penilaian = [], ringkasan = {} }) {
    const [pencarian, setPencarian] = useState('');
    const [filterRating, setFilterRating] = useState('semua');
    const [filterSesuai, setFilterSesuai] = useState('semua');

    const daftarFiltered = useMemo(() => {
        const q = pencarian.trim().toLowerCase();

        return penilaian.filter((item) => {
            const cocokCari = !q || [
                item.nama_pegawai,
                item.username,
                ROLE_LABELS[item.role] || item.role,
                item.kritik_saran,
                item.halaman_terakhir,
            ].some((val) => String(val ?? '').toLowerCase().includes(q));

            const cocokRating =
                filterRating === 'semua' || Number(item.rating) === Number(filterRating);

            const cocokSesuai =
                filterSesuai === 'semua' || item.sesuai_kebutuhan === filterSesuai;

            return cocokCari && cocokRating && cocokSesuai;
        });
    }, [penilaian, pencarian, filterRating, filterSesuai]);

    const resetFilter = () => {
        setPencarian('');
        setFilterRating('semua');
        setFilterSesuai('semua');
    };

    return (
        <AuthenticatedLayout user={auth?.user}>
            <Head title="Penilaian Aplikasi" />

            <div className="w-full max-w-full space-y-4">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div className="min-w-0">
                        <h1 className="text-base font-semibold tracking-tight text-slate-900">
                            Penilaian Aplikasi & Kritik Saran
                        </h1>
                        <p className="mt-0.5 text-xs text-slate-500">
                            Rekap masukan pengguna untuk evaluasi kepuasan dan pengembangan SIMANTU
                        </p>
                    </div>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                    <div className="flex items-center gap-3 rounded-lg border border-slate-200 bg-white p-3.5 shadow-sm">
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-blue-50 text-blue-600">
                            <Users className="h-4.5 w-4.5" />
                        </div>
                        <div>
                            <p className="text-[11px] font-medium text-slate-500">Total Responden</p>
                            <p className="text-base font-bold text-slate-900">
                                {ringkasan.total ?? 0}{' '}
                                <span className="text-xs font-medium text-slate-500">pegawai</span>
                            </p>
                        </div>
                    </div>

                    <div className="flex items-center gap-3 rounded-lg border border-slate-200 bg-white p-3.5 shadow-sm">
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-amber-50 text-amber-500">
                            <Star className="h-4.5 w-4.5 fill-amber-400" />
                        </div>
                        <div>
                            <p className="text-[11px] font-medium text-slate-500">Rata-rata Rating</p>
                            <p className="text-base font-bold text-slate-900">
                                {ringkasan.rata_rating ?? 0}{' '}
                                <span className="text-xs font-medium text-slate-500">/ 5.0</span>
                            </p>
                        </div>
                    </div>

                    <div className="flex items-center gap-3 rounded-lg border border-slate-200 bg-white p-3.5 shadow-sm">
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-emerald-50 text-emerald-600">
                            <CheckCircle2 className="h-4.5 w-4.5" />
                        </div>
                        <div>
                            <p className="text-[11px] font-medium text-slate-500">Sudah Sesuai Kebutuhan</p>
                            <p className="text-base font-bold text-slate-900">
                                {ringkasan.persen_sesuai ?? 0}%{' '}
                                <span className="text-xs font-medium text-slate-500">
                                    ({ringkasan.sesuai_ya ?? 0} orang)
                                </span>
                            </p>
                        </div>
                    </div>
                </div>

                <section className="relative flex w-full flex-col rounded-lg border border-slate-200 bg-white shadow-sm">
                    <div className="flex flex-col gap-2.5 border-b border-slate-200 p-3 sm:flex-row sm:items-center sm:justify-between">
                        <div className="flex min-w-0 flex-1 flex-col gap-2 sm:flex-row sm:items-center">
                            <div className="relative min-w-0 flex-1">
                                <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                                <input
                                    type="search"
                                    value={pencarian}
                                    onChange={(e) => setPencarian(e.target.value)}
                                    placeholder="Cari nama pegawai, peran, isi kritik/saran, atau halaman..."
                                    className="h-8 w-full min-w-0 rounded-md border border-slate-300 bg-white pl-8 pr-2.5 text-xs font-medium text-slate-800 outline-none transition focus:border-blue-600 focus:ring-1 focus:ring-blue-600"
                                />
                            </div>

                            <select
                                value={filterRating}
                                onChange={(e) => setFilterRating(e.target.value)}
                                className="h-8 rounded-md border border-slate-300 bg-white px-2.5 text-xs font-medium text-slate-700 outline-none transition focus:border-blue-600 focus:ring-1 focus:ring-blue-600 sm:w-36"
                            >
                                <option value="semua">Semua Rating</option>
                                <option value="5">5 Bintang</option>
                                <option value="4">4 Bintang</option>
                                <option value="3">3 Bintang</option>
                                <option value="2">2 Bintang</option>
                                <option value="1">1 Bintang</option>
                            </select>

                            <select
                                value={filterSesuai}
                                onChange={(e) => setFilterSesuai(e.target.value)}
                                className="h-8 rounded-md border border-slate-300 bg-white px-2.5 text-xs font-medium text-slate-700 outline-none transition focus:border-blue-600 focus:ring-1 focus:ring-blue-600 sm:w-44"
                            >
                                <option value="semua">Semua Kesesuaian</option>
                                <option value="ya">Sudah Sesuai</option>
                                <option value="sebagian">Sebagian</option>
                                <option value="tidak">Belum Sesuai</option>
                            </select>
                        </div>

                        <button
                            type="button"
                            onClick={resetFilter}
                            className="inline-flex h-8 items-center justify-center gap-1.5 rounded-md border border-slate-300 bg-white px-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                        >
                            <RotateCcw className="h-3.5 w-3.5" />
                            <span>Reset</span>
                        </button>
                    </div>

                    <div className="max-h-[calc(100vh-21rem)] min-h-[300px] w-full overflow-auto">
                        <table className="w-full table-auto border-collapse text-left text-xs">
                            <thead className="sticky top-0 z-10 border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-600">
                                <tr>
                                    <th className="w-12 px-3 py-2.5 text-center whitespace-nowrap">No</th>
                                    <th className="px-3 py-2.5 whitespace-nowrap">Pegawai</th>
                                    <th className="px-3 py-2.5 text-center whitespace-nowrap">Rating</th>
                                    <th className="px-3 py-2.5 text-center whitespace-nowrap">Kesesuaian</th>
                                    <th className="px-3 py-2.5 min-w-[260px]">Kritik & Saran</th>
                                    <th className="px-3 py-2.5 whitespace-nowrap">Halaman</th>
                                    <th className="px-3 py-2.5 whitespace-nowrap">Waktu</th>
                                </tr>
                            </thead>

                            <tbody className="divide-y divide-slate-100">
                                {daftarFiltered.length === 0 ? (
                                    <tr>
                                        <td colSpan={7} className="px-4 py-12 text-center">
                                            <MessageSquareText className="mx-auto h-8 w-8 text-slate-300" />
                                            <p className="mt-2 text-xs font-semibold text-slate-600">
                                                Belum ada penilaian aplikasi ditemukan
                                            </p>
                                            <p className="mt-0.5 text-[11px] text-slate-400">
                                                Masukan dari pegawai akan tampil otomatis di sini.
                                            </p>
                                        </td>
                                    </tr>
                                ) : (
                                    daftarFiltered.map((item, idx) => {
                                        const sesuai = SESUAI_CONFIG[item.sesuai_kebutuhan] || {
                                            label: item.sesuai_kebutuhan || '-',
                                            className: 'bg-slate-100 text-slate-700',
                                        };

                                        return (
                                            <tr key={item.id} className="align-top transition-colors hover:bg-slate-50/80">
                                                <td className="px-3 py-2.5 text-center font-mono text-[11px] font-semibold text-slate-500 whitespace-nowrap">
                                                    {idx + 1}
                                                </td>
                                                <td className="px-3 py-2.5 whitespace-nowrap">
                                                    <p className="font-semibold text-slate-900">
                                                        {item.nama_pegawai}
                                                    </p>
                                                    <span className="mt-0.5 inline-flex items-center rounded bg-blue-50 px-1.5 py-0.5 text-[10px] font-semibold text-blue-700">
                                                        {ROLE_LABELS[item.role] || item.role || '-'}
                                                    </span>
                                                </td>
                                                <td className="px-3 py-2.5 text-center whitespace-nowrap">
                                                    <div className="inline-flex items-center gap-0.5">
                                                        {[1, 2, 3, 4, 5].map((s) => (
                                                            <Star
                                                                key={s}
                                                                className={`h-3.5 w-3.5 ${
                                                                    s <= Number(item.rating)
                                                                        ? 'fill-amber-400 text-amber-400'
                                                                        : 'text-slate-200'
                                                                }`}
                                                            />
                                                        ))}
                                                    </div>
                                                </td>
                                                <td className="px-3 py-2.5 text-center whitespace-nowrap">
                                                    <span
                                                        className={`inline-flex items-center rounded-md px-2 py-0.5 text-[11px] font-semibold ${sesuai.className}`}
                                                    >
                                                        {sesuai.label}
                                                    </span>
                                                </td>
                                                <td className="px-3 py-2.5 text-slate-700 leading-relaxed whitespace-pre-line">
                                                    {item.kritik_saran}
                                                </td>
                                                <td className="px-3 py-2.5 font-mono text-[11px] text-slate-500 whitespace-nowrap">
                                                    {item.halaman_terakhir || '-'}
                                                </td>
                                                <td className="px-3 py-2.5 text-[11px] text-slate-500 whitespace-nowrap">
                                                    <div className="inline-flex items-center gap-1">
                                                        <Clock className="h-3 w-3 text-slate-400" />
                                                        <span>{formatWaktu(item.created_at)}</span>
                                                    </div>
                                                </td>
                                            </tr>
                                        );
                                    })
                                )}
                            </tbody>
                        </table>
                    </div>

                    <div className="flex items-center justify-between rounded-b-lg border-t border-slate-200 bg-slate-50/50 px-3 py-2 text-xs text-slate-600">
                        <span>
                            Menampilkan {daftarFiltered.length} dari {penilaian.length} penilaian
                        </span>
                    </div>
                </section>
            </div>
        </AuthenticatedLayout>
    );
}

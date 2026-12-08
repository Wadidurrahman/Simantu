<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Inertia\Inertia;

class MasterMitraController extends Controller
{
    public function index(Request $request)
    {
        $search = trim((string) $request->query('search', ''));
        $status = trim((string) $request->query('status', ''));

        $query = DB::table('tb_mitra as m')
            ->leftJoin('users as u', 'u.id', '=', 'm.user_id')
            ->select(
                'm.id',
                'm.id_sobat',
                'm.user_id',
                'm.nama',
                'm.email',
                'm.no_hp',
                'm.jenis_kelamin',
                'm.status',
                'm.created_at',
                'u.username as akun_username'
            );

        if ($search !== '') {
            $query->where(function ($q) use ($search) {
                $q->where('m.nama', 'like', "%{$search}%")
                    ->orWhere('m.id_sobat', 'like', "%{$search}%")
                    ->orWhere('m.email', 'like', "%{$search}%")
                    ->orWhere('m.no_hp', 'like', "%{$search}%");
            });
        }

        if ($status !== '' && in_array($status, ['aktif', 'nonaktif'], true)) {
            $query->where('m.status', $status);
        }

        $mitras = $query->orderBy('m.nama')->get();

        $usersMitra = DB::table('users')
            ->where('role', 'mitra')
            ->select('id', 'name', 'username', 'email')
            ->orderBy('name')
            ->get();

        return Inertia::render('Mitra/MasterMitra', [
            'mitras' => $mitras,
            'usersMitra' => $usersMitra,
            'filters' => [
                'search' => $search,
                'status' => $status,
            ],
        ]);
    }

    public function store(Request $request)
    {
        $validated = $request->validate([
            'id_sobat' => ['nullable', 'string', 'max:30', Rule::unique('tb_mitra', 'id_sobat')],
            'user_id' => ['nullable', 'integer', Rule::exists('users', 'id')],
            'nama' => ['required', 'string', 'max:255'],
            'email' => ['nullable', 'email', 'max:255'],
            'no_hp' => ['nullable', 'string', 'max:30'],
            'jenis_kelamin' => ['nullable', Rule::in(['laki-laki', 'perempuan'])],
            'status' => ['required', Rule::in(['aktif', 'nonaktif'])],
        ]);

        DB::table('tb_mitra')->insert([
            'id_sobat' => $validated['id_sobat'] ?: null,
            'user_id' => $validated['user_id'] ?: null,
            'nama' => $validated['nama'],
            'email' => $validated['email'] ?: null,
            'no_hp' => $validated['no_hp'] ?: null,
            'jenis_kelamin' => $validated['jenis_kelamin'] ?: null,
            'status' => $validated['status'],
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        return back()->with('success', 'Data mitra berhasil ditambahkan.');
    }

    public function update(Request $request, int $id)
    {
        $mitra = DB::table('tb_mitra')->where('id', $id)->first();
        abort_if(!$mitra, 404);

        $validated = $request->validate([
            'id_sobat' => ['nullable', 'string', 'max:30', Rule::unique('tb_mitra', 'id_sobat')->ignore($id)],
            'user_id' => ['nullable', 'integer', Rule::exists('users', 'id')],
            'nama' => ['required', 'string', 'max:255'],
            'email' => ['nullable', 'email', 'max:255'],
            'no_hp' => ['nullable', 'string', 'max:30'],
            'jenis_kelamin' => ['nullable', Rule::in(['laki-laki', 'perempuan'])],
            'status' => ['required', Rule::in(['aktif', 'nonaktif'])],
        ]);

        DB::table('tb_mitra')->where('id', $id)->update([
            'id_sobat' => $validated['id_sobat'] ?: null,
            'user_id' => $validated['user_id'] ?: null,
            'nama' => $validated['nama'],
            'email' => $validated['email'] ?: null,
            'no_hp' => $validated['no_hp'] ?: null,
            'jenis_kelamin' => $validated['jenis_kelamin'] ?: null,
            'status' => $validated['status'],
            'updated_at' => now(),
        ]);

        return back()->with('success', 'Data mitra berhasil diperbarui.');
    }

    public function destroy(int $id)
    {
        $dipakai = DB::table('tb_kegiatan_petugas')->where('mitra_id', $id)->exists();
        if ($dipakai) {
            return back()->withErrors([
                'error' => 'Mitra tidak dapat dihapus karena sudah terdaftar pada penugasan/honor kegiatan.',
            ]);
        }

        DB::table('tb_mitra')->where('id', $id)->delete();

        return back()->with('success', 'Data mitra berhasil dihapus.');
    }
}

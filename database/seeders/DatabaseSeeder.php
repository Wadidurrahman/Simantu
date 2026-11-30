<?php

namespace Database\Seeders;

use App\Models\Tim;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Schema;
use RuntimeException;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        if (
            !app()->environment('local') ||
            DB::connection()->getDatabaseName() !== 'db_simantu'
        ) {
            throw new RuntimeException(
                'Seeder pengujian hanya dapat dijalankan pada lingkungan lokal db_simantu.'
            );
        }

        $daftarAkun = [
            'super_admin' => ['name' => 'Super Admin', 'nip' => '999999999999999991'],
            'pimpinan'    => ['name' => 'Pimpinan',    'nip' => '999999999999999992'],
            'operator'    => ['name' => 'Operator',    'nip' => '999999999999999993'],
            'ketua_tim'   => ['name' => 'Ketua Tim',   'nip' => '999999999999999994'],
            'pegawai'     => ['name' => 'Pegawai',     'nip' => '999999999999999995'],
            'mitra'       => ['name' => 'Mitra',       'nip' => '999999999999999996'],
        ];

        $kataSandi = '12345678';
        $penggunaUji = [];
        $kredensial = [];

        DB::statement('SET FOREIGN_KEY_CHECKS=0');

        try {
            foreach (['tb_anggota_tim', 'tb_tim', 'users'] as $tabel) {
                if (Schema::hasTable($tabel)) {
                    DB::table($tabel)->truncate();
                }
            }

            foreach ($daftarAkun as $role => $info) {
                $pengguna = new User();
                $pengguna->name = $info['name'];
                $pengguna->username = $role;
                $pengguna->email = $role . '@bps.go.id';
                $pengguna->verifikasi_email = '';
                $pengguna->password = Hash::make($kataSandi);
                $pengguna->must_change_password = true;
                $pengguna->role = $role;
                $pengguna->nip = $info['nip'];
                $pengguna->status = 'aktif';
                $pengguna->save();

                $penggunaUji[$role] = $pengguna;

                $kredensial[] = [
                    'username' => $role,
                    'role' => $role,
                    'nip' => $info['nip'],
                    'password' => $kataSandi,
                ];
            }

            $tahunSekarang = now('Asia/Jakarta')->year;
            $daftarTahun = [$tahunSekarang - 1, $tahunSekarang, $tahunSekarang + 1];

            foreach ($daftarTahun as $tahun) {
                $tim = new Tim();
                $tim->nama_tim = 'Tim SIMANTU ' . $tahun;
                $tim->tahun = (string) $tahun;
                $tim->ketua_id = $penggunaUji['ketua_tim']->id;
                $tim->status = 'aktif';

                if (Schema::hasColumn('tb_tim', 'kd_tim')) {
                    $tim->kd_tim = 'TIM01';
                }

                $tim->save();

                $tim->anggota()->sync([
                    $penggunaUji['pegawai']->id,
                ]);
            }
        } finally {
            DB::statement('SET FOREIGN_KEY_CHECKS=1');
        }

        $this->command?->info('Database dibersihkan dan 6 akun pengujian berhasil dibuat.');
        $this->command?->table(
            ['Username', 'Role', 'NIP', 'Password'],
            $kredensial
        );
    }
}

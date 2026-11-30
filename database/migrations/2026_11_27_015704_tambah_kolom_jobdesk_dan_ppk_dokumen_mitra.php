<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        $tabelHonor = Schema::hasTable('tb_honor_alokasi') ? 'tb_honor_alokasi' : (Schema::hasTable('tb_kegiatan_mitra') ? 'tb_kegiatan_mitra' : null);

        if ($tabelHonor) {
            Schema::table($tabelHonor, function (Blueprint $table) use ($tabelHonor) {
                if (!Schema::hasColumn($tabelHonor, 'jobdesk')) {
                    $table->text('jobdesk')->nullable();
                }
                if (!Schema::hasColumn($tabelHonor, 'nomor_kontrak')) {
                    $table->string('nomor_kontrak', 100)->nullable();
                }
                if (!Schema::hasColumn($tabelHonor, 'tanggal_kontrak')) {
                    $table->date('tanggal_kontrak')->nullable();
                }
                if (!Schema::hasColumn($tabelHonor, 'nomor_bast')) {
                    $table->string('nomor_bast', 100)->nullable();
                }
                if (!Schema::hasColumn($tabelHonor, 'tanggal_bast')) {
                    $table->date('tanggal_bast')->nullable();
                }
            });
        }

        if (Schema::hasTable('master_tahun')) {
            Schema::table('master_tahun', function (Blueprint $table) {
                if (!Schema::hasColumn('master_tahun', 'ppk_nama')) {
                    $table->string('ppk_nama')->nullable();
                }
                if (!Schema::hasColumn('master_tahun', 'ppk_nip')) {
                    $table->string('ppk_nip', 30)->nullable();
                }
                if (!Schema::hasColumn('master_tahun', 'ppk_jabatan')) {
                    $table->string('ppk_jabatan')->default('Pejabat Pembuat Komitmen BPS Kota Probolinggo');
                }
            });
        }
    }

    public function down(): void
    {
        $tabelHonor = Schema::hasTable('tb_honor_alokasi') ? 'tb_honor_alokasi' : (Schema::hasTable('tb_kegiatan_mitra') ? 'tb_kegiatan_mitra' : null);

        if ($tabelHonor) {
            Schema::table($tabelHonor, function (Blueprint $table) use ($tabelHonor) {
                $kolom = array_filter(['jobdesk', 'nomor_kontrak', 'tanggal_kontrak', 'nomor_bast', 'tanggal_bast'], fn ($c) => Schema::hasColumn($tabelHonor, $c));
                if (!empty($kolom)) {
                    $table->dropColumn($kolom);
                }
            });
        }

        if (Schema::hasTable('master_tahun')) {
            Schema::table('master_tahun', function (Blueprint $table) {
                $kolom = array_filter(['ppk_nama', 'ppk_nip', 'ppk_jabatan'], fn ($c) => Schema::hasColumn('master_tahun', $c));
                if (!empty($kolom)) {
                    $table->dropColumn($kolom);
                }
            });
        }
    }
};

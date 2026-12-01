<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (Schema::hasTable('master_tahun') && !Schema::hasColumn('master_tahun', 'batas_sbm')) {
            Schema::table('master_tahun', function (Blueprint $table) {
                $table->decimal('batas_sbm', 15, 2)->default(3300000)->after('tahun');
            });

            DB::table('master_tahun')->whereNull('batas_sbm')->update(['batas_sbm' => 3300000]);
        }
    }

    public function down(): void
    {
        if (Schema::hasTable('master_tahun') && Schema::hasColumn('master_tahun', 'batas_sbm')) {
            Schema::table('master_tahun', function (Blueprint $table) {
                $table->dropColumn('batas_sbm');
            });
        }
    }
};

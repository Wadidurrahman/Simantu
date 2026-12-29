<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Proyek extends Model
{
    protected $table = 'tb_proyek';
    protected $primaryKey = 'id_proyek';
    public $incrementing = false;
    protected $keyType = 'int';

    protected $fillable = [
        'id_proyek',
        'id_rk_ketua',
        'kd_proyek',
        'uraian_proyek',
        'jumlah_anggota',
    ];

    public function rkKetua()
    {
        return $this->belongsTo(RkKetua::class, 'id_rk_ketua', 'id_rk_ketua');
    }

    public function rkAnggotas()
    {
        return $this->hasMany(RkAnggota::class, 'id_proyek', 'id_proyek');
    }

    public function ikis()
    {
        return $this->hasMany(Iki::class, 'id_proyek', 'id_proyek');
    }
}

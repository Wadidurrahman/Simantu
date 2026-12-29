<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Iki extends Model
{
    protected $table = 'tb_iki';

    protected $fillable = [
        'user_id',
        'id_proyek',
        'id_rk_anggota',
        'rencana_kinerja',
        'iki',
        'status',
    ];

    public function user()
    {
        return $this->belongsTo(User::class, 'user_id');
    }

    public function proyek()
    {
        return $this->belongsTo(Proyek::class, 'id_proyek', 'id_proyek');
    }

    public function rkAnggota()
    {
        return $this->belongsTo(RkAnggota::class, 'id_rk_anggota', 'id');
    }
}

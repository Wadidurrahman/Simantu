<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class RkAnggota extends Model
{
    protected $table = 'tb_rk_anggota';

    protected $fillable = [
        'id_proyek',
        'tim_id',
        'user_id',
        'rk_anggota',
    ];

    public function proyek()
    {
        return $this->belongsTo(Proyek::class, 'id_proyek', 'id_proyek');
    }

    public function tim()
    {
        return $this->belongsTo(Tim::class, 'tim_id');
    }

    public function user()
    {
        return $this->belongsTo(User::class, 'user_id');
    }

    public function ikis()
    {
        return $this->hasMany(Iki::class, 'id_rk_anggota', 'id');
    }
}

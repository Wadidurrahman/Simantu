<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class RkKetua extends Model
{
    protected $table = 'tb_rk_ketua';
    protected $primaryKey = 'id_rk_ketua';
    public $incrementing = false;
    protected $keyType = 'int';

    protected $fillable = [
        'id_rk_ketua',
        'id_iku',
        'kd_rk_ketua',
        'rk_ketua',
        'tim_id',
        'ketua_id',
    ];

    public function iku()
    {
        return $this->belongsTo(Iku::class, 'id_iku', 'id_iku');
    }

    public function proyeks()
    {
        return $this->hasMany(Proyek::class, 'id_rk_ketua', 'id_rk_ketua');
    }

    public function ketua()
    {
        return $this->belongsTo(User::class, 'ketua_id');
    }

    public function tim()
    {
        return $this->belongsTo(Tim::class, 'tim_id');
    }
}

<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Iku extends Model
{
    protected $table = 'tb_iku';
    protected $primaryKey = 'id_iku';
    public $incrementing = false;
    protected $keyType = 'int';

    protected $fillable = [
        'id_iku',
        'uraian_iku',
        'target',
        'satuan',
        'tim_id',
        'ketua_id',
    ];

    protected $casts = [
        'target' => 'decimal:2',
    ];

    public function rkKetuas()
    {
        return $this->hasMany(RkKetua::class, 'id_iku', 'id_iku');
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

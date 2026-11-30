<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Casts\Attribute;
use Illuminate\Database\Eloquent\Model;

class KegiatanPetugas extends Model
{
    protected $table = 'tb_kegiatan_petugas';

    protected $guarded = ['id', 'jml_hr'];

    protected $appends = ['jml_hr'];

    protected function jmlHr(): Attribute
    {
        return Attribute::make(
            get: fn (mixed $value, array $attributes) =>
                isset($attributes['hr_satuan'], $attributes['vol'])
                    ? (float) $attributes['hr_satuan'] * (float) $attributes['vol']
                    : 0,
        );
    }
}

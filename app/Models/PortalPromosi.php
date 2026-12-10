<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

class PortalPromosi extends Model
{
    use SoftDeletes;

    protected $table = 'tb_portal_promosi';

    protected $fillable = [
        'judul',
        'gambar',
        'deskripsi',
        'tautan',
        'aktif',
    ];

    protected $casts = [
        'aktif' => 'boolean',
    ];

    public function scopeTayang(Builder $query): Builder
    {
        return $query
            ->where('aktif', true)
            ->orderByDesc('created_at')
            ->orderByDesc('id');
    }
}

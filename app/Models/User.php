<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

class User extends Authenticatable
{
    use HasFactory, Notifiable;

    protected $table = 'users';

    protected $fillable = [
        'name',
        'username',
        'email',
        'password',
        'jenis_kelamin',
        'id_jabatan',
        'nip',
        'no_hp',
        'golongan',
    ];

    protected $hidden = [
        'password',
        'remember_token',
    ];

    protected $casts = [
        'password' => 'hashed',
    ];

    protected $appends = [
        'effective_role',
    ];

    public function availableRoles(): array
    {
        $extraRoles = [];

        if (Schema::hasTable('user_roles')) {
            $extraRoles = DB::table('user_roles')
                ->where('user_id', $this->id)
                ->pluck('role')
                ->all();
        }

        return array_values(array_unique(array_filter([$this->role, ...$extraRoles])));
    }

    public function effectiveRole(): string
    {
        $active = session('active_role');
        $allowed = $this->availableRoles();

        if ($active && in_array($active, $allowed, true)) {
            return $active;
        }

        return (string) ($this->role ?? 'pegawai');
    }

    public function getEffectiveRoleAttribute(): string
    {
        return $this->effectiveRole();
    }

    public function isAdmin(): bool
    {
        return $this->effectiveRole() === 'super_admin';
    }

    public function isPimpinan(): bool
    {
        return $this->effectiveRole() === 'pimpinan';
    }

    public function isOperator(): bool
    {
        return $this->effectiveRole() === 'operator';
    }

    public function isKetua(): bool
    {
        return $this->effectiveRole() === 'ketua_tim';
    }

    public function isPegawai(): bool
    {
        return $this->effectiveRole() === 'pegawai';
    }

    public function isMitra(): bool
    {
        return $this->effectiveRole() === 'mitra';
    }

    public function isAktif(): bool
    {
        return $this->status === 'aktif';
    }

    public function canManageKegiatan(): bool
    {
        return $this->isAdmin()
            || $this->isOperator()
            || $this->isKetua();
    }

    public function timDipimpin(): HasMany
    {
        return $this->hasMany(
            Tim::class,
            'ketua_id',
            'id'
        );
    }

    public function timDiikuti(): BelongsToMany
    {
        return $this->belongsToMany(
            Tim::class,
            'tb_anggota_tim',
            'pegawai_id',
            'tim_id'
        )->withPivot('id')->withTimestamps();
    }
}

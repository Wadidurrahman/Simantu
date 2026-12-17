<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class PegawaiRequest extends FormRequest
{
    public function authorize(): bool
    {
        return in_array($this->user()?->effectiveRole(), ['super_admin', 'operator', 'pimpinan'], true);
    }

    public function rules(): array
    {
        $pegawai = $this->route('pegawai');
        $pegawaiId = is_object($pegawai) ? $pegawai->id : $pegawai;
        $isUpdate = $this->isMethod('put') || $this->isMethod('patch');

        return [
            'nip' => [
                'required',
                'string',
                'max:30',
                Rule::unique('users', 'nip')->ignore($pegawaiId),
            ],
            'nama_lengkap' => ['required', 'string', 'max:255'],
            'username' => [
                'nullable',
                'string',
                'max:255',
                Rule::unique('users', 'username')->ignore($pegawaiId),
            ],
            'jabatan' => ['required', 'string', 'max:255'],
            'golongan' => [
                'nullable',
                'string',
                Rule::in([
                    'I/a', 'I/b', 'I/c', 'I/d',
                    'II/a', 'II/b', 'II/c', 'II/d',
                    'III/a', 'III/b', 'III/c', 'III/d',
                    'IV/a', 'IV/b', 'IV/c', 'IV/d', 'IV/e',
                ]),
            ],
            'jenis_kelamin' => ['nullable', Rule::in(['laki-laki', 'perempuan'])],
            'role' => ['nullable', Rule::in(['super_admin', 'pimpinan', 'operator', 'ketua_tim', 'pegawai'])],
            'nomor_hp' => ['nullable', 'string', 'max:20'],
            'email' => [
                'nullable',
                'email',
                'max:100',
                Rule::unique('users', 'email')->ignore($pegawaiId),
            ],
            'password' => [
                $isUpdate ? 'nullable' : 'required',
                'string',
                'min:12',
            ],
            'is_active' => ['nullable', 'boolean'],
        ];
    }
}

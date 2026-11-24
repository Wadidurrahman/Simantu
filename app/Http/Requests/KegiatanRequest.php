<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class KegiatanRequest extends FormRequest
{
    public function authorize(): bool
    {
        return in_array($this->user()?->role, [
            'super_admin',
            'operator',
            'ketua_tim',
        ], true);
    }

    public function rules(): array
    {
        $tahun = (int) $this->session()->get('tahun_aktif', 0);

        return [
            'tim_id' => [
                $this->isMethod('post') ? 'required' : 'sometimes',
                'integer',
                Rule::exists('tb_tim', 'id')
                    ->where('tahun', (string) $tahun)
                    ->where('status', 'aktif'),
            ],
            'ur_giat' => ['required', 'string', 'max:255'],
            'satuan' => ['required', 'string', 'max:50'],
            'hr_satuan' => ['required', 'numeric', 'min:0'],
            'tanggal_mulai' => ['nullable', 'date'],
            'tanggal_selesai' => ['nullable', 'date', 'after_or_equal:tanggal_mulai'],
            'status' => ['nullable', Rule::in(['draft', 'aktif', 'selesai'])],
            'is_active' => ['sometimes', 'boolean'],
        ];
    }

    public function messages(): array
    {
        return [
            'tim_id.required' => 'Tim kerja wajib dipilih.',
            'tim_id.exists' => 'Tim kerja tidak ditemukan atau tidak aktif pada tahun ini.',
            'ur_giat.required' => 'Uraian kegiatan wajib diisi.',
            'satuan.required' => 'Satuan kegiatan wajib diisi.',
            'hr_satuan.required' => 'Rate honor per satuan wajib diisi.',
            'hr_satuan.min' => 'Rate honor tidak boleh bernilai negatif.',
            'tanggal_selesai.after_or_equal' => 'Tanggal selesai tidak boleh mendahului tanggal mulai.',
        ];
    }
}

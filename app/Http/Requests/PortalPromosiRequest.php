<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class PortalPromosiRequest extends FormRequest
{
    public function authorize(): bool
    {
        return auth()->check();
    }

    protected function prepareForValidation(): void
    {
        $this->merge([
            'judul' => is_string($this->judul) ? trim($this->judul) : $this->judul,
            'deskripsi' => is_string($this->deskripsi) && trim($this->deskripsi) !== '' ? trim($this->deskripsi) : null,
            'tautan' => is_string($this->tautan) && trim($this->tautan) !== '' ? trim($this->tautan) : null,
            'aktif' => filter_var($this->aktif, FILTER_VALIDATE_BOOLEAN, FILTER_NULL_ON_FAILURE) ?? false,
        ]);
    }

    public function rules(): array
    {
        $isUpdate = (bool) $this->route('id');

        return [
            'judul' => ['required', 'string', 'max:150'],
            'gambar' => [
                $isUpdate ? 'nullable' : 'required',
                'file',
                'mimes:jpg,jpeg,png,webp',
                'max:5120',
            ],
            'deskripsi' => ['nullable', 'string', 'max:1000'],
            'tautan' => ['nullable', 'url', 'max:500'],
            'aktif' => ['boolean'],
        ];
    }

    public function messages(): array
    {
        return [
            'judul.required' => 'Judul promosi wajib diisi.',
            'judul.max' => 'Judul promosi maksimal 150 karakter.',
            'gambar.required' => 'Poster promosi wajib diunggah.',
            'gambar.mimes' => 'Format poster harus JPG, JPEG, PNG, atau WebP.',
            'gambar.max' => 'Ukuran file poster maksimal 5 MB.',
            'tautan.url' => 'Tautan tujuan harus berupa URL yang valid (contoh: https://...).',
            'tautan.max' => 'Tautan tujuan maksimal 500 karakter.',
        ];
    }
}

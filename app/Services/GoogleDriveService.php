<?php

namespace App\Services;

use Google\Client;
use Google\Service\Drive;
use RuntimeException;

class GoogleDriveService
{
    private Drive $drive;

    public function __construct()
    {
        $client = new Client();
        $client->setApplicationName('SIMANTU');
        $client->setClientId(config('services.google_drive.client_id'));
        $client->setClientSecret(config('services.google_drive.client_secret'));
        $client->setScopes([Drive::DRIVE_FILE]);
        $client->setAccessType('offline');

        $refreshToken = config('services.google_drive.refresh_token');
        if (empty($refreshToken)) {
            throw new RuntimeException('Google Drive Refresh Token belum dikonfigurasi di .env SIMANTU.');
        }

        $token = $client->fetchAccessTokenWithRefreshToken($refreshToken);
        if (isset($token['error'])) {
            throw new RuntimeException('Gagal autentikasi Google Drive: ' . ($token['error_description'] ?? $token['error']));
        }

        $client->setAccessToken($token);
        $this->drive = new Drive($client);
    }

    public function download(string $fileId)
    {
        if (empty($fileId)) {
            throw new RuntimeException('Google Drive File ID tidak boleh kosong.');
        }

        return $this->drive->files->get($fileId, ['alt' => 'media']);
    }
}
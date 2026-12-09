<?php

namespace App\Http\Controllers\Concerns;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;

trait ServesStoredImage
{
    protected function storeImageAsWebp(
        UploadedFile $file,
        string $directory = 'products',
        int $maxDimension = 1200,
        int $quality = 82,
        string $disk = 'public',
    ): string {
        $webpBinary = $this->encodeImageToWebp($file, $maxDimension, $quality);
        $path = trim($directory, '/') . '/' . Str::uuid() . '.webp';

        Storage::disk($disk)->put($path, $webpBinary);

        return $path;
    }

    protected function encodeImageToWebp(UploadedFile $file, int $maxDimension = 1200, int $quality = 82): string
    {
        $realPath = $file->getRealPath();
        $contents = $realPath ? file_get_contents($realPath) : false;

        if ($contents === false || ! function_exists('imagecreatefromstring') || ! function_exists('imagewebp')) {
            return $contents !== false ? $contents : '';
        }

        $source = @imagecreatefromstring($contents);
        if ($source === false) {
            return $contents;
        }

        $width = imagesx($source);
        $height = imagesy($source);

        if ($width > $maxDimension || $height > $maxDimension) {
            $scale = min($maxDimension / max(1, $width), $maxDimension / max(1, $height));
            $newWidth = max(1, (int) round($width * $scale));
            $newHeight = max(1, (int) round($height * $scale));

            $resized = imagecreatetruecolor($newWidth, $newHeight);
            imagealphablending($resized, false);
            imagesavealpha($resized, true);
            $transparent = imagecolorallocatealpha($resized, 0, 0, 0, 127);
            imagefill($resized, 0, 0, $transparent);

            imagecopyresampled($resized, $source, 0, 0, 0, 0, $newWidth, $newHeight, $width, $height);
            imagedestroy($source);
            $source = $resized;
        } else {
            imagealphablending($source, false);
            imagesavealpha($source, true);
        }

        ob_start();
        imagewebp($source, null, $quality);
        $webp = ob_get_clean();
        imagedestroy($source);

        return is_string($webp) && $webp !== '' ? $webp : $contents;
    }

    protected function processStoredImage(UploadedFile $file, int $maxDimension = 1200, int $quality = 82): string
    {
        return $this->encodeImageToWebp($file, $maxDimension, $quality);
    }

    protected function detectStoredImageMime(string $binary): string
    {
        if (str_starts_with($binary, 'RIFF') && substr($binary, 8, 4) === 'WEBP') {
            return 'image/webp';
        }

        if (str_starts_with($binary, "\x89PNG\r\n\x1a\n")) {
            return 'image/png';
        }

        if (str_starts_with($binary, "\xFF\xD8\xFF")) {
            return 'image/jpeg';
        }

        if (str_starts_with($binary, 'GIF87a') || str_starts_with($binary, 'GIF89a')) {
            return 'image/gif';
        }

        if (strlen($binary) >= 12 && substr($binary, 4, 8) === 'ftypavif') {
            return 'image/avif';
        }

        if (function_exists('finfo_open')) {
            $finfo = finfo_open(FILEINFO_MIME_TYPE);
            if ($finfo !== false) {
                $detected = finfo_buffer($finfo, $binary);
                finfo_close($finfo);
                if (is_string($detected) && str_starts_with($detected, 'image/')) {
                    return $detected;
                }
            }
        }

        return 'image/webp';
    }

    protected function serveBinaryImage(?string $binary, ?string $etagSeed = null, int $maxAge = 86400, ?string $explicitMime = null): Response
    {
        abort_if(empty($binary), 404);

        $mime = $explicitMime ?? $this->detectStoredImageMime($binary);
        $etag = '"' . sha1(($etagSeed ?? '') . ':' . sha1($binary)) . '"';
        $cacheControl = "public, max-age={$maxAge}";

        if (request()->header('If-None-Match') === $etag) {
            return response('', 304)
                ->header('ETag', $etag)
                ->header('Cache-Control', $cacheControl);
        }

        return response($binary, 200)
            ->header('Content-Type', $mime)
            ->header('Content-Length', (string) strlen($binary))
            ->header('ETag', $etag)
            ->header('Cache-Control', $cacheControl);
    }

    protected function serveStoredImage(mixed ...$args): Response
    {
        $binary = null;
        $etagSeed = null;
        $explicitMime = null;

        foreach ($args as $arg) {
            if ($arg instanceof Request || $arg === null) {
                continue;
            }

            if ($arg instanceof Model) {
                $etagSeed = $arg::class . ':' . $arg->getKey();
                $raw = $arg->getRawOriginal('img')
                    ?? $arg->getRawOriginal('avatar')
                    ?? $arg->getRawOriginal('image')
                    ?? $arg->getAttribute('img')
                    ?? $arg->getAttribute('avatar');

                if (is_string($raw) && $raw !== '') {
                    $binary = $raw;
                }

                continue;
            }

            if (is_string($arg) && $arg !== '') {
                if (str_starts_with($arg, 'image/')) {
                    $explicitMime = $arg;
                } elseif ($binary === null) {
                    $binary = $arg;
                } elseif ($etagSeed === null) {
                    $etagSeed = $arg;
                }
            }
        }

        if (is_string($binary)) {
            if (str_starts_with($binary, 'data:image/') && str_contains($binary, ';base64,')) {
                [, $encoded] = explode(';base64,', $binary, 2);
                $decoded = base64_decode($encoded, true);
                if ($decoded !== false) {
                    $binary = $decoded;
                }
            } elseif (! str_contains($binary, "\0")) {
                $storagePath = ltrim(preg_replace('#^/?storage/#', '', $binary) ?? $binary, '/');
                if (strlen($storagePath) < 512 && Storage::disk('public')->exists($storagePath)) {
                    $binary = Storage::disk('public')->get($storagePath);
                } elseif (strlen($binary) > 16) {
                    $decoded = base64_decode($binary, true);
                    if ($decoded !== false && str_starts_with($this->detectStoredImageMime($decoded), 'image/')) {
                        $binary = $decoded;
                    }
                }
            }
        }

        return $this->serveBinaryImage($binary, $etagSeed, 86400, $explicitMime);
    }
}
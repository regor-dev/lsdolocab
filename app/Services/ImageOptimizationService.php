<?php

namespace App\Services;

use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;

class ImageOptimizationService
{
    public const MAX_WIDTH = 1200;
    public const QUALITY = 82;

    private const SUPPORTED_TYPES = [
        IMAGETYPE_JPEG => 'image/jpeg',
        IMAGETYPE_PNG  => 'image/png',
        IMAGETYPE_GIF  => 'image/gif',
        IMAGETYPE_WEBP => 'image/webp',
        IMAGETYPE_AVIF => 'image/avif',
    ];

    /**
     * Optimize and store an image on the public disk.
     *
     * Images wider than MAX_WIDTH are downscaled preserving aspect ratio and
     * alpha transparency (PNG/WebP). The result is encoded to WebP at QUALITY,
     * or AVIF when configured and supported, falling back to WebP.
     *
     * @param  UploadedFile|string  $image  An UploadedFile instance or a raw binary image string
     * @param  array{force_webp?: bool, filename?: string}  $options
     * @return string The relative path on the public disk, e.g. products/xxx.webp
     * @throws \InvalidArgumentException when the input is not a decodable image
     * @throws \RuntimeException when GD cannot encode the image
     */
    public function store(UploadedFile|string $image, string $directory, array $options = []): string
    {
        $forceWebp = $options['force_webp'] ?? false;
        $filename = $options['filename'] ?? null;

        $bytes = $image instanceof UploadedFile
            ? $image->get()
            : (string) $image;

        $info = @getimagesizefromstring($bytes);
        if ($info === false || ! isset($info[2], self::SUPPORTED_TYPES[$info[2]])) {
            throw new \InvalidArgumentException('Not a supported image: '.($image instanceof UploadedFile
                ? $image->getClientOriginalName()
                : 'binary string'));
        }

        $source = @imagecreatefromstring($bytes);
        if ($source === false) {
            throw new \InvalidArgumentException('GD could not decode the image.');
        }

        try {
            $source = $this->resizeToMaxWidth($source);
            [$encoded, $extension] = $this->encodeToWebpOrAvif($source, $forceWebp);
        } finally {
            imagedestroy($source);
        }

        $name = $filename ?? Str::uuid()->toString();
        $path = rtrim($directory, '/').'/'.$name.'.'.$extension;

        $disk = Storage::disk('public');
        $targetDirectory = dirname($path);
        if (! $disk->exists($targetDirectory)) {
            $disk->makeDirectory($targetDirectory, 0755, true);
        }

        $disk->put($path, $encoded);

        return $path;
    }

    /**
     * Same as store(), but always emits a .webp file.
     *
     * @param  UploadedFile|string  $image
     * @return string
     * @throws \InvalidArgumentException|\RuntimeException
     */
    public function storeAsWebp(UploadedFile|string $image, string $directory, array $options = []): string
    {
        return $this->store($image, $directory, array_replace($options, ['force_webp' => true]));
    }

    private function resizeToMaxWidth(\GdImage $image): \GdImage
    {
        $width = imagesx($image);
        $height = imagesy($image);

        if ($width <= self::MAX_WIDTH) {
            return $image;
        }

        $newHeight = (int) max(1, round($height * (self::MAX_WIDTH / $width)));
        $resized = imagecreatetruecolor(self::MAX_WIDTH, $newHeight);

        if ($resized === false) {
            return $image;
        }

        // Start from a fully transparent canvas so PNG/WebP alpha channels
        // survive the resample instead of turning black.
        imagealphablending($resized, false);
        imagesavealpha($resized, true);
        $transparent = imagecolorallocatealpha($resized, 0, 0, 0, 127);
        imagefilledrectangle($resized, 0, 0, self::MAX_WIDTH, $newHeight, $transparent);

        imagecopyresampled($resized, $image, 0, 0, 0, 0, self::MAX_WIDTH, $newHeight, $width, $height);

        return $resized;
    }

    /** @return array{0: string, 1: string} Encoded bytes and extension. */
    private function encodeToWebpOrAvif(\GdImage $image, bool $forceWebp): array
    {
        $useAvif = ! $forceWebp
            && (bool) config('services.image_optimization.avif', false)
            && function_exists('imageavif');

        if ($useAvif) {
            ob_start();
            $ok = @imageavif($image, null, self::QUALITY);
            $bytes = ob_get_clean();

            if ($ok && $bytes !== '') {
                return [$bytes, 'avif'];
            }
        }

        ob_start();
        $ok = @imagewebp($image, null, self::QUALITY);
        $bytes = ob_get_clean();

        if (! $ok || $bytes === '') {
            throw new \RuntimeException('GD could not encode the image to WebP.');
        }

        return [$bytes, 'webp'];
    }
}

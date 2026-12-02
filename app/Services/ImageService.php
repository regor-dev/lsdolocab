<?php

namespace App\Services;

use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;

class ImageService
{
    public const MAX_WIDTH = 1200;
    public const QUALITY = 65;

    private const SUPPORTED_TYPES = [
        IMAGETYPE_JPEG => 'image/jpeg',
        IMAGETYPE_PNG  => 'image/png',
        IMAGETYPE_GIF  => 'image/gif',
        IMAGETYPE_WEBP => 'image/webp',
        IMAGETYPE_AVIF => 'image/avif',
    ];

    /**
     * Convert uploaded image to AVIF and store on the public disk.
     *
     * @return string The relative storage path, e.g. products/xxx.avif
     */
    public function storeAsAvif(UploadedFile $file, string $directory = 'products', int $quality = 65): string
    {
        $bytes = $file->get();
        $info = @getimagesizefromstring($bytes);

        if ($info === false || !isset($info[2], self::SUPPORTED_TYPES[$info[2]])) {
            throw new \InvalidArgumentException('Not a supported image: '.$file->getClientOriginalName());
        }

        $source = @imagecreatefromstring($bytes);
        if ($source === false) {
            throw new \InvalidArgumentException('GD could not decode the image.');
        }

        try {
            $source = $this->resizeToMaxWidth($source);
            $encoded = $this->encodeToAvif($source, $quality);
        } finally {
            imagedestroy($source);
        }

        $name = Str::uuid()->toString();
        $path = rtrim($directory, '/').'/'.$name.'.avif';

        $disk = Storage::disk('public');
        $targetDirectory = dirname($path);
        if (!$disk->exists($targetDirectory)) {
            $disk->makeDirectory($targetDirectory, 0755, true);
        }

        $disk->put($path, $encoded);

        return $path;
    }

    /**
     * Generate a placeholder AVIF image URL from placehold.co.
     */
    public function placeholderAvif(string $label, int $width = 600, int $height = 600): string
    {
        $encodedLabel = urlencode($label);
        return "https://placehold.co/{$width}x{$height}/18181b/ffffff.avif?text={$encodedLabel}";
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

        imagealphablending($resized, false);
        imagesavealpha($resized, true);
        $transparent = imagecolorallocatealpha($resized, 0, 0, 0, 127);
        imagefilledrectangle($resized, 0, 0, self::MAX_WIDTH, $newHeight, $transparent);

        imagecopyresampled($resized, $image, 0, 0, 0, 0, self::MAX_WIDTH, $newHeight, $width, $height);

        return $resized;
    }

    private function encodeToAvif(\GdImage $image, int $quality): string
    {
        ob_start();
        $ok = @imageavif($image, null, $quality);
        $bytes = ob_get_clean();

        if (!$ok || $bytes === '') {
            throw new \RuntimeException('GD could not encode the image to AVIF.');
        }

        return $bytes;
    }

    /**
     * Resolve an image path/URL to a public URL.
     * Supports three formats:
     * - Full http(s):// URLs -> used directly
     * - images/... paths -> /images/...
     * - products/... storage paths -> /storage/products/...
     */
    public function resolveImageUrl(string $image): string
    {
        if (empty($image)) {
            return '';
        }

        // External URLs (http://, https://) - use directly
        if (str_starts_with($image, 'http://') || str_starts_with($image, 'https://')) {
            return $image;
        }

        // Local public/images/ paths
        if (str_starts_with($image, 'images/')) {
            return '/'.$image;
        }

        // Local storage paths (products/...) - use Storage URL
        if (str_starts_with($image, 'products/')) {
            return Storage::disk('public')->url($image);
        }

        // Fallback: assume it's a public path
        return '/'.$image;
    }
}
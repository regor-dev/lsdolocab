<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Str;

class FetchProductAvifImages extends Command
{
    protected $signature = 'products:fetch-avif
                            {--force : Overwrite existing images}
                            {--limit= : Maximum number of images to fetch}
                            {--delay=200 : Delay in milliseconds between API requests}';

    protected $description = 'Fetch sneaker product images from Wikimedia Commons and save as optimized AVIF files in public/images/products/';

    private array $products = [
        // From DatabaseSeeder::seedProducts()
        ['name' => 'Air Force 1 \'07', 'search' => 'Nike Air Force 1', 'brand' => 'Nike'],
        ['name' => 'Ultraboost Light', 'search' => 'Adidas Ultraboost', 'brand' => 'Adidas'],
        ['name' => 'Made in USA 990v6', 'search' => 'New Balance 990', 'brand' => 'New Balance'],
        ['name' => 'Kids Court Runner', 'search' => 'children running shoe', 'brand' => 'Generic'],
        ['name' => 'Gel Pulse Runner', 'search' => 'ASICS Gel running shoe', 'brand' => 'Asics'],

        // From StorefrontCatalogSeeder::shoes()
        ['name' => 'Nike Air Force 1 \'07', 'search' => 'Nike Air Force 1 white', 'brand' => 'Nike'],
        ['name' => 'Nike Dunk Low Retro', 'search' => 'Nike Dunk Low', 'brand' => 'Nike'],
        ['name' => 'Nike Zoom Vomero 5 SE', 'search' => 'Nike Zoom Vomero', 'brand' => 'Nike'],
        ['name' => 'Nike Pegasus 42', 'search' => 'Nike Pegasus running shoe', 'brand' => 'Nike'],
        ['name' => 'Nike Alphafly 4', 'search' => 'Nike Alphafly', 'brand' => 'Nike'],
        ['name' => 'Air Jordan 1 Low OG', 'search' => 'Air Jordan 1 Low', 'brand' => 'Jordan'],
        ['name' => 'Air Jordan 4 Retro', 'search' => 'Air Jordan 4', 'brand' => 'Jordan'],
        ['name' => 'LeBron XXIV EP', 'search' => 'LeBron basketball shoe', 'brand' => 'Jordan'],
        ['name' => 'adidas Samba OG', 'search' => 'adidas Samba', 'brand' => 'adidas'],
        ['name' => 'adidas Gazelle Indoor', 'search' => 'adidas Gazelle', 'brand' => 'adidas'],
        ['name' => 'adidas Handball Spezial', 'search' => 'adidas Handball Spezial', 'brand' => 'adidas'],
        ['name' => 'adidas Ultraboost 5X', 'search' => 'adidas Ultraboost', 'brand' => 'adidas'],
        ['name' => 'adidas AE 1 Low', 'search' => 'adidas AE 1', 'brand' => 'adidas'],
        ['name' => 'New Balance 530', 'search' => 'New Balance 530', 'brand' => 'New Balance'],
        ['name' => 'New Balance 550', 'search' => 'New Balance 550', 'brand' => 'New Balance'],
        ['name' => 'New Balance 9060', 'search' => 'New Balance running shoe', 'brand' => 'New Balance'],
        ['name' => 'New Balance Fresh Foam X 1080v14', 'search' => 'New Balance Fresh Foam', 'brand' => 'New Balance'],
        ['name' => 'On Cloudtilt', 'search' => 'On running shoe', 'brand' => 'On'],
        ['name' => 'On Cloudmonster 3', 'search' => 'On Cloudmonster', 'brand' => 'On'],
        ['name' => 'HOKA Clifton 11', 'search' => 'HOKA Clifton', 'brand' => 'HOKA'],
        ['name' => 'HOKA Bondi 9', 'search' => 'HOKA Bondi', 'brand' => 'HOKA'],
        ['name' => 'ASICS GEL-KAYANO 33', 'search' => 'ASICS Gel Kayano', 'brand' => 'ASICS'],
        ['name' => 'Puma Palermo Leather', 'search' => 'Puma Palermo', 'brand' => 'Puma'],
        ['name' => 'Converse Chuck 70 High', 'search' => 'Converse Chuck 70', 'brand' => 'Converse'],
    ];

    public function handle(): int
    {
        $outputDir = public_path('images/products');
        if (!File::isDirectory($outputDir)) {
            File::makeDirectory($outputDir, 0755, true);
        }

        $this->info("Output directory: {$outputDir}");

        $limit = (int) $this->option('limit');
        $force = (bool) $this->option('force');
        $delay = (int) $this->option('delay');
        $count = 0;

        foreach ($this->products as $product) {
            if ($limit > 0 && $count >= $limit) {
                break;
            }

            $slug = Str::slug($product['name']);
            $outputPath = "{$outputDir}/{$slug}.avif";

            if (File::exists($outputPath) && !$force) {
                $this->line("Skipping (exists): {$product['name']} -> {$slug}.avif");
                $count++;
                continue;
            }

            $this->line("Fetching: {$product['name']} ({$product['brand']})");

            try {
                $imageData = $this->fetchFromWikimedia($product['search']);
                $avifData = $this->convertToAvif($imageData, 800, 65);
                File::put($outputPath, $avifData);
                $this->info("  ✓ Saved: {$slug}.avif (" . strlen($avifData) . ' bytes)');
                $count++;
            } catch (\Throwable $e) {
                $this->warn("  ✗ Failed: {$product['name']} - {$e->getMessage()}");
                // Create fallback placeholder
                $fallback = $this->createPlaceholderAvif($product['name'], 800, 800);
                File::put($outputPath, $fallback);
                $this->line("  → Created dark placeholder: {$slug}.avif");
                $count++;
            }

            // Be polite to Wikimedia servers
            usleep($delay * 1000);
        }

        $this->newLine();
        $this->info("Completed: {$count} images processed.");
        $this->line("Images saved to: {$outputDir}");

        return Command::SUCCESS;
    }

    private function fetchFromWikimedia(string $searchTerm): string
    {
        $encodedSearch = urlencode($searchTerm);
        $apiUrl = "https://commons.wikimedia.org/w/api.php?action=query&generator=search&gsrsearch=filetype:bitmap+{$encodedSearch}&gsrnamespace=6&gsrlimit=3&prop=imageinfo&iiprop=url&iiurlwidth=800&format=json";

        $context = stream_context_create([
            'http' => [
                'timeout' => 20,
                'user_agent' => 'LSDolocabSeeder/1.0 (https://github.com/lsdolocab; admin@lsdolocab.test)',
                'follow_location' => 1,
                'max_redirects' => 5,
            ],
            'ssl' => [
                'verify_peer' => true,
                'verify_peer_name' => true,
            ],
        ]);

        $response = @file_get_contents($apiUrl, false, $context);

        if ($response === false || $response === '') {
            throw new \RuntimeException("Wikimedia API request failed for search: {$searchTerm}");
        }

        $data = json_decode($response, true);

        if (!isset($data['query']['pages']) || empty($data['query']['pages'])) {
            throw new \RuntimeException("No image results found for search: {$searchTerm}");
        }

        // Get the first valid image URL
        foreach ($data['query']['pages'] as $page) {
            if (isset($page['imageinfo'][0]['thumburl'])) {
                $imageUrl = $page['imageinfo'][0]['thumburl'];
            } elseif (isset($page['imageinfo'][0]['url'])) {
                $imageUrl = $page['imageinfo'][0]['url'];
            } else {
                continue;
            }

            $this->line("  → Found image: {$imageUrl}");
            return $this->downloadImage($imageUrl);
        }

        throw new \RuntimeException("No valid image URL found for search: {$searchTerm}");
    }

    private function downloadImage(string $url): string
    {
        $context = stream_context_create([
            'http' => [
                'timeout' => 30,
                'user_agent' => 'LSDolocabSeeder/1.0 (https://github.com/lsdolocab; admin@lsdolocab.test)',
                'follow_location' => 1,
                'max_redirects' => 5,
            ],
            'ssl' => [
                'verify_peer' => true,
                'verify_peer_name' => true,
            ],
        ]);

        $data = @file_get_contents($url, false, $context);

        if ($data === false || $data === '') {
            throw new \RuntimeException("Failed to download image from {$url}");
        }

        // Verify it's a valid image
        $info = @getimagesizefromstring($data);
        if ($info === false) {
            throw new \RuntimeException("Downloaded data is not a valid image");
        }

        return $data;
    }

    private function convertToAvif(string $imageData, int $maxWidth, int $quality): string
    {
        $source = @imagecreatefromstring($imageData);
        if ($source === false) {
            throw new \RuntimeException('GD could not decode the image');
        }

        try {
            $source = $this->resizeToMaxWidth($source, $maxWidth);
            return $this->encodeToAvif($source, $quality);
        } finally {
            imagedestroy($source);
        }
    }

    private function resizeToMaxWidth(\GdImage $image, int $maxWidth): \GdImage
    {
        $width = imagesx($image);
        $height = imagesy($image);

        if ($width <= $maxWidth) {
            return $image;
        }

        $newHeight = (int) max(1, round($height * ($maxWidth / $width)));
        $resized = imagecreatetruecolor($maxWidth, $newHeight);

        if ($resized === false) {
            return $image;
        }

        imagealphablending($resized, false);
        imagesavealpha($resized, true);
        $transparent = imagecolorallocatealpha($resized, 0, 0, 0, 127);
        imagefilledrectangle($resized, 0, 0, $maxWidth, $newHeight, $transparent);

        imagecopyresampled($resized, $image, 0, 0, 0, 0, $maxWidth, $newHeight, $width, $height);

        return $resized;
    }

    private function encodeToAvif(\GdImage $image, int $quality): string
    {
        ob_start();
        $ok = @imageavif($image, null, $quality);
        $bytes = ob_get_clean();

        if (!$ok || $bytes === '') {
            throw new \RuntimeException('GD could not encode the image to AVIF');
        }

        return $bytes;
    }

    private function createPlaceholderAvif(string $label, int $width, int $height): string
    {
        $label = htmlspecialchars($label, ENT_QUOTES | ENT_XML1, 'UTF-8');
        $svg = '<svg xmlns="http://www.w3.org/2000/svg" width="'.$width.'" height="'.$height.'" viewBox="0 0 '.$width.' '.$height.'">'
            .'<rect width="'.$width.'" height="'.$height.'" rx="32" fill="#18181b"/>'
            .'<circle cx="'.($width/2).'" cy="'.($height/2 - 40).'" r="115" fill="#ffffff" fill-opacity=".12"/>'
            .'<text x="'.($width/2).'" y="'.($height/2 + 120).'" fill="#ffffff" font-family="Arial,sans-serif" font-size="30" text-anchor="middle">'.$label.'</text>'
            .'</svg>';

        $source = @imagecreatefromstring('data:image/svg+xml;base64,'.base64_encode($svg));
        if ($source === false) {
            // Ultimate fallback: create a simple GD image
            $source = imagecreatetruecolor($width, $height);
            $bg = imagecolorallocate($source, 24, 24, 27);
            imagefill($source, 0, 0, $bg);
        }

        try {
            return $this->encodeToAvif($source, 65);
        } finally {
            imagedestroy($source);
        }
    }
}
<?php

namespace App\Http\Controllers;

use App\Services\ProductService;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class ShopController extends Controller
{
    public function __construct(
        protected ProductService $productService,
    ) {
    }

    public function shop(Request $request): Response
    {
        $products = array_map(
            function (array $product): array {
                $sizeStocks = $this->stockedSizeStocks($product);
                $images = $this->resolveProductImages($product);

                return [
                    ...$product,
                    'image' => $images[0] ?? ($product['image'] ?? null),
                    'image_url' => $images[0] ?? ($product['image_url'] ?? $product['image'] ?? null),
                    'images' => $images,
                    'size_stocks' => $sizeStocks,
                    'sizes' => array_keys($sizeStocks),
                ];
            },
            $this->productService->getStorefrontProducts(),
        );

        return Inertia::render('shop/index', [
            'products' => array_values($products),
        ]);
    }

    /**
     * Collect all angle images for a product from explicit `images` or matching
     * numbered files in `public/images/products/` (e.g. `air-force-1-07-1.avif` .. `-7.avif`).
     *
     * @param  array<string, mixed>  $product
     * @return array<int, string>
     */
    private function resolveProductImages(array $product): array
    {
        $existing = array_values(array_filter(
            is_array($product['images'] ?? null) ? $product['images'] : [],
            static fn ($img): bool => is_string($img) && trim($img) !== '',
        ));

        $primary = trim((string) ($product['image_url'] ?? $product['image'] ?? ''));

        if (count($existing) > 1) {
            return $existing;
        }

        $baseSlug = '';
        if ($primary !== '') {
            $filename = pathinfo(parse_url($primary, PHP_URL_PATH) ?: $primary, PATHINFO_FILENAME);
            $baseSlug = preg_replace('/-\d+$/', '', $filename) ?? $filename;
        }
        if ($baseSlug === '' && ! empty($product['name'])) {
            $baseSlug = strtolower((string) preg_replace('/[^a-zA-Z0-9]+/', '-', trim((string) $product['name'])));
            $baseSlug = trim($baseSlug, '-');
        }

        if ($baseSlug !== '') {
            $matches = glob(public_path("images/products/{$baseSlug}-*.*")) ?: [];
            if ($matches !== []) {
                natsort($matches);

                return array_map(
                    static fn (string $fullPath): string => '/images/products/' . basename($fullPath),
                    array_values($matches),
                );
            }
        }

        if ($existing !== []) {
            return $existing;
        }

        return $primary !== '' ? [$primary] : [];
    }

    /**
     * Keep only sizes actually stocked in `size_stocks` (> 0).
     *
     * @param  array<string, mixed>  $product
     * @return array<string, int>
     */
    private function stockedSizeStocks(array $product): array
    {
        $rawSizeStocks = is_array($product['size_stocks'] ?? null)
            ? $product['size_stocks']
            : [];

        $stocked = array_filter(
            array_map('intval', $rawSizeStocks),
            static fn (int $quantity): bool => $quantity > 0,
        );

        if ($stocked !== []) {
            return $stocked;
        }

        $fallbackSize = trim((string) ($product['variant']['size'] ?? $product['size'] ?? ''));
        $fallbackStock = (int) ($product['available_stock'] ?? 0);

        if ($fallbackSize !== '' && $fallbackStock > 0) {
            return [$fallbackSize => $fallbackStock];
        }

        return [];
    }
}
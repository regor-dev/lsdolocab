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
            function (array $product): array {$sizeStocks = $this->stockedSizeStocks($product);

                return [
                    ...$product,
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
     * Keep only sizes actually stocked in `size_stocks` (> 0).
     * When `size_stocks` is empty, fall back ONLY to the product's own
     * `variant.size` mapped to `available_stock` (never other sizes).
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
            static fn (int $quantity): bool =>$quantity > 0,
        );

        if ($stocked !== []) {
            return $stocked;
        }

        $fallbackSize = trim((string) ($product['variant']['size'] ?? $product['size'] ?? ''));
        $fallbackStock = (int) ($product['available_stock'] ?? 0);

        if ($fallbackSize !== '' &&$fallbackStock > 0) {
            return [$fallbackSize =>$fallbackStock];
        }

        return [];
    }
}
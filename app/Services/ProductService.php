<?php

namespace App\Services;

use App\Models\Brand;
use App\Models\Product;
use App\Models\Stock;
use App\Models\ProductVariant;
use App\Actions\ApproveStockMovementAction;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Pagination\LengthAwarePaginator;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Cache;

class ProductService
{
    public function __construct()
    {
    }

    public function getPaginatedProducts(array $filters = []): LengthAwarePaginator
    {
        return Product::paginated($filters);
    }

    /** @return array<int, array<string, mixed>> */
    public function getStorefrontProducts(): array
    {
        return Cache::remember('storefront_products', 300, function () {
            return Product::query()
                ->with([
                    'brand:id,brand_name',
                    'variant:id,color,size,price',
                    'stocks:id,product_id,quantity',
                ])
                ->whereHas('variant')
                ->withSum('stocks as stock', 'quantity')
                ->orderBy('name', 'asc')
                ->get(['id', 'brand_id', 'product_var_id', 'name', 'description', 'img', 'size_stocks'])
                ->map(fn (Product $product) => [
                    'id' => $product->id,
                    'name' => is_string($product->name)
                        ? str_replace('Â·', '·', $product->name)
                        : $product->name,
                    'description' => is_string($product->description)
                        ? str_replace('Â·', '·', $product->description)
                        : $product->description,
                    'image' => $product->image_url,
                    'image_url' => $product->image_url,
                    'price' => (float) ($product->variant->price ?? 0),
                    'selling_price' => (float) ($product->variant->price ?? 0),
                    'brand' => $product->brand?->brand_name ?? 'LS Dolocab',
                    'variant' => [
                        'color' => is_string($product->variant->color)
                            ? str_replace('Â·', '·', $product->variant->color)
                            : $product->variant->color,
                        'size' => is_string($product->variant->size)
                            ? str_replace('Â·', '·', $product->variant->size)
                            : $product->variant->size,
                        'price' => (float) $product->variant->price,
                    ],
                    'available_stock' => (int) $product->stocks->sum('quantity'),
                    'size_stocks' => is_array($product->size_stocks) ? $product->size_stocks : [],
                    'images' => is_array($product->images) ? $product->images : [],
                    'img' => $product->img,
                ])
                ->sortBy(fn (array $item) => ($item['available_stock'] ?? 0) > 0 ? 0 : 1)
                ->values()
                ->all();
        });
    }

    public function getAllBrands(): Collection
    {
        return Brand::formOptions();
    }

    public function getFormOptions(): array
    {
        return [
            'brands' => $this->getAllBrands(),
            // 'variants' removed — served async from /productvariant/options
        ];
    }

    /** For the async SearchableSelect. */
    public function searchVariants(?string $q): array
    {
        return ProductVariant::searchOptions($q);
    }

    public function getProductDetails(Product $product): Product
    {
        return $product->load(['brand', 'variant.category', 'stocks', 'stockMovements']);
    }

    public function getProductForEdit(Product $product): Product
    {
        return $product->load(['brand', 'variant']);
    }

    public function createProduct(array $data): Product
    {
        $data = $this->sanitize($data);

        return DB::transaction(function () use ($data) {
            $product = Product::create($data);

            if (is_array($data['size_stocks'] ?? null)) {
                $total = array_sum(array_map('intval', $data['size_stocks']));
                Stock::query()->updateOrCreate(
                    ['product_id' => $product->id],
                    ['quantity' => $total, 'status' => ApproveStockMovementAction::statusForQuantity($total)]
                );
            }

            return $product;
        });
    }

    public function updateProduct(Product $product, array $data): bool
    {
        $data = $this->sanitize($data);

        return DB::transaction(function () use ($product, $data) {
            $product->update($data);

            if (is_array($data['size_stocks'] ?? null)) {
                $total = array_sum(array_map('intval', $data['size_stocks']));
                Stock::query()->updateOrCreate(
                    ['product_id' => $product->id],
                    ['quantity' => $total, 'status' => ApproveStockMovementAction::statusForQuantity($total)]
                );
            }

            return true;
        });
    }

    public function deleteProduct(Product $product): bool
    {
        return DB::transaction(function () use ($product) {
            return $product->delete();
        });
    }

    private function sanitize(array $data): array
    {
        $sanitized = [];

        unset($data['image'], $data['remove_image']);

        $sanitized['brand_id'] = (int) ($data['brand_id'] ?? 0);
        $sanitized['product_var_id'] = (int) ($data['product_var_id'] ?? 0);

        $sanitized['name'] = is_string($data['name'])
            ? trim(strip_tags($data['name']))
            : $data['name'];

        $sanitized['description'] = (is_string($data['description'] ?? null) && $data['description'] !== '')
            ? trim(strip_tags($data['description']))
            : null;

        if (array_key_exists('img', $data)) {
            $sanitized['img'] = is_string($data['img']) ? $data['img'] : null;
        }

        if (is_array($data['size_stocks'] ?? null)) {
            $sanitized['size_stocks'] = $data['size_stocks'];
        }

        return $sanitized;
    }
}

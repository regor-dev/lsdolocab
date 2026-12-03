<?php

namespace Database\Seeders;

use App\Models\Brand;
use App\Models\MovementType;
use App\Models\Product;
use App\Models\ProductVariant;
use App\Models\SizeCategory;
use App\Models\Stock;
use App\Models\Role;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Str;

class ProductionCatalogSeeder extends Seeder
{
    /**
     * US sneaker sizes for which every product carries per-size stock.
     *
     * @var array<int, string>
     */
    private const SIZES = ['7', '7.5', '8', '8.5', '9', '9.5', '10', '10.5', '11', '12'];

    /**
     * Run the production catalog seeder.
     *
     * Idempotent via updateOrCreate/firstOrCreate. Safe to re-run.
     */
    public function run(): void
    {
        $requiredTables = [
            'roles',
            'brands',
            'size_categories',
            'movement_types',
            'product_variants',
            'products',
            'stocks',
        ];

        foreach ($requiredTables as $table) {
            if (! Schema::hasTable($table)) {
                $this->command?->error(sprintf(
                    'ProductionCatalogSeeder: table "%s" is missing. Run migrations first.',
                    $table,
                ));

                return;
            }
        }

        DB::transaction(function (): void {
            $this->seedRoles();
            $this->seedSizeCategories();
            $this->seedMovementTypes();
            $this->seedProducts();
        });
    }

    private function seedRoles(): void
    {
        Role::firstOrCreate(['name' => Role::ADMIN, 'guard_name' => 'web']);
        Role::firstOrCreate(['name' => Role::STAFF, 'guard_name' => 'web']);
        Role::firstOrCreate(['name' => Role::CUSTOMER, 'guard_name' => 'web']);
    }

    private function seedSizeCategories(): void
    {
        $categories = ['Lifestyle', 'Running', 'Basketball', 'Skateboarding', 'Training & Court'];

        foreach ($categories as $name) {
            SizeCategory::updateOrCreate(['category_name' => $name]);
        }
    }

    private function seedMovementTypes(): void
    {
        $types = [
            'stock in',
            'stock out',
        ];

        foreach ($types as $type) {
            MovementType::updateOrCreate(['movement_status' => $type]);
        }
    }

    private function seedProducts(): void
    {
        $brands = $this->seedBrands();
        $categories = $this->getCategoriesMap();

        foreach ($this->productionShoes() as $shoe) {
            $brand = $brands[$shoe['brand']] ?? null;
            $category = $categories[$shoe['category']] ?? null;

            if (! $brand || ! $category) {
                continue;
            }

            $sizeStocks = $this->normalizeSizeStocks($shoe['size_stocks']);
            $totalStock = array_sum($sizeStocks);

            $slug = Str::slug($shoe['name']);
            $imagePath = "images/products/{$slug}-1.avif";

            $variant = ProductVariant::updateOrCreate(
                ['sku' => $shoe['sku']],
                [
                    'category_id' => $category->id,
                    'color' => $shoe['colorway'],
                    'size' => $shoe['size'],
                    'price' => $shoe['price'],
                ]
            );

            $product = Product::updateOrCreate(
                ['name' => $shoe['name']],
                [
                    'brand_id' => $brand->id,
                    'product_var_id' => $variant->id,
                    'description' => $shoe['description'],
                    'img' => $imagePath,
                ]
            );

            // size_stocks is cast to array but not in fillable; force fill
            $product->forceFill(['size_stocks' => $sizeStocks])->save();

            Stock::updateOrCreate(
                ['product_id' => $product->id],
                [
                    'quantity' => $totalStock,
                    'status' => $this->stockStatus($totalStock),
                ]
            );
        }
    }

    private function seedBrands(): array
    {
        $names = ['Nike', 'Asics', 'New Balance', 'Puma', 'Adidas'];
        $brands = [];

        foreach ($names as $name) {
            $brands[$name] = Brand::updateOrCreate(['brand_name' => $name]);
        }

        return $brands;
    }

    private function getCategoriesMap(): array
    {
        $categories = [];
        $names = ['Lifestyle', 'Running', 'Basketball', 'Skateboarding', 'Training & Court'];

        foreach ($names as $name) {
            $categories[$name] = SizeCategory::where('category_name', $name)->first();
        }

        return $categories;
    }

    /**
     * @return array<int, array{
     *     brand: string,
     *     category: string,
     *     name: string,
     *     price: int,
     *     sku: string,
     *     colorway: string,
     *     size: string,
     *     size_stocks: array<string, int>,
     *     description: string,
     * }>
     */
    private function productionShoes(): array
    {
        return [
            // Nike - Air Force 1 '07 - Total Stock: 20
            [
                'brand' => 'Nike',
                'category' => 'Lifestyle',
                'name' => "Air Force 1 '07",
                'price' => 11000,
                'sku' => 'NK-AF1-07-PROD',
                'colorway' => 'White/White',
                'size' => 'US 9',
                'size_stocks' => [
                    '7' => 2, '7.5' => 1, '8' => 2, '8.5' => 3, '9' => 4,
                    '9.5' => 3, '10' => 2, '10.5' => 1, '11' => 1, '12' => 1,
                ],
                'description' => 'Classic everyday sneaker',
                'images' => [
                    'images/products/air-force-1-07-1.avif',
                    'images/products/air-force-1-07-2.avif',
                    'images/products/air-force-1-07-3.avif',
                    'images/products/air-force-1-07-4.avif',
                    'images/products/air-force-1-07-5.avif',
                    'images/products/air-force-1-07-6.avif',
                    'images/products/air-force-1-07-7.avif',
                    'images/products/air-force-1-07-8.avif',
                ],
            ],
            // Asics - Gel Pulse Runner - Total Stock: 12
            [
                'brand' => 'Asics',
                'category' => 'Running',
                'name' => 'Gel Pulse Runner',
                'price' => 12500,
                'sku' => 'AS-GPR-10-PROD',
                'colorway' => 'Black/White',
                'size' => 'US 10',
                'size_stocks' => [
                    '7' => 1, '7.5' => 1, '8' => 1, '8.5' => 2, '9' => 2,
                    '9.5' => 1, '10' => 2, '10.5' => 1, '11' => 1, '12' => 0,
                ],
                'description' => 'Supportive shoe for daily training',
                'images' => [
                    'images/products/gel-pulse-runner-1.avif',
                    'images/products/gel-pulse-runner-2.avif',
                    'images/products/gel-pulse-runner-3.avif',
                    'images/products/gel-pulse-runner-4.avif',
                ],
            ],
            // New Balance - Made in USA 990v6 - Total Stock: 15
            [
                'brand' => 'New Balance',
                'category' => 'Lifestyle',
                'name' => 'Made in USA 990v6',
                'price' => 18500,
                'sku' => 'NB-990V6-10-PROD',
                'colorway' => 'Grey',
                'size' => 'US 10',
                'size_stocks' => [
                    '7' => 1, '7.5' => 1, '8' => 1, '8.5' => 2, '9' => 2,
                    '9.5' => 2, '10' => 2, '10.5' => 2, '11' => 1, '12' => 1,
                ],
                'description' => 'Premium lifestyle running shoe',
                'images' => [
                    'images/products/made-in-usa-990v6-1.avif',
                    'images/products/made-in-usa-990v6-2.avif',
                    'images/products/made-in-usa-990v6-3.avif',
                ],
            ],
            // Puma - Palermo Leather - Total Stock: 42
            [
                'brand' => 'Puma',
                'category' => 'Lifestyle',
                'name' => 'Puma Palermo Leather',
                'price' => 8000,
                'sku' => 'PM-PL-08-PROD',
                'colorway' => 'White/Green',
                'size' => 'US 8',
                'size_stocks' => [
                    '7' => 4, '7.5' => 4, '8' => 5, '8.5' => 5, '9' => 5,
                    '9.5' => 5, '10' => 5, '10.5' => 4, '11' => 3, '12' => 2,
                ],
                'description' => 'Leather terrace sneaker with gum sole',
                'images' => [
                    'images/products/puma-palermo-leather-1.avif',
                    'images/products/puma-palermo-leather-2.avif',
                    'images/products/puma-palermo-leather-3.avif',
                    'images/products/puma-palermo-leather-4.avif',
                ],
            ],
            // Adidas - Ultraboost Light - Total Stock: 8
            [
                'brand' => 'Adidas',
                'category' => 'Running',
                'name' => 'Ultraboost Light',
                'price' => 19000,
                'sku' => 'AD-UBL-09-PROD',
                'colorway' => 'Core Black',
                'size' => 'US 9',
                'size_stocks' => [
                    '7' => 0, '7.5' => 1, '8' => 1, '8.5' => 1, '9' => 2,
                    '9.5' => 1, '10' => 1, '10.5' => 0, '11' => 1, '12' => 0,
                ],
                'description' => 'Lightweight running shoe',
                'images' => [
                    'images/products/ultraboost-light-1.avif',
                    'images/products/ultraboost-light-2.avif',
                    'images/products/ultraboost-light-3.avif',
                    'images/products/ultraboost-light-4.avif',
                    'images/products/ultraboost-light-5.avif',
                    'images/products/ultraboost-light-6.avif',
                    'images/products/ultraboost-light-7.avif',
                ],
            ],
        ];
    }

    /**
     * Return `size_stocks` keyed by every US size in self::SIZES.
     * Missing sizes fall back to 0 and extra sizes are dropped.
     */
    private function normalizeSizeStocks(array $sizeStocks): array
    {
        $normalized = [];

        foreach (self::SIZES as $size) {
            $normalized[$size] = (int) ($sizeStocks[$size] ?? 0);
        }

        return $normalized;
    }

    private function stockStatus(int $quantity): string
    {
        if ($quantity === 0) {
            return 'out_of_stock';
        }

        return $quantity <= 10 ? 'low_stock' : 'in_stock';
    }
}
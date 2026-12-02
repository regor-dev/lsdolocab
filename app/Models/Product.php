<?php

namespace App\Models;

use App\Models\Brand;
use App\Models\Stock;
use App\Models\OrderItem;
use App\Models\StockMovement;
use App\Models\ProductVariant;
use App\Models\Concerns\FlushesDashboardCache;
use App\Services\ImageService;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Attributes\CastsAttributes;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Facades\Storage;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Pagination\LengthAwarePaginator;
use Illuminate\Support\Str;

#[Fillable(['brand_id', 'product_var_id', 'name', 'description', 'img', 'size_stocks'])]
#[CastsAttributes(['size_stocks' => 'array'])]

class Product extends Model
{
    /** @use HasFactory<\Database\Factories\ProductFactory> */
    use HasFactory, FlushesDashboardCache;

    protected $hidden = ['img'];

    protected $appends = ['image_url', 'images'];

    protected $casts = [
        'size_stocks' => 'array',
    ];

    public function getImageUrlAttribute(): ?string
    {
        $image = $this->img;

        if (empty($image)) {
            return null;
        }

        return app(ImageService::class)->resolveImageUrl($image);
    }

    public function getImagesAttribute(): array
    {
        $slug = Str::slug($this->name);
        $publicDir = public_path('images/products');

        // a) Multiple image files on disk: images/products/{slug}-N.{avif,webp}
        $pattern = $publicDir . DIRECTORY_SEPARATOR . $slug . '-*.{avif,webp}';
        $files = glob($pattern, GLOB_BRACE);

        if (! empty($files)) {
            natsort($files);

            return array_values(array_map(fn ($file): string => 'images/products/'.basename($file), $files));
        }

        $image = $this->img;

        // b) img is a JSON array string -> decode and return
        if (is_string($image) && ! empty($image)) {
            $decoded = json_decode($image, true);

            if (json_last_error() === JSON_ERROR_NONE && is_array($decoded)) {
                return array_values($decoded);
            }

            // c) img is a non-empty string -> return [img]
            return [$image];
        }

        // d) Otherwise -> return []
        return [];
    }

    protected static function booted(): void
    {
        // No model events that write to non-existent 'stock' column
    }

    public function getStockAttribute(): int
    {
        return $this->stocks->sum('quantity');
    }

    private function normalizeSize(string $size): string
    {
        return preg_replace('/^US\s*/i', '', trim((string) $size));
    }

    public function getAvailableSizesAttribute(): array
    {
        $sizes = [];

        foreach (array_filter((array) $this->size_stocks, static fn (int $qty): bool => $qty > 0) as $key => $qty) {
            $sizes[] = $this->normalizeSize((string) $key);
        }

        return array_values(array_unique($sizes));
    }

    public function getAvailableStockForSize(string $size): int
    {
        return max(0, $this->stockForSize($size));
    }

    public function resolvedSizeStocks(): array
    {
        $sizeStocks = is_array($this->size_stocks) ? $this->size_stocks : [];

        if (! empty($sizeStocks)) {
            $normalizedMap = [];

            foreach ($sizeStocks as $key => $qty) {
                $normalizedMap[$this->normalizeSize((string) $key)] = (int) $qty;
            }

            return $normalizedMap;
        }

        if ($this->size !== null && $this->size !== '') {
            return [$this->normalizeSize((string) $this->size) => (int) ($this->stock?->quantity ?? 0)];
        }

        return [];
    }

    public function stockForSize(string $size): int
    {
        $sizeStocks = is_array($this->size_stocks) ? $this->size_stocks : [];

        foreach ($sizeStocks as $key => $qty) {
            if (strcasecmp((string) $key, $size) === 0) {
                return (int) $qty;
            }
        }

        return 0;
    }

    public function brand(): BelongsTo
    {
        return $this->belongsTo(Brand::class, 'brand_id');
    }

    public function variant(): BelongsTo
    {
        return $this->belongsTo(ProductVariant::class, 'product_var_id');
    }

    public function stocks(): HasMany
    {
        return $this->hasMany(Stock::class);
    }

    public function stockMovements(): HasMany
    {
        return $this->hasMany(StockMovement::class);
    }

    public function orderItems(): HasMany
    {
        return $this->hasMany(OrderItem::class);
    }

    public static function paginated(array $filters = []): LengthAwarePaginator
    {
        $query = static::query()
            ->with(['brand:id,brand_name,img', 'variant'])
            ->when(! empty($filters['search'] ?? ''), fn ($query) => $query->where('name', 'like', '%'.$filters['search'].'%'))
            ->when(! empty($filters['brand_id'] ?? null), fn ($query) => $query->where('brand_id', $filters['brand_id']))
            ->latest();

        return $query->paginate(10)->withQueryString();
    }

    public static function storefrontProducts(): Collection
    {
        return static::query()
            ->with([
                'brand:id,brand_name',
                'variant:id,color,size,price',
                'stocks:id,product_id,quantity',
            ])
            ->whereHas('variant')
            ->orderBy('name')
            ->get(['id', 'brand_id', 'product_var_id', 'name', 'description', 'img']);
    }

    public static function findMultipleWithVariant(array $productIds): Collection
    {
        return static::query()
            ->with('variant')
            ->whereIn('id', $productIds)
            ->orderBy('id')
            ->get()
            ->keyBy('id');
    }

    public static function formOptions(): array
    {
        return static::query()
            ->orderBy('name')
            ->get(['id', 'name'])
            ->map(fn (Product $product) => [
                'value' => $product->id,
                'label' => $product->name,
            ])
            ->all();
    }

    public static function findWithVariant(int $id): Product
    {
        return static::query()->with('variant')->findOrFail($id);
    }
}

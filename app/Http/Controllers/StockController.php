<?php

namespace App\Http\Controllers;

use App\Models\Product;
use App\Models\Stock;
use App\Models\StockMovement;
use App\Models\StockLog;
use App\Models\MovementType;
use App\Services\CrudResourceService;
use App\Services\StockService;
use App\Actions\ApproveStockMovementAction;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Http\Request;
use Illuminate\Http\RedirectResponse;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Cache;
use Inertia\Inertia;
use Inertia\Response;

class StockController extends CrudResourceController
{
    public function __construct(
        CrudResourceService $resourceService,
        private StockService $stockService,
    ) {
        parent::__construct($resourceService);
    }

    protected function modelClass(): string
    {
        return Stock::class;
    }

    protected function resourceKey(): string
    {
        return 'stock';
    }

    protected function resourceTitle(): string
    {
        return 'Stock records';
    }

    protected function fields(): array
    {
        return [
            ['name' => 'product_id', 'column' => 'product.name', 'label' => 'Product', 'type' => 'select', 'required' => true],
            ['name' => 'quantity', 'label' => 'Quantity', 'type' => 'number', 'required' => true, 'step' => '1'],
            [
                'name' => 'status',
                'label' => 'Status',
                'type' => 'select',
                'required' => true,
                'options' => [
                    ['value' => 'in_stock', 'label' => 'In stock'],
                    ['value' => 'low_stock', 'label' => 'Low stock'],
                    ['value' => 'out_of_stock', 'label' => 'Out of stock'],
                ],
            ],
        ];
    }

    protected function columns(): array
    {
        return [
            ['name' => 'product.name', 'label' => 'Product'],
            ['name' => 'quantity', 'label' => 'Quantity'],
            ['name' => 'status', 'label' => 'Status'],
        ];
    }

    protected function relations(): array
    {
        return ['product:id,name'];
    }

    protected function options(): array
    {
        return $this->stockService->getProductOptions();
    }

    protected function validationRules(?Model $record): array
    {
        $productRule = Rule::unique('stocks', 'product_id');
        if ($record !== null) {
            $productRule->ignore($record->getKey());
        }

        return [
            'product_id' => ['required', 'integer', 'exists:products,id', $productRule],
            'quantity' => ['required', 'integer', 'min:0', 'max:1000000'],
            'status' => ['required', Rule::in(['in_stock', 'low_stock', 'out_of_stock'])],
        ];
    }

    protected function searchableColumns(): array
    {
        return ['status'];
    }

    public function index(Request $request): Response
    {
        $stocks = Stock::with(['product:id,name,size_stocks,product_var_id', 'product.variant:id,size'])
            ->latest('updated_at')
            ->paginate(10, ['*'], 'stocks_page');

        $stocks->getCollection()->transform(function ($stock) {
            $product = $stock->product;
            $size = $product?->variant?->size ?? 'N/A';
            $size = $size !== 'N/A' ? $this->normalizeSizeKey($size) : $size;
            $sizeStocks = $this->normalizeSizeStocks($product?->size_stocks);
            if (empty($sizeStocks)) {
                $sizeStocks = [$size => (int) ($stock->quantity ?? 0)];
            }
            $stock->size_stocks = $sizeStocks;
            $stock->size = $size;

            return $stock;
        });

        $movements = StockMovement::with([
            'product:id,name',
            'movementType:id,movement_status',
            'user:id,name',
            'stockLogs.user:id,name',
        ])
            // Approval queue is Stock-In only: exclude any legacy outbound/negative rows.
            ->where('quantity_change', '>', 0)
            ->whereHas('movementType', fn ($q) => $q->where('movement_status', 'stock in'))
            ->latest()
            ->paginate(10, ['*'], 'movements_page');

        $movements->getCollection()->transform(function ($movement) {
            $movement->size = $movement->size ?? null;

            return $movement;
        });

        $products = Product::orderBy('name')->get(['id', 'name']);

        $productStocks = Product::with(['brand:id,brand_name', 'variant:id,color,size,sku,price', 'stocks:id,product_id,quantity,status'])
            ->select(['id', 'brand_id', 'product_var_id', 'name', 'size_stocks'])
            ->orderBy('name')
            ->get()
            ->map(fn ($product) => [
                'id'           => $product->id,
                'name'         => $product->name,
                'brand_name'   => $product->brand?->brand_name ?? 'Unbranded',
                'size'         => $product->variant?->size !== null ? $this->normalizeSizeKey($product->variant->size) : 'N/A',
                'color'        => $product->variant?->color ?? 'N/A',
                'sku'          => $product->variant?->sku ?? 'N/A',
                'price'        => $product->variant?->price ?? 0,
                'quantity'     => (int) ($product->stocks?->first()?->quantity ?? 0),
                'status'       => $product->stocks?->first()?->status ?? 'out_of_stock',
                'size_stocks'  => $this->normalizeSizeStocks($product->size_stocks),
            ]);

        return Inertia::render('stocks/index', [
            'stocks'        => $stocks,
            'movements'     => $movements,
            'products'      => $products,
            'productStocks' => $productStocks,
            'isStaff'       => $request->user()?->hasRole('Staff') && ! $request->user()?->hasRole('Admin'),
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'product_id' => ['required', 'exists:products,id'],
            'quantity'   => ['required', 'integer', 'min:0'],
            'size'       => ['nullable', 'string', 'max:50'],
            'size_stocks' => ['nullable', 'array'],
            'size_stocks.*' => ['integer', 'min:0'],
        ]);

        DB::transaction(function () use ($validated) {
            $this->adjustStock((int) $validated['product_id'], $validated);
        });

        // Flush cache so customer storefront & dashboard see updated quantities immediately
        Cache::flush();

        return redirect()->route('stocks.index')->with('success', 'Stock record saved.');
    }

    public function update(Request $request, string $id): RedirectResponse
    {
        $validated = $request->validate([
            'quantity'    => ['nullable', 'integer', 'min:0'],
            'size'        => ['nullable', 'string', 'max:50'],
            'size_stocks' => ['nullable', 'array'],
            'size_stocks.*' => ['integer', 'min:0'],
        ]);

        $sizeStocks = $validated['size_stocks'] ?? null;
        if (is_array($sizeStocks) && !empty($sizeStocks)) {
            $allowed = $this->allowedShoeSizes();
            $normalized = [];
            foreach ($sizeStocks as $rawSize => $qty) {
                $norm = $this->normalizeSizeKey((string) $rawSize);
                if (! in_array($norm, $allowed, true) || isset($normalized[$norm])) {
                    throw ValidationException::withMessages([
                        'size_stocks' => 'Invalid or duplicate shoe size. Allowed sizes are US 5 through US 15.',
                    ]);
                }
                $normalized[$norm] = (int) $qty;
            }
            $validated['size_stocks'] = $normalized;
        }

        $stock = Stock::findOrFail($id);

        // Compute final quantity: if size_stocks provided, sum them; else use quantity input (or keep existing)
        $sizeStocks = $validated['size_stocks'] ?? null;
        $hasSizeContext = is_array($sizeStocks) && !empty($sizeStocks);
        $finalQuantity = $hasSizeContext
            ? array_sum(array_map('intval', $sizeStocks))
            : max(0, (int) ($validated['quantity'] ?? $stock->quantity));

        // Merge computed quantity into validated for adjustStock
        $validated['quantity'] = $finalQuantity;

        DB::transaction(function () use ($stock, $validated) {
            $this->adjustStock($stock->product_id, $validated, true);
        });

        // Flush cache so customer storefront & dashboard see updated quantities immediately
        Cache::flush();

        return redirect()->route('stocks.index')->with('success', 'Stock record updated.');
    }

    public function destroy(string $id): RedirectResponse
    {
        $stock = Stock::find($id) ?? Stock::where('product_id', $id)->first();
        $product = $stock?->product ?? Product::find($id);

        if (! $stock && ! $product) {
            return redirect()->route('stocks.index')->with('error', 'Stock record not found.');
        }

        if ($product) {
            $product->size_stocks = [];
            $product->save();
        }

        if ($stock) {
            $stock->delete();
        }

        // Flush cache so customer storefront & dashboard see updated quantities immediately
        Cache::flush();

        return redirect()->route('stocks.index')->with('success', 'Stock record deleted.');
    }

    /**
     * Atomically apply a stock adjustment to a product's per-size stock and its
     * total stock quantity, then record a Stock-In movement log when a size
     * context was provided.
     */
    private function adjustStock(int $productId, array $validated, bool $replace = false): void
    {
        $qty = (int) ($validated['quantity'] ?? 0);
        $size = $validated['size'] ?? null;
        $sizeMap = $validated['size_stocks'] ?? null;
        $hasSizeContext = $size !== null || is_array($sizeMap);

        $product = Product::lockForUpdate()->findOrFail($productId);
        $current = is_array($product->size_stocks) ? $this->normalizeSizeStocks($product->size_stocks) : [];
        $oldTotal = array_sum(array_map('intval', $current));
        $changeQty = 0;

        // Track per-size deltas for the movement log summary
        $sizeDeltas = [];

        if ($hasSizeContext) {
            // When replacing with an explicit size_stocks array, start fresh to remove sizes not in the new payload
            if ($replace && is_array($sizeMap)) {
                $current = [];
            }

            if (is_array($sizeMap)) {
                foreach ($sizeMap as $s => $q) {
                    $normSize = $this->normalizeSizeKey((string) $s);
                    $newQty = max(0, (int) $q);
                    $oldQty = (int) ($current[$normSize] ?? 0);
                    if ($replace) {
                        $current[$normSize] = $newQty;
                        $delta = $newQty - $oldQty;
                    } else {
                        $current[$normSize] = $oldQty + $newQty;
                        $delta = $newQty;
                    }
                    if ($delta > 0) {
                        $changeQty += $delta;
                        $sizeDeltas[$normSize] = $delta;
                    }
                }
            } else {
                $normSize = $this->normalizeSizeKey($size);
                $newQty = $qty;
                $oldQty = (int) ($current[$normSize] ?? 0);
                if ($replace) {
                    $current[$normSize] = $newQty;
                    $delta = $newQty - $oldQty;
                } else {
                    $current[$normSize] = $oldQty + $newQty;
                    $delta = $newQty;
                }
                if ($delta > 0) {
                    $changeQty += $delta;
                    $sizeDeltas[$normSize] = $delta;
                }
            }

            $total = array_sum(array_map('intval', $current));
            $product->update(['size_stocks' => $current]);
        } else {
            $total = $qty;
        }

        $status = ApproveStockMovementAction::statusForQuantity($total);

        Stock::updateOrCreate(
            ['product_id' => $productId],
            ['quantity' => $total, 'status' => $status]
        );

        if ($hasSizeContext) {
            $loggedChange = $replace ? max(0, $total - $oldTotal) : $changeQty;
            if ($loggedChange > 0) {
                // Build size summary from tracked deltas (or fallback to single size)
                $sizeSummary = $this->buildSizeSummary(
                    $sizeMap,
                    $size,
                    $loggedChange,
                    $replace,
                    is_array($product->size_stocks) ? $this->normalizeSizeStocks($product->size_stocks) : []
                );
                $this->recordStockInMovement($productId, $loggedChange, $sizeSummary);
            }
        }
    }

    private function allowedShoeSizes(): array
    {
        return [
            'US 5', 'US 5.5', 'US 6', 'US 6.5', 'US 7', 'US 7.5', 'US 8', 'US 8.5',
            'US 9', 'US 9.5', 'US 10', 'US 10.5', 'US 11', 'US 11.5', 'US 12',
            'US 12.5', 'US 13', 'US 14', 'US 15',
        ];
    }

    private function normalizeSizeKey(string $size): string
    {
        $trimmed = trim($size);
        // Remove duplicate "US " prefixes (case-insensitive), keep exactly one "US "
        $normalized = preg_replace('/^(US\s*)+/i', 'US ', $trimmed);
        // Ensure single space after US
        $normalized = preg_replace('/^US\s+/', 'US ', $normalized);

        // Normalize a bare numeric size (e.g. "6.5") to "US 6.5"
        if (! str_starts_with($normalized, 'US ') && ctype_digit(str_replace('.', '', $normalized))) {
            $normalized = 'US ' . $normalized;
        }

        return $normalized;
    }

    private function normalizeSizeStocks($sizeStocks): array
    {
        $normalized = [];
        foreach ((array) $sizeStocks as $size => $qty) {
            $normalized[$this->normalizeSizeKey((string) $size)] = max(0, (int) $qty);
        }

        return $normalized;
    }

    /**
     * Build a human-readable size summary for StockMovement logging.
     * e.g. "US 7 (+20), US 8 (+30)" or "US 7" for single size.
     */
    private function buildSizeSummary(
        ?array $sizeMap,
        ?string $singleSize,
        int $loggedChange,
        bool $replace,
        array $oldSizeStocks
    ): ?string {
        $summaryParts = [];

        if (is_array($sizeMap)) {
            foreach ($sizeMap as $size => $newQty) {
                $normSize = $this->normalizeSizeKey((string) $size);
                $newQty = max(0, (int) $newQty);
                if ($replace) {
                    $oldQty = (int) ($oldSizeStocks[$normSize] ?? 0);
                    $delta = $newQty - $oldQty;
                    if ($delta > 0) {
                        $summaryParts[] = "{$normSize} (+{$delta})";
                    } elseif ($delta < 0) {
                        $summaryParts[] = "{$normSize} ({$delta})";
                    } else {
                        $summaryParts[] = $normSize;
                    }
                } else {
                    // Incremental: log the added quantity
                    if ($newQty > 0) {
                        $summaryParts[] = "{$normSize} (+{$newQty})";
                    }
                }
            }
        } elseif ($singleSize !== null) {
            $normSize = $this->normalizeSizeKey($singleSize);
            if ($loggedChange > 0) {
                $summaryParts[] = "{$normSize} (+{$loggedChange})";
            } else {
                $summaryParts[] = $normSize;
            }
        }

        return $summaryParts ? implode(', ', $summaryParts) : null;
    }

    /**
     * Record a Stock-In movement as PRE-APPROVED (since stock was already adjusted directly).
     * This prevents double-counting when the approval queue is processed later.
     */
    private function recordStockInMovement(int $productId, int $quantityChange, ?string $sizeSummary): void
    {
        $stockInType = MovementType::where('movement_status', 'stock in')->first();
        if (! $stockInType) {
            return;
        }

        $movementData = [
            'product_id'      => $productId,
            'movement_id'     => $stockInType->id,
            'quantity_change' => $quantityChange,
            'user_id'         => auth()->id(),
        ];

        // Mark as approved immediately so it never enters the pending approval queue
        if (Schema::hasColumn('stock_movements', 'status')) {
            $movementData['status'] = 'approved';
        }
        if (Schema::hasColumn('stock_movements', 'approved_by')) {
            $movementData['approved_by'] = auth()->id();
        }
        if (Schema::hasColumn('stock_movements', 'approved_at')) {
            $movementData['approved_at'] = now();
        }

        $movement = StockMovement::create($movementData);

        // Create an approved StockLog so the approval action finds no pending log
        $logData = [
            'user_id'            => auth()->id(),
            'stock_movement_id'  => $movement->id,
            'status'             => 'approved',
        ];
        if (Schema::hasColumn('stock_logs', 'approved_by')) {
            $logData['approved_by'] = auth()->id();
        }
        StockLog::create($logData);

        // Store size summary if column exists
        if (Schema::hasColumn('stock_movements', 'size')) {
            $movement->size = $sizeSummary;
            $movement->save();
        }
    }
}

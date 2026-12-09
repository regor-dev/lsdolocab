<?php

namespace App\Http\Controllers;

use App\Models\User;
use Inertia\Inertia;
use App\Models\Stock;
use Inertia\Response;
use App\Models\Product;
use App\Models\StockLog;
use App\Models\MovementType;
use Illuminate\Http\Request;
use App\Models\StockMovement;
use App\Services\StockService;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Auth;
use App\Services\CrudResourceService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Schema;
use Illuminate\Database\Eloquent\Model;
use App\Actions\ApproveStockMovementAction;
use App\Http\Requests\Stock\StoreStockRequest;
use App\Http\Requests\Stock\UpdateStockRequest;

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
        $request = $record ? new UpdateStockRequest() : new StoreStockRequest();

        return $request->rules();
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

        $stocks->getCollection()->transform(function (Stock $stock) {
            $product = $stock->product;
            $size = $product?->variant?->size ?? 'N/A';
            $size = $size !== 'N/A' ? $this->normalizeSizeKey($size) : $size;
            $sizeStocks = $this->normalizeSizeStocks($product?->size_stocks);
            if ($sizeStocks === []) {
                $sizeStocks = [$size => (int) ($stock->quantity ?? 0)];
            }
            $stock->setAttribute('size_stocks', $sizeStocks);
            $stock->setAttribute('size', $size);

            return $stock;
        });

        $movements = StockMovement::with([
            'product:id,name',
            'movementType:id,movement_status',
            'user:id,name',
            'stockLogs.user:id,name',
        ])
            ->where('quantity_change', '>', 0)
            ->whereHas('movementType', fn ($q) => $q->where('movement_status', 'stock in'))
            ->latest()
            ->paginate(10, ['*'], 'movements_page');

        $movements->getCollection()->transform(function (StockMovement $movement) {
            $movement->setAttribute('size', $movement->size ?? null);

            return $movement;
        });

        $products = Product::orderBy('name')->get(['id', 'name']);

        $productStocks = Product::with(['brand:id,brand_name', 'variant:id,color,size,sku,price', 'stocks:id,product_id,quantity,status'])
            ->select(['id', 'brand_id', 'product_var_id', 'name', 'size_stocks'])
            ->orderBy('name')
            ->get()
            ->map(fn (Product $product) => [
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

        /** @var User|null $user */
        $user = $request->user();

        return Inertia::render('stocks/index', [
            'stocks'        => $stocks,
            'movements'     => $movements,
            'products'      => $products,
            'productStocks' => $productStocks,
            'isStaff'       => ($user?->hasRole('Staff') ?? false) && ! ($user?->hasRole('Admin') ?? false),
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $validated = app(StoreStockRequest::class)->validated();

        DB::transaction(function () use ($validated) {
            $this->adjustStock((int) $validated['product_id'], $validated);
        });

        Cache::flush();

        return redirect()->route('stocks.index')->with('success', 'Stock record saved.');
    }

    public function update(Request $request, string $id): RedirectResponse
    {
        $validated = app(UpdateStockRequest::class)->validated();

        $sizeStocks = $validated['size_stocks'] ?? null;
        if (is_array($sizeStocks) && $sizeStocks !== []) {
            $normalized = [];
            foreach ($sizeStocks as $rawSize => $qty) {
                $norm = $this->normalizeSizeKey((string) $rawSize);
                $normalized[$norm] = (int) $qty;
            }
            $validated['size_stocks'] = $normalized;
        }

        $stock = Stock::findOrFail($id);

        $sizeStocks = $validated['size_stocks'] ?? null;
        $hasSizeContext = is_array($sizeStocks) && $sizeStocks !== [];
        $finalQuantity = $hasSizeContext
            ? array_sum(array_map('intval', $sizeStocks))
            : max(0, (int) ($validated['quantity'] ?? $stock->quantity));

        $validated['quantity'] = $finalQuantity;

        DB::transaction(function () use ($stock, $validated) {
            $this->adjustStock($stock->product_id, $validated, true);
        });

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

        Cache::flush();

        return redirect()->route('stocks.index')->with('success', 'Stock record deleted.');
    }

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
        $sizeDeltas = [];

        if ($hasSizeContext) {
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
                $normSize = $this->normalizeSizeKey((string) $size);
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

    private function normalizeSizeKey(string $size): string
    {
        return UpdateStockRequest::normalizeSizeKey($size);
    }

    private function normalizeSizeStocks(mixed $sizeStocks): array
    {
        $normalized = [];
        foreach ((array) $sizeStocks as $size => $qty) {
            $normalized[$this->normalizeSizeKey((string) $size)] = max(0, (int) $qty);
        }

        return $normalized;
    }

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
                } elseif ($newQty > 0) {
                    $summaryParts[] = "{$normSize} (+{$newQty})";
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

        return $summaryParts !== [] ? implode(', ', $summaryParts) : null;
    }

    private function recordStockInMovement(int $productId, int $quantityChange, ?string $sizeSummary): void
    {
        $stockInType = MovementType::where('movement_status', 'stock in')->first();
        if (! $stockInType) {
            return;
        }

        $userId = Auth::id();

        $movementData = [
            'product_id'      => $productId,
            'movement_id'     => $stockInType->id,
            'quantity_change' => $quantityChange,
            'user_id'         => $userId,
        ];

        if (Schema::hasColumn('stock_movements', 'status')) {
            $movementData['status'] = 'approved';
        }
        if (Schema::hasColumn('stock_movements', 'approved_by')) {
            $movementData['approved_by'] = $userId;
        }
        if (Schema::hasColumn('stock_movements', 'approved_at')) {
            $movementData['approved_at'] = now();
        }

        $movement = StockMovement::create($movementData);

        $logData = [
            'user_id'           => $userId,
            'stock_movement_id' => $movement->id,
            'status'            => 'approved',
        ];
        if (Schema::hasColumn('stock_logs', 'approved_by')) {
            $logData['approved_by'] = $userId;
        }
        StockLog::create($logData);

        if (Schema::hasColumn('stock_movements', 'size')) {
            $movement->size = $sizeSummary;
            $movement->save();
        }
    }
}
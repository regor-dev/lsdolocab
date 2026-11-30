<?php

namespace App\Http\Controllers;

use App\Models\StockMovement;
use App\Models\Product;
use App\Models\MovementType;
use App\Actions\CreateStockMovementAction;
use App\Actions\ApproveStockMovementAction;
use App\Actions\RejectStockMovementAction;
use App\Dtos\StockMovementData;
use App\Services\CrudResourceService;
use App\Services\StockMovementService;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Http\Request;
use Illuminate\Http\RedirectResponse;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Facades\Schema;
use Illuminate\Validation\ValidationException;
use Illuminate\Support\Facades\Cache;
use App\Models\User;
use Inertia\Inertia;
use Inertia\Response;
use App\Models\Stock;

class StockMovementController extends CrudResourceController
{
    public function __construct(
        CrudResourceService $resourceService,
        private StockMovementService $stockMovementService,
        private CreateStockMovementAction $createStockMovementAction,
        private ApproveStockMovementAction $approveStockMovementAction,
        private RejectStockMovementAction $rejectStockMovementAction,
    ) {
        parent::__construct($resourceService);
    }

    protected function modelClass(): string
    {
        return StockMovement::class;
    }

    protected function resourceKey(): string
    {
        return 'stockmovement';
    }

    protected function resourceTitle(): string
    {
        return 'Stock movements';
    }

    protected function hiddenUiRedirect(): ?string
    {
        return route('stock.index');
    }

    protected function fields(): array
    {
        return [
            ['name' => 'product_id', 'column' => 'product.name', 'label' => 'Product', 'type' => 'select', 'required' => true],
            ['name' => 'movement_id', 'column' => 'movementType.movement_status', 'label' => 'Movement type', 'type' => 'select', 'required' => true],
            ['name' => 'quantity_change', 'label' => 'Quantity change', 'type' => 'number', 'required' => true, 'step' => '1', 'min' => '1'],
        ];
    }

    protected function columns(): array
    {
        return [
            ['name' => 'product.name', 'label' => 'Product'],
            ['name' => 'movementType.movement_status', 'label' => 'Movement type'],
            ['name' => 'quantity_change', 'label' => 'Quantity change'],
        ];
    }

    protected function relations(): array
    {
        return ['product:id,name', 'movementType:id,movement_status'];
    }

    protected function options(): array
    {
        return $this->stockMovementService->getFormOptions();
    }

    protected function validationRules(?Model $record): array
    {
        return [
            'product_id' => ['required', 'integer', 'exists:products,id'],
            'movement_id' => ['required', 'integer', 'exists:movement_types,id'],
            'quantity_change' => ['required', 'integer', 'min:1', 'max:1000000'],
        ];
    }

    protected function afterSave(Model $record, ?Model $previous): void
    {
        $this->stockMovementService->afterSave($record, $previous);
    }

    protected function beforeDelete(Model $record): void
    {
        $this->stockMovementService->beforeDelete($record);
    }

    public function store(Request $request): RedirectResponse
        {
            Gate::authorize('create', StockMovement::class);

            $validated = $request->validate([
                'product_id' => ['required', 'integer', 'exists:products,id'],
                'quantity_change' => ['required', 'integer', 'min:1', 'max:1000000'],
                'size' => ['nullable', 'string', 'max:50'],
            ]);

            // Force every submission to Stock In (inbound). Clients cannot submit Stock Out.
            $stockInType = MovementType::where('movement_status', 'stock in')->firstOrFail();

            $isAdmin = auth()->user()->hasRole('Admin');
            $autoApprove = $isAdmin;

            // Non-Admin (Staff) can only submit Stock In with positive quantity.
            // The frontend only shows Stock In, but we enforce it server-side as well.
            if (! $isAdmin) {
                // quantity_change is already validated min:1, but be explicit
                if ((int) $validated['quantity_change'] <= 0) {
                    throw ValidationException::withMessages([
                        'quantity_change' => 'Staff can only submit Stock In requests.',
                    ]);
                }
                // Ensure movement type is Stock In (already forced above, but defensive)
                $requestedTypeId = $request->integer('movement_id');
                if ($requestedTypeId && $requestedTypeId !== $stockInType->id) {
                    throw ValidationException::withMessages([
                        'movement_id' => 'Staff can only submit Stock In requests.',
                    ]);
                }
            }

            $data = new StockMovementData(
                (int) $validated['product_id'],
                (int) $stockInType->id,
                (int) $validated['quantity_change'],
            );

            $movement = $this->createStockMovementAction->execute($data, auth()->user(), $autoApprove);

            // Store the normalized size on the movement for display ("US 7.5", "US 7") and per-size approval.
            if (! empty($validated['size'])) {
                $movement->size = $this->formatSizeForDisplay($validated['size']);
                $movement->save();
            }

            // If auto-approved (Admin), apply the stock update immediately
            // Only call applyStockUpdate when a size is provided (per-size stock).
            // When no size is provided, CreateStockMovementAction already increments aggregate stocks.quantity.
            if ($autoApprove && ! empty($validated['size'])) {
                $this->applyStockUpdate($movement, (int) $validated['quantity_change'], $validated['size'] ?? null);
            }

            return redirect()->route('stocks.index')->with('success', $autoApprove
                ? 'Stock-In created and approved.'
                : 'Stock-In submitted for approval.');
        }

    /**
     * Format a size for display in StockMovement::size with a single "US " prefix.
     * Ensures "7.5" -> "US 7.5", "US 7" -> "US 7", "us 8.5" -> "US 8.5".
     */
    private function formatSizeForDisplay(string $size): string
    {
        $normalized = preg_replace('/^US\s+/i', '', trim($size));
        return 'US ' . $normalized;
    }

    public function staffIndex(Request $request): Response
    {
        Gate::authorize('viewAny', StockMovement::class);

        $movements = \App\Models\StockMovement::with(['product:id,name', 'movementType:id,movement_status', 'stockLogs.user:id,name'])
            ->latest()
            ->get();

        return Inertia::render('stock-movements', [
            'movements' => $movements,
            'products' => Product::formOptions(),
            'movementTypes' => MovementType::formOptions(),
        ]);
    }

    public function approve(Request $request, string $id): RedirectResponse
        {
            $stockMovement = StockMovement::findOrFail($id);
            Gate::authorize('approve', $stockMovement);

            try {
                $this->applyStockUpdate($stockMovement, (int) $stockMovement->quantity_change, $stockMovement->size);

                // Update the movement's log status
                $pendingLog = $stockMovement->stockLogs()->where('status', 'pending')->first();
                if ($pendingLog) {
                    $logData = ['status' => 'approved'];
                    if (Schema::hasColumn('stock_logs', 'approved_by')) {
                        $logData['approved_by'] = auth()->id();
                    }
                    $pendingLog->update($logData);
                }

                if (Schema::hasColumn('stock_movements', 'status')) {
                    $stockMovement->update(['status' => 'approved']);
                }
            } catch (\Throwable $e) {
                return back()->with('error', $e->getMessage());
            }

            // Flush cache so customer storefront & dashboard see updated quantities immediately
            Cache::flush();

            return back()->with('success', 'Stock movement approved.');
        }

    /**
     * Apply a stock movement to the product's stock (per-size or aggregate).
     * Used by both store() (Admin auto-approve) and approve().
     */
    private function applyStockUpdate(StockMovement $movement, int $delta, ?string $rawSize): void
    {
        $productId = $movement->product_id;

        // Read size safely (column may not exist in older schemas)
        $size = $rawSize ? $this->normalizeSizeKey($rawSize) : null;

        // Lock the Stock row for this product
        $stock = Stock::lockForUpdate()->firstOrCreate(
            ['product_id' => $productId],
            ['quantity' => 0, 'status' => 'out_of_stock']
        );

        if ($size !== null && $size !== '') {
            // Lock the product row for size-stock mutations
            $product = Product::lockForUpdate()->findOrFail($productId);
            $sizeStocks = is_array($product->size_stocks) ? $product->size_stocks : [];

            // Find an existing key that normalizes to the same value (e.g. "5" and "US 5" both match "5")
            $matchedKey = null;
            foreach ($sizeStocks as $key => $value) {
                if ($this->normalizeSizeKey((string) $key) === $size) {
                    $matchedKey = $key;
                    break;
                }
            }

            if ($matchedKey !== null) {
                $sizeStocks[$matchedKey] = max(0, (int) ($sizeStocks[$matchedKey] ?? 0) + $delta);
            } elseif ($delta > 0) {
                // No matching key yet and we are adding stock: register the new size
                $sizeStocks[$size] = $delta;
            }

            $product->update(['size_stocks' => $sizeStocks]);

            // Always recalculate stock quantity from the size_stocks sum
            $newQuantity = array_sum(array_map('intval', $sizeStocks));
        } else {
            $newQuantity = max(0, (int) $stock->quantity + $delta);
        }

        $stock->update([
            'quantity' => $newQuantity,
            'status' => $this->statusForQuantity($newQuantity),
        ]);
    }

    /**
     * Normalize a size key for storage in products.size_stocks (strips leading "US " prefix).
     */
    private function normalizeSizeKey(string $size): string
    {
        return preg_replace('/^US\s+/i', '', trim($size));
    }

    /**
     * Determine stock status from total quantity.
     */
    private function statusForQuantity(int $quantity): string
    {
        if ($quantity <= 0) {
            return 'out_of_stock';
        }

        if ($quantity <= 10) { // LOW_STOCK_THRESHOLD
            return 'low_stock';
        }

        return 'in_stock';
    }

    public function reject(Request $request, string $id): RedirectResponse
    {
        $stockMovement = StockMovement::findOrFail($id);
        Gate::authorize('reject', $stockMovement);

        try {
            $this->rejectStockMovementAction->execute($stockMovement, auth()->user());
        } catch (\Throwable $e) {
            return back()->with('error', $e->getMessage());
        }

        return back()->with('success', 'Stock movement rejected.');
    }

    public function update(Request $request, string $id): RedirectResponse
    {
        $stockMovement = $this->findRecord($id);
        Gate::authorize('update', $stockMovement);

        return parent::update($request, $id);
    }

    public function destroy(string $id): RedirectResponse
    {
        $stockMovement = $this->findRecord($id);
        Gate::authorize('delete', $stockMovement);

        return parent::destroy($id);
    }
}

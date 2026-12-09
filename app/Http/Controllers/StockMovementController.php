<?php

namespace App\Http\Controllers;

use App\Actions\ApproveStockMovementAction;
use App\Actions\CreateStockMovementAction;
use App\Actions\RejectStockMovementAction;
use App\Dtos\StockMovementData;
use App\Http\Requests\StockMovement\SaveStockMovementRequest;
use App\Http\Requests\StockMovement\StoreStockMovementRequest;
use App\Models\MovementType;
use App\Models\Product;
use App\Models\Stock;
use App\Models\StockMovement;
use App\Models\User;
use App\Services\CrudResourceService;
use App\Services\StockMovementService;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Facades\Schema;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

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
        return (new SaveStockMovementRequest())->rules();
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

        $validated = app(StoreStockMovementRequest::class)->validated();

        $stockInType = MovementType::where('movement_status', 'stock in')->firstOrFail();

        /** @var User|null $user */
        $user = Auth::user();
        $isAdmin = $user?->hasRole('Admin') ?? false;
        $autoApprove = $isAdmin;

        if (! $isAdmin) {
            if ((int) $validated['quantity_change'] <= 0) {
                throw ValidationException::withMessages([
                    'quantity_change' => 'Staff can only submit Stock In requests.',
                ]);
            }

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

        $movement = $this->createStockMovementAction->execute($data, $user, $autoApprove);

        if (! empty($validated['size'])) {
            $movement->size = $this->formatSizeForDisplay($validated['size']);
            $movement->save();
        }

        if ($autoApprove && ! empty($validated['size'])) {
            $this->applyStockUpdate($movement, (int) $validated['quantity_change'], $validated['size'] ?? null);
        }

        return redirect()->route('stocks.index')->with('success', $autoApprove
            ? 'Stock-In created and approved.'
            : 'Stock-In submitted for approval.');
    }

    private function formatSizeForDisplay(string $size): string
    {
        $normalized = preg_replace('/^US\s+/i', '', trim($size));

        return 'US ' . $normalized;
    }

    public function staffIndex(Request $request): Response
    {
        Gate::authorize('viewAny', StockMovement::class);

        $movements = StockMovement::with(['product:id,name', 'movementType:id,movement_status', 'stockLogs.user:id,name'])
            ->latest()
            ->get();

        return Inertia::render('stock-movements', [
            'movements'     => $movements,
            'products'      => Product::formOptions(),
            'movementTypes' => MovementType::formOptions(),
        ]);
    }

    public function approve(Request $request, string $id): RedirectResponse
    {
        $stockMovement = StockMovement::findOrFail($id);
        Gate::authorize('approve', $stockMovement);

        try {
            $this->applyStockUpdate($stockMovement, (int) $stockMovement->quantity_change, $stockMovement->size);

            $pendingLog = $stockMovement->stockLogs()->where('status', 'pending')->first();
            if ($pendingLog) {
                $logData = ['status' => 'approved'];
                if (Schema::hasColumn('stock_logs', 'approved_by')) {
                    $logData['approved_by'] = Auth::id();
                }
                $pendingLog->update($logData);
            }

            if (Schema::hasColumn('stock_movements', 'status')) {
                $stockMovement->update(['status' => 'approved']);
            }
        } catch (\Throwable $e) {
            return back()->with('error', $e->getMessage());
        }

        Cache::flush();

        return back()->with('success', 'Stock movement approved.');
    }

    private function applyStockUpdate(StockMovement $movement, int $delta, ?string $rawSize): void
    {
        $productId = $movement->product_id;
        $size = $rawSize ? $this->normalizeSizeKey($rawSize) : null;

        $stock = Stock::lockForUpdate()->firstOrCreate(
            ['product_id' => $productId],
            ['quantity' => 0, 'status' => 'out_of_stock']
        );

        if ($size !== null && $size !== '') {
            $product = Product::lockForUpdate()->findOrFail($productId);
            $sizeStocks = is_array($product->size_stocks) ? $product->size_stocks : [];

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
                $sizeStocks[$size] = $delta;
            }

            $product->update(['size_stocks' => $sizeStocks]);
            $newQuantity = array_sum(array_map('intval', $sizeStocks));
        } else {
            $newQuantity = max(0, (int) $stock->quantity + $delta);
        }

        $stock->update([
            'quantity' => $newQuantity,
            'status'   => $this->statusForQuantity($newQuantity),
        ]);
    }

    private function normalizeSizeKey(string $size): string
    {
        return (string) preg_replace('/^US\s+/i', '', trim($size));
    }

    private function statusForQuantity(int $quantity): string
    {
        if ($quantity <= 0) {
            return 'out_of_stock';
        }

        if ($quantity <= 10) {
            return 'low_stock';
        }

        return 'in_stock';
    }

    public function reject(Request $request, string $id): RedirectResponse
    {
        $stockMovement = StockMovement::findOrFail($id);
        Gate::authorize('reject', $stockMovement);

        try {
            /** @var User|null $user */
            $user = Auth::user();
            $this->rejectStockMovementAction->execute($stockMovement, $user);
        } catch (\Throwable $e) {
            return back()->with('error', $e->getMessage());
        }

        return back()->with('success', 'Stock movement rejected.');
    }

    public function update(Request $request, string $id): RedirectResponse
    {
        /** @var StockMovement $stockMovement */
        $stockMovement = $this->findRecord($id);
        Gate::authorize('update', $stockMovement);

        return parent::update($request, $id);
    }

    public function destroy(string $id): RedirectResponse
    {
        /** @var StockMovement $stockMovement */
        $stockMovement = $this->findRecord($id);
        Gate::authorize('delete', $stockMovement);

        return parent::destroy($id);
    }
}
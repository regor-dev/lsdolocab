<?php

namespace App\Services;

use App\Models\MovementType;
use App\Models\Product;
use App\Models\Stock;
use App\Models\StockMovement;
use Illuminate\Validation\ValidationException;

class StockService
{
    public function getProductOptions(): array
    {
        return [
            'product_id' => Product::formOptions(),
        ];
    }

    /**
     * Adjust per-size stock for a product, e.g. ['US 9' => +2] or ['US 9' => -1].
     *
     * Every size is clamped at zero, so no size can drop below zero. The
     * product's size_stocks map is persisted and its total stock is recalculated
     * as the sum of all sizes, then mirrored onto the product's Stock row so the
     * two totals stay in sync.
     *
     * Run this inside a transaction. When concurrency matters, pass a product
     * that was locked with Product::lockForUpdate(); this method re-locks the
     * product row before writing.
     *
     * @param array<string, int> $changes size label => delta (negative removes stock)
     * @return array<string, int> the persisted size_stocks map
     * @throws \Illuminate\Validation\ValidationException when a size would drop below zero
     */
    public function adjustSizeStocks(Product $product, array $changes): array
    {
        $product = Product::lockForUpdate()->findOrFail($product->id);

        $sizeStocks = is_array($product->size_stocks) ? $product->size_stocks : [];

        foreach ($changes as $size => $delta) {
            $size = trim((string) $size);
            if ($size === '') {
                continue;
            }

            $delta = (int) $delta;
            $current = (int) ($sizeStocks[$size] ?? 0);
            $new = $current + $delta;

            if ($new < 0) {
                throw ValidationException::withMessages([
                    'size' => "Cannot remove {$delta} from size {$size}: only {$current} in stock.",
                ]);
            }

            $sizeStocks[$size] = $new;
        }

        // Drop empty sizes so the map stays clean and never holds negatives.
        $sizeStocks = array_filter($sizeStocks, static fn (int $qty): bool => $qty > 0);

        $product->size_stocks = $sizeStocks;
        $product->save();

        $this->syncStockTotal($product, (int) array_sum((array) $sizeStocks));

        return is_array($product->size_stocks) ? $product->size_stocks : [];
    }

    /**
     * Convenience wrapper around adjustSizeStocks() for a single size.
     *
     * @see adjustSizeStocks()
     */
    public function adjustSizeStock(Product $product, string $size, int $delta): array
    {
        return $this->adjustSizeStocks($product, [$size => $delta]);
    }

    /**
     * Apply a stock movement's per-size delta, mirroring StockMovementService's
     * direction logic: "stock in" adds, anything else removes. A multiplier of
     * +1 applies the movement, -1 reverts it (edit/delete). Movements without a
     * size are left to the Stock row quantity, which is handled elsewhere.
     *
     * @param int $multiplier +1 to apply, -1 to revert
     */
    public function applyMovementSizeStocks(StockMovement $movement, int $multiplier): void
    {
        $size = trim((string) ($movement->size ?? ''));
        if ($size === '') {
            return;
        }

        $movementType = MovementType::findOrFail($movement->movement_id);
        $direction = $movementType->movement_status === 'stock in' ? 1 : -1;
        $delta = $direction * $multiplier * abs((int) $movement->quantity_change);

        $this->adjustSizeStock($movement->product, $size, $delta);
    }

    private function syncStockTotal(Product $product, int $total): void
    {
        $status = $total <= 0
            ? 'out_of_stock'
            : ($total <= 10 ? 'low_stock' : 'in_stock');

        $stock = Stock::query()->where('product_id', $product->id)->first();

        if ($stock === null) {
            Stock::create([
                'product_id' => $product->id,
                'quantity' => $total,
                'status' => $status,
            ]);

            return;
        }

        $stock->update([
            'quantity' => $total,
            'status' => $status,
        ]);
    }
}

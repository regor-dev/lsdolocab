<?php

namespace App\Actions;

use App\Dtos\StockMovementData;
use App\Models\Product;
use App\Models\Stock;
use App\Models\StockLog;
use App\Models\StockMovement;
use App\Models\User;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Facades\DB;

class CreateStockMovementAction
{
    public function execute(StockMovementData $data, User $user, bool $autoApprove = false): Model
    {
        return DB::transaction(function () use ($data, $user, $autoApprove) {
            $movement = StockMovement::create([
                'product_id' => $data->product_id,
                'movement_id' => $data->movement_id,
                'quantity_change' => $data->quantity_change,
                'user_id' => $user->id,
                'size' => $data->size,
            ]);

            $status = $autoApprove ? 'approved' : 'pending';

            StockLog::create([
                'user_id' => $user->id,
                'stock_movement_id' => $movement->id,
                'status' => $status,
            ]);

            if ($autoApprove) {
                $this->incrementStock($data->product_id, $data->quantity_change, $data->size);
            }

            return $movement->fresh();
        });
    }

    private function incrementStock(int $productId, int $quantity, ?string $size = null): void
    {
        $stock = Stock::lockForProduct($productId);

        if (! $stock) {
            return;
        }

        $size = $size ? $this->normalizeSizeKey($size) : null;

        if ($size !== null) {
            $product = Product::lockForUpdate()->findOrFail($productId);
            $currentSizeStocks = is_array($product->size_stocks) ? $product->size_stocks : [];

            // Find an existing key that normalizes to the same value (e.g. "5" and "US 5" both match "5").
            $matchedKey = null;
            foreach ($currentSizeStocks as $key => $value) {
                if ($this->normalizeSizeKey((string) $key) === $size) {
                    $matchedKey = $key;
                    break;
                }
            }

            if ($matchedKey !== null) {
                $currentSizeStocks[$matchedKey] = (int) $currentSizeStocks[$matchedKey] + $quantity;
            } elseif ($quantity > 0) {
                // No matching key yet and we are adding stock: register the new size.
                $currentSizeStocks[$size] = $quantity;
            }

            $product->update(['size_stocks' => $currentSizeStocks]);

            // Always recalculate stock quantity from the size_stocks sum.
            $newQuantity = array_sum(array_map('intval', $currentSizeStocks));
        } else {
            $newQuantity = (int) $stock->quantity + $quantity;
        }

        $newStatus = $newQuantity === 0
            ? 'out_of_stock'
            : ($stock->status === 'out_of_stock' ? 'in_stock' : $stock->status);

        $stock->update([
            'quantity' => $newQuantity,
            'status' => $newStatus,
        ]);
    }

    /** Normalize a size key for storage in products.size_stocks (strips leading "US " prefix). */
    private function normalizeSizeKey(string $size): string
    {
        return preg_replace('/^US\s+/i', '', trim($size));
    }
}

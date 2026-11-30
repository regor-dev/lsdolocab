<?php

namespace App\Actions;

use App\Models\Product;
use App\Models\Stock;
use App\Models\StockLog;
use App\Models\StockMovement;
use App\Models\User;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Facades\DB;

class ApproveStockMovementAction
{
    public const LOW_STOCK_THRESHOLD = 10;

    public function execute(StockMovement $movement, User $admin): Model
    {
        return DB::transaction(function () use ($movement, $admin) {
            $pendingLog = $movement->stockLogs()->where('status', 'pending')->first();

            if (! $pendingLog) {
                throw new \Exception('Stock movement is not pending.');
            }

            $productId = $movement->product_id;
            $quantityChange = (int) $movement->quantity_change;
            $size = $movement->size ? $this->normalizeSizeKey($movement->size) : null;

            // Lock the existing stock row if one exists so concurrent approvals are serialized.
            $stock = Stock::query()
                ->where('product_id', $productId)
                ->lockForUpdate()
                ->first();

            if (! $stock) {
                // No stock record exists yet for this product: create one and start from zero.
                $stock = Stock::create([
                    'product_id' => $productId,
                    'quantity' => 0,
                    'status' => 'out_of_stock',
                ]);
            }

            // If the movement has a size, also update the product's per-size stock map.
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
                    $currentSizeStocks[$matchedKey] = (int) $currentSizeStocks[$matchedKey] + $quantityChange;
                } elseif ($quantityChange > 0) {
                    // No matching key yet and we are adding stock: register the new size.
                    $currentSizeStocks[$size] = $quantityChange;
                }

                $product->update(['size_stocks' => $currentSizeStocks]);

                // Always recalculate stock quantity from the size_stocks sum.
                $newQuantity = array_sum(array_map('intval', $currentSizeStocks));
                $newStatus = self::statusForQuantity($newQuantity);
            }

            $stock->update([
                'quantity' => $newQuantity,
                'status' => $newStatus,
            ]);

            // Preserve the original submitter (user_id). Record the approver separately.
            $logData = ['status' => 'approved'];
            if (\Illuminate\Support\Facades\Schema::hasColumn('stock_logs', 'approved_by')) {
                $logData['approved_by'] = $admin->id;
            }
            $pendingLog->update($logData);

            if (\Illuminate\Support\Facades\Schema::hasColumn('stock_movements', 'status')) {
                $movement->update(['status' => 'approved']);
            }

            return $movement->fresh();
        });
    }

    /**
     * Normalize a size key for storage in `products.size_stocks`.
     * Strips any leading "US " prefix (case-insensitive) so "US 7.5" -> "7.5", "US 7" -> "7".
     */
    private function normalizeSizeKey(string $size): string
    {
        return preg_replace('/^US\s+/i', '', trim($size));
    }

    public static function statusForQuantity(int $quantity): string
    {
        if ($quantity <= 0) {
            return 'out_of_stock';
        }

        if ($quantity <= self::LOW_STOCK_THRESHOLD) {
            return 'low_stock';
        }

        return 'in_stock';
    }
}

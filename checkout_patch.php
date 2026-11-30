<?php
$file = 'app/Services/CheckoutService.php';
$content = file_get_contents($file);

$old = <<<'OLD'
// Remove only the purchased cart items so unselected items stay intact.
// Keys off the checked-out cart_item_ids when provided, otherwise
// matches the purchased product IDs against the customer's cart items.
            if (class_exists(\App\Models\CartItem::class)
                && DB::getSchemaBuilder()->hasTable('cart_items')) {
                $cartItemIds = $checkout['cart_item_ids'] ?? null;
                if (is_array($cartItemIds) && $cartItemIds !== []) {
                    \App\Models\CartItem::whereIn('id',
                        array_unique(array_filter(array_map('intval', $cartItemIds))))
                        ->delete();
                } else {
                    $productIds = $items->pluck('product_id')->unique()->all();
                    \App\Models\CartItem::where('user_id', $customer->id)
                        ->whereIn('product_id', $productIds)
                        ->delete();
                }

                if (class_exists(\App\Models\Cart::class)
                    && DB::getSchemaBuilder()->hasTable('carts')) {
                    \App\Models\Cart::where('user_id', $customer->id)
                        ->whereDoesntHave('items')
                        ->delete();
                }
            }
OLD;

$new = <<<'NEW'
// Remove only the purchased cart items so unselected items stay intact.
// Keys off the checked-out cart_item_ids when provided, otherwise
// matches the purchased product IDs AND sizes against the customer's cart items.
// Skip cart removal entirely for buy_now mode.
            $isBuyNow = ($checkout['mode'] ?? 'cart') === 'buy_now';

            if (! $isBuyNow
                && class_exists(\App\Models\CartItem::class)
                && DB::getSchemaBuilder()->hasTable('cart_items')) {
                $cartItemIds = $checkout['cart_item_ids'] ?? null;
                if (is_array($cartItemIds) && $cartItemIds !== []) {
                    \App\Models\CartItem::whereIn('id',
                        array_unique(array_filter(array_map('intval', $cartItemIds))))
                        ->delete();
                } else {
                    // Build a set of purchased product_id|normalized_size keys for precise matching.
                    $purchasedKeys = [];
                    foreach ($orderedItems as $item) {
                        $normalizedSize = self::normalizeSize((string) $item['size']);
                        $purchasedKeys[] = $item['product']->id . '|' . $normalizedSize;
                    }

                    if ($purchasedKeys !== []) {
                        $cartItems = \App\Models\CartItem::where('user_id', $customer->id)->get();
                        foreach ($cartItems as $cartItem) {
                            $cartNormalizedSize = self::normalizeSize((string) $cartItem->size);
                            $cartKey = $cartItem->product_id . '|' . $cartNormalizedSize;
                            if (in_array($cartKey, $purchasedKeys, true)) {
                                $cartItem->delete();
                            }
                        }
                    }
                }

                if (class_exists(\App\Models\Cart::class)
                    && DB::getSchemaBuilder()->hasTable('carts')) {
                    \App\Models\Cart::where('user_id', $customer->id)
                        ->whereDoesntHave('items')
                        ->delete();
                }
            }
NEW;

if (strpos($content, $old) !== false) {
    $content = str_replace($old, $new, $content);
    file_put_contents($file, $content);
    echo "Patch applied successfully\n";
} else {
    echo "Old text not found\n";
    // Debug: find similar text
    if (preg_match('/Remove only the purchased cart items.*?\}\n/s', $content, $matches)) {
        echo "Found similar:\n" . $matches[0] . "\n";
    }
}

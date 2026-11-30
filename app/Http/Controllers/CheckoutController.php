<?php

namespace App\Http\Controllers;

use App\Http\Requests\Checkout\StoreCheckoutRequest;
use App\Models\Order;
use App\Models\Product;
use App\Services\CheckoutService;
use App\Services\PhilippineZipCodeService;
use App\Services\ProductService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

class CheckoutController extends Controller
{
    public function __construct(
        private CheckoutService $checkoutService,
        private ProductService $productService
    ) {}

    public function __invoke(StoreCheckoutRequest $request): RedirectResponse
    {
        $validated = $request->validated();

        $order = DB::transaction(function () use ($request, $validated): Order {
            $validated['mode'] = $request->query('mode', 'cart');
            return $this->checkoutService->placeOrder($request->user(), $validated);
        });

        return to_route('checkout.success')
            ->with('success', "Order {$order->order_number} has been placed.");
    }

    public function success(Request $request): Response
    {
        return Inertia::render('checkout/success');
    }

    /**
     * Find the size_stocks entry matching the requested size. The raw key is
     * matched first; otherwise keys are compared after normalization so "9"
     * matches "US 9" and vice versa. Returns the requested size itself when
     * no entry matches, which resolves to zero available stock.
     */
    private function matchSizeStockKey(array $sizeStocks, string $size): string
    {
        if (isset($sizeStocks[$size])) {
            return $size;
        }

        $normalized = $this->normalizeSize($size);

        foreach ($sizeStocks as $key => $quantity) {
            if ($this->normalizeSize((string) $key) === $normalized) {
                return $key;
            }
        }

        return $size;
    }

    private function normalizeSize(string $size): string
    {
        return preg_replace('/^us\s*/i', '', trim((string) $size));
    }

    public function show(Request $request): Response
    {
        $products = $this->productService->getStorefrontProducts();

        $user = $request->user();

        return Inertia::render('checkout/index', [
            'products' => $products,
            'zipCodes' => PhilippineZipCodeService::all(),
            'deliveryAddress' => $user->toCustomerProfile(),
        ]);
    }

    public function buyNow(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'product_id' => ['required', 'integer', 'exists:products,id'],
            'variant_id' => ['nullable', 'integer', 'exists:product_variants,id'],
            'quantity' => ['required', 'integer', 'min:1', 'max:1000'],
        ]);

        // Single-item checkout session that never touches the cart table, so
        // existing cart items are left untouched and unconflicted.
        $request->session()->put('buy_now', [
            'product_id' => (int) $validated['product_id'],
            'variant_id' => $validated['variant_id'] ? (int) $validated['variant_id'] : null,
            'quantity' => (int) $validated['quantity'],
        ]);

        return to_route('checkout', ['mode' => 'buy_now'])
            ->with('success', 'Item ready for checkout. Review your order and place it.');
    }
}

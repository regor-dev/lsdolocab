<?php

namespace App\Http\Controllers;

use App\Http\Controllers\Concerns\ServesStoredImage;
use App\Http\Requests\Product\StoreProductRequest;
use App\Http\Requests\Product\UpdateProductRequest;
use App\Models\Brand;
use App\Models\Product;
use App\Models\Stock;
use App\Services\ImageOptimizationService;
use App\Services\ImageService;
use App\Services\ProductService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Storage;
use Inertia\Inertia;
use Inertia\Response;

class ProductController extends Controller
{
    use ServesStoredImage;

    public function __construct(
        protected ProductService $productService,
        protected ImageOptimizationService $imageService,
        protected ImageService $imageService2,
    ) {}

    public function index(Request $request): Response
    {
        $filters = $request->only(['search', 'brand_id']);
        $products = $this->productService->getPaginatedProducts($filters);
        $brands = Brand::query()
            ->select('id', 'brand_name')
            ->orderBy('brand_name')
            ->get();

        return Inertia::render('product/index', [
            'products' => $products,
            'filters' => $filters,
            'brands' => $brands,
        ]);
    }

    public function create(): Response
    {
        return Inertia::render('product/create', $this->productService->getFormOptions());
    }

    public function store(StoreProductRequest $request): RedirectResponse
    {
        $data = $request->validated();
        $image = $request->file('image');
        $imageUrl = $request->string('image_url')->toString();
        unset($data['image'], $data['image_url']);

        if (isset($data['size_stocks']) && is_array($data['size_stocks'])) {
            $data['size_stocks'] = $this->sanitizeSizeStocks($data['size_stocks']);
            $data['stock'] = array_sum($data['size_stocks']);
        }

        // Handle image: uploaded file takes precedence, then image_url, then placeholder
        if ($image) {
            try {
                $data['img'] = $this->imageService2->storeAsAvif($image, 'products');
            } catch (\Throwable $e) {
                // Image processing never blocks product creation.
            }
        } elseif ($imageUrl !== '') {
            $data['img'] = $imageUrl;
        } else {
            // Will be set after product creation since we need the name
            $data['img'] = null;
        }

        $product = $this->productService->createProduct($data);

        Cache::forget('storefront_products');

        // Set placeholder if no image was provided
        if (empty($product->img)) {
            $placeholder = $this->imageService2->placeholderAvif($product->name);
            $product->update(['img' => $placeholder]);
        }

        return redirect()->route('product.index')
            ->with('message', 'Product created successfully.');
    }

    public function show(Product $product): Response
    {
        return Inertia::render('product/show', [
            'product' => $this->productService->getProductDetails($product),
        ]);
    }

    public function shop(Request $request): Response
    {
        $products = $this->productService->getStorefrontProducts();

        return Inertia::render('shop/index', [
            'products' => $products,
        ]);
    }

    public function edit(Product $product): Response
    {
        return Inertia::render('product/edit', [
            'product' => $this->productService->getProductForEdit($product),
            ...$this->productService->getFormOptions(),
        ]);
    }

    public function update(UpdateProductRequest $request, Product $product): RedirectResponse
    {
        $data = $request->validated();
        $hasImage = $request->hasFile('image');
        $image = $request->file('image');
        $imageUrl = $request->string('image_url')->toString();
        $removeImage = $request->boolean('remove_image');
        unset($data['image'], $data['image_url'], $data['remove_image']);

        if (isset($data['size_stocks']) && is_array($data['size_stocks'])) {
            $data['size_stocks'] = $this->sanitizeSizeStocks($data['size_stocks']);
            $data['stock'] = array_sum($data['size_stocks']);
        }

        $oldImg = $product->img;

        // Handle image: uploaded file takes precedence, then image_url, then remove_image
        if ($image) {
            try {
                $data['img'] = $this->imageService2->storeAsAvif($image, 'products');
            } catch (\Throwable $e) {
                // Image processing never blocks product updates.
            }
        } elseif ($imageUrl !== '') {
            $data['img'] = $imageUrl;
        } elseif ($removeImage) {
            $data['img'] = null;
        }

        $this->productService->updateProduct($product, $data);

        Cache::forget('storefront_products');

        if ($hasImage || $removeImage) {
            $this->deleteProductImage($oldImg);
        }

        return redirect()->route('product.index')
            ->with('message', 'Product updated successfully.');
    }

    public function destroy(Product $product): RedirectResponse
    {
        $this->deleteProductImage($product->img);
        $this->productService->deleteProduct($product);

        Cache::forget('storefront_products');

        return redirect()->route('product.index')
            ->with('message', 'Product deleted successfully.');
    }

    public function showImage(Request $request, Product $product): \Illuminate\Http\Response
    {
        return $this->serveStoredImage($request, $product);
    }

    private function deleteProductImage(?string $path): void
    {
        if ($path === null) {
            return;
        }

        if (str_starts_with($path, 'http://') || str_starts_with($path, 'https://')) {
            return;
        }

        Storage::disk('public')->delete($path);
    }

    /**
     * Keep only standard US shoe sizes (7-12) as keys and coerce
     * quantities to non-negative integers.
     *
     * @return array<string, int>
     */
    private function sanitizeSizeStocks(array $sizeStocks): array
    {
        $allowedSizes = ['7', '8', '9', '10', '11', '12'];
        $sanitized = [];

        foreach ($sizeStocks as $size => $quantity) {
            $key = (string) $size;
            if (in_array($key, $allowedSizes, true)) {
                $sanitized[$key] = max(0, (int) $quantity);
            }
        }

        return $sanitized;
    }
}

<?php

namespace Database\Seeders;

use App\Actions\ApproveStockMovementAction;
use App\Models\Brand;
use App\Models\MovementType;
use App\Models\Order;
use App\Models\OrderItem;
use App\Models\OrderLog;
use App\Models\Product;
use App\Models\ProductVariant;
use App\Models\Review;
use App\Models\Role;
use App\Models\SizeCategory;
use App\Models\Stock;
use App\Models\StockLog;
use App\Models\StockMovement;
use App\Models\User;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;
use Spatie\Permission\PermissionRegistrar;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        // Demo accounts with known passwords must never be created in production.
        if (app()->isProduction()) {
            $this->command?->error('DatabaseSeeder creates demo accounts with known passwords and will not run in production.');

            return;
        }

        app(PermissionRegistrar::class)->forgetCachedPermissions();

        DB::transaction(function (): void {
            $this->call(NegrosUserSeeder::class);
            // $this->call(StorefrontCatalogSeeder::class); // Disabled: using 10 products from DatabaseSeeder only

            $roles = $this->seedRoles();
            $users = $this->seedUsers($roles);
            $admin = collect($users)->first(fn (User $user) => $user->hasRole(Role::ADMIN));
            $staff = array_values(array_filter($users, fn (User $user) => $user->hasRole(Role::STAFF)));
            $brands = $this->seedBrands();
            $categories = $this->seedCategories();
            $variants = $this->seedVariants($categories);
            $products = $this->seedProducts($brands, $variants);
            $this->seedStocks($products);
            $movementTypes = $this->seedMovementTypes();
            $movements = $this->seedStockMovements($products, $movementTypes, $staff);
            $this->seedOrders($products, $users, $admin);
            $this->seedStockLogs($movements, $admin);
            $this->seedReviews();
        });
    }

    private function seedReviews(): void
    {
        if (Review::count() === 0) {
            Review::insert([
                [
                    'reviewer_name' => 'Alexandra Santos',
                    'grade_level' => 'Grade 11',
                    'section' => 'STEM-A',
                    'instagram_username' => 'alex_santos23',
                    'rating' => 5,
                    'comment' => 'Absolutely love the selection at LS Dolocab! Got my Air Force 1s here and they\'re authentic and comfortable. The checkout process was smooth and delivery was fast. Will definitely shop again!',
                    'created_at' => now()->subDays(5),
                    'updated_at' => now()->subDays(5),
                ],
                [
                    'reviewer_name' => 'Miguel Reyes',
                    'grade_level' => 'College Sophomore',
                    'section' => 'BSIT-2B',
                    'instagram_username' => null,
                    'rating' => 4,
                    'comment' => 'Great store with good prices. Bought a pair of Ultraboost Lights for running and they\'ve held up well. Only minor issue was the size picker took a moment to load, but overall a solid experience.',
                    'created_at' => now()->subDays(12),
                    'updated_at' => now()->subDays(12),
                ],
                [
                    'reviewer_name' => 'Sofia Dela Cruz',
                    'grade_level' => 'Grade 12',
                    'section' => 'HUMSS-C',
                    'instagram_username' => 'sofia.dc',
                    'rating' => 5,
                    'comment' => 'My go-to place for sneakers now! The variety of brands is impressive and the staff (even online support) are super helpful. Got my New Balance 990v6 here and it\'s my favorite pair. Highly recommend!',
                    'created_at' => now()->subDays(20),
                    'updated_at' => now()->subDays(20),
                ],
            ]);
        }
    }

    private function seedRoles(): array
    {
        $roles = [];

        foreach (Role::NAMES as $name) {
            $roles[$name] = Role::query()->firstOrCreate(['name' => $name, 'guard_name' => 'web']);
        }

        // Ensure Customer and Staff roles exist (for default demo accounts)
        $roles['Customer'] = Role::query()->firstOrCreate(['name' => 'Customer', 'guard_name' => 'web']);
        $roles['Staff'] = Role::query()->firstOrCreate(['name' => 'Staff', 'guard_name' => 'web']);

        return $roles;
    }

    private function seedUsers(array $roles): array
    {
        $usersData = [
            ['name' => 'System Admin', 'email' => 'admin@gmail.com', 'password' => 'qwerty123', 'age' => 35, 'address' => 'Central Office', 'role' => Role::ADMIN, 'gender' => 'Male'],
            ['name' => 'Morgan Lee', 'email' => 'morgan.staff@example.com', 'password' => 'password', 'age' => 29, 'address' => 'North District', 'role' => Role::STAFF, 'gender' => 'Female'],
            ['name' => 'Alex Rivera', 'email' => 'alex.staff@example.com', 'password' => 'password', 'age' => 32, 'address' => 'East District', 'role' => Role::STAFF, 'gender' => 'Male'],
            ['name' => 'Sam Carter', 'email' => 'sam.staff@example.com', 'password' => 'password', 'age' => 31, 'address' => 'South District', 'role' => Role::STAFF, 'gender' => 'Prefer not to say'],
            ['name' => 'Jamie Park', 'email' => 'jamie.customer@example.com', 'password' => 'password', 'age' => 24, 'address' => 'West District', 'role' => Role::CUSTOMER, 'gender' => 'Female'],
            ['name' => 'Taylor Reed', 'email' => 'taylor.customer@example.com', 'password' => 'password', 'age' => 27, 'address' => 'Harbor District', 'role' => Role::CUSTOMER, 'gender' => 'Male'],
            ['name' => 'Casey Johnson', 'email' => 'casey.customer@example.com', 'password' => 'password', 'age' => 30, 'address' => 'Central District', 'role' => Role::CUSTOMER, 'gender' => 'Prefer not to say'],
        ];

        // Default demo accounts with known credentials
        $defaultAccounts = [
            [
                'name' => 'Test Customer',
                'email' => 'test@gamil.com',
                'password' => 'qwerty123',
                'age' => 25,
                'address' => 'Test District',
                'role' => 'Customer',
                'phone' => '09171234567',
                'billing_name' => 'Test Customer',
                'billing_address' => 'Test District',
                'billing_city' => 'Manila',
                'billing_postal_code' => '1000',
                'billing_country' => 'Philippines',
                'payment_method' => 'cod',
            ],
            [
                'name' => 'Test Staff',
                'email' => 'test1@gmail.com',
                'password' => 'qwerty123',
                'age' => 30,
                'address' => 'Staff District',
                'role' => 'Staff',
            ],
        ];

        $imageColors = ['#1D3557', '#2A6F97', '#386641', '#457B9D', '#6D597A', '#9C6644', '#A44A3F'];
        $users = [];

        foreach ($usersData as $index => $data) {
            $user = User::query()->firstOrNew(['email' => $data['email']]);

            $user->forceFill([
                'name' => $data['name'],
                'password' => $data['password'], // hashed by the User model's `hashed` cast
                'birth_date' => now()->subYears($data['age'])->toDateString(),
                'age' => $data['age'],
                'gender' => $data['gender'] ?? 'Prefer not to say',
                'address' => $data['address'],
                // User::hasCompletedProfile() requires this. Without it every seeded
                // customer is redirected to /profile/complete on each request.
                'cellphone_number' => '0917'.str_pad((string) ($index + 1), 7, '0', STR_PAD_LEFT),
                'email_verified_at' => now(),
                'img' => $this->placeholderImage($data['name'], $imageColors[$index]),
            ]);

            if ($data['role'] === Role::CUSTOMER) {
                $user->forceFill([
                    'phone' => '09'.str_pad((string) ($index + 10), 9, '0', STR_PAD_LEFT),
                    'billing_name' => $data['name'],
                    'billing_address' => $data['address'],
                    'billing_city' => 'Manila',
                    'billing_postal_code' => '1000',
                    'billing_country' => 'Philippines',
                    'payment_method' => 'cod',
                ]);
            }

            $user->save();
            $user->syncRoles($roles[$data['role']]);
            $users[] = $user;
        }

        // Create/update default demo accounts
        foreach ($defaultAccounts as $data) {
            $user = User::updateOrCreate(
                ['email' => $data['email']],
                [
                    'name' => $data['name'],
                    'password' => Hash::make($data['password']),
                    'birth_date' => now()->subYears($data['age'])->toDateString(),
                    'age' => $data['age'],
                    'gender' => 'Prefer not to say',
                    'address' => $data['address'],
                    'cellphone_number' => '0917'.str_pad((string) rand(1000000, 9999999), 7, '0', STR_PAD_LEFT),
                    'email_verified_at' => now(),
                ]
            );

            if ($data['role'] === 'Customer') {
                $user->forceFill([
                    'phone' => $data['phone'],
                    'billing_name' => $data['billing_name'],
                    'billing_address' => $data['billing_address'],
                    'billing_city' => $data['billing_city'],
                    'billing_postal_code' => $data['billing_postal_code'],
                    'billing_country' => $data['billing_country'],
                    'payment_method' => $data['payment_method'],
                ]);
                $user->save();
            }

            $user->syncRoles([$roles[$data['role']]]);
            $users[] = $user;
        }

        return $users;
    }

    private function seedBrands(): array
    {
        $names = ['Nike', 'Adidas', 'Puma', 'New Balance', 'Asics'];
        $brands = [];

        foreach ($names as $name) {
            $placeholder = $this->placeholderImage($name, '#18181b');
            $brand = Brand::query()->firstOrCreate(
                ['brand_name' => $name],
                ['img' => $placeholder]
            );
            $this->addImageIfMissing($brand, $placeholder);
            $brands[] = $brand;
        }

        return $brands;
    }

    private function seedCategories(): array
    {
        $names = [
            'Adult Footwear',
            'Youth Footwear',
            'Kids Footwear',
            'Casual Footwear',
            'Athletic Footwear',
        ];

        return array_map(
            fn (string $name) => SizeCategory::query()->firstOrCreate(['category_name' => $name]),
            $names
        );
    }

    /**
     * Standard US shoe sizes (5 through 15, including half sizes).
     * Used for seeding variants and size_stocks so Admin /stocks,
     * size_stocks, and Customer Storefront are 100% synced.
     */
    private function standardUsSizes(): array
    {
        return [
            'US 5', 'US 5.5', 'US 6', 'US 6.5', 'US 7', 'US 7.5',
            'US 8', 'US 8.5', 'US 9', 'US 9.5', 'US 10', 'US 10.5',
            'US 11', 'US 11.5', 'US 12', 'US 12.5', 'US 13', 'US 14', 'US 15',
        ];
    }

    private function seedVariants(array $categories): array
    {
        $standardSizes = $this->standardUsSizes();
        $variantsData = [
            ['category' => 0, 'color' => 'White/White', 'size' => 'US 9', 'sku' => 'NK-AF1-001', 'price' => 110.00],
            ['category' => 0, 'color' => 'Core Black', 'size' => 'US 10', 'sku' => 'AD-UB-002', 'price' => 190.00],
            ['category' => 0, 'color' => 'White/Green', 'size' => 'US 8', 'sku' => 'PM-PAL-003', 'price' => 80.00],
            ['category' => 0, 'color' => 'Grey Classic', 'size' => 'US 11', 'sku' => 'NB-990-004', 'price' => 185.00],
            ['category' => 4, 'color' => 'Ocean Blue', 'size' => 'US 8', 'sku' => 'AS-RUN-005', 'price' => 125.00],
        ];
        $variants = [];

        foreach ($variantsData as $data) {
            $size = in_array($data['size'], $standardSizes) ? $data['size'] : 'US 9';
            $variants[] = ProductVariant::query()->firstOrCreate(
                ['sku' => $data['sku']],
                [
                    'category_id' => $categories[$data['category']]->id,
                    'color' => $data['color'],
                    'size' => $size,
                    'price' => $data['price'],
                ]
            );
        }

        return $variants;
    }

    private function seedProducts(array $brands, array $variants): array
    {
        $productsData = [
            ['name' => 'Air Force 1 \'07', 'description' => 'Classic everyday sneaker.'],
            ['name' => 'Ultraboost Light', 'description' => 'Lightweight running shoe.'],
            ['name' => 'Puma Palermo Leather', 'description' => 'Leather terrace sneaker with gum sole.'],
            ['name' => 'Made in USA 990v6', 'description' => 'Premium lifestyle running shoe.'],
            ['name' => 'Gel Pulse Runner', 'description' => 'Supportive shoe for daily training.'],
        ];
        $colors = ['#E9C46A', '#A8DADC', '#D6CCC2', '#F4A261', '#90BE6D'];
        $quantities = [20, 8, 42, 15, 12];
        $products = [];

        foreach ($productsData as $index => $data) {
            $variant = $variants[$index];
            $variantSize = $variant->size;

            $sizeStocks = $this->buildSizeStocksForVariant($variantSize, $quantities[$index]);

            $slug = Str::slug($data['name']);
            $img = $this->resolveProductImage($slug);

            if (! $img) {
                $img = $this->placeholderImage($data['name'], $colors[$index % count($colors)]);
            }

            $product = Product::query()->firstOrCreate(
                ['name' => $data['name']],
                [
                    'brand_id' => $brands[$index]->id,
                    'product_var_id' => $variant->id,
                    'description' => $data['description'],
                    'img' => $img,
                    'size_stocks' => $sizeStocks,
                ]
            );
            $products[] = $product;
        }

        return $products;
    }

    private function resolveProductImage(string $slug): ?string
    {
        // Check for {slug}-1.avif / {slug}-1.webp first (multi-image set)
        foreach (['avif', 'webp'] as $ext) {
            $path = "images/products/{$slug}-1.{$ext}";
            if (File::exists(public_path($path))) {
                return $path;
            }
        }

        // Check for {slug}.avif / {slug}.webp (single image)
        foreach (['avif', 'webp'] as $ext) {
            $path = "images/products/{$slug}.{$ext}";
            if (File::exists(public_path($path))) {
                return $path;
            }
        }

        return null;
    }

    /**
     * Build a size_stocks map for a product variant.
     * Centers on the variant's size, distributes total quantity across
     * the variant size and its immediate neighbors (standard US sizes).
     * All keys are normalized 'US X' format.
     */
    private function buildSizeStocksForVariant(string $variantSize, int $totalQty): array
    {
        $standardSizes = $this->standardUsSizes();
        $sizeStocks = [];
        
        // Find the index of the variant size in the standard list
        $centerIndex = array_search($variantSize, $standardSizes, true);
        if ($centerIndex === false) {
            $centerIndex = array_search('US 9', $standardSizes, true) ?? 4;
        }
        
        // Use the variant size plus up to 2 neighbors on each side (5 sizes total)
        $indices = range(max(0, $centerIndex - 2), min(count($standardSizes) - 1, $centerIndex + 2));
        $sizeCount = count($indices);
        $baseQty = (int) floor($totalQty / $sizeCount);
        $remainder = $totalQty % $sizeCount;
        
        foreach ($indices as $i => $idx) {
            $size = $standardSizes[$idx];
            $sizeStocks[$size] = $baseQty + ($i < $remainder ? 1 : 0);
        }
        
        return $sizeStocks;
    }

    /**
     * Seed quantities for the 5 demo products.
     * Kept in sync with the test expectations in DatabaseSeederTest.
     */
    private function seedQuantities(): array
    {
        return [20, 8, 42, 15, 12];
    }

    private function seedStocks(array $products): void
    {
        $quantities = $this->seedQuantities();

        foreach ($products as $index => $product) {
            // Reload product to get the size_stocks we just set
            $product->refresh();
            $sizeStocks = is_array($product->size_stocks) ? $product->size_stocks : [];
            $totalQty = array_sum(array_map('intval', $sizeStocks));
            
            // Fallback to predefined quantity if size_stocks is empty
            if ($totalQty === 0) {
                $totalQty = $quantities[$index];
            }

            Stock::query()->firstOrCreate(
                ['product_id' => $product->id],
                [
                    'quantity' => $totalQty,
                    // Same rule the app uses, so seeded statuses always match their quantity.
                    'status' => ApproveStockMovementAction::statusForQuantity($totalQty),
                ]
            );
        }
    }

    private function seedMovementTypes(): array
    {
        return [
            'stock in' => MovementType::query()->firstOrCreate(['movement_status' => 'stock in']),
            'stock out' => MovementType::query()->firstOrCreate(['movement_status' => 'stock out']),
        ];
    }

    private function seedStockMovements(array $products, array $movementTypes, array $submitters): array
    {
        $movementData = [
            ['type' => 'stock in', 'quantity' => 5],
            ['type' => 'stock out', 'quantity' => 2],
            ['type' => 'stock in', 'quantity' => 3],
            ['type' => 'stock out', 'quantity' => 1],
            ['type' => 'stock in', 'quantity' => 4],
        ];
        $movements = [];

        foreach ($movementData as $index => $data) {
            $movements[] = StockMovement::query()->firstOrCreate(
                [
                    'product_id' => $products[$index]->id,
                    'movement_id' => $movementTypes[$data['type']]->id,
                ],
                [
                    'quantity_change' => $data['quantity'],
                    // Staff submit movements, never customers.
                    'user_id' => $submitters[$index % count($submitters)]->id,
                ]
            );
        }

        return $movements;
    }

    private function seedOrders(array $products, array $users, User $actor): array
    {
        $customers = array_values(array_filter($users, fn (User $user) => $user->hasRole(Role::CUSTOMER)));
        $fallbackNames = ['Jordan Smith', 'Casey Johnson', 'Avery Brown', 'Riley Davis', 'Quinn Wilson'];
        $statuses = ['completed', 'processing', 'pending', 'completed', 'processing'];
        $quantities = [1, 2, 1, 3, 1];
        $orderItems = [];

        foreach ($products as $index => $product) {
            $unitPrice = (float) $product->variant()->value('price');
            $quantity = $quantities[$index];
            $subTotal = number_format($unitPrice * $quantity, 2, '.', '');
            $customer = $customers[$index % max(count($customers), 1)] ?? null;
            $order = Order::query()->firstOrCreate(
                ['order_number' => sprintf('ORD-SEED-%03d', $index + 1)],
                [
                    'user_id' => $customer?->id,
                    'customer_name' => $customer?->name ?? $fallbackNames[$index],
                    'customer_email' => $customer?->email ?? strtolower(str_replace(' ', '.', $fallbackNames[$index])).'@example.com',
                    'customer_phone' => $customer?->phone,
                    'order_date' => now()->subDays($index)->toDateString(),
                    'status' => $statuses[$index],
                    'total' => $subTotal,
                    'billing_name' => $customer?->billing_name ?? ($customer?->name ?? $fallbackNames[$index]),
                    'billing_address' => $customer?->billing_address ?? ($customer?->address ?? 'Seed billing address'),
                    'billing_city' => $customer?->billing_city ?? 'Manila',
                    'billing_postal_code' => $customer?->billing_postal_code ?? '1000',
                    'billing_country' => $customer?->billing_country ?? 'Philippines',
                    'payment_method' => $customer?->payment_method ?? 'cod',
                    'payment_reference' => $customer ? null : 'SEED-REF-'.$index,
                ]
            );
            $item = OrderItem::query()->firstOrCreate(
                [
                    'order_id' => $order->id,
                    'product_id' => $product->id,
                ],
                [
                    'quantity' => $quantity,
                    'sub_total' => $subTotal,
                ]
            );
            $orderItems[] = $item;

            // Same shape the app writes when a staff member changes an order's status.
            if ($statuses[$index] !== 'pending') {
                OrderLog::query()->firstOrCreate(
                    ['order_id' => $order->id, 'order_item_id' => $item->id],
                    [
                        'user_id' => $actor->id,
                        'action' => "Status changed from pending to {$statuses[$index]}",
                    ]
                );
            }
        }

        return $orderItems;
    }

    private function seedStockLogs(array $movements, User $admin): void
    {
        $statuses = ['approved', 'pending', 'rejected', 'approved', 'pending'];

        foreach ($movements as $index => $movement) {
            $status = $statuses[$index];

            StockLog::query()->firstOrCreate(
                ['user_id' => $movement->user_id, 'stock_movement_id' => $movement->id],
                [
                    'status' => $status,
                    'approved_by' => $status === 'approved' ? $admin->id : null,
                    'rejected_by' => $status === 'rejected' ? $admin->id : null,
                ]
            );
        }
    }

    private function addImageIfMissing(Model $model, string $image): void
    {
        if (! $model->getAttribute('img')) {
            $model->forceFill(['img' => $image])->save();
        }
    }

    private function placeholderImage(string $label, string $background): string
    {
        $label = htmlspecialchars($label, ENT_QUOTES | ENT_XML1, 'UTF-8');
        $svg = '<svg xmlns="http://www.w3.org/2000/svg" width="640" height="480" viewBox="0 0 640 480">'
            .'<rect width="640" height="480" rx="32" fill="'.$background.'"/>'
            .'<circle cx="320" cy="210" r="115" fill="#ffffff" fill-opacity=".12"/>'
            .'<text x="320" y="365" fill="#ffffff" font-family="Arial,sans-serif" font-size="30" text-anchor="middle">'.$label.'</text>'
            .'</svg>';

        return 'data:image/svg+xml;base64,'.base64_encode($svg);
    }
}

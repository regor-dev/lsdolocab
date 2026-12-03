import ProductCard from '@/components/storefront/ProductCard';
import SizePickerModal, { type SizePickerProduct } from '@/components/storefront/SizePickerModal';
import StorefrontFilters from '@/components/storefront/StorefrontFilters';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import AppLayout from '@/layouts/app-layout';
import { type SharedData } from '@/types';
import { Head, Link, router, usePage } from '@inertiajs/react';
import {
    ArrowDownRight,
    CheckCircle2,
    ChevronLeft,
    ChevronRight,
    History,
    Minus,
    Plus,
    ShieldCheck,
    ShoppingBag,
    ShoppingCart,
    Store,
    Trash2,
    Truck,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';

interface StoreProduct {
    id: number;
    name: string;
    description: string | null;
    image: string | null;
    image_url: string | null;
    brand: string;
    color: string;
    size: string;
    price: number;
    available_stock: number;
    images: string[];
    variant: {
        color: string;
        size: string;
        price: number;
    };
}

interface CartEntry {
    [key: string]: number;
    product_id: number;
    quantity: number;
}

interface BillingInfo {
    name: string;
    phone: string | null;
    address: string | null;
    city: string | null;
    postal_code: string | null;
    country: string | null;
    payment_method: string | null;
    payment_reference: string | null;
    configured: boolean;
}

interface CheckoutForm {
    name: string;
    phone: string;
    address: string;
    city: string;
    postal_code: string;
    country: string;
    payment_method: 'counter' | 'cod';
    payment_reference: string;
}

interface StorefrontProps {
    products: StoreProduct[];
    billing: BillingInfo;
}

const cartStorageKey = (userId: number | null): string =>
    userId ? `lsdolocab.customer-cart-${userId}` : 'lsdolocab.customer-cart';
const currency = new Intl.NumberFormat('en-PH', { style: 'currency', currency: 'PHP' });

function toFirstName(fullName?: string | null): string {
    const first = (fullName ?? '').trim().split(/\s+/)[0] ?? '';
    if (!first) return '';
    return first.charAt(0).toUpperCase() + first.slice(1).toLowerCase();
}

function isCartEntry(value: unknown): value is CartEntry {
    if (typeof value !== 'object' || value === null) {
        return false;
    }

    const entry = value as { product_id?: unknown; quantity?: unknown };

    return (
        typeof entry.product_id === 'number' &&
        Number.isInteger(entry.product_id) &&
        typeof entry.quantity === 'number' &&
        Number.isInteger(entry.quantity) &&
        entry.quantity > 0
    );
}

function readCart(userId: number | null): CartEntry[] {
    if (typeof window === 'undefined') {
        return [];
    }

    try {
        const stored = window.localStorage.getItem(cartStorageKey(userId));

        if (!stored) {
            return [];
        }

        const value: unknown = JSON.parse(stored);

        return Array.isArray(value) ? value.filter(isCartEntry) : [];
    } catch (error) {
        console.error('Unable to restore the saved shopping cart.', error);
        return [];
    }
}

function resolveImageUrl(image: string | null | undefined): string {
    if (!image) return '';
    if (image.startsWith('http://') || image.startsWith('https://')) return image;
    if (image.startsWith('images/')) return '/' + image;
    if (image.startsWith('products/')) return '/storage/' + image;
    return image.startsWith('/') ? image : '/' + image;
}

export default function Storefront({ products, billing }: StorefrontProps) {
    const { auth, flash } = usePage<SharedData>().props;
    const user = auth?.user;
    const { url } = usePage();
    const [cart, setCart] = useState<CartEntry[]>(() => readCart(user?.id ?? null));
    const [cartOpen, setCartOpen] = useState(false);
    const [selectedProduct, setSelectedProduct] = useState<StoreProduct | null>(null);
    const [checkoutOpen, setCheckoutOpen] = useState(false);
    const [checkoutItems, setCheckoutItems] = useState<CartEntry[]>([]);
    const [buyNowProductId, setBuyNowProductId] = useState<number | null>(null);
    const [search, setSearch] = useState('');
    const [selectedBrand, setSelectedBrand] = useState('All');
    const [sortOrder, setSortOrder] = useState<'featured' | 'price-low' | 'price-high'>('featured');
    const [checkoutError, setCheckoutError] = useState<string | null>(null);
    const [checkoutErrors, setCheckoutErrors] = useState<Record<string, string>>({});
    const [processing, setProcessing] = useState(false);
    const [sizePickerProduct, setSizePickerProduct] = useState<SizePickerProduct | null>(null);
    const [sizePickerMode, setSizePickerMode] = useState<'cart' | 'buy'>('cart');
    const [sizePickerOpen, setSizePickerOpen] = useState(false);
    const [modalActiveImage, setModalActiveImage] = useState(0);
    const [checkoutData, setCheckoutData] = useState<CheckoutForm>({
        name: billing.name,
        phone: billing.phone ?? '',
        address: billing.address ?? '',
        city: billing.city ?? '',
        postal_code: billing.postal_code ?? '',
        country: billing.country ?? 'Philippines',
        payment_method: billing.payment_method === 'cod' ? 'cod' : 'counter',
        payment_reference: '',
    });

    const productList = useMemo(() => (Array.isArray(products) ? products : []), [products]);
    const productsById = useMemo(
        () => new Map(productList.map((product) => [product.id, product])),
        [productList],
    );
    const brands = useMemo(
        () => [...new Set(productList.map((product) => product.brand))].sort(),
        [productList],
    );
    const spotlightProduct = useMemo(
        () => productList.find((p) => p.available_stock > 0 && (p.image_url || p.image)) ?? productList[0] ?? null,
        [productList],
    );
    const totalInStockPairs = useMemo(
        () => productList.reduce((sum, p) => sum + Math.max(0, p.available_stock), 0),
        [productList],
    );

    const cartLines = useMemo(
        () =>
            cart.flatMap((entry) => {
                const product = productsById.get(entry.product_id);
                return product ? [{ ...entry, product }] : [];
            }),
        [cart, productsById],
    );
    const cartCount = cartLines.reduce((total, entry) => total + entry.quantity, 0);
    const subtotal = cartLines.reduce(
        (total, entry) => total + entry.product.variant.price * entry.quantity,
        0,
    );
    const checkoutLines = useMemo(
        () =>
            checkoutItems.flatMap((entry) => {
                const product = productsById.get(entry.product_id);
                return product ? [{ ...entry, product }] : [];
            }),
        [checkoutItems, productsById],
    );
    const checkoutSubtotal = checkoutLines.reduce(
        (total, entry) => total + entry.product.variant.price * entry.quantity,
        0,
    );
    const normalizedSearch = search.trim().toLowerCase();
    const visibleProducts = useMemo(
        () =>
            productList
                .filter((product) => selectedBrand === 'All' || product.brand === selectedBrand)
                .filter((product) =>
                    [product.name, product.brand, product.variant.color, product.variant.size].some(
                        (value) => value.toLowerCase().includes(normalizedSearch),
                    ),
                )
                .sort((a, b) => {
                    if (sortOrder === 'price-low') {
                        return a.variant.price - b.variant.price;
                    }
                    if (sortOrder === 'price-high') {
                        return b.variant.price - a.variant.price;
                    }
                    return 0;
                }),
        [productList, selectedBrand, normalizedSearch, sortOrder],
    );

    useEffect(() => {
        setModalActiveImage(0);
    }, [selectedProduct]);

    useEffect(() => {
        try {
            window.localStorage.setItem(cartStorageKey(user?.id ?? null), JSON.stringify(cart));
            window.dispatchEvent(new Event('storefront-cart-updated'));
        } catch (error) {
            console.error('Unable to save the shopping cart in this browser.', error);
        }
    }, [cart, user?.id]);

    useEffect(() => {
        const query = url.split('?')[1]?.split('#')[0] ?? '';

        if (new URLSearchParams(query).get('openCart') === '1') {
            setCartOpen(true);
        }
    }, [url]);

    function addToCart(product: StoreProduct) {
        setCart((current) => {
            const existing = current.find((entry) => entry.product_id === product.id);

            if (existing) {
                if (existing.quantity >= product.available_stock) {
                    return current;
                }

                return current.map((entry) =>
                    entry.product_id === product.id
                        ? { ...entry, quantity: entry.quantity + 1 }
                        : entry,
                );
            }

            return [...current, { product_id: product.id, quantity: 1 }];
        });
    }

    function updateQuantity(productId: number, quantity: number) {
        const product = productsById.get(productId);

        if (quantity < 1) {
            setCart((current) => current.filter((entry) => entry.product_id !== productId));
            return;
        }

        if (!product) {
            return;
        }

        setCart((current) =>
            current.map((entry) =>
                entry.product_id === productId
                    ? { ...entry, quantity: Math.min(quantity, product.available_stock) }
                    : entry,
            ),
        );
    }

    function beginCheckout(items: CartEntry[], purchasedProductId?: number) {
        if (items.length === 0 || processing) {
            return;
        }

        setCheckoutItems(items);
        setBuyNowProductId(purchasedProductId ?? null);
        setCheckoutError(null);
        setCheckoutErrors({});
        setCartOpen(false);
        setCheckoutOpen(true);
    }

    function placeOrder() {
        if (checkoutItems.length === 0 || processing) {
            return;
        }

        setCheckoutError(null);
        setCheckoutErrors({});
        router.post(
            '/checkout',
            {
                items: checkoutItems,
                billing: {
                    name: checkoutData.name,
                    phone: checkoutData.phone,
                    address: checkoutData.address,
                    city: checkoutData.city,
                    postal_code: checkoutData.postal_code || null,
                    country: checkoutData.country,
                },
                payment_method: checkoutData.payment_method,
                payment_reference: checkoutData.payment_reference.trim() || null,
            },
            {
                preserveScroll: true,
                onError: (errors) => {
                    const firstError = Object.values(errors).find(
                        (value): value is string => typeof value === 'string',
                    );
                    setCheckoutError(firstError ?? 'We could not place your order. Please try again.');
                    setCheckoutErrors(errors);
                    setCheckoutOpen(true);
                },
                onSuccess: () => {
                    setCart((current) =>
                        buyNowProductId === null
                            ? []
                            : current.filter((entry) => entry.product_id !== buyNowProductId),
                    );
                    setBuyNowProductId(null);
                    setCheckoutError(null);
                    setCheckoutErrors({});
                    setCheckoutOpen(false);
                    setCartOpen(false);
                    router.reload({ only: ['cart', 'cartCount'] });
                },
                onStart: () => setProcessing(true),
                onFinish: () => setProcessing(false),
            },
        );
    }

    function openSizePicker(product: SizePickerProduct, mode: 'cart' | 'buy') {
        setSizePickerProduct(product);
        setSizePickerMode(mode);
        setSizePickerOpen(true);
    }

    function fieldError(field: string) {
        const error = checkoutErrors[field];

        return error ? (
            <p className="mt-1 text-xs font-medium text-red-400" role="alert">
                {error}
            </p>
        ) : null;
    }

    const firstName = toFirstName(user?.name);

    return (
        <AppLayout>
            <Head title="Shop Shoes | LS Dolocab" />

            <main className="mx-auto w-full max-w-7xl px-4 pb-20 sm:px-6 lg:px-8">
                {flash?.success && (
                    <div
                        className="mt-5 flex items-center gap-2.5 rounded-2xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-300"
                        role="status"
                    >
                        <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
                        <span>{flash.success}</span>
                    </div>
                )}

                {/* Compact Monochrome Editorial Hero */}
                <section className="relative mt-6 overflow-hidden rounded-3xl border border-white/10 bg-[#111113] p-6 sm:p-8 lg:p-10">
                    <div className="pointer-events-none absolute -top-28 -left-20 h-72 w-72 rounded-full bg-white/[0.03] blur-3xl" />
                    <div className="pointer-events-none absolute -right-20 -bottom-28 h-72 w-72 rounded-full bg-white/[0.03] blur-3xl" />

                    <div className="relative z-10 grid items-center gap-8 lg:grid-cols-12">
                        <div className="min-w-0 lg:col-span-7">
                            <div className="flex flex-wrap items-center gap-2.5">
                                {firstName && (
                                    <span className="max-w-[14rem] truncate text-[11px] font-bold tracking-[0.2em] text-neutral-400 uppercase">
                                        Welcome back, {firstName}
                                    </span>
                                )}
                                <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.05] px-3 py-1 text-[11px] font-semibold tracking-wide text-neutral-200">
                                    <span className="h-1.5 w-1.5 rounded-full bg-white" />
                                    {totalInStockPairs} pairs ready to ship
                                </span>
                            </div>

                            <h1 className="mt-4 text-3xl leading-[1.1] font-extrabold tracking-tight text-white sm:text-4xl lg:text-5xl">
                                Find your next favorite pair.
                            </h1>

                            <p className="mt-3 max-w-xl text-sm leading-relaxed text-neutral-400 sm:text-base">
                                Authentic silhouettes, everyday rotation staples, and performance footwear curated for comfort.
                            </p>

                            <div className="mt-6 flex flex-wrap items-center gap-3">
                                <a
                                    href="#catalog"
                                    className="inline-flex h-11 items-center gap-2 rounded-full bg-white px-6 text-xs font-extrabold tracking-[0.15em] text-black uppercase shadow-sm transition hover:bg-neutral-200"
                                >
                                    <span>Explore Collection</span>
                                    <ArrowDownRight className="h-4 w-4" />
                                </a>
                                <Link
                                    href="/orders"
                                    className="inline-flex h-11 items-center gap-2 rounded-full border border-white/15 bg-white/[0.04] px-5 text-xs font-bold tracking-[0.15em] text-white uppercase transition hover:border-white/30 hover:bg-white/10"
                                >
                                    <History className="h-3.5 w-3.5" />
                                    <span>Order History</span>
                                </Link>
                            </div>
                        </div>

                        {/* Featured Spotlight Card */}
                        {spotlightProduct && (
                            <div className="lg:col-span-5">
                                <button
                                    type="button"
                                    onClick={() => setSelectedProduct(spotlightProduct)}
                                    className="group relative block w-full overflow-hidden rounded-2xl border border-white/10 bg-[#F4F4F5] text-left transition hover:border-white/30 focus:outline-none"
                                >
                                    <div className="aspect-[16/11] w-full overflow-hidden p-4">
                                        {spotlightProduct.image_url || spotlightProduct.image ? (
                                            <img
                                                src={resolveImageUrl(
                                                    spotlightProduct.image_url ?? spotlightProduct.image,
                                                )}
                                                alt={spotlightProduct.name}
                                                className="h-full w-full object-contain transition-transform duration-500 group-hover:scale-105"
                                            />
                                        ) : (
                                            <div className="flex h-full w-full items-center justify-center">
                                                <ShoppingBag className="h-14 w-14 text-neutral-400" strokeWidth={1.25} />
                                            </div>
                                        )}
                                    </div>

                                    <div className="flex items-center justify-between gap-3 border-t border-black/5 bg-[#09090B]/95 px-4 py-3 text-white backdrop-blur-md">
                                        <div className="min-w-0">
                                            <p className="text-[10px] font-bold tracking-[0.2em] text-neutral-400 uppercase">
                                                Spotlight · {spotlightProduct.brand}
                                            </p>
                                            <p className="truncate text-sm font-bold text-white">
                                                {spotlightProduct.name}
                                            </p>
                                        </div>
                                        <span className="shrink-0 rounded-full bg-white px-3 py-1 text-xs font-extrabold text-black tabular-nums">
                                            {currency.format(spotlightProduct.variant.price)}
                                        </span>
                                    </div>
                                </button>
                            </div>
                        )}
                    </div>
                </section>

                {/* Catalog Section */}
                <section id="catalog" className="scroll-mt-24 pt-10">
                    <div className="mb-5 flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
                        <div>
                            <p className="text-[11px] font-bold tracking-[0.24em] text-neutral-400 uppercase">
                                The Collection
                            </p>
                            <h2 className="mt-1 text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
                                Shoes for every day
                            </h2>
                        </div>
                        <p className="text-xs text-neutral-500">
                            Showing {visibleProducts.length} of {productList.length} styles
                        </p>
                    </div>

                    <StorefrontFilters
                        brands={brands}
                        selectedBrand={selectedBrand}
                        onSelectBrand={setSelectedBrand}
                        searchQuery={search}
                        onSearchChange={setSearch}
                        sortBy={sortOrder}
                        onSortChange={(sort: string) => setSortOrder(sort as 'featured' | 'price-low' | 'price-high')}
                        totalStyles={productList.length}
                    />

                    {visibleProducts.length > 0 ? (
                        <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                            {visibleProducts.map((product) => {
                                const cartQuantity =
                                    cart.find((entry) => entry.product_id === product.id)?.quantity ?? 0;
                                const unavailable = product.available_stock === 0;
                                const atStockLimit = cartQuantity >= product.available_stock;

                                return (
                                    <ProductCard
                                        key={product.id}
                                        product={product}
                                        inCartQty={cartQuantity}
                                        unavailable={unavailable}
                                        atStockLimit={atStockLimit}
                                        onAddToCart={(item) => openSizePicker(item, 'cart')}
                                        onBuyNow={(item) => openSizePicker(item, 'buy')}
                                    />
                                );
                            })}
                        </div>
                    ) : (
                        <div className="mt-8 rounded-2xl border border-dashed border-white/15 bg-[#111113] p-12 text-center">
                            <ShoppingBag className="mx-auto size-10 text-neutral-500" />
                            <h3 className="mt-4 text-base font-bold text-white">
                                {search || selectedBrand !== 'All'
                                    ? 'No matching shoes found'
                                    : 'No shoes available yet'}
                            </h3>
                            <p className="mt-1 text-sm text-neutral-400">
                                {search || selectedBrand !== 'All'
                                    ? 'Try clearing your search or switching brand filters.'
                                    : 'Please check back soon for new arrivals.'}
                            </p>
                            {(search || selectedBrand !== 'All') && (
                                <button
                                    type="button"
                                    onClick={() => {
                                        setSearch('');
                                        setSelectedBrand('All');
                                    }}
                                    className="mt-4 inline-flex h-9 items-center rounded-full bg-white px-5 text-xs font-bold tracking-wider text-black uppercase transition hover:bg-neutral-200"
                                >
                                    Reset Filters
                                </button>
                            )}
                        </div>
                    )}
                </section>
            </main>

            {/* Product Quick View Modal */}
            <Dialog open={selectedProduct !== null} onOpenChange={(open) => !open && setSelectedProduct(null)}>
                <DialogContent className="max-h-[90vh] overflow-y-auto border-white/10 bg-[#111113] text-white sm:max-w-3xl">
                    {selectedProduct && (
                        <div className="grid gap-6 pt-2 sm:grid-cols-2 sm:items-center">
                            <div className="relative aspect-square overflow-hidden rounded-2xl bg-[#F4F4F5] p-4">
                                {selectedProduct.images.length > 1 ? (
                                    <>
                                        {selectedProduct.images.map((img, index) => (
                                            <img
                                                key={index}
                                                className={`absolute inset-0 size-full object-contain p-4 transition-opacity duration-300 ${
                                                    index === modalActiveImage ? 'z-10 opacity-100' : 'z-0 opacity-0'
                                                }`}
                                                src={resolveImageUrl(img)}
                                                alt={selectedProduct.name}
                                            />
                                        ))}
                                        <button
                                            type="button"
                                            onClick={() =>
                                                setModalActiveImage((i) =>
                                                    i === 0 ? selectedProduct.images.length - 1 : i - 1,
                                                )
                                            }
                                            className="absolute top-1/2 left-3 z-20 -translate-y-1/2 rounded-full bg-black/70 p-2 text-white transition hover:bg-black"
                                            aria-label="Previous image"
                                        >
                                            <ChevronLeft className="size-4" />
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() =>
                                                setModalActiveImage((i) =>
                                                    i === selectedProduct.images.length - 1 ? 0 : i + 1,
                                                )
                                            }
                                            className="absolute top-1/2 right-3 z-20 -translate-y-1/2 rounded-full bg-black/70 p-2 text-white transition hover:bg-black"
                                            aria-label="Next image"
                                        >
                                            <ChevronRight className="size-4" />
                                        </button>
                                        <div className="absolute bottom-3 left-1/2 z-20 flex -translate-x-1/2 gap-1.5 rounded-full bg-black/60 px-2.5 py-1.5 backdrop-blur-sm">
                                            {selectedProduct.images.map((_, index) => (
                                                <button
                                                    key={index}
                                                    type="button"
                                                    onClick={() => setModalActiveImage(index)}
                                                    className={`h-1.5 rounded-full transition-all ${
                                                        modalActiveImage === index
                                                            ? 'w-4 bg-white'
                                                            : 'w-1.5 bg-white/50 hover:bg-white/80'
                                                    }`}
                                                    aria-label={`Image ${index + 1}`}
                                                />
                                            ))}
                                        </div>
                                    </>
                                ) : selectedProduct.image_url || selectedProduct.image ? (
                                    <img
                                        className="size-full object-contain"
                                        src={resolveImageUrl(
                                            selectedProduct.image_url ?? selectedProduct.image,
                                        )}
                                        alt={selectedProduct.name}
                                    />
                                ) : (
                                    <div className="flex size-full items-center justify-center">
                                        <ShoppingBag className="size-20 text-neutral-400" strokeWidth={1} />
                                    </div>
                                )}
                            </div>

                            <div>
                                <DialogHeader>
                                    <p className="text-[11px] font-bold tracking-[0.2em] text-neutral-400 uppercase">
                                        {selectedProduct.brand}
                                    </p>
                                    <DialogTitle className="text-left text-2xl font-extrabold text-white">
                                        {selectedProduct.name}
                                    </DialogTitle>
                                    <DialogDescription className="text-left text-neutral-400">
                                        {selectedProduct.description ||
                                            'A versatile silhouette from the LS Dolocab footwear collection.'}
                                    </DialogDescription>
                                </DialogHeader>

                                <dl className="mt-5 grid grid-cols-2 gap-2.5 text-sm">
                                    <div className="rounded-xl border border-white/10 bg-white/[0.04] p-3">
                                        <dt className="text-[11px] font-semibold tracking-wider text-neutral-400 uppercase">
                                            Colorway
                                        </dt>
                                        <dd className="mt-1 font-semibold text-white">
                                            {selectedProduct.variant.color}
                                        </dd>
                                    </div>
                                    <div className="rounded-xl border border-white/10 bg-white/[0.04] p-3">
                                        <dt className="text-[11px] font-semibold tracking-wider text-neutral-400 uppercase">
                                            Size
                                        </dt>
                                        <dd className="mt-1 font-semibold text-white">
                                            {selectedProduct.variant.size}
                                        </dd>
                                    </div>
                                    <div className="rounded-xl border border-white/10 bg-white/[0.04] p-3">
                                        <dt className="text-[11px] font-semibold tracking-wider text-neutral-400 uppercase">
                                            Availability
                                        </dt>
                                        <dd className="mt-1 font-semibold text-white">
                                            {selectedProduct.available_stock > 0
                                                ? `${selectedProduct.available_stock} in stock`
                                                : 'Sold out'}
                                        </dd>
                                    </div>
                                    <div className="rounded-xl border border-white/10 bg-white/[0.04] p-3">
                                        <dt className="text-[11px] font-semibold tracking-wider text-neutral-400 uppercase">
                                            Price
                                        </dt>
                                        <dd className="mt-1 font-extrabold text-white tabular-nums">
                                            {currency.format(selectedProduct.variant.price)}
                                        </dd>
                                    </div>
                                </dl>

                                <div className="mt-6 grid gap-2.5 sm:grid-cols-2">
                                    <Button
                                        type="button"
                                        variant="outline"
                                        className="h-11 rounded-full border-white/20 bg-transparent text-xs font-bold tracking-wider text-white uppercase hover:bg-white/10"
                                        disabled={selectedProduct.available_stock === 0 || processing}
                                        onClick={() => {
                                            const product = selectedProduct;
                                            setSelectedProduct(null);
                                            addToCart(product);
                                        }}
                                    >
                                        <ShoppingCart className="mr-1.5 size-4" />
                                        Add to cart
                                    </Button>
                                    <Button
                                        type="button"
                                        className="h-11 rounded-full bg-white text-xs font-extrabold tracking-wider text-black uppercase hover:bg-neutral-200"
                                        disabled={selectedProduct.available_stock === 0 || processing}
                                        onClick={() => {
                                            const product = selectedProduct;
                                            setSelectedProduct(null);
                                            beginCheckout([{ product_id: product.id, quantity: 1 }], product.id);
                                        }}
                                    >
                                        Buy now
                                    </Button>
                                </div>
                            </div>
                        </div>
                    )}
                </DialogContent>
            </Dialog>

            {sizePickerProduct && (
                <SizePickerModal
                    product={sizePickerProduct}
                    mode={sizePickerMode}
                    open={sizePickerOpen}
                    onClose={() => {
                        setSizePickerOpen(false);
                        setSizePickerProduct(null);
                    }}
                />
            )}

            {/* Shopping Cart Drawer */}
            <Sheet open={cartOpen} onOpenChange={setCartOpen}>
                <SheetContent className="flex w-full flex-col border-white/10 bg-[#111113] text-white sm:max-w-lg">
                    <SheetHeader>
                        <SheetTitle className="text-white">Your cart ({cartCount})</SheetTitle>
                        <SheetDescription className="text-neutral-400">
                            Review your selected pairs before placing your order.
                        </SheetDescription>
                    </SheetHeader>

                    {checkoutError && (
                        <p className="rounded-xl border border-red-500/30 bg-red-500/10 px-3.5 py-2.5 text-xs text-red-300" role="alert">
                            {checkoutError}
                        </p>
                    )}

                    {cartLines.length > 0 ? (
                        <>
                            <div className="flex-1 space-y-4 overflow-y-auto py-4">
                                {cartLines.map(({ product, quantity }) => (
                                    <div key={product.id} className="flex gap-3.5 border-b border-white/10 pb-4">
                                        <div className="size-20 shrink-0 overflow-hidden rounded-xl bg-[#F4F4F5] p-1.5">
                                            {product.image_url || product.image ? (
                                                <img
                                                    className="size-full object-contain"
                                                    src={resolveImageUrl(product.image_url ?? product.image)}
                                                    alt={product.name}
                                                />
                                            ) : (
                                                <div className="flex size-full items-center justify-center">
                                                    <ShoppingBag className="size-7 text-neutral-400" />
                                                </div>
                                            )}
                                        </div>
                                        <div className="min-w-0 flex-1">
                                            <h3 className="truncate text-sm font-bold text-white">{product.name}</h3>
                                            <p className="mt-1 text-xs text-neutral-400">
                                                {product.variant.color} · {product.variant.size}
                                            </p>
                                            <p className="mt-1.5 text-sm font-bold text-white tabular-nums">
                                                {currency.format(product.variant.price)}
                                            </p>
                                            <div className="mt-2.5 flex items-center gap-2">
                                                <Button
                                                    type="button"
                                                    variant="outline"
                                                    size="icon"
                                                    className="size-7 rounded-lg border-white/15 bg-white/[0.04] text-white hover:bg-white/10"
                                                    aria-label={`Decrease ${product.name} quantity`}
                                                    onClick={() => updateQuantity(product.id, quantity - 1)}
                                                >
                                                    <Minus className="size-3" />
                                                </Button>
                                                <span className="w-6 text-center text-sm font-semibold tabular-nums">
                                                    {quantity}
                                                </span>
                                                <Button
                                                    type="button"
                                                    variant="outline"
                                                    size="icon"
                                                    className="size-7 rounded-lg border-white/15 bg-white/[0.04] text-white hover:bg-white/10"
                                                    aria-label={`Increase ${product.name} quantity`}
                                                    disabled={quantity >= product.available_stock}
                                                    onClick={() => updateQuantity(product.id, quantity + 1)}
                                                >
                                                    <Plus className="size-3" />
                                                </Button>
                                                <Button
                                                    type="button"
                                                    variant="ghost"
                                                    size="icon"
                                                    className="ml-auto size-7 text-neutral-400 hover:bg-red-500/10 hover:text-red-400"
                                                    aria-label={`Remove ${product.name} from cart`}
                                                    onClick={() => updateQuantity(product.id, 0)}
                                                >
                                                    <Trash2 className="size-4" />
                                                </Button>
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                            <div className="mt-auto border-t border-white/10 pt-4">
                                <div className="mb-4 flex items-center justify-between text-sm">
                                    <span className="text-neutral-400">Subtotal</span>
                                    <span className="text-base font-extrabold text-white tabular-nums">
                                        {currency.format(subtotal)}
                                    </span>
                                </div>
                                <Button
                                    type="button"
                                    className="h-11 w-full rounded-full bg-white text-xs font-extrabold tracking-[0.15em] text-black uppercase hover:bg-neutral-200"
                                    disabled={processing || cartLines.length === 0}
                                    onClick={() =>
                                        beginCheckout(
                                            cartLines.map(({ product, quantity }) => ({
                                                product_id: product.id,
                                                quantity,
                                            })),
                                        )
                                    }
                                >
                                    <span>Continue to checkout</span>
                                    <ShoppingBag className="ml-2 size-4" />
                                </Button>
                                <p className="mt-2.5 text-center text-xs text-neutral-500">
                                    Confirm your delivery address and payment method in checkout.
                                </p>
                            </div>
                        </>
                    ) : (
                        <div className="flex flex-1 flex-col items-center justify-center text-center">
                            <ShoppingCart className="size-10 text-neutral-500" />
                            <p className="mt-3 font-semibold text-white">Your cart is empty</p>
                            <p className="mt-1 text-sm text-neutral-400">
                                Add a pair from the collection to get started.
                            </p>
                        </div>
                    )}
                </SheetContent>
            </Sheet>

            {/* Quick Checkout Dialog */}
            <Dialog
                open={checkoutOpen}
                onOpenChange={(open) => {
                    setCheckoutOpen(open);
                    if (!open) {
                        setCheckoutError(null);
                        setCheckoutErrors({});
                    }
                }}
            >
                <DialogContent className="max-h-[90vh] overflow-y-auto border-white/10 bg-[#111113] text-white sm:max-w-2xl">
                    <DialogHeader>
                        <DialogTitle className="text-xl font-extrabold text-white">Checkout</DialogTitle>
                        <DialogDescription className="text-neutral-400">
                            Confirm your delivery details and choose your payment method.
                        </DialogDescription>
                    </DialogHeader>

                    <form
                        className="space-y-5"
                        onSubmit={(event) => {
                            event.preventDefault();
                            placeOrder();
                        }}
                    >
                        {checkoutError && (
                            <p className="rounded-xl border border-red-500/30 bg-red-500/10 px-3.5 py-2.5 text-xs text-red-300" role="alert">
                                {checkoutError}
                            </p>
                        )}

                        <section aria-labelledby="billing-heading">
                            <h3 id="billing-heading" className="mb-3 text-xs font-bold tracking-[0.18em] text-neutral-400 uppercase">
                                Delivery &amp; Billing Details
                            </h3>
                            <div className="grid gap-3.5 sm:grid-cols-2">
                                <label className="text-xs font-semibold text-neutral-300 sm:col-span-2">
                                    Full name
                                    <Input
                                        className="mt-1.5 border-white/15 bg-white/[0.04] text-base text-white sm:text-sm"
                                        autoComplete="name"
                                        value={checkoutData.name}
                                        onChange={(event) =>
                                            setCheckoutData((current) => ({ ...current, name: event.target.value }))
                                        }
                                    />
                                    {fieldError('billing.name')}
                                </label>
                                <label className="text-xs font-semibold text-neutral-300">
                                    Phone number
                                    <Input
                                        className="mt-1.5 border-white/15 bg-white/[0.04] text-base text-white sm:text-sm"
                                        type="tel"
                                        autoComplete="tel"
                                        value={checkoutData.phone}
                                        onChange={(event) =>
                                            setCheckoutData((current) => ({ ...current, phone: event.target.value }))
                                        }
                                    />
                                    {fieldError('billing.phone')}
                                </label>
                                <label className="text-xs font-semibold text-neutral-300">
                                    City / Municipality
                                    <Input
                                        className="mt-1.5 border-white/15 bg-white/[0.04] text-base text-white sm:text-sm"
                                        autoComplete="address-level2"
                                        value={checkoutData.city}
                                        onChange={(event) =>
                                            setCheckoutData((current) => ({ ...current, city: event.target.value }))
                                        }
                                    />
                                    {fieldError('billing.city')}
                                </label>
                                <label className="text-xs font-semibold text-neutral-300 sm:col-span-2">
                                    Street address
                                    <Input
                                        className="mt-1.5 border-white/15 bg-white/[0.04] text-base text-white sm:text-sm"
                                        autoComplete="street-address"
                                        value={checkoutData.address}
                                        onChange={(event) =>
                                            setCheckoutData((current) => ({ ...current, address: event.target.value }))
                                        }
                                    />
                                    {fieldError('billing.address')}
                                </label>
                                <label className="text-xs font-semibold text-neutral-300">
                                    Postal code <span className="font-normal text-neutral-500">(optional)</span>
                                    <Input
                                        className="mt-1.5 border-white/15 bg-white/[0.04] text-base text-white sm:text-sm"
                                        autoComplete="postal-code"
                                        value={checkoutData.postal_code}
                                        onChange={(event) =>
                                            setCheckoutData((current) => ({
                                                ...current,
                                                postal_code: event.target.value,
                                            }))
                                        }
                                    />
                                    {fieldError('billing.postal_code')}
                                </label>
                                <label className="text-xs font-semibold text-neutral-300">
                                    Country
                                    <Input
                                        className="mt-1.5 border-white/15 bg-white/[0.04] text-base text-white sm:text-sm"
                                        autoComplete="country-name"
                                        value={checkoutData.country}
                                        onChange={(event) =>
                                            setCheckoutData((current) => ({ ...current, country: event.target.value }))
                                        }
                                    />
                                    {fieldError('billing.country')}
                                </label>
                            </div>
                        </section>

                        <section aria-labelledby="payment-heading" className="space-y-3">
                            <h3 id="payment-heading" className="text-xs font-bold tracking-[0.18em] text-neutral-400 uppercase">
                                Payment Method
                            </h3>
                            <div className="grid gap-3 sm:grid-cols-2">
                                <button
                                    type="button"
                                    onClick={() =>
                                        setCheckoutData((current) => ({
                                            ...current,
                                            payment_method: 'counter',
                                            payment_reference: '',
                                        }))
                                    }
                                    className={`flex items-start gap-3 rounded-xl border p-3.5 text-left transition ${
                                        checkoutData.payment_method === 'counter'
                                            ? 'border-white bg-white/[0.08] text-white'
                                            : 'border-white/10 bg-white/[0.02] text-neutral-400 hover:border-white/25'
                                    }`}
                                >
                                    <Store className="mt-0.5 size-4 shrink-0 text-white" />
                                    <div>
                                        <p className="text-xs font-bold text-white">Pay at the counter</p>
                                        <p className="mt-0.5 text-[11px] leading-relaxed text-neutral-400">
                                            Pay when collecting your pair in-store.
                                        </p>
                                    </div>
                                </button>

                                <button
                                    type="button"
                                    onClick={() =>
                                        setCheckoutData((current) => ({
                                            ...current,
                                            payment_method: 'cod',
                                            payment_reference: '',
                                        }))
                                    }
                                    className={`flex items-start gap-3 rounded-xl border p-3.5 text-left transition ${
                                        checkoutData.payment_method === 'cod'
                                            ? 'border-white bg-white/[0.08] text-white'
                                            : 'border-white/10 bg-white/[0.02] text-neutral-400 hover:border-white/25'
                                    }`}
                                >
                                    <Truck className="mt-0.5 size-4 shrink-0 text-white" />
                                    <div>
                                        <p className="text-xs font-bold text-white">Cash on delivery</p>
                                        <p className="mt-0.5 text-[11px] leading-relaxed text-neutral-400">
                                            Pay upon delivery to your Negros address.
                                        </p>
                                    </div>
                                </button>
                            </div>
                            {fieldError('payment_method')}
                        </section>

                        <section aria-labelledby="checkout-summary-heading" className="space-y-3 border-t border-white/10 pt-4">
                            <h3 id="checkout-summary-heading" className="text-xs font-bold tracking-[0.18em] text-neutral-400 uppercase">
                                Order Summary
                            </h3>
                            <div className="max-h-36 space-y-2 overflow-y-auto">
                                {checkoutLines.map(({ product, quantity }) => (
                                    <div key={product.id} className="flex justify-between gap-4 text-sm">
                                        <span className="truncate text-neutral-300">
                                            {product.name} <span className="text-neutral-500">× {quantity}</span>
                                        </span>
                                        <span className="shrink-0 font-semibold text-white tabular-nums">
                                            {currency.format(product.variant.price * quantity)}
                                        </span>
                                    </div>
                                ))}
                                {checkoutLines.length === 0 && (
                                    <p className="text-sm text-neutral-400">No available items in this order.</p>
                                )}
                            </div>
                            <div className="flex justify-between border-t border-white/10 pt-3 text-sm font-extrabold">
                                <span className="text-neutral-300">Total</span>
                                <span className="text-base text-white tabular-nums">
                                    {currency.format(checkoutSubtotal)}
                                </span>
                            </div>
                        </section>

                        <Button
                            type="submit"
                            className="h-12 w-full rounded-full bg-white text-xs font-extrabold tracking-[0.16em] text-black uppercase hover:bg-neutral-200"
                            disabled={processing || checkoutLines.length === 0}
                        >
                            {processing
                                ? 'Placing order…'
                                : `Place pending order · ${currency.format(checkoutSubtotal)}`}
                            <ShoppingBag className="ml-2 size-4" />
                        </Button>
                        <div className="flex items-center justify-center gap-1.5 text-[11px] text-neutral-500">
                            <ShieldCheck className="size-3.5 text-neutral-400" />
                            <span>Stock is reserved upon submission; track status in Order History.</span>
                        </div>
                    </form>
                </DialogContent>
            </Dialog>
        </AppLayout>
    );
}
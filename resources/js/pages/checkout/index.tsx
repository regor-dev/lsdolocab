import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Separator } from '@/components/ui/separator';
import { zipCodes as baseZipCodes } from '@/components/checkout/SavedAddressCard';
import AppLayout from '@/layouts/app-layout';
import { parseStoredAddress } from '@/lib/addressFormatter';
import { type SharedData } from '@/types';
import { Head, Link, router, usePage } from '@inertiajs/react';
import {
    AlertCircle,
    Edit,
    Lock,
    Package,
    Save,
    ShieldCheck,
    ShoppingBag,
    ShoppingCart,
    Store,
    Trash2,
    Truck,
    Wallet,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';

interface StoreProduct {
    id: number;
    name: string;
    description: string | null;
    image: string | null;
    image_url: string | null;
    brand: string;
    variant: {
        color: string;
        size: string;
        price: number;
    };
    available_stock: number;
    size_stocks?: Record<string, number> | null;
}

interface CartEntry {
    product_id: number;
    quantity: number;
    size: string;
}

interface DeliveryAddress {
    name: string;
    phone: string;
    address: string;
    barangay: string;
    city: string;
    postal_code: string;
    country: string;
    payment_method?: 'counter' | 'cod' | 'gcash' | null;
    payment_reference?: string | null;
}

interface CheckoutForm {
    name: string;
    phone: string;
    address: string;
    barangay: string;
    city: string;
    postal_code: string;
    country: string;
    payment_method: 'counter' | 'cod' | 'gcash';
    payment_reference: string;
}

interface CheckoutProps {
    products?: StoreProduct[];
    deliveryAddress?: DeliveryAddress;
}

const cartStorageKey = (userId: number | null): string => (userId ? `lsdolocab.customer-cart-${userId}` : 'lsdolocab.customer-cart');
const buyNowStorageKey = 'lsdolocab.buy_now';
const currency = new Intl.NumberFormat('en-PH', { style: 'currency', currency: 'PHP' });

const extraZipCodes: Record<string, string> = {
    'City of Victorias': '6119',
    Victorias: '6119',
    Manapla: '6120',
};
const zipCodes = { ...baseZipCodes, ...extraZipCodes };

function lookupZipCode(city: string): string | undefined {
    const normalized = city.trim();
    if (!normalized) return undefined;

    const lower = normalized.toLowerCase();

    // 1. Exact key match (case-insensitive), e.g. "Victorias" or "City of Victorias".
    for (const [key, zip] of Object.entries(zipCodes)) {
        if (key.toLowerCase() === lower) return zip;
    }

    // 2. Key with trailing " city" stripped (case-insensitive), e.g. "Bacolod City".
    for (const [key, zip] of Object.entries(zipCodes)) {
        if (key.toLowerCase().replace(/\s*city\s*$/i, '').trim() === lower) return zip;
    }

    return undefined;
}

interface BuyNowItem {
    product_id: number;
    size: string;
    quantity: number;
}

function isBuyNowItem(value: unknown): value is BuyNowItem {
    if (typeof value !== 'object' || value === null) {
        return false;
    }

    const entry = value as { product_id?: unknown; quantity?: unknown; size?: unknown };

    return (
        typeof entry.product_id === 'number' &&
        Number.isInteger(entry.product_id) &&
        entry.product_id > 0 &&
        typeof entry.quantity === 'number' &&
        Number.isInteger(entry.quantity) &&
        entry.quantity > 0 &&
        entry.quantity <= 1000 &&
        typeof entry.size === 'string' &&
        entry.size !== ''
    );
}

function getBuyNowItem(): BuyNowItem | null {
    if (typeof window === 'undefined') {
        return null;
    }

    try {
        const stored = window.localStorage.getItem(buyNowStorageKey);

        if (!stored) {
            return null;
        }

        const value: unknown = JSON.parse(stored);

        return isBuyNowItem(value) ? value : null;
    } catch (error) {
        console.error('Unable to restore the buy-now item.', error);
        return null;
    }
}

function clearBuyNowItem(): void {
    if (typeof window === 'undefined') {
        return;
    }

    try {
        window.localStorage.removeItem(buyNowStorageKey);
        window.dispatchEvent(new Event('storefront-cart-updated'));
    } catch (error) {
        console.error('Unable to clear the buy-now item.', error);
    }
}

function isCartEntry(value: unknown): value is CartEntry {
    if (typeof value !== 'object' || value === null) {
        return false;
    }

    const entry = value as { product_id?: unknown; quantity?: unknown; size?: unknown };

    return (
        typeof entry.product_id === 'number' &&
        Number.isInteger(entry.product_id) &&
        typeof entry.quantity === 'number' &&
        Number.isInteger(entry.quantity) &&
        entry.quantity > 0 &&
        typeof entry.size === 'string'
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

        if (!Array.isArray(value)) {
            return [];
        }

        return value.filter(isCartEntry).map((entry) => ({
            ...entry,
            size: entry.size || '',
        }));
    } catch (error) {
        console.error('Unable to restore the saved shopping cart.', error);
        return [];
    }
}

function lineAvailableStock(product: StoreProduct | null, size: string): number {
    if (!product) {
        return 0;
    }

    const lookupSize = size || product.variant?.size || '';
    const sizeStocks = product.size_stocks;

    const normalizeSize = (s: string): string =>
        s.trim().replace(/^us\s*/i, '').toUpperCase();

    if (sizeStocks && Object.keys(sizeStocks).length > 0) {
        const normalizedRequested = normalizeSize(lookupSize);
        for (const [key, quantity] of Object.entries(sizeStocks)) {
            if (normalizeSize(key) === normalizedRequested) {
                return quantity;
            }
        }
        // Size not found in size_stocks: return 0 (not available in this size)
        return 0;
    }

    // size_stocks is empty: fall back to the backend-reported available stock.
    return product.available_stock > 0 ? product.available_stock : 0;
}

function ShoeThumbnail({ product }: { product: StoreProduct }) {
    const [imageFailed, setImageFailed] = useState(false);
    const imageUrl = product.image_url ?? product.image;

    return (
        <div className="bg-muted flex size-20 shrink-0 items-center justify-center overflow-hidden rounded-lg border">
            {imageUrl && !imageFailed ? (
                <img
                    src={imageUrl}
                    alt={product.name}
                    className="size-full object-cover"
                    onError={() => setImageFailed(true)}
                />
            ) : (
                <Package className="text-muted-foreground size-7" />
            )}
        </div>
    );
}

interface AddressFieldProps {
    label: string;
    value: string;
    onChange: (value: string) => void;
    error?: string | undefined;
    required?: boolean;
    autoComplete?: string;
    type?: string;
    placeholder?: string;
}

function AddressField({
    label,
    value,
    onChange,
    error,
    required,
    autoComplete,
    type = 'text',
    placeholder,
}: AddressFieldProps) {
    const id = `checkout-${label.toLowerCase().replace(/\s+/g, '-')}`;
    return (
        <div className="space-y-1.5">
            <Label
                htmlFor={id}
                className={`text-xs font-medium ${error ? 'text-destructive' : ''}`}
            >
                {label}{required && ' *'}
            </Label>
            <Input
                id={id}
                type={type}
                autoComplete={autoComplete}
                placeholder={placeholder}
                className={`h-11 rounded-lg ${error ? 'border-destructive focus:border-destructive focus:ring-destructive' : ''}`}
                value={value}
                onChange={(event) => onChange(event.target.value)}
            />
            {error && (
                <p className="text-destructive mt-1 text-xs font-medium" role="alert">
                    {error}
                </p>
            )}
        </div>
    );
}

interface DeliveryAddressCardProps {
    values: {
        name: string;
        phone: string;
        address: string;
        barangay: string;
        city: string;
        postal_code: string;
        country: string;
    };
    email: string;
    onChange: (patch: Partial<CheckoutForm>) => void;
    errors?: Record<string, string>;
}

function DeliveryAddressCard({
    values,
    email,
    onChange,
    errors = {},
}: DeliveryAddressCardProps) {
    const { name, phone, address, barangay, city, postal_code, country } = values;
    const [isEditing, setIsEditing] = useState(false);
    const [addressSaveError, setAddressSaveError] = useState<string | null>(null);
    const [savingAddress, setSavingAddress] = useState(false);

    function handleSave() {
        setAddressSaveError(null);
        setSavingAddress(true);
        // Persist the edited delivery address to the customer profile so a
        // page refresh retains it. PATCH /settings/profile (profile.update).
        router.patch(
            '/settings/profile',
            {
                name: values.name,
                phone: values.phone,
                street: values.address,
                barangay: values.barangay,
                city: values.city,
                postal_code: values.postal_code,
                country: values.country,
                email,
                redirect_back: true,
            },
            {
                preserveScroll: true,
                onSuccess: () => {
                    setSavingAddress(false);
                    setIsEditing(false);
                },
                onError: (errors) => {
                    setSavingAddress(false);
                    const firstError = Object.values(errors).find(
                        (value): value is string => typeof value === 'string',
                    );
                    setAddressSaveError(
                        firstError ?? 'Unable to save address. Please try again.',
                    );
                },
            },
        );
    }

    return (
        <Card className="rounded-2xl">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
                <CardTitle className="text-sm font-semibold leading-none">
                    Delivery Address
                </CardTitle>
                <Button
                    type="button"
                    variant={isEditing ? 'outline' : 'default'}
                    size="sm"
                    onClick={() => {
                        if (isEditing) {
                            handleSave();
                        } else {
                            setIsEditing(true);
                            setAddressSaveError(null);
                        }
                    }}
                    disabled={savingAddress}
                    className="text-xs"
                >
                    {isEditing ? (
                        <Save className="mr-2 size-3" />
                    ) : (
                        <Edit className="mr-2 size-3" />
                    )}
                    {isEditing ? (savingAddress ? 'Saving…' : 'Done') : 'Edit'}
                </Button>
            </CardHeader>

            {isEditing ? (
                <CardContent className="space-y-4">
                    <div className="grid gap-4 sm:grid-cols-2">
                        <AddressField
                            label="Full name"
                            value={name}
                            autoComplete="name"
                            onChange={(value) => onChange({ name: value })}
                            error={errors['billing.name']}
                            required
                        />
                        <AddressField
                            label="Cellphone number"
                            value={phone}
                            autoComplete="tel"
                            type="tel"
                            placeholder="0917 123 4567"
                            onChange={(value) => onChange({ phone: value })}
                            error={errors['billing.phone']}
                            required
                        />
                    </div>
                    <div className="grid gap-4 sm:grid-cols-2">
                        <AddressField
                            label="Street address"
                            value={address}
                            autoComplete="street-address"
                            onChange={(value) => onChange({ address: value })}
                            error={errors['billing.address']}
                            required
                        />
                        <AddressField
                            label="Barangay"
                            value={barangay}
                            onChange={(value) => onChange({ barangay: value })}
                            error={errors['billing.barangay']}
                            required
                        />
                    </div>
                    <div className="grid gap-4 sm:grid-cols-2">
                        <AddressField
                            label="City"
                            value={city}
                            autoComplete="address-level2"
                            placeholder="Victorias City"
                            onChange={(value) => onChange({ city: value })}
                            error={errors['billing.city']}
                            required
                        />
                        <AddressField
                            label="Postal code"
                            value={postal_code}
                            autoComplete="postal-code"
                            placeholder="6119"
                            onChange={(value) => onChange({ postal_code: value })}
                            error={errors['billing.postal_code']}
                        />
                    </div>
                    <AddressField
                        label="Country"
                        value={country}
                        autoComplete="country-name"
                        onChange={(value) => onChange({ country: value })}
                        error={errors['billing.country']}
                    />
                </CardContent>
            ) : (
                <CardContent className="space-y-3 pt-4">
                    <div className="flex items-center gap-2">
                        <span className="font-semibold">{name}</span>
                        <span className="text-muted-foreground text-xs">|</span>
                        <span className="text-muted-foreground text-xs">{phone}</span>
                    </div>
                    <p className="text-muted-foreground text-sm leading-none">
                        {[address, barangay, city + (postal_code ? ` ${postal_code}` : ''), country]
                            .filter(Boolean)
                            .join(', ')}
                    </p>
                </CardContent>
            )}
            {addressSaveError && (
                <Alert variant="destructive" className="mt-4">
                    <AlertCircle className="mr-2 size-4" />
                    <AlertTitle>Unable to save address</AlertTitle>
                    <AlertDescription>{addressSaveError}</AlertDescription>
                </Alert>
            )}
        </Card>
    );
}

export default function Checkout({ products = [], deliveryAddress }: CheckoutProps) {
    const page = usePage<SharedData>();
    const auth = page.props.auth;
    const user = auth?.user;
    const address = deliveryAddress ?? ({} as DeliveryAddress);
    // Stored address may arrive as raw JSON (e.g. billing_address saved as
    // {"street":..., "barangay":..., "city":..., "province":..., ...}). Parse
    // it safely so the delivery form can prefill Province, City, Barangay
    // and Street from the stored record.
    const storedAddress = useMemo(
        () => (deliveryAddress ? parseStoredAddress(deliveryAddress) : null),
        [deliveryAddress],
    );

    // The profile address (deliveryAddress.address) may itself be raw JSON,
    // e.g. {"street":"...","barangay":"...","city":"...","province":"...","country":"..."}.
    // Parse it safely so the "Street address / Barangay" input pre-fills from
    // the stored customer profile instead of exposing raw JSON or staying blank.
    const profileAddress = useMemo(() => parseStoredAddress(address.address), [address.address]);

    const productsById = useMemo(() => new Map((Array.isArray(products) ? products : []).map((product) => [product.id, product])), [products]);

    const [cart, setCart] = useState<CartEntry[]>(() => readCart(user?.id ?? null));
    const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set());
    const [checkoutError, setCheckoutError] = useState<string | null>(null);
    const [checkoutErrors, setCheckoutErrors] = useState<Record<string, string>>({});
    const [processing, setProcessing] = useState(false);
    const [checkoutData, setCheckoutData] = useState<CheckoutForm>(() => {
        const defaultPaymentMethod = user?.payment_method === 'cod' ? 'cod' : 'counter';
        return {
            name: address.name ?? user?.billing_name ?? user?.name ?? '',
            phone: address.phone ?? user?.cellphone_number ?? '',
            address: storedAddress?.street ?? profileAddress.street ?? address.address ?? user?.billing_address ?? user?.address ?? '',
            barangay: storedAddress?.barangay ?? profileAddress.barangay ?? address.barangay ?? '',
            city: storedAddress?.city ?? address.city ?? '',
            postal_code: storedAddress?.postal_code ?? address.postal_code ?? '',
            country: storedAddress?.country ?? address.country ?? 'Philippines',
            payment_method: address.payment_method ?? defaultPaymentMethod,
            payment_reference: address.payment_reference ?? '',
        };
    });
    const searchParams = useMemo(() => {
        if (typeof window === 'undefined') {
            return new URLSearchParams();
        }

        return new URLSearchParams(window.location.search);
    }, []);

    const buyNowMode = searchParams.get('mode') === 'buy_now';
    const buyNowItem = buyNowMode ? getBuyNowItem() : null;

    const buyNowLine = useMemo(() => {
        if (!buyNowItem) {
            return null;
        }

        const product = productsById.get(buyNowItem.product_id) ?? null;
        return { product, quantity: buyNowItem.quantity, size: buyNowItem.size };
    }, [buyNowItem, productsById]);

    const cartLines = useMemo(
        () =>
            cart.flatMap((entry) => {
                const product = productsById.get(entry.product_id);
                return product ? [{ ...entry, product }] : [];
            }),
        [cart, productsById],
    );

    interface OrderLine {
        product: StoreProduct | null;
        quantity: number;
        size: string;
    }

    const selectedCartLines = cartLines.filter((line) => selectedIds.has(line.product.id));

    const orderLines: OrderLine[] = buyNowMode
        ? (buyNowLine ? [buyNowLine] : [])
        : selectedCartLines;

    const selectedTotalItems = orderLines.reduce((sum, line) => sum + line.quantity, 0);
    const selectedSubtotal = orderLines.reduce(
        (total, line) => total + Number(line.product?.variant?.price ?? 0) * line.quantity,
        0,
    );

    useEffect(() => {
        try {
            window.localStorage.setItem(cartStorageKey(user?.id ?? null), JSON.stringify(cart));
        } catch (error) {
            console.error('Unable to save the shopping cart in this browser.', error);
        }

        // Keep the shared header cart count in sync with cart changes made
        // on this page (the navigation shell re-reads localStorage on this
        // event).
        window.dispatchEvent(new Event('storefront-cart-updated'));
    }, [cart, user?.id]);

    useEffect(() => {
        // In buy-now mode the bag lives in lsdolocab.buy_now, but the shared
        // header cart count reads lsdolocab.customer-cart[-${userId}]. Mirror
        // the buy-now item into cart storage so the navigation never shows
        // "Cart (0)" while items are in the bag, and notify the header shell
        // to recount from storage.
        if (!buyNowMode || !buyNowItem) {
            return;
        }

        const current = readCart(user?.id ?? null);
        const alreadyInCart = current.some(
            (entry) =>
                entry.product_id === buyNowItem.product_id && entry.size === buyNowItem.size,
        );
        if (alreadyInCart) {
            return;
        }

        const next = [
            ...current,
            {
                product_id: buyNowItem.product_id,
                quantity: buyNowItem.quantity,
                size: buyNowItem.size,
            },
        ];
        try {
            window.localStorage.setItem(
                cartStorageKey(user?.id ?? null),
                JSON.stringify(next),
            );
        } catch (error) {
            console.error('Unable to mirror the buy-now item into the cart.', error);
            return;
        }
        window.dispatchEvent(new Event('storefront-cart-updated'));
    }, [buyNowMode, buyNowItem, user?.id]);

    useEffect(() => {
        // Keep the checkout bag in step with the shared cart storage the top
        // header reads its "Cart (n)" badge from. When another tab or window
        // changes that storage, re-read it here so the badge can never show
        // "Cart (0)" while the checkout bag holds items, and never overstate
        // an emptied bag. Local mutations already write storage and dispatch
        // 'storefront-cart-updated', which the header shell recounts on.
        const refreshCart = () => {
            setCart(readCart(user?.id ?? null));
        };

        window.addEventListener('storage', refreshCart);
        return () => window.removeEventListener('storage', refreshCart);
    }, [user?.id]);

    useEffect(() => {
        const ids = new Set(cartLines.map((line) => line.product.id));
        setSelectedIds(ids);
    }, [cartLines]);

    useEffect(() => {
        // Backfill the postal code from the city lookup when the saved
        // profile address never captured one (e.g. "Victorias" -> "6119"),
        // and re-apply when the city is changed or populated during editing.
        // Never override a postal code the user already has.
        if (!checkoutData.city || checkoutData.postal_code) {
            return;
        }

        const zip = lookupZipCode(checkoutData.city);
        if (zip) {
            setCheckoutData((current) => ({ ...current, postal_code: zip }));
        }
    }, [checkoutData.city, checkoutData.postal_code]);

    function toggleSelect(productId: number) {
        setSelectedIds((current) => {
            const next = new Set(current);
            if (next.has(productId)) {
                next.delete(productId);
            } else {
                next.add(productId);
            }
            return next;
        });
    }

    function toggleSelectAll() {
        if (selectedIds.size === cartLines.length && cartLines.length > 0) {
            setSelectedIds(new Set());
        } else {
            setSelectedIds(new Set(cartLines.map((line) => line.product.id)));
        }
    }

    function removeFromCart(productId: number, size: string) {
        setCart((current) => current.filter((entry) => !(entry.product_id === productId && entry.size === size)));
        setSelectedIds((current) => {
            const next = new Set(current);
            next.delete(productId);
            return next;
        });
    }

    function fieldError(field: string) {
        const error = checkoutErrors[field];

        return error ? (
            <p className="text-destructive mt-1.5 text-xs font-medium" role="alert">
                {error}
            </p>
        ) : null;
    }

    function placeOrder() {
        if (processing) {
            return;
        }

        if (buyNowMode) {
            if (!buyNowItem) {
                setCheckoutError('Your buy-now item is no longer available. Please add it again.');
                return;
            }
        } else if (orderLines.length === 0) {
            return;
        }

        setCheckoutError(null);
        setCheckoutErrors({});

        const items = buyNowMode
            ? [
                {
                    product_id: buyNowItem!.product_id,
                    quantity: buyNowItem!.quantity,
                    size: buyNowItem!.size,
                },
            ]
            : orderLines.map((entry) => ({
                product_id: entry.product!.id,
                quantity: entry.quantity,
                size: entry.size,
            }));

        router.post(
            '/checkout',
            {
                items,
                billing: {
                    name: checkoutData.name,
                    phone: checkoutData.phone,
                    address: checkoutData.address,
                    barangay: checkoutData.barangay,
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
                    const firstError = Object.values(errors).find((value): value is string => typeof value === 'string');
                    setCheckoutError(firstError ?? 'We could not place your order. Please try again.');
                    setCheckoutErrors(errors);
                },
                onSuccess: () => {
                    if (buyNowMode) {
                        clearBuyNowItem();
                        // Remove the buy-now item mirrored into cart storage
                        // so the header cart count reflects the real cart.
                        const cartKey = cartStorageKey(user?.id ?? null);
                        try {
                            const stored = window.localStorage.getItem(cartKey);
                            const current = stored ? JSON.parse(stored) : [];
                            if (Array.isArray(current)) {
                                window.localStorage.setItem(
                                    cartKey,
                                    JSON.stringify(
                                        current.filter(
                                            (entry: {
                                                product_id?: unknown;
                                                size?: unknown;
                                            }) =>
                                                !(
                                                    entry.product_id ===
                                                        buyNowItem!.product_id &&
                                                    entry.size === buyNowItem!.size
                                                ),
                                        ),
                                    ),
                                );
                            }
                        } catch (error) {
                            console.error(
                                'Unable to clear the mirrored buy-now item from the cart.',
                                error,
                            );
                        }
                        window.dispatchEvent(new Event('storefront-cart-updated'));
                    } else {
                                            const normalizeSize = (s: string): string =>
                                                s.trim().replace(/^us\s*/i, '').toUpperCase();
                                            const purchased = new Set(
                                                orderLines.map((entry) => `${entry.product!.id}|${normalizeSize(entry.size)}`),
                                            );
                                            // Update React state
                                            setCart((current) =>
                                                current.filter((entry) => !purchased.has(`${entry.product_id}|${normalizeSize(entry.size)}`)),
                                            );
                                            // Persist to localStorage so the header badge updates immediately on redirect
                                            if (typeof window !== 'undefined') {
                                                const cartKey = cartStorageKey(user?.id ?? null);
                                                try {
                                                    const stored = window.localStorage.getItem(cartKey);
                                                    const current = stored ? JSON.parse(stored) : [];
                                                    if (Array.isArray(current)) {
                                                        window.localStorage.setItem(
                                                            cartKey,
                                                            JSON.stringify(
                                                                current.filter(
                                                                    (entry: { product_id?: unknown; size?: unknown }) =>
                                                                        !purchased.has(`${entry.product_id}|${normalizeSize(String(entry.size ?? ''))}`),
                                                                ),
                                                            ),
                                                        );
                                                    }
                                                } catch (error) {
                                                    console.error('Unable to clear purchased items from cart storage.', error);
                                                }
                                                window.dispatchEvent(new Event('storefront-cart-updated'));
                                            }
                                        }
                    setSelectedIds(new Set());
                    setCheckoutError(null);
                    setCheckoutErrors({});
                    window.dispatchEvent(new Event('storefront-cart-updated'));
                    router.reload({ only: ['cart', 'cartCount'] });
                },
                onStart: () => setProcessing(true),
                onFinish: () => setProcessing(false),
            },
        );
    }

    if (orderLines.length === 0) {
        return (
            <AppLayout>
                <Head title="Checkout" />
                <div className="mx-auto flex min-h-[60vh] max-w-md flex-col items-center justify-center px-4">
                    <Card className="w-full text-center">
                        <CardHeader className="items-center pb-2">
                            <div className="bg-muted mb-3 flex size-14 items-center justify-center rounded-full">
                                <ShoppingCart className="text-muted-foreground size-6" />
                            </div>
                            <CardTitle className="text-xl">Your bag is empty</CardTitle>
                            <CardDescription>Add a pair from the collection to get started.</CardDescription>
                        </CardHeader>
                        <CardFooter className="justify-center pt-4">
                            <Button asChild className="rounded-full px-8">
                                <Link href="/shop">
                                    <ShoppingBag className="mr-2 size-4" />
                                    Continue shopping
                                </Link>
                            </Button>
                        </CardFooter>
                    </Card>
                </div>
            </AppLayout>
        );
    }

    return (
        <AppLayout>
            <Head title="Checkout" />
            <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
                {/* Header */}
                <div className="mb-8 flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
                    <div>
                        <nav className="text-muted-foreground mb-2 flex items-center gap-1.5 text-xs font-medium">
                            <Link href="/shop" className="hover:text-foreground transition-colors">
                                Shop
                            </Link>
                            <span>/</span>
                            <span className="text-foreground">Checkout</span>
                        </nav>
                        <h1 className="text-3xl font-bold tracking-tight">Checkout</h1>
                    </div>
                    <Badge variant="secondary" className="w-fit gap-1.5 px-3 py-1 text-xs font-normal">
                        <Lock className="size-3" />
                        Secure Order Reservation
                    </Badge>
                </div>

                <Separator className="mb-8" />

                {checkoutError && (
                    <Alert variant="destructive" className="mb-8">
                        <AlertCircle className="size-4" />
                        <AlertTitle>Unable to place order</AlertTitle>
                        <AlertDescription>{checkoutError}</AlertDescription>
                    </Alert>
                )}

                <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
                    {/* LEFT COLUMN: Delivery address + Payment method */}
                    <div className="lg:col-span-7 space-y-10">
                        <form
                            id="checkout-form"
                            className="space-y-8"
                            onSubmit={(event) => {
                                event.preventDefault();
                                placeOrder();
                            }}
                        >
                            {/* STEP 1: Delivery address */}
                            <section className="space-y-4">
                                <div className="flex items-center gap-3">
                                    <Badge className="flex size-6 items-center justify-center rounded-full p-0 text-xs font-bold">1</Badge>
                                    <h2 className="text-lg font-semibold tracking-tight">Delivery address</h2>
                                </div>

                            <DeliveryAddressCard
                                email={user?.email ?? ''}
                                values={{
                                    name: checkoutData.name,
                                    phone: checkoutData.phone,
                                    address: checkoutData.address,
                                    barangay: checkoutData.barangay,
                                    city: checkoutData.city,
                                    postal_code: checkoutData.postal_code,
                                    country: checkoutData.country,
                                }}
                                onChange={(patch) =>
                                    setCheckoutData((current) => ({ ...current, ...patch }))
                                }
                                errors={checkoutErrors}
                            />
                            </section>

                            <Separator />

                            {/* STEP 2: Payment method */}
                            <section className="space-y-4">
                                <div className="flex items-center gap-3">
                                    <Badge className="flex size-6 items-center justify-center rounded-full p-0 text-xs font-bold">2</Badge>
                                    <h2 className="text-lg font-semibold tracking-tight">Payment method</h2>
                                </div>

                                <RadioGroup
                                    value={checkoutData.payment_method}
                                    onValueChange={(value) =>
                                        setCheckoutData((current) => ({
                                            ...current,
                                            payment_method: value as CheckoutForm['payment_method'],
                                            payment_reference: value !== 'gcash' ? '' : current.payment_reference,
                                        }))
                                    }
                                    className="grid grid-cols-1 gap-3 sm:grid-cols-3"
                                >
                                    {[
                                        {
                                            value: 'gcash',
                                            label: 'GCash',
                                            description: 'Pay via GCash mobile wallet',
                                            icon: <Wallet className="size-5 shrink-0" />,
                                        },
                                        {
                                            value: 'cod',
                                            label: 'Cash on Delivery',
                                            description: 'Pay upon delivery to your address',
                                            icon: <Truck className="size-5 shrink-0" />,
                                        },
                                        {
                                            value: 'counter',
                                            label: 'Store Counter',
                                            description: 'Pay & collect at the store counter',
                                            icon: <Store className="size-5 shrink-0" />,
                                        },
                                    ].map((method) => (
                                        <Label
                                            key={method.value}
                                            htmlFor={`method-${method.value}`}
                                            className={`flex cursor-pointer flex-col items-center gap-2 rounded-xl border-2 p-4 transition-all text-center ${
                                                checkoutData.payment_method === method.value
                                                    ? 'border-primary bg-primary/5'
                                                    : 'border-border hover:border-muted-foreground/40'
                                            }`}
                                        >
                                            <RadioGroupItem value={method.value} id={`method-${method.value}`} className="mt-1" />
                                            {method.icon}
                                            <span className="text-sm font-semibold">{method.label}</span>
                                            <span className="text-muted-foreground text-[11px] leading-none">{method.description}</span>
                                        </Label>
                                    ))}
                                </RadioGroup>

                                {checkoutData.payment_method === 'gcash' && (
                                    <div className="space-y-1.5 mt-4">
                                        <Label htmlFor="checkout-gcash-reference" className="text-xs font-medium">
                                            GCash reference number
                                        </Label>
                                        <Input
                                            id="checkout-gcash-reference"
                                            autoComplete="off"
                                            placeholder="e.g. GCASH-REF-123456"
                                            className="h-11 rounded-lg"
                                            value={checkoutData.payment_reference}
                                            onChange={(event) =>
                                                setCheckoutData((current) => ({
                                                    ...current,
                                                    payment_reference: event.target.value,
                                                }))
                                            }
                                        />
                                        {fieldError('payment_reference')}
                                    </div>
                                )}

                                {fieldError('payment_method')}
                            </section>
                        </form>
                    </div>

                    {/* RIGHT COLUMN: Sticky Order Summary */}
                    <aside className="lg:col-span-5">
                        <Card className="rounded-2xl lg:sticky lg:top-8">
                            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-4">
                                <div>
                                    <CardTitle className="text-lg font-semibold tracking-tight">In Your Bag</CardTitle>
                                    <CardDescription>Review your shoes before placing your order.</CardDescription>
                                </div>
                                <Badge variant="secondary">
                                    {selectedTotalItems} {selectedTotalItems === 1 ? 'item' : 'items'} selected
                                </Badge>
                            </CardHeader>

                            <CardContent className="space-y-5">
                                {/* Price Breakdown */}
                                <div className="space-y-2.5 text-sm">
                                    <div className="flex justify-between">
                                        <span className="text-muted-foreground">Subtotal</span>
                                        <span>{currency.format(selectedSubtotal)}</span>
                                    </div>
                                    <div className="flex justify-between">
                                        <span className="text-muted-foreground">Estimated Delivery & Handling</span>
                                        <Badge variant="outline" className="border-emerald-500/30 text-emerald-500">
                                            Free
                                        </Badge>
                                    </div>
                                    <Separator className="my-2" />
                                    <div className="flex justify-between text-base font-bold">
                                        <span>Total</span>
                                        <span>{currency.format(selectedSubtotal)}</span>
                                    </div>
                                </div>

                                <Separator />

                                {!buyNowMode && (
                                    <>
                                        {/* Select All Bar */}
                                        <div className="bg-muted/50 flex items-center justify-between gap-4 rounded-lg px-2 py-2 text-sm">
                                            <Checkbox
                                                checked={selectedIds.size === cartLines.length && cartLines.length > 0}
                                                onCheckedChange={toggleSelectAll}
                                            />
                                            <label className="text-sm font-medium select-none">
                                                Select all ({selectedCartLines.length} of {cartLines.length})
                                            </label>
                                        </div>
                                    </>
                                )}

                                {/* Scrollable Shoe List */}
                                <div
                                    className="max-h-[340px] overflow-y-auto pr-1 space-y-3 [scrollbar-width:thin] [scrollbar-color:rgba(255,255,255,0.35)_transparent] [&::-webkit-scrollbar]:w-[2px] [&::-webkit-scrollbar-track]:bg-transparent [&::-webkit-scrollbar-thumb]:bg-white/30 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb:hover]:bg-white/40"
                                >
                                    {orderLines.map(({ product, quantity, size }) => (
                                        <div
                                            key={buyNowMode ? `buy-now-${size}` : `${product!.id}-${size}`}
                                            className="flex gap-4 py-4 first:pt-0 last:pb-0"
                                        >
                                            {!buyNowMode && product && (
                                                <Checkbox
                                                    checked={selectedIds.has(product.id)}
                                                    onCheckedChange={() => toggleSelect(product.id)}
                                                />
                                            )}
                                            <div className="bg-muted flex size-20 shrink-0 items-center justify-center overflow-hidden rounded-lg border">
                                                {product ? (
                                                    <ShoeThumbnail product={product} />
                                                ) : (
                                                    <Package className="text-muted-foreground size-7" />
                                                )}
                                            </div>

                                            <div className="flex flex-1 flex-col justify-between text-sm">
                                                <div className="flex justify-between">
                                                    <div>
                                                        <p className="leading-snug font-semibold">
                                                            {product?.name ?? 'Buy-now item'}
                                                        </p>
                                                        {product && (
                                                            <p className="text-muted-foreground text-xs">
                                                                {product.brand}
                                                            </p>
                                                        )}
                                                        <div className="mt-1.5 flex items-center gap-1.5">
                                                            <Badge variant="secondary" className="text-[11px]">
                                                                Size {size || product?.variant?.size}
                                                            </Badge><Badge variant="outline" className="text-[11px]">
                                                                {lineAvailableStock(product, size)} left
                                                            </Badge><Badge variant="outline" className="text-[11px]">
                                                                Qty {quantity}
                                                            </Badge>
                                                        </div>
                                                    </div>
                                                    {!buyNowMode && product && (
                                                        <button
                                                            onClick={() => removeFromCart(product.id, size)}
                                                            className="text-muted-foreground hover:text-destructive size-6"
                                                        >
                                                            <Trash2 className="size-5" />
                                                        </button>
                                                    )}
                                                </div>
                                                <p className="mt-1.5 font-medium">
                                                    {currency.format(Number(product?.variant?.price ?? 0) * quantity)}
                                                </p>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </CardContent>

                            <CardFooter className="flex flex-col gap-3 border-t border-white/10 pt-4">
                                <Button
                                    type="submit"
                                    form="checkout-form"
                                    disabled={processing || orderLines.length === 0}
                                    className="w-full justify-center py-3 text-sm font-semibold"
                                >
                                    {processing ? 'Placing order…' : `Place pending order · ${currency.format(selectedSubtotal)}`}
                                    <ShoppingBag className="ml-2 size-4" />
                                </Button>
                                <div className="space-y-1 text-xs text-muted-foreground leading-relaxed text-center">
                                    <div className="flex items-center justify-center gap-1.5">
                                        <ShieldCheck className="size-3.5 shrink-0 text-emerald-500" />
                                        <span>Stock is verified and reserved upon order submission.</span>
                                    </div>
                                    <p className="mb-0">
                                        No payment is processed automatically; track your status in Order History.
                                    </p>
                                </div>
                            </CardFooter>
                        </Card>
                    </aside>
                </div>
            </div>
        </AppLayout>
    );
}

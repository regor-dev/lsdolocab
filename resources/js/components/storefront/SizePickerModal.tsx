'use client';

import { Button } from '@/components/ui/button';
import { addToCart } from '@/lib/storefrontCart';
import { type SharedData } from '@/types';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { router, usePage } from '@inertiajs/react';
import { Minus, Package, Plus, ShoppingCart, Truck } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';

const DEFAULT_SIZES = ['7', '8', '9', '10', '11', '12'] as const;

export interface SizePickerProduct {
    id: number | string;
    name: string;
    brand?: string;
    price: number;
    image: string | null;
    image_url: string | null;
    /**
     * Stock keyed by US size, e.g. `{ '7': 3, '9': 0 }` (backend sends `size_stocks`).
     * When present, this map is authoritative: sizes missing from it (or set to 0)
     * are unstocked and are never assigned fabricated per-size numbers.
     */
    size_stocks?: Record<string, number> | null;
    /**
     * Single size/stock pair used ONLY when `size_stocks` is empty or absent,
     * e.g. `{ size: '9', stock: 3 }`. Never synthesized from a pooled total.
     */
    size?: string | null;
    stock?: number | null;
    available_stock?: number;
}

export interface SizePickerModalProps {
    product: SizePickerProduct;
    open: boolean;
    mode: 'cart' | 'buy';
    onClose: () => void;
}

const normalizeSize = (s: string) => String(s ?? '').replace(/^US\s*/i, '').trim();

function normalizeSizeStocks(
    sizeStocks: Record<string, number> | null | undefined,
): Record<string, number> {
    const normalized: Record<string, number> = {};
    if (!sizeStocks) {
        return normalized;
    }
    for (const [rawSize, quantity] of Object.entries(sizeStocks)) {
        const size = normalizeSize(rawSize);
        normalized[size] = (normalized[size] ?? 0) + (Number(quantity) || 0);
    }
    return normalized;
}

function getAvailableSizes(sizeStock: Record<string, number>): string[] {
    const sizes = new Set<string>();
    // Always include default sizes
    DEFAULT_SIZES.forEach((s) => sizes.add(s));
    // Add size 6 if in stock
    if ((sizeStock['6'] ?? 0) > 0) sizes.add('6');
    // Add half sizes if in stock
    const halfSizes = ['7.5', '8.5', '9.5', '10.5'];
    halfSizes.forEach((s) => {
        if ((sizeStock[s] ?? 0) > 0) sizes.add(s);
    });
    // Sort numerically
    return Array.from(sizes).sort((a, b) => parseFloat(a) - parseFloat(b));
}

export default function SizePickerModal({
    product,
    open,
    mode,
    onClose,
}: SizePickerModalProps) {
    const { auth } = usePage<SharedData>().props;
    const userId = auth?.user?.id ?? null;

    const sizeStock = useMemo(
        () => normalizeSizeStocks(product.size_stocks ?? null),
        [product.size_stocks],
    );
    const availableStock = product.available_stock;

    const stockForSize = useCallback(
        (size: string): number => {
            const key = normalizeSize(size);
            // `size_stocks` is authoritative when present: a size missing from it
            // (or set to 0) is unstocked — never fall back to a pooled total.
            if (Object.keys(sizeStock).length > 0) {
                return Number(sizeStock[key] ?? 0) || 0;
            }
            // No per-size map: honor only the product's own size/stock pair.
            const productSize =
                product.size != null ? normalizeSize(String(product.size)) : null;
            if (productSize && productSize === key) {
                return Number(product.stock ?? availableStock ?? 0) || 0;
            }
            return 0;
        },
        [sizeStock, product.size, product.stock, availableStock],
    );

    const availableSizes = useMemo(
        () => getAvailableSizes(sizeStock),
        [sizeStock],
    );

    const [selectedSize, setSelectedSize] = useState<string>(() => {
        const firstAvailable = availableSizes.find((size) => stockForSize(size) > 0);
        return firstAvailable ?? availableSizes[0] ?? '7';
    });
    const [quantity, setQuantity] = useState(1);
    const [imageFailed, setImageFailed] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const selectedStock = stockForSize(selectedSize);

    useEffect(() => {
        const firstAvailable = availableSizes.find((size) => stockForSize(size) > 0);
        setSelectedSize(firstAvailable ?? availableSizes[0] ?? '7');
        setQuantity(1);
    }, [product.id, stockForSize, availableSizes]);

    useEffect(() => {
        if (!open) {
            setSubmitting(false);
        }
    }, [open]);

    function selectSize(size: string): void {
        const stock = stockForSize(size);
        setSelectedSize(size);
        setQuantity((current) => (stock > 0 ? Math.min(Math.max(current, 1), stock) : 1));
    }

    function decrementQuantity(): void {
        if (quantity > 1) setQuantity(quantity - 1);
    }

    function incrementQuantity(): void {
        if (quantity < selectedStock) setQuantity(quantity + 1);
    }

    const addItem = useCallback(() => {
        addToCart(
            { id: Number(product.id), available_stock: selectedStock, size: selectedSize },
            quantity,
            userId,
        );
    }, [product.id, selectedStock, selectedSize, quantity, userId]);

    const handleAddToCart = useCallback(() => {
        if (submitting || selectedStock < 1) return;
        setSubmitting(true);
        addItem();
        onClose();
    }, [submitting, selectedStock, addItem, onClose]);

    const handleBuyNow = useCallback(() => {
        if (submitting || selectedStock < 1) return;
        setSubmitting(true);

        const buyNowItem = {
            product_id: Number(product.id),
            size: selectedSize,
            quantity,
        };

        try {
            window.localStorage.setItem('lsdolocab.buy_now', JSON.stringify(buyNowItem));
        } catch (error) {
            console.error('Unable to persist buy now item.', error);
            setSubmitting(false);
            return;
        }

        const query = new URLSearchParams({
            mode: 'buy_now',
            product_id: String(Number(product.id)),
            size: selectedSize,
            quantity: String(quantity),
        }).toString();

        router.visit(`/checkout?${query}`);
        onClose();
    }, [submitting, product.id, selectedSize, quantity, selectedStock, onClose]);

    const isOutOfStock = selectedStock < 1;
    const price = Number(product.price);
    const formattedPrice = Number.isFinite(price) ? price.toFixed(2) : '0.00';
    const imageUrl = product.image_url ?? product.image;

    return (
        <Dialog open={open} onOpenChange={onClose}>
            <DialogContent className="sm:max-w-md">
                <DialogHeader>
                    <DialogTitle>Pick your size</DialogTitle>
                    <DialogDescription>{product.name}</DialogDescription>
                </DialogHeader>

                <div className="py-4 space-y-4">
                    <div className="grid gap-4 items-start sm:grid-cols-2 sm:items-center">
                        <div className="bg-muted flex size-24 shrink-0 items-center justify-center overflow-hidden rounded-xl border">
                            {imageUrl && !imageFailed ? (
                                <img
                                    className="size-full object-cover"
                                    src={imageUrl}
                                    alt={product.name}
                                    onError={() => setImageFailed(true)}
                                />
                            ) : (
                                <Package className="text-muted-foreground size-8" aria-hidden="true" />
                            )}
                        </div>
                        <div className="space-y-2">
                            {product.brand && (
                                <p className="text-muted-foreground text-xs font-semibold uppercase tracking-wider">
                                    {product.brand}
                                </p>
                            )}
                            <h3 className="text-lg font-semibold">{product.name}</h3>
                            <p className="text-lg font-bold">₱{formattedPrice}</p>
                        </div>
                    </div>

                    <div className="space-y-2">
                        <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                            Size (US)
                        </p>
                        <div className="grid grid-cols-6 gap-2">
                            {availableSizes.map((size) => {
                                const sizeStockCount = stockForSize(size);
                                return (
                                    <Button
                                        key={size}
                                        type="button"
                                        size="sm"
                                        variant={selectedSize === size ? 'default' : 'outline'}
                                        disabled={sizeStockCount < 1 || submitting}
                                        className={sizeStockCount < 1 ? 'opacity-40 cursor-not-allowed' : ''}
                                        onClick={() => selectSize(size)}
                                        aria-pressed={selectedSize === size}
                                        aria-label={`Size ${size} US — ${sizeStockCount < 1 ? 'out of stock' : `${sizeStockCount} pairs left`}`}
                                    >
                                        {size}
                                    </Button>
                                );
                            })}
                        </div>
                        <p className={`text-sm font-medium${isOutOfStock ? ' text-destructive' : ''}`}>
                            {isOutOfStock ? 'Out of stock' : `${selectedStock} pairs left`}
                        </p>
                    </div>

                    <div className="space-y-2">
                        <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                            Quantity
                        </p>
                        <div className="flex items-center gap-2">
                            <Button
                                type="button"
                                variant="outline"
                                size="icon"
                                className="size-7"
                                disabled={isOutOfStock || quantity <= 1 || submitting}
                                onClick={decrementQuantity}
                                aria-label="Decrease quantity"
                            >
                                <Minus className="size-3" />
                            </Button>
                            <span className="w-5 text-center text-sm font-medium">{quantity}</span>
                            <Button
                                type="button"
                                variant="outline"
                                size="icon"
                                className="size-7"
                                disabled={isOutOfStock || quantity >= selectedStock || submitting}
                                onClick={incrementQuantity}
                                aria-label="Increase quantity"
                            >
                                <Plus className="size-3" />
                            </Button>
                        </div>
                    </div>
                </div>

                <div className="mt-6 grid grid-cols-2 gap-3">
                    <Button
                        type="button"
                        variant={mode === 'buy' ? 'outline' : 'default'}
                        className="w-full"
                        disabled={isOutOfStock || submitting}
                        onClick={handleAddToCart}
                    >
                        <ShoppingCart className="mr-2 size-4" />
                        Add to Cart
                    </Button>
                    <Button
                        type="button"
                        variant={mode === 'buy' ? 'default' : 'outline'}
                        className="w-full"
                        disabled={isOutOfStock || submitting}
                        onClick={handleBuyNow}
                    >
                        <Truck className="mr-2 size-4" />
                        Proceed to Checkout
                    </Button>
                </div>
            </DialogContent>
        </Dialog>
    );
}
'use client';

import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { addToCart } from '@/lib/storefrontCart';
import { type SharedData } from '@/types';
import { router, usePage } from '@inertiajs/react';
import { ChevronLeft, ChevronRight, Minus, Package, Plus, ShoppingCart, Truck } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';

const DEFAULT_SIZES = [
    '5', '5.5', '6', '6.5', '7', '7.5', '8', '8.5', '9', '9.5',
    '10', '10.5', '11', '11.5', '12', '12.5', '13', '14', '15',
] as const;

export interface SizePickerProduct {
    id: number | string;
    name: string;
    brand?: string;
    color?: string;
    description?: string | null;
    price: number;
    image: string | null;
    image_url: string | null;
    images?: string[];
    size_stocks?: Record<string, number> | null;
    size?: string | null;
    stock?: number | null;
    available_stock?: number;
}

export interface SizePickerModalProps {
    product: SizePickerProduct;
    open: boolean;
    mode: 'cart' | 'buy' | 'details';
    onClose: () => void;
}

const normalizeSize = (s: string) => String(s ?? '').replace(/^US\s*/i, '').trim();

function resolveImageUrl(image: string | null | undefined): string {
    if (!image) return '';
    if (image.startsWith('http://') || image.startsWith('https://')) return image;
    if (image.startsWith('images/')) return '/' + image;
    if (image.startsWith('products/')) return '/storage/' + image;
    return image.startsWith('/') ? image : '/' + image;
}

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
    DEFAULT_SIZES.forEach((s) => sizes.add(s));
    Object.keys(sizeStock).forEach((key) => {
        const normalized = normalizeSize(key);
        if (normalized) sizes.add(normalized);
    });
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

    const sizeStocksMap = useMemo((): Record<string, number> => {
        const normalized = normalizeSizeStocks(product.size_stocks ?? null);
        if (Object.keys(normalized).length > 0) {
            return normalized;
        }
        const productSize = product.size != null ? normalizeSize(String(product.size)) : null;
        const productQty = Number(product.stock ?? product.available_stock ?? 0);
        if (productSize && productQty > 0) {
            return { [productSize]: productQty };
        }
        return {};
    }, [product.size_stocks, product.size, product.stock, product.available_stock]);

    const stockForSize = useCallback(
        (size: string): number => {
            const key = normalizeSize(size);
            return Number(sizeStocksMap[key] ?? 0) || 0;
        },
        [sizeStocksMap],
    );

    const availableSizes = useMemo(
        () => getAvailableSizes(sizeStocksMap),
        [sizeStocksMap],
    );

    const [selectedSize, setSelectedSize] = useState<string>(() => {
        const firstAvailable = availableSizes.find((size) => stockForSize(size) > 0);
        return firstAvailable ?? availableSizes[0] ?? '7';
    });
    const [quantity, setQuantity] = useState(1);
    const [activeImageIndex, setActiveImageIndex] = useState(0);
    const [submitting, setSubmitting] = useState(false);
    const selectedStock = stockForSize(selectedSize);

    useEffect(() => {
        const firstAvailable = availableSizes.find((size) => stockForSize(size) > 0);
        setSelectedSize(firstAvailable ?? availableSizes[0] ?? '7');
        setQuantity(1);
        setActiveImageIndex(0);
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

    const modalImages = useMemo(() => {
        const list = (product.images ?? []).filter(Boolean);
        if (list.length > 0) return list;
        const primary = product.image_url ?? product.image;
        return primary ? [primary] : [];
    }, [product.images, product.image_url, product.image]);

    const modalTitle = mode === 'details' ? 'Product details' : 'Pick your size';

    return (
        <Dialog open={open} onOpenChange={onClose}>
            <DialogContent className="max-h-[90vh] overflow-y-auto border-white/10 bg-[#111113] text-white sm:max-w-3xl">
                <DialogHeader>
                    <DialogTitle className="text-xl font-extrabold text-white">
                        {modalTitle}
                    </DialogTitle>
                    <DialogDescription className="text-neutral-400">
                        {product.brand ? `${product.brand} · ` : ''}
                        {product.name}
                        {product.color ? ` · ${product.color}` : ''}
                    </DialogDescription>
                </DialogHeader>

                <div className="grid gap-6 pt-2 md:grid-cols-12 md:items-start">
                    {/* Left Column: Vertical Thumbnail Rail + Main Stage */}
                    <div className="flex flex-col-reverse gap-3 sm:flex-row md:col-span-6">
                        {modalImages.length > 1 && (
                            <div className="flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none] sm:max-h-[340px] sm:w-16 sm:flex-col sm:overflow-x-hidden sm:overflow-y-auto sm:pb-0 [&::-webkit-scrollbar]:hidden">
                                {modalImages.map((img, index) => (
                                    <button
                                        key={index}
                                        type="button"
                                        onClick={() => setActiveImageIndex(index)}
                                        onMouseEnter={() => setActiveImageIndex(index)}
                                        className={`size-14 shrink-0 overflow-hidden rounded-xl border-2 bg-[#F4F4F5] p-1 transition-all sm:size-16 ${
                                            activeImageIndex === index
                                                ? 'border-white ring-2 ring-white/40'
                                                : 'border-transparent opacity-65 hover:opacity-100'
                                        }`}
                                        aria-label={`View angle ${index + 1}`}
                                        aria-current={activeImageIndex === index ? 'true' : 'false'}
                                    >
                                        <img
                                            src={resolveImageUrl(img)}
                                            alt={`${product.name} angle ${index + 1}`}
                                            className="size-full object-contain"
                                        />
                                    </button>
                                ))}
                            </div>
                        )}

                        <div className="relative aspect-square flex-1 overflow-hidden rounded-2xl bg-[#F4F4F5] p-4">
                            {modalImages.length > 0 ? (
                                <img
                                    src={resolveImageUrl(modalImages[activeImageIndex] ?? modalImages[0])}
                                    alt={product.name}
                                    className="size-full object-contain transition-all duration-300"
                                />
                            ) : (
                                <div className="flex size-full items-center justify-center">
                                    <Package className="size-20 text-neutral-400" strokeWidth={1} />
                                </div>
                            )}

                            {modalImages.length > 1 && (
                                <div className="absolute right-3.5 bottom-3.5 z-20 flex items-center gap-2">
                                    <button
                                        type="button"
                                        onClick={() =>
                                            setActiveImageIndex((i) =>
                                                i === 0 ? modalImages.length - 1 : i - 1,
                                            )
                                        }
                                        className="flex size-8 items-center justify-center rounded-full bg-white text-black shadow-md transition hover:bg-neutral-100"
                                        aria-label="Previous image"
                                    >
                                        <ChevronLeft className="size-4" />
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() =>
                                            setActiveImageIndex((i) =>
                                                i === modalImages.length - 1 ? 0 : i + 1,
                                            )
                                        }
                                        className="flex size-8 items-center justify-center rounded-full bg-white text-black shadow-md transition hover:bg-neutral-100"
                                        aria-label="Next image"
                                    >
                                        <ChevronRight className="size-4" />
                                    </button>
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Right Column: Product Info, Description, Size Selector, Quantity & Actions */}
                    <div className="space-y-5 md:col-span-6">
                        <div>
                            {product.brand && (
                                <p className="text-[11px] font-bold tracking-[0.2em] text-neutral-400 uppercase">
                                    {product.brand}
                                </p>
                            )}
                            <h3 className="mt-1 text-xl font-extrabold text-white">{product.name}</h3>
                            <p className="mt-1 text-xl font-extrabold text-white tabular-nums">
                                ₱{formattedPrice}
                            </p>
                            {product.description && (
                                <p className="mt-2.5 text-xs leading-relaxed text-neutral-400">
                                    {product.description}
                                </p>
                            )}
                        </div>

                        <div className="space-y-2.5">
                            <div className="flex items-center justify-between">
                                <p className="text-[11px] font-bold tracking-[0.16em] text-neutral-400 uppercase">
                                    Size (US)
                                </p>
                                <p
                                    className={`text-xs font-semibold ${
                                        isOutOfStock ? 'text-red-400' : 'text-neutral-300'
                                    }`}
                                >
                                    {isOutOfStock ? 'Out of stock' : `${selectedStock} pairs left`}
                                </p>
                            </div>

                            <div className="grid grid-cols-5 gap-1.5 sm:grid-cols-6">
                                {availableSizes.map((size) => {
                                    const sizeStockCount = stockForSize(size);
                                    const isSelected = selectedSize === size;
                                    return (
                                        <button
                                            key={size}
                                            type="button"
                                            disabled={sizeStockCount < 1 || submitting}
                                            onClick={() => selectSize(size)}
                                            aria-pressed={isSelected}
                                            aria-label={`Size ${size} US — ${
                                                sizeStockCount < 1
                                                    ? 'out of stock'
                                                    : `${sizeStockCount} pairs left`
                                            }`}
                                            className={`h-9 rounded-lg border text-xs font-bold transition ${
                                                isSelected
                                                    ? 'border-white bg-white text-black'
                                                    : sizeStockCount < 1
                                                      ? 'cursor-not-allowed border-white/5 bg-white/[0.02] text-neutral-600'
                                                      : 'border-white/15 bg-white/[0.04] text-white hover:border-white/40'
                                            }`}
                                        >
                                            {size}
                                        </button>
                                    );
                                })}
                            </div>
                        </div>

                        <div className="space-y-2">
                            <p className="text-[11px] font-bold tracking-[0.16em] text-neutral-400 uppercase">
                                Quantity
                            </p>
                            <div className="flex items-center gap-3">
                                <Button
                                    type="button"
                                    variant="outline"
                                    size="icon"
                                    className="size-8 rounded-lg border-white/15 bg-white/[0.04] text-white hover:bg-white/10"
                                    disabled={isOutOfStock || quantity <= 1 || submitting}
                                    onClick={decrementQuantity}
                                    aria-label="Decrease quantity"
                                >
                                    <Minus className="size-3.5" />
                                </Button>
                                <span className="w-6 text-center text-sm font-bold tabular-nums">
                                    {quantity}
                                </span>
                                <Button
                                    type="button"
                                    variant="outline"
                                    size="icon"
                                    className="size-8 rounded-lg border-white/15 bg-white/[0.04] text-white hover:bg-white/10"
                                    disabled={isOutOfStock || quantity >= selectedStock || submitting}
                                    onClick={incrementQuantity}
                                    aria-label="Increase quantity"
                                >
                                    <Plus className="size-3.5" />
                                </Button>
                            </div>
                        </div>

                        <div className="grid grid-cols-2 gap-2.5 pt-2">
                            <Button
                                type="button"
                                variant={mode === 'buy' ? 'outline' : 'default'}
                                className={
                                    mode === 'buy'
                                        ? 'h-11 rounded-full border-white/20 bg-transparent text-xs font-bold tracking-wider text-white uppercase hover:bg-white/10'
                                        : 'h-11 rounded-full bg-white text-xs font-extrabold tracking-wider text-black uppercase hover:bg-neutral-200'
                                }
                                disabled={isOutOfStock || submitting}
                                onClick={handleAddToCart}
                            >
                                <ShoppingCart className="mr-1.5 size-4" />
                                Add to Cart
                            </Button>
                            <Button
                                type="button"
                                variant={mode === 'buy' ? 'default' : 'outline'}
                                className={
                                    mode === 'buy'
                                        ? 'h-11 rounded-full bg-white text-xs font-extrabold tracking-wider text-black uppercase hover:bg-neutral-200'
                                        : 'h-11 rounded-full border-white/20 bg-transparent text-xs font-bold tracking-wider text-white uppercase hover:bg-white/10'
                                }
                                disabled={isOutOfStock || submitting}
                                onClick={handleBuyNow}
                            >
                                <Truck className="mr-1.5 size-4" />
                                Buy Now
                            </Button>
                        </div>
                    </div>
                </div>
            </DialogContent>
        </Dialog>
    );
}
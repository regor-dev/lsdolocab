import { Button } from '@/components/ui/button';
import { ChevronLeft, ChevronRight, Eye, Package, ShoppingCart } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';

interface StorefrontProduct {
    id: number | string;
    name: string;
    brand: string;
    color: string;
    size: string;
    description: string | null;
    price: number;
    selling_price?: number;
    unit_price?: number;
    available_stock: number;
    stock?: number;
    image: string | null;
    image_url: string | null;
    img?: string | null;
    images: string[];
    size_stocks?: Record<string, number> | null;
}

export interface ProductCardProps {
    product: StorefrontProduct;
    inCartQty: number;
    unavailable: boolean;
    atStockLimit: boolean;
    onAddToCart: (product: StorefrontProduct) => void;
    onBuyNow: (product: StorefrontProduct) => void;
    onViewDetails?: (product: StorefrontProduct) => void;
    onQuickView?: (product: StorefrontProduct) => void;
    buyingNow?: boolean;
}

function resolveImageUrl(image: string | null | undefined): string {
    if (!image) return '';
    if (image.startsWith('http://') || image.startsWith('https://')) return image;
    if (image.startsWith('images/')) return '/' + image;
    if (image.startsWith('products/')) return '/storage/' + image;
    return image.startsWith('/') ? image : '/' + image;
}

function cleanText(value: string | null | undefined): string {
    return (value ?? '').replace(/Â·/g, '·').replace(/Â/g, '').trim();
}

export default function ProductCard({
    product,
    inCartQty,
    onAddToCart,
    onBuyNow,
    onViewDetails,
    onQuickView,
    buyingNow,
}: ProductCardProps) {
    const [imageFailed, setImageFailed] = useState(false);
    const [activeImageIndex, setActiveImageIndex] = useState(0);

    const images = useMemo(() => {
        const fromArray = (product.images ?? []).filter(Boolean);
        if (fromArray.length > 0) return fromArray;
        const single = product.image_url || product.image || product.img;
        return single ? [single] : [];
    }, [product.images, product.image_url, product.image, product.img]);

    const hasMultipleImages = images.length > 1;
    const stock = product.available_stock ?? product.stock ?? 0;
    const isOutOfStock = stock <= 0;
    const isLowStock = stock > 0 && stock <= 10;
    const numericPrice = Number(product.price ?? product.selling_price ?? product.unit_price ?? 0);
    const formattedPrice = Number.isFinite(numericPrice) ? numericPrice.toFixed(2) : '0.00';
    const cleanColor = cleanText(product.color);
    const cleanSize = cleanText(product.size);

    const activeImage = images[activeImageIndex] ?? images[0] ?? '';
    const resolvedActiveImage = activeImage ? resolveImageUrl(activeImage) : '';

    useEffect(() => {
        setActiveImageIndex(0);
        setImageFailed(false);
    }, [product.id]);

    function handleOpenDetails() {
        if (onViewDetails) {
            onViewDetails(product);
        } else if (onQuickView) {
            onQuickView(product);
        } else {
            onAddToCart(product);
        }
    }

    function handleNavClick(e: React.MouseEvent, direction: 'prev' | 'next') {
        e.stopPropagation();
        setActiveImageIndex((i) =>
            direction === 'prev'
                ? i === 0
                    ? images.length - 1
                    : i - 1
                : i === images.length - 1
                  ? 0
                  : i + 1,
        );
    }

    function handleDotClick(e: React.MouseEvent, index: number) {
        e.stopPropagation();
        setActiveImageIndex(index);
    }

    return (
        <article
            className={`group overflow-hidden rounded-2xl border border-white/10 bg-[#111113] transition duration-300 hover:-translate-y-1 hover:border-white/25 hover:shadow-xl${
                isOutOfStock ? ' opacity-70' : ''
            }`}
        >
            <div
                className={`relative aspect-[4/3] overflow-hidden bg-[#F4F4F5] p-3${
                    isOutOfStock ? ' opacity-50 grayscale' : ''
                }`}
            >
                {resolvedActiveImage && !imageFailed ? (
                    <img
                        className="size-full cursor-pointer object-contain transition duration-500 group-hover:scale-105"
                        src={resolvedActiveImage}
                        alt={product.name}
                        loading="lazy"
                        onError={() => setImageFailed(true)}
                        onClick={handleOpenDetails}
                    />
                ) : (
                    <div
                        className="flex size-full cursor-pointer items-center justify-center text-neutral-400"
                        onClick={handleOpenDetails}
                    >
                        <Package className="size-16" strokeWidth={1.5} aria-hidden="true" />
                    </div>
                )}

                {hasMultipleImages && (
                    <>
                        <div className="absolute bottom-3 left-3 z-10 flex gap-1.5 rounded-full bg-black/60 px-2 py-1 backdrop-blur-sm">
                            {images.map((_, index) => (
                                <button
                                    key={index}
                                    type="button"
                                    onClick={(e) => handleDotClick(e, index)}
                                    className={`h-1.5 rounded-full transition-all ${
                                        activeImageIndex === index
                                            ? 'w-3.5 bg-white'
                                            : 'w-1.5 bg-white/50 hover:bg-white/80'
                                    }`}
                                    aria-label={`Image ${index + 1}`}
                                />
                            ))}
                        </div>

                        <div className="absolute right-3 bottom-3 z-10 flex items-center gap-1.5 opacity-0 transition-opacity group-hover:opacity-100">
                            <button
                                type="button"
                                onClick={(e) => handleNavClick(e, 'prev')}
                                className="flex size-7 items-center justify-center rounded-full bg-white text-black shadow-md transition hover:bg-neutral-100"
                                aria-label="Previous angle"
                            >
                                <ChevronLeft className="size-4" />
                            </button>
                            <button
                                type="button"
                                onClick={(e) => handleNavClick(e, 'next')}
                                className="flex size-7 items-center justify-center rounded-full bg-white text-black shadow-md transition hover:bg-neutral-100"
                                aria-label="Next angle"
                            >
                                <ChevronRight className="size-4" />
                            </button>
                        </div>
                    </>
                )}

                {isOutOfStock && (
                    <span className="pointer-events-none absolute inset-0 flex items-center justify-center">
                        <span className="rounded-full border border-red-500/40 bg-black/85 px-3.5 py-1.5 text-xs font-semibold tracking-wider text-red-400 uppercase">
                            Out of Stock
                        </span>
                    </span>
                )}

                {!isOutOfStock && (
                    <span
                        className={`absolute top-3 left-3 rounded-full px-3 py-1 text-xs font-semibold shadow-sm ${
                            isLowStock
                                ? 'border border-amber-500/40 bg-black/85 text-amber-300'
                                : 'bg-[#09090B]/90 text-white'
                        }`}
                    >
                        {isLowStock ? `Only ${stock} left` : `${stock} in stock`}
                    </span>
                )}
            </div>

            <div className="flex min-h-56 flex-col space-y-4 p-5 text-white">
                <div>
                    <p className="text-[11px] font-bold tracking-[0.18em] text-neutral-400 uppercase">
                        {product.brand}
                    </p>
                    <h3 className="mt-1 truncate text-lg font-bold text-white">
                        {product.name}
                    </h3>
                    <p className="mt-1 text-xs text-neutral-400">
                        {[cleanColor, cleanSize].filter(Boolean).join(' · ')}
                    </p>
                    {product.description && (
                        <p className="mt-2 line-clamp-2 min-h-10 text-xs leading-relaxed text-neutral-400">
                            {product.description}
                        </p>
                    )}
                </div>

                <div className="flex items-center justify-between">
                    <span className="text-lg font-extrabold text-white tabular-nums">
                        ₱{formattedPrice}
                    </span>
                    {inCartQty > 0 && (
                        <span className="rounded-full bg-white/10 px-2.5 py-0.5 text-xs font-semibold text-neutral-300">
                            {inCartQty} in cart
                        </span>
                    )}
                </div>

                <button
                    type="button"
                    className="inline-flex items-center gap-1.5 text-left text-xs font-semibold text-neutral-300 transition hover:text-white"
                    onClick={handleOpenDetails}
                >
                    <Eye className="size-3.5" />
                    <span>View product information</span>
                </button>

                <div className="mt-auto grid grid-cols-2 gap-2 pt-1">
                    {isOutOfStock ? (
                        <Button
                            type="button"
                            className="col-span-full w-full cursor-not-allowed border border-white/10 bg-white/5 text-white/40"
                            disabled
                        >
                            Out of Stock
                        </Button>
                    ) : (
                        <>
                            <Button
                                type="button"
                                variant="outline"
                                className="h-10 rounded-full border-white/15 bg-transparent px-3 text-xs font-bold text-white hover:bg-white/10"
                                disabled={isOutOfStock}
                                onClick={() => onAddToCart(product)}
                            >
                                <ShoppingCart className="mr-1.5 size-3.5" />
                                Add to cart
                            </Button>
                            <Button
                                type="button"
                                className="h-10 rounded-full bg-white px-3 text-xs font-extrabold text-black hover:bg-neutral-200"
                                disabled={isOutOfStock || buyingNow}
                                onClick={(event) => {
                                    event.preventDefault();
                                    event.stopPropagation();
                                    onBuyNow(product);
                                }}
                            >
                                Buy now
                            </Button>
                        </>
                    )}
                </div>
            </div>
        </article>
    );
}
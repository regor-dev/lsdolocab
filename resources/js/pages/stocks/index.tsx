import { useState, useMemo } from 'react';
import { Head, Link, router, useForm, usePage } from '@inertiajs/react';
import type { SharedData } from '@/types';
import AppLayout from '@/layouts/app-layout';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table';
import { Plus } from 'lucide-react';
import { cn } from '@/lib/utils';

interface ProductOption {
    id: number;
    name: string;
}

interface StockRecord {
    id: number;
    product_id?: number;
    quantity?: number | string | null;
    size?: string | null;
    status?: string | null;
    created_at?: string | null;
    updated_at?: string | null;
    /** Per-size stock map denormalized onto the stock record by the controller. */
    size_stocks?: Record<string, number> | null;
    product?: {
        id: number;
        name: string;
        sku?: string;
        price?: number | string;
        size_stocks?: Record<string, number> | null;
    } | null;
    variant?: { product?: { id: number; name: string } | null } | null;
}

interface StockMovementRecord {
    id: number;
    product_id?: number;
    movement_type?: unknown;
    type?: unknown;
    quantity_change?: number | string | null;
    quantity?: number | string | null;
    size?: string | null;
    status?: unknown;
    created_at?: string | null;
    created_at_formatted?: string | null;
    product?: { id: number; name: string } | null;
    variant?: { product?: { id: number; name: string } | null } | null;
    user?: { id: number; name: string } | null;
    logs?: Array<{
        status?: unknown;
        user?: { id: number; name: string } | null;
    }>;
    stock_logs?: Array<{
        status?: unknown;
        user?: { id: number; name: string } | null;
        approved_by?: number | null;
        rejected_by?: number | null;
    }>;
}

interface ProductStock {
    id: number;
    name: string;
    brand_name: string;
    sku: string;
    color: string;
    size: string;
    price: number | string;
    quantity: number | string;
    status: string;
    /** Per-size stock map, e.g. `{ '7': 4, '8': 6 }`. */
    size_stocks?: Record<string, number> | null;
}

interface PaginatedData<T> {
    data: T[];
    current_page?: number;
    prev_page_url?: string | null;
    next_page_url?: string | null;
}

const US_SIZES = ['6', '6.5', '7', '7.5', '8', '8.5', '9', '9.5', '10', '10.5', '11', '11.5', '12'] as const;

const SHOE_SIZE_OPTIONS = [
    'US 5',
    'US 5.5',
    'US 6',
    'US 6.5',
    'US 7',
    'US 7.5',
    'US 8',
    'US 8.5',
    'US 9',
    'US 9.5',
    'US 10',
    'US 10.5',
    'US 11',
    'US 11.5',
    'US 12',
    'US 12.5',
    'US 13',
    'US 14',
    'US 15',
];

interface Props {
    stocks?: PaginatedData<StockRecord> | StockRecord[];
    movements?: PaginatedData<StockMovementRecord> | StockMovementRecord[];
    products?: ProductOption[];
    productStocks?: ProductStock[];
    auth?: {
        user?: {
            roles?: Array<string | { name: string }>;
            role?: string;
        };
        roles?: Array<string | { name: string }>;
    };
}

/**
 * Inline per-size stock editor used by the Add Stock Record and Edit Stock
 * modals. Each row holds a free-text size (e.g. "US 7", "7.5") and a
 * quantity; the total is derived from the rows.
 */
function SizeStockEditor({
    rows,
    setRows,
    availableSizes = SHOE_SIZE_OPTIONS,
}: {
    rows: { id: string; size: string; quantity: number }[];
    setRows: React.Dispatch<
        React.SetStateAction<{ id: string; size: string; quantity: number }[]>
    >;
    availableSizes?: string[];
}) {
    const total = rows.reduce((sum, row) => sum + (Number(row.quantity) || 0), 0);
    const selectedSizes = new Set(rows.map((r) => r.size).filter(Boolean));
    const nextAvailableSize =
        availableSizes.find((s) => !selectedSizes.has(s)) ?? '';

    return (
        <div className="space-y-2">
            <div className="space-y-1">
                <Label>Sizes (per size)</Label>
                <p className="text-xs text-muted-foreground">
                    Set the on-hand quantity for each size. Total: {total} units
                </p>
            </div>
            <div className="space-y-2">
                {rows.map((row) => (
                    <div key={row.id} className="flex flex-wrap items-center gap-2">
                        <Select
                            value={row.size}
                            onValueChange={(value) =>
                                setRows((prev) =>
                                    prev.map((r) =>
                                        r.id === row.id ? { ...r, size: value } : r
                                    )
                                )
                            }
                        >
                            <SelectTrigger className="flex-1">
                                <SelectValue placeholder="Select size" />
                            </SelectTrigger>
                            <SelectContent>
                                {availableSizes.map((sizeOpt) => (
                                    <SelectItem
                                        key={sizeOpt}
                                        value={sizeOpt}
                                        disabled={
                                            sizeOpt !== row.size &&
                                            selectedSizes.has(sizeOpt)
                                        }
                                    >
                                        {sizeOpt}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                        <Input
                            type="number"
                            min={0}
                            value={String(row.quantity)}
                            onChange={(e) =>
                                setRows((prev) =>
                                    prev.map((r) =>
                                        r.id === row.id
                                            ? { ...r, quantity: Number(e.target.value) || 0 }
                                            : r
                                    )
                                )
                            }
                            className="w-20"
                        />
                        <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            className="p-1"
                            onClick={() =>
                                setRows((prev) => prev.filter((r) => r.id !== row.id))
                            }
                            aria-label="Remove size row"
                        >
                            ×
                        </Button>
                    </div>
                ))}
            </div>
            <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={!nextAvailableSize}
                onClick={() =>
                    setRows((prev) => [
                        ...prev,
                        {
                            id: `${Date.now()}-${Math.random()}`,
                            size: nextAvailableSize,
                            quantity: 0,
                        },
                    ])
                }
            >
                <Plus className="mr-1.5 h-3 w-3" />
                Add size
            </Button>
        </div>
    );
}

function cleanSizeLabel(size: string): string {
    return size.replace(/^(US\s*)+/i, 'US ').trim();
}

function formatStockStatus(status: string): string {
    switch (status) {
        case 'in_stock':
            return 'In Stock';
        case 'low_stock':
            return 'Low Stock';
        case 'out_of_stock':
            return 'Out of Stock';
        default:
            return status
                .replace(/_/g, ' ')
                .replace(/\b\w/g, (c) => c.toUpperCase());
    }
}

function formatDateTime(isoString: string | null | undefined): string {
    if (!isoString) return '—';
    try {
        const date = new Date(isoString);
        if (isNaN(date.getTime())) return '—';
        return date.toLocaleString(undefined, {
            month: 'short',
            day: 'numeric',
            year: 'numeric',
            hour: 'numeric',
            minute: '2-digit',
            hour12: true,
        });
    } catch {
        return '—';
    }
}

export default function StocksIndex({
    stocks,
    movements,
    products = [],
    productStocks = [],
    auth: propAuth,
}: Props) {
    const pageProps = usePage<SharedData>().props;
    const auth = propAuth ?? pageProps.auth ?? { user: null, roles: [], permissions: [] };

    const rawRoles: ({ id: number; role_name?: string; name?: string } | string)[] = [
        ...(Array.isArray(auth?.roles) ? (auth.roles as string[]) : []),
        ...(Array.isArray(auth?.user?.roles) ? (auth.user.roles as { id: number; role_name?: string; name?: string }[]) : []),
        ...(auth?.user?.role ? [auth.user.role] : []),
    ];

    const isAdmin = rawRoles.some((r) => {
        const name = typeof r === 'string' ? r : r?.name ?? r?.role_name;
        return typeof name === 'string' && name.toLowerCase() === 'admin';
    });

    const isStaff = rawRoles.some((r) => {
        const name = typeof r === 'string' ? r : r?.name ?? r?.role_name;
        return typeof name === 'string' && (name.toLowerCase() === 'staff' || name.toLowerCase() === 'admin');
    });

    // Modals for Total Stocks (View, Edit, Delete)
    const [viewingStock, setViewingStock] = useState<StockRecord | null>(null);
    const [editingStock, setEditingStock] = useState<StockRecord | null>(null);
    const [deletingStock, setDeletingStock] = useState<StockRecord | null>(null);

    // Modal for Movements & Logs
    const [movementModalOpen, setMovementModalOpen] = useState(false);
    const [statusFilter, setStatusFilter] = useState<'all' | 'pending' | 'approved' | 'rejected'>('all');

    // Per-size editor state for the Edit stock modal
    const [editSizeRows, setEditSizeRows] = useState<{
        id: string;
        size: string;
        quantity: number;
    }[]>([]);

    // Available size options for the edit modal (SHOE_SIZE_OPTIONS plus any
    // legacy sizes from the edited record that aren't already in the list)
    const [editAvailableSizes, setEditAvailableSizes] = useState<string[]>(
        SHOE_SIZE_OPTIONS
    );

    // Forms
    const editStockForm = useForm<{
        quantity: string;
        size_stocks: Record<string, number>;
    }>({
        quantity: '',
        size_stocks: {},
    });

    const movementForm = useForm<{
        product_id: string;
        quantity_change: string;
        size: string;
    }>({
        product_id: '',
        quantity_change: '',
        size: '',
    });

    function getProductStockStatus(stock: ProductStock): string {
        const raw =
            typeof stock.status === 'string' && stock.status.trim() !== ''
                ? stock.status
                : '';
        if (raw !== '') return raw.toLowerCase();
        const qty = Number(stock.quantity ?? 0);
        if (qty <= 0) return 'out_of_stock';
        if (qty <= 10) return 'low_stock';
        return 'in_stock';
    }

    function getStockStatus(stock: StockRecord): string {
        const qty = Number(stock.quantity ?? 0);
        if (typeof stock.status === 'string' && stock.status.trim() !== '') {
            return stock.status.toLowerCase();
        }
        if (qty <= 0) return 'out_of_stock';
        if (qty <= 10) return 'low_stock';
        return 'in_stock';
    }

    function getMovementStatus(movement: StockMovementRecord): string {
        const rawStatus =
            movement.stock_logs?.[0]?.status ??
            movement.logs?.[0]?.status ??
            movement.status ??
            'pending';

        return typeof rawStatus === 'string' && rawStatus.trim() !== ''
            ? rawStatus.toLowerCase()
            : 'pending';
    }

    function totalSizeStock(
        sizeStocks: Record<string, number> | null | undefined
    ): number {
        if (!sizeStocks) return 0;
        return Object.values(sizeStocks).reduce(
            (sum, qty) => sum + (Number(qty) || 0),
            0
        );
    }

    function sizePillVariant(
        qty: number
    ): 'default' | 'destructive' | 'outline' | 'secondary' {
        if (qty === 0) return 'destructive';
        if (qty <= 3) return 'outline';
        return 'secondary';
    }

    function sizePillClassName(qty: number): string {
        if (qty > 0 && qty <= 3) {
            return 'border-amber-400/60 text-amber-700 bg-amber-50/50 hover:bg-amber-100/50';
        }
        return '';
    }

    function stockSizeTotal(stock: ProductStock): number {
        const sizeStock = stock.size_stocks ?? {};
        return Object.keys(sizeStock).length > 0
            ? totalSizeStock(sizeStock)
            : Number(stock.quantity ?? 0);
    }

    function renderStockSizes(stock: StockRecord, qty: number) {
        const sizeStock = stock.size_stocks ?? {};
        const entries = Object.entries(sizeStock);
        if (entries.length === 0) {
            const fallback = stock.size
                ? <Button
                      type="button"
                      size="sm"
                      variant={sizePillVariant(qty)}
                      className={cn(
                          'px-2 py-1 text-xs font-semibold border whitespace-nowrap',
                          sizePillClassName(qty)
                      )}
                      disabled
                  >
                      {cleanSizeLabel(stock.size)}: {qty}
                  </Button>
                : <span className="text-xs text-muted-foreground">{qty} units</span>;
            return fallback;
        }
        return (
            <div className="flex flex-wrap gap-1">
                {entries.map(([s, q]) => {
                    const qNum = Number(q ?? 0);
                    const cleanSize = cleanSizeLabel(s);
                    return (
                        <Button
                            key={s}
                            type="button"
                            size="sm"
                            variant={sizePillVariant(qNum)}
                            className={cn(
                                'px-2 py-1 text-xs font-semibold border whitespace-nowrap',
                                sizePillClassName(qNum)
                            )}
                        >
                            {cleanSize}: {qNum}
                        </Button>
                    );
                })}
            </div>
        );
    }

    const stockList: StockRecord[] = useMemo(() => {
        if (Array.isArray(stocks)) return stocks;
        if (Array.isArray(stocks?.data)) return stocks.data;
        return [];
    }, [stocks]);

    const movementPagination: PaginatedData<StockMovementRecord> = Array.isArray(movements)
        ? { data: movements }
        : {
              data: Array.isArray(movements?.data) ? movements.data : [],
              current_page: movements?.current_page,
              prev_page_url: movements?.prev_page_url,
              next_page_url: movements?.next_page_url,
          };

    // Search and filter state for the unified inventory table
    const [searchTerm, setSearchTerm] = useState('');
    const [stockStatusFilter, setStockStatusFilter] = useState<
        'all' | 'in_stock' | 'low_stock' | 'out_of_stock'
    >('all');

    // Filter both stockList and productStocks for the unified view
    // We prioritize productStocks for detailed variant info, but include stockList records too
    const unifiedStocks = useMemo(() => {
        // Build a map of productStocks by product id for quick lookup
        const productStockMap = new Map<number, ProductStock[]>();
        productStocks.forEach((ps) => {
            const existing = productStockMap.get(ps.id) || [];
            existing.push(ps);
            productStockMap.set(ps.id, existing);
        });

        // Start with productStocks (detailed variant-level data)
        let combined: Array<{
            id: number;
            name: string;
            brand_name: string;
            sku: string;
            color: string;
            size: string;
            price: number | string;
            quantity: number;
            status: string;
            size_stocks: Record<string, number> | null;
            product_id: number;
            isVariantLevel: boolean;
        }> = productStocks.map((ps) => ({
            id: ps.id,
            name: ps.name,
            brand_name: ps.brand_name,
            sku: ps.sku,
            color: ps.color,
            size: ps.size,
            price: ps.price,
            quantity: Number(ps.quantity ?? 0),
            status: getProductStockStatus(ps),
            size_stocks: ps.size_stocks ?? null,
            product_id: ps.id,
            isVariantLevel: true,
        }));

        // Add stockList records that don't have corresponding productStocks
        stockList.forEach((sl) => {
            const pid = sl.product_id ?? sl.product?.id;
            if (pid && !productStockMap.has(pid)) {
                combined.push({
                    id: sl.id,
                    name: sl.product?.name ?? sl.variant?.product?.name ?? 'Unknown',
                    brand_name: '',
                    sku: sl.product?.sku ?? '',
                    color: '',
                    size: sl.size ?? '',
                    price: sl.product?.price ?? 0,
                    quantity: Number(sl.quantity ?? 0),
                    status: getStockStatus(sl),
                    size_stocks: sl.size_stocks ?? sl.product?.size_stocks ?? null,
                    product_id: pid,
                    isVariantLevel: false,
                });
            }
        });

        // Apply search filter
        if (searchTerm.trim()) {
            const term = searchTerm.toLowerCase();
            combined = combined.filter((s) =>
                s.name.toLowerCase().includes(term) ||
                s.brand_name.toLowerCase().includes(term) ||
                s.sku.toLowerCase().includes(term) ||
                s.color.toLowerCase().includes(term) ||
                s.size.toLowerCase().includes(term)
            );
        }

        // Apply status filter
        if (stockStatusFilter !== 'all') {
            combined = combined.filter((s) => s.status === stockStatusFilter);
        }

        return combined;
    }, [stockList, productStocks, searchTerm, stockStatusFilter]);

    function openStockIn(productId: number, size?: string) {
        movementForm.setData('product_id', String(productId));
        movementForm.setData('size', size ?? '');
        movementForm.setData('quantity_change', '');
        setMovementModalOpen(true);
    }

    const filteredMovements = movementPagination.data.filter((movement) => {
        const status = getMovementStatus(movement);
        if (statusFilter === 'all') return true;
        return status === statusFilter;
    });

    function getStockProductName(stock: StockRecord | null): string {
        if (!stock) return '—';
        return stock.product?.name ?? stock.variant?.product?.name ?? '—';
    }

    // Total Stocks Handlers
    function openEditStock(stock: StockRecord) {
        setEditingStock(stock);
        const sizeStock = stock.size_stocks ?? stock.product?.size_stocks ?? {};
        const entries = Object.entries(sizeStock);
        const normalized = entries.map(([s, q]) => {
            const t = s.trim();
            const size = t.startsWith('US ') ? t : `US ${t}`;
            return {
                id: `${Date.now()}-${Math.random()}`,
                size,
                quantity: Number(q ?? 0),
            };
        });
        setEditSizeRows(
            entries.length > 0
                ? normalized
                : [{ id: `${Date.now()}-${Math.random()}`, size: '', quantity: Number(stock.quantity ?? 0) }]
        );
        const legacySizes = normalized
            .map((row) => row.size)
            .filter((s) => s && !SHOE_SIZE_OPTIONS.includes(s));
        setEditAvailableSizes([...SHOE_SIZE_OPTIONS, ...legacySizes]);
        editStockForm.setData('quantity', String(stock.quantity ?? 0));
    }

    function handleUpdateStock(e: React.FormEvent) {
        e.preventDefault();
        if (!editingStock) return;
        const sizeStocks = Object.fromEntries(
            editSizeRows
                .filter((row) => row.size.trim() !== '')
                .map((row) => [row.size, Number(row.quantity) || 0])
        );
        const total = editSizeRows.reduce(
            (sum, row) => sum + (Number(row.quantity) || 0),
            0
        );
        router.put(
            `/stocks/${editingStock.id}`,
            {
                quantity: total,
                size_stocks: sizeStocks,
            },
            {
                preserveScroll: true,
                onSuccess: () => {
                    setEditingStock(null);
                },
            }
        );
    }

    function handleDeleteStock() {
        if (!deletingStock) return;
        router.delete(`/stocks/${deletingStock.id}`, {
            preserveScroll: true,
            onSuccess: () => {
                setDeletingStock(null);
            },
        });
    }

    // Movements & Logs Handlers
    function handleCreateMovement(e: React.FormEvent) {
        e.preventDefault();
        movementForm.post('/stock-movements', {
            preserveScroll: true,
            onSuccess: () => {
                movementForm.reset();
                setMovementModalOpen(false);
            },
        });
    }

    function handleApprove(id: number) {
        if (!window.confirm('Approve this Stock-In request and increment product stock?')) return;
        router.patch(`/admin/stockmovement/${id}/approve`, {}, { preserveScroll: true });
    }

    function handleReject(id: number) {
        if (!window.confirm('Reject this Stock-In request?')) return;
        router.patch(`/admin/stockmovement/${id}/reject`, {}, { preserveScroll: true });
    }

    return (
        <AppLayout>
            <Head title="Stocks" />

            <div className="space-y-6 p-6">
                {/* Clean Page Header */}
                <div>
                    <p className="text-xs font-semibold tracking-widest text-muted-foreground uppercase">
                        Inventory Management
                    </p>
                    <h1 className="mt-1 text-2xl font-bold tracking-tight">Stocks</h1>
                    <p className="text-sm text-muted-foreground">
                        Monitor inventory levels, manage stock records, and review movement logs.
                    </p>
                </div>

                {/* SECTION: Unified Inventory & Stock Levels */}
                <section className="rounded-xl border border-border/60 bg-card p-6 shadow-sm">
                    <div className="mb-5 flex flex-wrap items-start justify-between gap-4">
                        <div>
                            <p className="text-[11px] font-semibold tracking-widest text-muted-foreground uppercase">
                                Inventory
                            </p>
                            <h2 className="mt-0.5 text-lg font-semibold">Inventory & Stock Levels</h2>
                            <p className="text-xs text-muted-foreground">
                                {unifiedStocks.length} product variant(s) across your catalog.
                            </p>
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                            <Input
                                placeholder="Search product, brand, SKU, color, or size..."
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                className="w-80"
                            />
                            {(['all', 'in_stock', 'low_stock', 'out_of_stock'] as const).map(
                                (status) => (
                                    <Button
                                        key={status}
                                        type="button"
                                        size="sm"
                                        variant={
                                            stockStatusFilter === status ? 'default' : 'outline'
                                        }
                                        onClick={() => setStockStatusFilter(status)}
                                    >
                                        {status === 'all' ? 'All' : formatStockStatus(status)}
                                    </Button>
                                )
                            )}
                        </div>
                    </div>
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Product Name</TableHead>
                                <TableHead>Brand</TableHead>
                                <TableHead className="hidden md:table-cell">
                                    Variant (Size / Color / SKU)
                                </TableHead>
                                <TableHead>Current Quantity</TableHead>
                                <TableHead>Sizes</TableHead>
                                <TableHead>Status</TableHead>
                                {(isAdmin || isStaff) && <TableHead className="text-right">Actions</TableHead>}
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {unifiedStocks.length === 0 ? (
                                <TableRow>
                                    <TableCell
                                        colSpan={(isAdmin || isStaff) ? 7 : 6}
                                        className="py-6 text-center text-sm text-muted-foreground"
                                    >
                                        No products found.
                                    </TableCell>
                                </TableRow>
                            ) : (
                                unifiedStocks.map((stock) => {
                                    const status = stock.status;
                                    return (
                                        <TableRow key={stock.id}>
                                            <TableCell className="font-medium">
                                                {stock.name}
                                            </TableCell>
                                            <TableCell className="hidden md:table-cell">
                                                {stock.brand_name || '—'}
                                            </TableCell>
                                            <TableCell className="text-sm hidden md:table-cell">
                                                <div className="truncate">
                                                    {stock.size} / {stock.color || '—'} /{' '}
                                                    {stock.sku || '—'}
                                                </div>
                                            </TableCell>
                                            <TableCell>{stockSizeTotal(stock as ProductStock)}</TableCell>
                                            <TableCell className="text-sm">
                                                {renderStockSizes(
                                                    {
                                                        size_stocks: stock.size_stocks,
                                                        size: stock.size,
                                                    } as StockRecord,
                                                    stock.quantity
                                                )}
                                            </TableCell>
                                            <TableCell>
                                                <Badge
                                                    variant={
                                                        status === 'out_of_stock'
                                                            ? 'destructive'
                                                            : status === 'low_stock'
                                                            ? 'secondary'
                                                            : 'default'
                                                    }
                                                >
                                                    {formatStockStatus(status)}
                                                </Badge>
                                            </TableCell>
                                            {(isAdmin || isStaff) && (
                                                <TableCell className="text-right">
                                                    <div className="flex justify-end gap-3 text-xs font-medium">
                                                        {isAdmin && (
                                                            <>
                                                                <button
                                                                    type="button"
                                                                    onClick={() =>
                                                                        setViewingStock({
                                                                            ...stock,
                                                                            product: { id: stock.product_id, name: stock.name, sku: stock.sku },
                                                                        } as unknown as StockRecord)
                                                                    }
                                                                    className="text-foreground hover:underline"
                                                                >
                                                                    View
                                                                </button>
                                                                <button
                                                                    type="button"
                                                                    onClick={() =>
                                                                        openEditStock({
                                                                            ...stock,
                                                                            product: { id: stock.product_id, name: stock.name, sku: stock.sku },
                                                                        } as unknown as StockRecord)
                                                                    }
                                                                    className="text-foreground hover:underline"
                                                                >
                                                                    Edit
                                                                </button>
                                                                <button
                                                                    type="button"
                                                                    onClick={() =>
                                                                        setDeletingStock({
                                                                            ...stock,
                                                                            product: { id: stock.product_id, name: stock.name, sku: stock.sku },
                                                                        } as unknown as StockRecord)
                                                                    }
                                                                    className="text-destructive hover:underline"
                                                                >
                                                                    Delete
                                                                </button>
                                                            </>
                                                        )}
                                                        <Button
                                                            type="button"
                                                            size="sm"
                                                            variant="outline"
                                                            onClick={() => openStockIn(stock.product_id, stock.size)}
                                                        >
                                                            + Stock In
                                                        </Button>
                                                    </div>
                                                </TableCell>
                                            )}
                                        </TableRow>
                                    );
                                })
                            )}
                        </TableBody>
                    </Table>
                </section>

                {/* SECTION: Movements & Logs */}
                <section className="rounded-xl border border-border/60 bg-card p-6 shadow-sm">
                    <div className="mb-5 flex flex-wrap items-start justify-between gap-4">
                        <div>
                            <p className="text-[11px] font-semibold tracking-widest text-muted-foreground uppercase">
                                Activity & Approvals
                            </p>
                            <h2 className="mt-0.5 text-lg font-semibold">Movements & Logs</h2>
                            <p className="text-xs text-muted-foreground">
                                Stock additions, deductions, audit trail, and admin approval actions.
                            </p>
                        </div>

                        {(isAdmin || isStaff) && (
                            <Button size="sm" onClick={() => setMovementModalOpen(true)}>
                                <Plus className="mr-1.5 h-4 w-4" />
                                Add Stock Movement
                            </Button>
                        )}
                    </div>

                    <div className="mb-4 flex flex-wrap items-center gap-2">
                        {(['all', 'pending', 'approved', 'rejected'] as const).map((tab) => {
                            const count =
                                tab === 'all'
                                    ? movementPagination.data.length
                                    : movementPagination.data.filter(
                                          (m) => getMovementStatus(m) === tab
                                      ).length;

                            return (
                                <Button
                                    key={tab}
                                    type="button"
                                    size="sm"
                                    variant={statusFilter === tab ? 'default' : 'outline'}
                                    onClick={() => setStatusFilter(tab)}
                                    className="capitalize"
                                >
                                    {tab.charAt(0).toUpperCase() + tab.slice(1)} ({count})
                                </Button>
                            );
                        })}
                    </div>

                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Submitted By</TableHead>
                                <TableHead>Product</TableHead>
                                <TableHead>Size</TableHead>
                                <TableHead>Type</TableHead>
                                <TableHead>Quantity</TableHead>
                                <TableHead>Status</TableHead>
                                <TableHead>Created</TableHead>
                                {(isAdmin || isStaff) && <TableHead className="text-right">Actions</TableHead>}
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {filteredMovements.length === 0 ? (
                                <TableRow>
                                    <TableCell
                                        colSpan={(isAdmin || isStaff) ? 8 : 7}
                                        className="py-6 text-center text-sm text-muted-foreground"
                                    >
                                        No{' '}
                                        {statusFilter === 'all' ? '' : statusFilter}
                                        {' '}
                                        stock movements found.
                                    </TableCell>
                                </TableRow>
                            ) : (
                                filteredMovements.map((movement) => {
                                    const submittedBy =
                                        movement.user?.name ??
                                        movement.stock_logs?.[0]?.user?.name ??
                                        movement.logs?.[0]?.user?.name ??
                                        'Unknown';

                                    const qty = Number(
                                        movement.quantity_change ?? movement.quantity ?? 0
                                    );

                                    // Backend enforces Stock-In only, so every row is an inbound movement.
                                    const typeLabel = 'Stock In';

                                    const status = getMovementStatus(movement);

                                    const displaySize = movement.size
                                        ? cleanSizeLabel(movement.size)
                                        : '—';

                                    return (
                                        <TableRow key={movement.id}>
                                            <TableCell className="font-medium">
                                                {submittedBy}
                                            </TableCell>
                                            <TableCell>
                                                {movement.product?.name ??
                                                    movement.variant?.product?.name ??
                                                    '—'}
                                            </TableCell>
                                            <TableCell className="text-sm">
                                                <Badge variant="secondary">{displaySize}</Badge>
                                            </TableCell>
                                            <TableCell className="capitalize">{typeLabel}</TableCell>
                                            <TableCell>{qty}</TableCell>
                                            <TableCell>
                                                <Badge
                                                    variant={
                                                        status === 'approved'
                                                            ? 'default'
                                                            : status === 'rejected'
                                                            ? 'destructive'
                                                            : 'secondary'
                                                    }
                                                >
                                                    {formatStockStatus(status)}
                                                </Badge>
                                            </TableCell>
                                            <TableCell>
                                                {formatDateTime(
                                                    movement.created_at_formatted ??
                                                        movement.created_at
                                                )}
                                            </TableCell>
                                            {(isAdmin || isStaff) && (
                                                <TableCell className="text-right">
                                                    {status === 'pending' && isAdmin ? (
                                                        <div className="flex justify-end gap-2">
                                                            <Button
                                                                type="button"
                                                                size="sm"
                                                                variant="outline"
                                                                onClick={() => handleApprove(movement.id)}
                                                            >
                                                                Approve
                                                            </Button>
                                                            <Button
                                                                type="button"
                                                                size="sm"
                                                                variant="destructive"
                                                                onClick={() => handleReject(movement.id)}
                                                            >
                                                                Reject
                                                            </Button>
                                                        </div>
                                                    ) : (
                                                        <span className="text-xs text-muted-foreground">
                                                            —
                                                        </span>
                                                    )}
                                                </TableCell>
                                            )}
                                        </TableRow>
                                    );
                                })
                            )}
                        </TableBody>
                    </Table>

                    {(movementPagination.prev_page_url ||
                        movementPagination.next_page_url) && (
                        <div className="mt-4 flex items-center justify-center gap-4 text-sm">
                            {movementPagination.prev_page_url && (
                                <Link
                                    href={movementPagination.prev_page_url}
                                    preserveScroll
                                    className="hover:underline"
                                >
                                    Previous
                                </Link>
                            )}
                            {movementPagination.current_page && (
                                <span className="text-muted-foreground">
                                    Page {movementPagination.current_page}
                                </span>
                            )}
                            {movementPagination.next_page_url && (
                                <Link
                                    href={movementPagination.next_page_url}
                                    preserveScroll
                                    className="hover:underline"
                                >
                                    Next
                                </Link>
                            )}
                        </div>
                    )}
                </section>
            </div>

            {/* MODAL 2: View Stock Details */}
            <Dialog open={!!viewingStock} onOpenChange={(open) => !open && setViewingStock(null)}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Stock Information</DialogTitle>
                        <DialogDescription>
                            Detailed inventory record for {getStockProductName(viewingStock)}.
                        </DialogDescription>
                    </DialogHeader>

                    {viewingStock && (
                        <div className="space-y-3 rounded-lg border border-border/60 bg-muted/30 p-4 text-sm">
                            <div className="flex justify-between">
                                <span className="text-muted-foreground">Record ID</span>
                                <span className="font-medium">#{viewingStock.id}</span>
                            </div>
                            <div className="flex justify-between">
                                <span className="text-muted-foreground">Product</span>
                                <span className="font-medium">
                                    {getStockProductName(viewingStock)}
                                </span>
                            </div>
                            <div className="flex justify-between">
                                <span className="text-muted-foreground">Current Quantity</span>
                                <span className="font-semibold">
                                    {Number(viewingStock.quantity ?? 0)} units
                                </span>
                            </div>
                            <div className="flex items-center justify-between">
                                <span className="text-muted-foreground">Stock Status</span>
                                <Badge
                                    variant={
                                        getStockStatus(viewingStock) === 'out_of_stock'
                                            ? 'destructive'
                                            : getStockStatus(viewingStock) === 'low_stock'
                                            ? 'secondary'
                                            : 'default'
                                    }
                                >
                                    {formatStockStatus(getStockStatus(viewingStock))}
                                </Badge>
                            </div>
                            {viewingStock.updated_at && (
                                <div className="flex justify-between">
                                    <span className="text-muted-foreground">Last Updated</span>
                                    <span>{formatDateTime(viewingStock.updated_at)}</span>
                                </div>
                            )}
                        </div>
                    )}

                    <DialogFooter>
                        <Button type="button" onClick={() => setViewingStock(null)}>
                            Close
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* MODAL 3: Edit Stock Quantity */}
            <Dialog
                open={!!editingStock}
                onOpenChange={(open) => {
                    if (!open) {
                        setEditSizeRows([]);
                        setEditAvailableSizes(SHOE_SIZE_OPTIONS);
                        setEditingStock(null);
                    }
                }}
            >
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Edit Stock Record</DialogTitle>
                        <DialogDescription>
                            Update the on-hand inventory quantity for{' '}
                            <span className="font-medium text-foreground">
                                {getStockProductName(editingStock)}
                            </span>
                            .
                        </DialogDescription>
                    </DialogHeader>
                    <form onSubmit={handleUpdateStock} className="space-y-4">
                        <SizeStockEditor rows={editSizeRows} setRows={setEditSizeRows} availableSizes={editAvailableSizes} />

                        <DialogFooter>
                            <Button
                                type="button"
                                variant="outline"
                                onClick={() => {
                                    setEditSizeRows([]);
                                    setEditingStock(null);
                                }}
                            >
                                Cancel
                            </Button>
                            <Button type="submit" disabled={editStockForm.processing}>
                                {editStockForm.processing ? 'Updating...' : 'Update Stock'}
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>

            {/* MODAL 4: Delete Stock Confirmation */}
            <Dialog open={!!deletingStock} onOpenChange={(open) => !open && setDeletingStock(null)}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Delete Stock Record</DialogTitle>
                        <DialogDescription>
                            Are you sure you want to remove the stock record for{' '}
                            <span className="font-medium text-foreground">
                                {getStockProductName(deletingStock)}
                            </span>
                            ? This action cannot be undone.
                        </DialogDescription>
                    </DialogHeader>
                    <DialogFooter>
                        <Button
                            type="button"
                            variant="outline"
                            onClick={() => setDeletingStock(null)}
                        >
                            Cancel
                        </Button>
                        <Button type="button" variant="destructive" onClick={handleDeleteStock}>
                            Delete Record
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* MODAL 5: Add Stock Movement (for Movements & Logs) */}
            <Dialog open={movementModalOpen} onOpenChange={setMovementModalOpen}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Submit Stock Movement</DialogTitle>
                        <DialogDescription>
                            Stock-In request. Staff submissions save as pending and require admin
                            approval before stock is incremented.
                        </DialogDescription>
                    </DialogHeader>
                    <form onSubmit={handleCreateMovement} className="space-y-4">
                        <div className="space-y-2">
                            <Label>Product</Label>
                            <Select
                                value={String(movementForm.data.product_id)}
                                onValueChange={(v) => movementForm.setData('product_id', v)}
                            >
                                <SelectTrigger>
                                    <SelectValue placeholder="Select a product" />
                                </SelectTrigger>
                                <SelectContent>
                                    {products.map((p) => (
                                        <SelectItem key={p.id} value={String(p.id)}>
                                            {p.name}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                            {movementForm.errors.product_id && (
                                <p className="text-xs text-destructive">
                                    {movementForm.errors.product_id}
                                </p>
                            )}
                        </div>

                        <div className="space-y-2">
                            <Label>Size</Label>
                            <Select
                                value={String(movementForm.data.size)}
                                onValueChange={(v) => movementForm.setData('size', v)}
                            >
                                <SelectTrigger>
                                    <SelectValue placeholder="Select a size" />
                                </SelectTrigger>
                                <SelectContent>
                                    {US_SIZES.map((s) => (
                                        <SelectItem key={s} value={s}>US {s}</SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                            {movementForm.errors.size && (
                                <p className="text-xs text-destructive">{movementForm.errors.size}</p>
                            )}
                        </div>

                        <div className="space-y-2">
                            <Label>Quantity (inbound)</Label>
                            <Input
                                type="number"
                                min={1}
                                placeholder="0"
                                value={movementForm.data.quantity_change}
                                onChange={(e) =>
                                    movementForm.setData('quantity_change', e.target.value)
                                }
                            />
                            {movementForm.errors.quantity_change && (
                                <p className="text-xs text-destructive">
                                    {movementForm.errors.quantity_change}
                                </p>
                            )}
                        </div>

                        <DialogFooter>
                            <Button
                                type="button"
                                variant="outline"
                                onClick={() => setMovementModalOpen(false)}
                            >
                                Cancel
                            </Button>
                            <Button
                                type="submit"
                                disabled={
                                    movementForm.processing ||
                                    !movementForm.data.product_id ||
                                    Number(movementForm.data.quantity_change) <= 0
                                }
                            >
                                {movementForm.processing ? 'Submitting...' : 'Submit'}
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>
        </AppLayout>
    );
}
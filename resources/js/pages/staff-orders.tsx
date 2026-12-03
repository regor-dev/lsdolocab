import { useState } from 'react';
import { Head, Link, router, usePage } from '@inertiajs/react';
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
import { Search, X } from 'lucide-react';
import type { SharedData } from '@/types';

type OrderItem = {
    id: number;
    product: { name: string } | null;
    size?: string | null;
    quantity: number;
    sub_total: number;
};

type OrderLog = {
    id: number;
    status?: string | null;
    created_at: string;
    user?: { name: string | null };
};

type OrderData = {
    id: number;
    order_number: string;
    status: string;
    customer_name: string | null;
    customer_email: string | null;
    order_date?: string | null;
    created_at?: string | null;
    user: { name: string | null; email: string | null } | null;
    items?: OrderItem[];
    orderItems?: OrderItem[];
    orderLogs?: OrderLog[];
    items_count?: number | null;
    total: number;
};

const statusOptions = [
    { value: 'all', label: 'All' },
    { value: 'pending', label: 'Pending' },
    { value: 'processing', label: 'Processing' },
    { value: 'completed', label: 'Completed' },
    { value: 'cancelled', label: 'Cancelled' },
] as const;

type StatusFilter = (typeof statusOptions)[number]['value'];

function statusBadgeVariant(
    status: string
): 'default' | 'secondary' | 'destructive' | 'outline' {
    switch ((status ?? '').toLowerCase()) {
        case 'completed':
            return 'default';
        case 'cancelled':
            return 'destructive';
        case 'processing':
            return 'outline';
        default:
            return 'secondary';
    }
}

function formatStatusLabel(status?: string | null): string {
    if (!status) return 'Pending';
    return status.charAt(0).toUpperCase() + status.slice(1).toLowerCase();
}

function formatDate(isoString?: string | null): string {
    if (!isoString) return '—';
    const date = new Date(isoString);
    if (isNaN(date.getTime())) return '—';
    return date.toLocaleDateString(undefined, {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
    });
}

function formatDateTime(isoString?: string | null): string {
    if (!isoString) return '—';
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
}

function formatCurrency(value?: number | string | null): string {
    if (value === null || value === undefined || value === '') return '₱0.00';
    const num = Number(value);
    if (isNaN(num)) return '₱0.00';
    return `₱${num.toLocaleString('en-PH', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    })}`;
}

export default function StaffOrdersPage() {
    const { auth, flash, orders, order } = usePage<SharedData>().props;
    const orderList: OrderData[] = Array.isArray(orders)
        ? orders
        : ((orders as { data?: OrderData[] })?.data ?? []);
    const initialOrder: OrderData | null = (order ?? null) as OrderData | null;

    const paginatedOrders =
        !Array.isArray(orders) && orders
            ? (orders as {
                  current_page: number;
                  last_page: number;
                  prev_page_url: string | null;
                  next_page_url: string | null;
                  links: { url: string | null; label: string; active: boolean }[];
              })
            : null;

    const rawRoles: Array<string | { name?: string; role_name?: string }> = [
        ...(Array.isArray(auth?.roles) ? auth.roles : []),
        ...(Array.isArray(auth?.user?.roles) ? auth.user.roles : []),
        ...(auth?.user?.role ? [auth.user.role] : []),
    ];
    const isStaffOrAdmin = rawRoles.some((r) => {
        const name = typeof r === 'string' ? r : (r?.role_name ?? r?.name);
        const roleName = typeof name === 'string' ? name.toLowerCase() : '';
        return roleName === 'staff' || roleName === 'admin';
    });

    const [search, setSearch] = useState('');
    const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
    const [viewingOrder, setViewingOrder] = useState<OrderData | null>(initialOrder);

    if (!isStaffOrAdmin) {
        return (
            <AppLayout>
                <Head title="Access Denied" />
                <div className="p-6 text-center">
                    <h1 className="text-2xl font-bold text-foreground">Access Denied</h1>
                    <p className="text-muted-foreground">
                        You do not have permission to view orders.
                    </p>
                </div>
            </AppLayout>
        );
    }

    const filteredOrders = orderList.filter((o) => {
        const normalizedStatus = (o.status ?? '').toLowerCase();
        const term = search.toLowerCase();
        const customerName = (o.customer_name || o.user?.name || '').toLowerCase();
        const customerEmail = (o.customer_email || o.user?.email || '').toLowerCase();

        const matchesSearch =
            !term ||
            o.order_number?.toLowerCase().includes(term) ||
            customerName.includes(term) ||
            customerEmail.includes(term);
        const matchesStatus = statusFilter === 'all' || normalizedStatus === statusFilter;
        return matchesSearch && matchesStatus;
    });

    const statusCounts: Record<StatusFilter, number> = {
        all: orderList.length,
        pending: orderList.filter((o) => (o.status ?? '').toLowerCase() === 'pending').length,
        processing: orderList.filter((o) => (o.status ?? '').toLowerCase() === 'processing').length,
        completed: orderList.filter((o) => (o.status ?? '').toLowerCase() === 'completed').length,
        cancelled: orderList.filter((o) => (o.status ?? '').toLowerCase() === 'cancelled').length,
    };

    function getOrderItems(target: OrderData | null): OrderItem[] {
        if (!target) return [];
        return target.orderItems ?? target.items ?? [];
    }

    function getOrderItemCount(target: OrderData): number {
        const items = getOrderItems(target);
        if (items.length > 0) {
            return items.reduce((sum, item) => sum + Number(item.quantity ?? 1), 0);
        }
        return Number(target.items_count ?? 0);
    }

    function handleStatusUpdate(orderId: number, value: string) {
        if (!value) return;
        const target =
            orderList.find((o) => o.id === orderId) ??
            (viewingOrder?.id === orderId ? viewingOrder : null);
        if (value === (target?.status ?? '').toLowerCase()) return;

        router.patch(
            route('staff-orders.status', orderId),
            { status: value },
            {
                preserveScroll: true,
                onSuccess: () => {
                    if (viewingOrder?.id === orderId) {
                        setViewingOrder((prev) => (prev ? { ...prev, status: value } : null));
                    }
                },
            }
        );
    }

    function closeViewModal() {
        setViewingOrder(null);
        if (initialOrder && orderList.length === 0) {
            router.get(route('staff-orders.index'));
        }
    }

    return (
        <AppLayout>
            <Head title="Orders" />

            <div className="space-y-6 p-6">
                {(flash?.success || flash?.message) && (
                    <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-3 text-sm text-emerald-400">
                        {flash.success ?? flash.message}
                    </div>
                )}

                {/* Consistent Page Header */}
                <div>
                    <p className="text-xs font-semibold tracking-widest text-muted-foreground uppercase">
                        Store Operations
                    </p>
                    <h1 className="mt-1 text-2xl font-bold tracking-tight">Orders</h1>
                    <p className="text-sm text-muted-foreground">
                        View customer orders, filter by fulfillment status, and manage order details.
                    </p>
                </div>

                {/* CARD — Order Queue */}
                <section className="rounded-xl border border-border/60 bg-card p-6 shadow-sm">
                    <div className="mb-5 flex flex-wrap items-start justify-between gap-4">
                        <div>
                            <p className="text-[11px] font-semibold tracking-widest text-muted-foreground uppercase">
                                Customer Orders
                            </p>
                            <h2 className="mt-0.5 text-lg font-semibold">Order Queue</h2>
                            <p className="text-xs text-muted-foreground">
                                {filteredOrders.length} order(s) matching current filter.
                            </p>
                        </div>

                        <div className="relative w-64 sm:w-80">
                            <Search className="text-muted-foreground absolute top-2.5 left-2.5 h-4 w-4" />
                            <Input
                                type="text"
                                placeholder="Search order #, customer, or email..."
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                className="pr-8 pl-9"
                            />
                            {search && (
                                <button
                                    type="button"
                                    aria-label="Clear search"
                                    onClick={() => setSearch('')}
                                    className="text-muted-foreground hover:text-foreground absolute top-2.5 right-2.5"
                                >
                                    <X className="h-4 w-4" />
                                </button>
                            )}
                        </div>
                    </div>

                    {/* Segmented Status Filter Pills */}
                    <div className="mb-4 flex flex-wrap items-center gap-2">
                        {statusOptions.map((tab) => (
                            <Button
                                key={tab.value}
                                type="button"
                                size="sm"
                                variant={statusFilter === tab.value ? 'default' : 'outline'}
                                onClick={() => setStatusFilter(tab.value)}
                            >
                                {tab.label} ({statusCounts[tab.value]})
                            </Button>
                        ))}
                    </div>

                    {/* Clean 5-Column Table matching Brands, Products, Stocks & Users */}
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Order #</TableHead>
                                <TableHead>Customer</TableHead>
                                <TableHead>Total</TableHead>
                                <TableHead>Status</TableHead>
                                <TableHead className="text-right">Actions</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {filteredOrders.length === 0 ? (
                                <TableRow>
                                    <TableCell
                                        colSpan={5}
                                        className="py-6 text-center text-sm text-muted-foreground"
                                    >
                                        No orders found.
                                    </TableCell>
                                </TableRow>
                            ) : (
                                filteredOrders.map((o) => {
                                    const normalizedStatus = (o.status ?? '').toLowerCase();
                                    const isFinalized =
                                        normalizedStatus === 'completed' ||
                                        normalizedStatus === 'cancelled';

                                    return (
                                        <TableRow key={o.id}>
                                            <TableCell className="font-mono font-medium">
                                                {o.order_number}
                                            </TableCell>
                                            <TableCell className="font-medium">
                                                {o.customer_name ||
                                                    o.user?.name ||
                                                    'Walk-in Customer'}
                                            </TableCell>
                                            <TableCell className="font-medium">
                                                {formatCurrency(o.total)}
                                            </TableCell>
                                            <TableCell>
                                                <Badge variant={statusBadgeVariant(o.status)}>
                                                    {formatStatusLabel(o.status)}
                                                </Badge>
                                            </TableCell>
                                            <TableCell className="text-right">
                                                <div className="flex items-center justify-end gap-2">
                                                    <Button
                                                        type="button"
                                                        size="sm"
                                                        variant="outline"
                                                        onClick={() => setViewingOrder(o)}
                                                        className="h-8 text-xs"
                                                    >
                                                        View
                                                    </Button>

                                                    {!isFinalized ? (
                                                        <Select
                                                            value={normalizedStatus}
                                                            onValueChange={(value) =>
                                                                value &&
                                                                handleStatusUpdate(o.id, value)
                                                            }
                                                        >
                                                            <SelectTrigger className="h-8 w-32 text-xs">
                                                                <SelectValue
                                                                    placeholder={formatStatusLabel(
                                                                        o.status
                                                                    )}
                                                                />
                                                            </SelectTrigger>
                                                            <SelectContent>
                                                                {statusOptions
                                                                    .filter((s) => s.value !== 'all')
                                                                    .map((opt) => (
                                                                        <SelectItem
                                                                            key={opt.value}
                                                                            value={opt.value}
                                                                        >
                                                                            {opt.label}
                                                                        </SelectItem>
                                                                    ))}
                                                            </SelectContent>
                                                        </Select>
                                                    ) : (
                                                        <span
                                                            className="inline-block w-32"
                                                            aria-hidden="true"
                                                        />
                                                    )}
                                                </div>
                                            </TableCell>
                                        </TableRow>
                                    );
                                })
                            )}
                        </TableBody>
                    </Table>

                    {paginatedOrders?.links && paginatedOrders.last_page > 1 && (
                        <div className="mt-4 flex items-center justify-center gap-4 text-sm">
                            {paginatedOrders.prev_page_url && (
                                <Link
                                    href={paginatedOrders.prev_page_url}
                                    preserveScroll
                                    className="hover:underline"
                                >
                                    Previous
                                </Link>
                            )}
                            <span className="text-muted-foreground">
                                Page {paginatedOrders.current_page} of{' '}
                                {paginatedOrders.last_page}
                            </span>
                            {paginatedOrders.next_page_url && (
                                <Link
                                    href={paginatedOrders.next_page_url}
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

            {/* MODAL — View Order Details */}
            <Dialog open={!!viewingOrder} onOpenChange={(open) => !open && closeViewModal()}>
                <DialogContent className="max-w-2xl">
                    <DialogHeader>
                        <DialogTitle className="font-mono">
                            {viewingOrder?.order_number}
                        </DialogTitle>
                        <DialogDescription>
                            Order details, customer information, items, and fulfillment logs.
                        </DialogDescription>
                    </DialogHeader>

                    {viewingOrder && (() => {
                        const items = getOrderItems(viewingOrder);
                        const itemCount = getOrderItemCount(viewingOrder);
                        const normalizedStatus = (viewingOrder.status ?? '').toLowerCase();
                        const isFinalized =
                            normalizedStatus === 'completed' ||
                            normalizedStatus === 'cancelled';

                        return (
                            <div className="space-y-4 rounded-lg border border-border/60 bg-muted/30 p-4 text-sm">
                                <div className="grid grid-cols-2 gap-4">
                                    <div>
                                        <Label className="text-xs text-muted-foreground">
                                            Customer Name
                                        </Label>
                                        <p className="font-medium">
                                            {viewingOrder.customer_name ||
                                                viewingOrder.user?.name ||
                                                'Walk-in Customer'}
                                        </p>
                                    </div>
                                    <div>
                                        <Label className="text-xs text-muted-foreground">
                                            Email Address
                                        </Label>
                                        <p className="font-medium break-all">
                                            {viewingOrder.customer_email ||
                                                viewingOrder.user?.email ||
                                                '—'}
                                        </p>
                                    </div>
                                    <div>
                                        <Label className="text-xs text-muted-foreground">
                                            Order Date
                                        </Label>
                                        <p className="font-medium">
                                            {formatDate(
                                                viewingOrder.order_date ??
                                                    viewingOrder.created_at
                                            )}
                                        </p>
                                    </div>
                                    <div>
                                        <Label className="text-xs text-muted-foreground">
                                            Total Amount
                                        </Label>
                                        <p className="font-semibold">
                                            {formatCurrency(viewingOrder.total)}
                                        </p>
                                    </div>
                                    <div>
                                        <Label className="text-xs text-muted-foreground">
                                            Items Count
                                        </Label>
                                        <p className="font-medium">{itemCount} item(s)</p>
                                    </div>
                                    <div>
                                        <Label className="text-xs text-muted-foreground">
                                            Fulfillment Status
                                        </Label>
                                        <div className="mt-0.5">
                                            <Badge
                                                variant={statusBadgeVariant(viewingOrder.status)}
                                            >
                                                {formatStatusLabel(viewingOrder.status)}
                                            </Badge>
                                        </div>
                                    </div>
                                </div>

                                {/* Ordered Items Breakdown */}
                                {items.length > 0 && (
                                    <div className="border-t pt-3">
                                        <Label className="text-xs text-muted-foreground">
                                            Ordered Items
                                        </Label>
                                        <div className="mt-2 divide-y divide-border/60 rounded-md border bg-muted/20">
                                            {items.map((item) => (
                                                <div
                                                    key={item.id}
                                                    className="flex items-center justify-between px-3 py-2 text-xs"
                                                >
                                                    <div>
                                                        <span className="font-medium text-foreground">
                                                            {item.product?.name ?? 'Product'}
                                                        </span>
                                                        {item.size && (
                                                            <span className="ml-2 text-muted-foreground">
                                                                ({item.size})
                                                            </span>
                                                        )}
                                                        <span className="ml-2 text-muted-foreground">
                                                            × {item.quantity}
                                                        </span>
                                                    </div>
                                                    <span className="font-medium">
                                                        {formatCurrency(item.sub_total)}
                                                    </span>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                )}

                                {/* Audit Logs */}
                                {(viewingOrder.orderLogs ?? []).length > 0 && (
                                    <div className="border-t pt-3">
                                        <Label className="text-xs text-muted-foreground">
                                            Activity Logs
                                        </Label>
                                        <div className="mt-2 space-y-1.5 text-xs">
                                            {(viewingOrder.orderLogs ?? []).map((log) => (
                                                <div
                                                    key={log.id}
                                                    className="flex items-center justify-between rounded-md border bg-muted/20 px-3 py-1.5"
                                                >
                                                    <span className="font-medium">
                                                        {log.user?.name ?? 'System'}
                                                    </span>
                                                    <span className="text-muted-foreground">
                                                        {formatDateTime(log.created_at)}
                                                    </span>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                )}

                                {/* Status Update Control */}
                                {!isFinalized && (
                                    <div className="flex items-center justify-between border-t pt-3">
                                        <Label className="text-xs text-muted-foreground">
                                            Update Fulfillment Status
                                        </Label>
                                        <Select
                                            value={normalizedStatus}
                                            onValueChange={(value) =>
                                                value &&
                                                handleStatusUpdate(viewingOrder.id, value)
                                            }
                                        >
                                            <SelectTrigger className="h-9 w-40">
                                                <SelectValue
                                                    placeholder={formatStatusLabel(
                                                        viewingOrder.status
                                                    )}
                                                />
                                            </SelectTrigger>
                                            <SelectContent>
                                                {statusOptions
                                                    .filter((o) => o.value !== 'all')
                                                    .map((opt) => (
                                                        <SelectItem
                                                            key={opt.value}
                                                            value={opt.value}
                                                        >
                                                            {opt.label}
                                                        </SelectItem>
                                                    ))}
                                            </SelectContent>
                                        </Select>
                                    </div>
                                )}
                            </div>
                        );
                    })()}

                    <DialogFooter>
                        <Button type="button" onClick={closeViewModal}>
                            Close
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </AppLayout>
    );
}
import { Head, Link, usePage } from '@inertiajs/react';
import AppLayout from '@/layouts/app-layout';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table';
import {
    AlertTriangle,
    ArrowRight,
    ClipboardList,
    Clock,
    PackageCheck,
    Plus,
} from 'lucide-react';
import type { SharedData } from '@/types';

interface StaffOrderSummary {
    id: number;
    order_number: string;
    customer_name?: string | null;
    user?: { name?: string | null } | null;
    total: number | string;
    status: string;
    created_at?: string | null;
}

interface LowStockAlert {
    id: number;
    name: string;
    brand_name?: string | null;
    quantity: number;
    status: string;
}

interface RecentMovement {
    id: number;
    product_name: string;
    size?: string | null;
    quantity: number;
    status: string;
    created_at?: string | null;
}

interface StaffDashboardProps {
    stats?: {
        pending_orders: number;
        processing_orders: number;
        low_stock_count: number;
        pending_stock_requests: number;
    };
    recentOrders?: StaffOrderSummary[];
    lowStockItems?: LowStockAlert[];
    recentMovements?: RecentMovement[];
}

function formatCurrency(value?: number | string | null): string {
    const num = Number(value ?? 0);
    if (isNaN(num)) return '₱0.00';
    return `₱${num.toLocaleString('en-PH', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    })}`;
}

function formatLabel(value?: string | null): string {
    if (!value) return 'Pending';
    return value
        .replace(/_/g, ' ')
        .replace(/\b\w/g, (c) => c.toUpperCase());
}

function statusBadgeVariant(
    status: string
): 'default' | 'secondary' | 'destructive' | 'outline' {
    switch ((status ?? '').toLowerCase()) {
        case 'completed':
        case 'approved':
        case 'in_stock':
            return 'default';
        case 'cancelled':
        case 'rejected':
        case 'out_of_stock':
            return 'destructive';
        case 'processing':
            return 'outline';
        default:
            return 'secondary';
    }
}

export default function StaffDashboard({
    stats = {
        pending_orders: 0,
        processing_orders: 0,
        low_stock_count: 0,
        pending_stock_requests: 0,
    },
    recentOrders = [],
    lowStockItems = [],
    recentMovements = [],
}: StaffDashboardProps) {
    const { auth } = usePage<SharedData>().props;
    const staffName = auth?.user?.name ?? 'Staff';

    return (
        <AppLayout>
            <Head title="Staff Dashboard" />

            <div className="space-y-6 p-6">
                {/* Consistent Page Header */}
                <div className="flex flex-wrap items-start justify-between gap-4">
                    <div>
                        <p className="text-xs font-semibold tracking-widest text-muted-foreground uppercase">
                            Store Operations
                        </p>
                        <h1 className="mt-1 text-2xl font-bold tracking-tight">
                            Welcome back, {staffName}
                        </h1>
                        <p className="text-sm text-muted-foreground">
                            Daily overview of customer orders, fulfillment queue, and stock alerts.
                        </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                        <Button asChild variant="outline" size="sm">
                            <Link href="/staff-orders">
                                <ClipboardList className="mr-1.5 h-4 w-4" />
                                Manage Orders
                            </Link>
                        </Button>
                        <Button asChild size="sm">
                            <Link href="/stocks">
                                <Plus className="mr-1.5 h-4 w-4" />
                                Request Stock-In
                            </Link>
                        </Button>
                    </div>
                </div>

                {/* KPI Summary Cards (Staff-Focused Metrics Only) */}
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    <div className="rounded-xl border border-border/60 bg-card p-5 shadow-sm">
                        <div className="flex items-center justify-between">
                            <p className="text-[11px] font-semibold tracking-widest text-muted-foreground uppercase">
                                Pending Orders
                            </p>
                            <Clock className="h-4 w-4 text-muted-foreground" />
                        </div>
                        <p className="mt-2 text-2xl font-bold">{stats.pending_orders}</p>
                        <p className="mt-1 text-xs text-muted-foreground">
                            Awaiting confirmation & packing
                        </p>
                    </div>

                    <div className="rounded-xl border border-border/60 bg-card p-5 shadow-sm">
                        <div className="flex items-center justify-between">
                            <p className="text-[11px] font-semibold tracking-widest text-muted-foreground uppercase">
                                Processing
                            </p>
                            <PackageCheck className="h-4 w-4 text-muted-foreground" />
                        </div>
                        <p className="mt-2 text-2xl font-bold">{stats.processing_orders}</p>
                        <p className="mt-1 text-xs text-muted-foreground">
                            Currently being fulfilled
                        </p>
                    </div>

                    <div className="rounded-xl border border-border/60 bg-card p-5 shadow-sm">
                        <div className="flex items-center justify-between">
                            <p className="text-[11px] font-semibold tracking-widest text-muted-foreground uppercase">
                                Low / Out of Stock
                            </p>
                            <AlertTriangle className="h-4 w-4 text-muted-foreground" />
                        </div>
                        <p className="mt-2 text-2xl font-bold">{stats.low_stock_count}</p>
                        <p className="mt-1 text-xs text-muted-foreground">
                            Products needing replenishment
                        </p>
                    </div>

                    <div className="rounded-xl border border-border/60 bg-card p-5 shadow-sm">
                        <div className="flex items-center justify-between">
                            <p className="text-[11px] font-semibold tracking-widest text-muted-foreground uppercase">
                                My Pending Stock-Ins
                            </p>
                            <ClipboardList className="h-4 w-4 text-muted-foreground" />
                        </div>
                        <p className="mt-2 text-2xl font-bold">{stats.pending_stock_requests}</p>
                        <p className="mt-1 text-xs text-muted-foreground">
                            Awaiting admin approval
                        </p>
                    </div>
                </div>

                {/* Two-Column Operational Tables */}
                <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
                    {/* Left 2 Columns: Active Orders Queue */}
                    <section className="rounded-xl border border-border/60 bg-card p-6 shadow-sm lg:col-span-2">
                        <div className="mb-4 flex items-center justify-between">
                            <div>
                                <p className="text-[11px] font-semibold tracking-widest text-muted-foreground uppercase">
                                    Fulfillment Queue
                                </p>
                                <h2 className="mt-0.5 text-lg font-semibold">
                                    Active Customer Orders
                                </h2>
                            </div>
                            <Button asChild variant="outline" size="sm" className="h-8 text-xs">
                                <Link href="/staff-orders">
                                    View All <ArrowRight className="ml-1.5 h-3.5 w-3.5" />
                                </Link>
                            </Button>
                        </div>

                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Order #</TableHead>
                                    <TableHead>Customer</TableHead>
                                    <TableHead>Total</TableHead>
                                    <TableHead>Status</TableHead>
                                    <TableHead className="text-right">Action</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {recentOrders.length === 0 ? (
                                    <TableRow>
                                        <TableCell
                                            colSpan={5}
                                            className="py-6 text-center text-sm text-muted-foreground"
                                        >
                                            No pending or processing orders right now.
                                        </TableCell>
                                    </TableRow>
                                ) : (
                                    recentOrders.map((order) => (
                                        <TableRow key={order.id}>
                                            <TableCell className="font-mono font-medium">
                                                {order.order_number}
                                            </TableCell>
                                            <TableCell className="font-medium">
                                                {order.customer_name ||
                                                    order.user?.name ||
                                                    'Walk-in Customer'}
                                            </TableCell>
                                            <TableCell className="font-medium">
                                                {formatCurrency(order.total)}
                                            </TableCell>
                                            <TableCell>
                                                <Badge variant={statusBadgeVariant(order.status)}>
                                                    {formatLabel(order.status)}
                                                </Badge>
                                            </TableCell>
                                            <TableCell className="text-right">
                                                <Button
                                                    asChild
                                                    size="sm"
                                                    variant="outline"
                                                    className="h-8 text-xs"
                                                >
                                                    <Link href="/staff-orders">Process</Link>
                                                </Button>
                                            </TableCell>
                                        </TableRow>
                                    ))
                                )}
                            </TableBody>
                        </Table>
                    </section>

                    {/* Right Column: Low Stock Alerts */}
                    <section className="rounded-xl border border-border/60 bg-card p-6 shadow-sm">
                        <div className="mb-4 flex items-center justify-between">
                            <div>
                                <p className="text-[11px] font-semibold tracking-widest text-muted-foreground uppercase">
                                    Inventory Watch
                                </p>
                                <h2 className="mt-0.5 text-lg font-semibold">Low Stock Alerts</h2>
                            </div>
                            <Button asChild variant="outline" size="sm" className="h-8 text-xs">
                                <Link href="/stocks">Stocks</Link>
                            </Button>
                        </div>

                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Product</TableHead>
                                    <TableHead className="text-right">Status</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {lowStockItems.length === 0 ? (
                                    <TableRow>
                                        <TableCell
                                            colSpan={2}
                                            className="py-6 text-center text-sm text-muted-foreground"
                                        >
                                            All products are well-stocked.
                                        </TableCell>
                                    </TableRow>
                                ) : (
                                    lowStockItems.map((item) => (
                                        <TableRow key={item.id}>
                                            <TableCell>
                                                <p className="font-medium">{item.name}</p>
                                                <p className="text-xs text-muted-foreground">
                                                    {item.brand_name || '—'} · {item.quantity} left
                                                </p>
                                            </TableCell>
                                            <TableCell className="text-right">
                                                <Badge variant={statusBadgeVariant(item.status)}>
                                                    {formatLabel(item.status)}
                                                </Badge>
                                            </TableCell>
                                        </TableRow>
                                    ))
                                )}
                            </TableBody>
                        </Table>
                    </section>
                </div>

                {/* Bottom Card: Recent Stock-In Submissions */}
                <section className="rounded-xl border border-border/60 bg-card p-6 shadow-sm">
                    <div className="mb-4 flex items-center justify-between">
                        <div>
                            <p className="text-[11px] font-semibold tracking-widest text-muted-foreground uppercase">
                                Stock Requests
                            </p>
                            <h2 className="mt-0.5 text-lg font-semibold">
                                Recent Stock-In Submissions
                            </h2>
                        </div>
                        <Button asChild variant="outline" size="sm" className="h-8 text-xs">
                            <Link href="/stocks">View All Logs</Link>
                        </Button>
                    </div>

                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Product</TableHead>
                                <TableHead>Size</TableHead>
                                <TableHead>Quantity</TableHead>
                                <TableHead className="text-right">Approval Status</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {recentMovements.length === 0 ? (
                                <TableRow>
                                    <TableCell
                                        colSpan={4}
                                        className="py-6 text-center text-sm text-muted-foreground"
                                    >
                                        No recent stock-in requests.
                                    </TableCell>
                                </TableRow>
                            ) : (
                                recentMovements.map((m) => (
                                    <TableRow key={m.id}>
                                        <TableCell className="font-medium">
                                            {m.product_name}
                                        </TableCell>
                                        <TableCell>{m.size || '—'}</TableCell>
                                        <TableCell>{m.quantity} units</TableCell>
                                        <TableCell className="text-right">
                                            <Badge variant={statusBadgeVariant(m.status)}>
                                                {formatLabel(m.status)}
                                            </Badge>
                                        </TableCell>
                                    </TableRow>
                                ))
                            )}
                        </TableBody>
                    </Table>
                </section>
            </div>
        </AppLayout>
    );
}
import { useEffect, useRef, useState } from 'react';
import { Head, router } from '@inertiajs/react';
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
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table';
import { Plus, Search, X } from 'lucide-react';

const USERS_URL = '/admin/user';

export interface Role {
    id: number;
    role_name: string;
}

export interface User {
    id: number;
    name: string;
    email: string;
    age?: number | null;
    birth_date?: string | null;
    cellphone_number?: string | null;
    address?: string | null;
    gender?: string | null;
    img?: string | null;
    has_img?: boolean;
    created_at?: string;
    updated_at?: string;
    roles?: Role[];
}

interface UserIndexProps {
    users: {
        data: User[];
        current_page: number;
        last_page: number;
        total: number;
        links: { url: string | null; label: string; active: boolean }[];
    };
    filters?: { search?: string; role?: string };
    roles?: Role[];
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

function getInitials(name: string): string {
    const parts = name.trim().split(/\s+/);
    if (parts.length === 0) return '?';
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function UserAvatar({
    user,
    size = 'sm',
}: {
    user: User;
    size?: 'sm' | 'lg';
}) {
    const [imgError, setImgError] = useState(false);
    const dimensions = size === 'lg' ? 'h-24 w-24 text-xl' : 'h-9 w-9 text-xs';
    const shape = size === 'lg' ? 'rounded-lg' : 'rounded-full';

    if (user.has_img && !imgError) {
        return (
            <img
                src={`${USERS_URL}/${user.id}/avatar?v=${Date.parse(user.updated_at ?? '') || 0}`}
                alt={user.name}
                loading="lazy"
                decoding="async"
                onError={() => setImgError(true)}
                className={`${dimensions} ${shape} shrink-0 border border-border/60 object-cover`}
            />
        );
    }

    return (
        <div
            className={`${dimensions} ${shape} flex shrink-0 items-center justify-center border border-border/60 bg-muted font-semibold text-muted-foreground`}
        >
            {getInitials(user.name)}
        </div>
    );
}

export default function UserIndex({ users, filters, roles = [] }: UserIndexProps) {
    const [search, setSearch] = useState(filters?.search || '');
    const [role, setRole] = useState(filters?.role || 'all');
    const isInitialMount = useRef(true);

    const [viewingUser, setViewingUser] = useState<User | null>(null);
    const [deletingUser, setDeletingUser] = useState<User | null>(null);

    const userList: User[] = users?.data ?? [];

    useEffect(() => {
        if (isInitialMount.current) {
            isInitialMount.current = false;
            return;
        }

        const timer = setTimeout(() => {
            router.get(
                USERS_URL,
                {
                    search,
                    role: role === 'all' ? '' : role,
                },
                {
                    preserveState: true,
                    replace: true,
                    preserveScroll: true,
                    only: ['users', 'filters'],
                },
            );
        }, 300);

        return () => clearTimeout(timer);
    }, [search, role]);

    const roleFilterOptions = [
        { value: 'all', label: `All Roles (${users?.total ?? userList.length})` },
        { value: 'Admin', label: 'Admin' },
        { value: 'Staff', label: 'Staff' },
        { value: 'Customer', label: 'Customer' },
        ...roles
            .filter((r) => !['Admin', 'Staff', 'Customer'].includes(r.role_name))
            .map((r) => ({ value: String(r.id), label: r.role_name })),
    ];

    function handleDeleteUser() {
        if (!deletingUser) return;
        router.delete(`${USERS_URL}/${deletingUser.id}`, {
            preserveScroll: true,
            onSuccess: () => setDeletingUser(null),
        });
    }

    return (
        <AppLayout>
            <Head title="Users" />

            <div className="space-y-6 p-6">
                {/* Consistent Page Header */}
                <div>
                    <p className="text-xs font-semibold tracking-widest text-muted-foreground uppercase">
                        User Management
                    </p>
                    <h1 className="mt-1 text-2xl font-bold tracking-tight">Users</h1>
                    <p className="text-sm text-muted-foreground">
                        Manage user accounts, system access credentials, and assigned roles.
                    </p>
                </div>

                {/* CARD — User Directory */}
                <section className="rounded-xl border border-border/60 bg-card p-6 shadow-sm">
                    <div className="mb-5 flex flex-wrap items-start justify-between gap-4">
                        <div>
                            <p className="text-[11px] font-semibold tracking-widest text-muted-foreground uppercase">
                                Directory
                            </p>
                            <h2 className="mt-0.5 text-lg font-semibold">User Directory</h2>
                            <p className="text-xs text-muted-foreground">
                                {users?.total ?? 0} registered account(s) in the system.
                            </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                            <div className="relative w-64 sm:w-72">
                                <Search className="text-muted-foreground absolute top-2.5 left-2.5 h-4 w-4" />
                                <Input
                                    type="text"
                                    placeholder="Search user name or email..."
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
                            <Button onClick={() => router.get(`${USERS_URL}/create`)}>
                                <Plus className="mr-1.5 h-4 w-4" />
                                Add User
                            </Button>
                        </div>
                    </div>

                    {/* Segmented Role Filter Pills */}
                    <div className="mb-4 flex flex-wrap items-center gap-2">
                        {roleFilterOptions.map((tab) => (
                            <Button
                                key={tab.value}
                                type="button"
                                size="sm"
                                variant={role === tab.value ? 'default' : 'outline'}
                                onClick={() => setRole(tab.value)}
                            >
                                {tab.label}
                            </Button>
                        ))}
                    </div>

                    {/* Clean 4-Column Table matching Brands, Products & Stocks */}
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>User Name</TableHead>
                                <TableHead>Email Address</TableHead>
                                <TableHead>Role</TableHead>
                                <TableHead className="text-right">Actions</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {userList.length > 0 ? (
                                userList.map((u) => (
                                    <TableRow key={u.id}>
                                        <TableCell className="font-medium">
                                            <div className="flex items-center gap-3">
                                                <UserAvatar user={u} size="sm" />
                                                <span>{u.name}</span>
                                            </div>
                                        </TableCell>
                                        <TableCell className="text-sm text-muted-foreground">
                                            {u.email}
                                        </TableCell>
                                        <TableCell>
                                            <div className="flex flex-wrap gap-1.5">
                                                {u.roles && u.roles.length > 0 ? (
                                                    u.roles.map((r) => (
                                                        <Badge
                                                            key={r.id}
                                                            variant="outline"
                                                            className="font-normal"
                                                        >
                                                            {r.role_name}
                                                        </Badge>
                                                    ))
                                                ) : (
                                                    <span className="text-sm text-muted-foreground">
                                                        —
                                                    </span>
                                                )}
                                            </div>
                                        </TableCell>
                                        <TableCell className="text-right">
                                            <div className="flex justify-end gap-3 text-xs font-medium">
                                                <button
                                                    type="button"
                                                    onClick={() => setViewingUser(u)}
                                                    className="text-foreground hover:underline"
                                                >
                                                    View
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        router.get(`${USERS_URL}/${u.id}/edit`)
                                                    }
                                                    className="text-foreground hover:underline"
                                                >
                                                    Edit
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => setDeletingUser(u)}
                                                    className="text-destructive hover:underline"
                                                >
                                                    Delete
                                                </button>
                                            </div>
                                        </TableCell>
                                    </TableRow>
                                ))
                            ) : (
                                <TableRow>
                                    <TableCell
                                        colSpan={4}
                                        className="py-6 text-center text-sm text-muted-foreground"
                                    >
                                        No users found matching criteria.
                                    </TableCell>
                                </TableRow>
                            )}
                        </TableBody>
                    </Table>

                    {/* Pagination Controls */}
                    {users?.links && users.links.length > 3 && (
                        <div className="mt-4 flex items-center justify-between pt-2">
                            <span className="text-sm text-muted-foreground">
                                Page {users.current_page} of {users.last_page}
                            </span>
                            <div className="flex gap-1">
                                {users.links.map((link, i) => (
                                    <Button
                                        key={i}
                                        variant={link.active ? 'default' : 'outline'}
                                        size="sm"
                                        disabled={!link.url}
                                        onClick={() =>
                                            link.url &&
                                            router.get(
                                                link.url,
                                                {},
                                                {
                                                    preserveState: true,
                                                    preserveScroll: true,
                                                    only: ['users', 'filters'],
                                                },
                                            )
                                        }
                                        dangerouslySetInnerHTML={{ __html: link.label }}
                                    />
                                ))}
                            </div>
                        </div>
                    )}
                </section>
            </div>

            {/* MODAL — View User Details */}
            <Dialog
                open={!!viewingUser}
                onOpenChange={(open) => !open && setViewingUser(null)}
            >
                <DialogContent className="max-w-2xl">
                    <DialogHeader>
                        <DialogTitle>{viewingUser?.name}</DialogTitle>
                        <DialogDescription>
                            User profile details, role assignment, and contact information.
                        </DialogDescription>
                    </DialogHeader>

                    {viewingUser && (
                        <div className="space-y-4 rounded-lg border border-border/60 bg-muted/30 p-4 text-sm">
                            <div className="flex flex-col gap-5 sm:flex-row sm:items-start">
                                <UserAvatar user={viewingUser} size="lg" />

                                <div className="grid flex-1 grid-cols-2 gap-4">
                                    <div>
                                        <Label className="text-xs text-muted-foreground">
                                            Full Name
                                        </Label>
                                        <p className="font-medium">{viewingUser.name}</p>
                                    </div>
                                    <div>
                                        <Label className="text-xs text-muted-foreground">
                                            User ID
                                        </Label>
                                        <p className="font-mono font-medium">#{viewingUser.id}</p>
                                    </div>
                                    <div>
                                        <Label className="text-xs text-muted-foreground">
                                            Email Address
                                        </Label>
                                        <p className="font-medium break-all">{viewingUser.email}</p>
                                    </div>
                                    <div>
                                        <Label className="text-xs text-muted-foreground">
                                            System Role
                                        </Label>
                                        <div className="mt-0.5 flex flex-wrap gap-1">
                                            {viewingUser.roles && viewingUser.roles.length > 0 ? (
                                                viewingUser.roles.map((r) => (
                                                    <Badge
                                                        key={r.id}
                                                        variant="outline"
                                                        className="font-normal"
                                                    >
                                                        {r.role_name}
                                                    </Badge>
                                                ))
                                            ) : (
                                                <span className="text-muted-foreground">—</span>
                                            )}
                                        </div>
                                    </div>
                                    <div>
                                        <Label className="text-xs text-muted-foreground">
                                            Gender
                                        </Label>
                                        <p className="font-medium capitalize">
                                            {viewingUser.gender || '—'}
                                        </p>
                                    </div>
                                    <div>
                                        <Label className="text-xs text-muted-foreground">Age</Label>
                                        <p className="font-medium">
                                            {viewingUser.age ?? '—'}
                                        </p>
                                    </div>
                                    <div>
                                        <Label className="text-xs text-muted-foreground">
                                            Cellphone Number
                                        </Label>
                                        <p className="font-medium">
                                            {viewingUser.cellphone_number || '—'}
                                        </p>
                                    </div>
                                    <div>
                                        <Label className="text-xs text-muted-foreground">
                                            Last Updated
                                        </Label>
                                        <p className="font-medium">
                                            {formatDate(
                                                viewingUser.updated_at ?? viewingUser.created_at,
                                            )}
                                        </p>
                                    </div>
                                </div>
                            </div>

                            {viewingUser.address && (
                                <div className="border-t pt-3">
                                    <Label className="text-xs text-muted-foreground">
                                        Address
                                    </Label>
                                    <p className="text-foreground/90 bg-muted/20 mt-1.5 rounded-md border p-3 text-sm leading-relaxed">
                                        {viewingUser.address}
                                    </p>
                                </div>
                            )}
                        </div>
                    )}

                    <DialogFooter className="gap-2 sm:justify-end">
                        {viewingUser && (
                            <Button
                                type="button"
                                variant="outline"
                                onClick={() => {
                                    const id = viewingUser.id;
                                    setViewingUser(null);
                                    router.get(`${USERS_URL}/${id}/edit`);
                                }}
                            >
                                Edit User
                            </Button>
                        )}
                        <Button type="button" onClick={() => setViewingUser(null)}>
                            Close
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* MODAL — Delete User Confirmation */}
            <Dialog
                open={!!deletingUser}
                onOpenChange={(open) => !open && setDeletingUser(null)}
            >
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Delete User</DialogTitle>
                        <DialogDescription>
                            Are you sure you want to delete user{' '}
                            <span className="font-medium text-foreground">
                                {deletingUser?.name}
                            </span>
                            ? This action cannot be undone.
                        </DialogDescription>
                    </DialogHeader>
                    <DialogFooter>
                        <Button
                            type="button"
                            variant="outline"
                            onClick={() => setDeletingUser(null)}
                        >
                            Cancel
                        </Button>
                        <Button type="button" variant="destructive" onClick={handleDeleteUser}>
                            Delete User
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </AppLayout>
    );
}
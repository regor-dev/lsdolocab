import InputError from '@/components/input-error';
import InlinePasswordForm from '@/components/settings/InlinePasswordForm';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import AppLayout from '@/layouts/app-layout';
import SettingsLayout from '@/layouts/settings/layout';
import { type SharedData } from '@/types';
import { formatCellphone } from '@/utils/cellphone';
import { Head, Link, useForm, usePage } from '@inertiajs/react';
import { CheckCircle2, Lock, Pencil, ShieldCheck, UserCheck, X } from 'lucide-react';
import { type FormEventHandler, useState } from 'react';

const breadcrumbs = [
    {
        title: 'Profile settings',
        href: '/settings/profile',
    },
];

interface ProfileUser {
    name: string;
    email: string;
    phone: string | null;
    cellphone_number: string | null;
    email_verified_at: string | null;
    gender: string | null;
}

interface ProfileProps {
    user: ProfileUser;
    customerProfile: Record<string, unknown>;
    mustVerifyEmail: boolean;
    status?: string;
}

function parseNameParts(fullName: string) {
    const parts = (fullName ?? '').trim().split(/\s+/).filter(Boolean);
    const first = parts[0] ?? '';
    const middle = parts.length > 2 ? String(parts[1]).charAt(0).toUpperCase() : '';
    const last = parts.length > 1 ? (parts[parts.length - 1] ?? '') : '';
    return { first, middle, last };
}

export default function Profile({ user, mustVerifyEmail, status }: ProfileProps) {
    const page = usePage<SharedData>();
    const authUser = page.props.auth?.user ?? null;
    const [isEditing, setIsEditing] = useState(false);
    const nameParts = parseNameParts(authUser?.name ?? user.name ?? '');

    const normalizeGender = (g: string | null | undefined): string => {
        if (!g) return '';
        const lower = g.toLowerCase();
        if (lower === 'male') return 'Male';
        if (lower === 'female') return 'Female';
        if (lower === 'prefer not to say') return 'Prefer not to say';
        return g;
    };

    const { data, setData, errors, patch, processing, recentlySuccessful } = useForm({
        first_name: nameParts.first,
        middle_initial: nameParts.middle,
        last_name: nameParts.last,
        email: user.email ?? '',
        cellphone_number: user.cellphone_number ?? '',
        gender: normalizeGender(authUser?.gender ?? user.gender),
    });

    const submit: FormEventHandler = (e) => {
        e.preventDefault();
        if (!window.confirm('Are you sure you want to save these profile changes?')) {
            return;
        }
        patch('/settings/profile', {
            preserveScroll: true,
            onSuccess: () => setIsEditing(false),
        });
    };

    const resetForm = () => {
        setData('first_name', nameParts.first);
        setData('middle_initial', nameParts.middle);
        setData('last_name', nameParts.last);
        setData('email', authUser?.email ?? user.email ?? '');
        setData('cellphone_number', authUser?.cellphone_number ?? user.cellphone_number ?? '');
        setData('gender', normalizeGender(authUser?.gender ?? user.gender));
        setIsEditing(false);
    };

    const readOnlyInputClass = !isEditing
        ? 'cursor-default border-white/10 bg-white/[0.02] text-neutral-300 opacity-90'
        : 'border-white/20 bg-white/[0.05] text-white focus:border-white';

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Profile Settings | LS Dolocab" />

            <SettingsLayout>
                <div className="grid w-full items-stretch gap-6 lg:grid-cols-12">
                    {/* Left Column: Account & Security Card */}
                    <section className="flex flex-col rounded-2xl border border-white/10 bg-[#111113] p-6 sm:p-8 lg:col-span-7">
                        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-white/10 pb-5">
                            <div>
                                <div className="flex items-center gap-2.5">
                                    <h2 className="text-lg font-extrabold tracking-tight text-white sm:text-xl">
                                        Account &amp; Security
                                    </h2>
                                    <span
                                        className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                                            isEditing
                                                ? 'border-white/30 bg-white text-black'
                                                : 'border-white/10 bg-white/[0.04] text-neutral-400'
                                        }`}
                                    >
                                        {isEditing ? (
                                            <>
                                                <Pencil className="size-2.5" />
                                                Editing
                                            </>
                                        ) : (
                                            <>
                                                <Lock className="size-2.5" />
                                                Locked
                                            </>
                                        )}
                                    </span>
                                </div>
                                <p className="mt-1 text-xs text-neutral-400 sm:text-sm">
                                    Manage your personal details, contact number, and account security.
                                </p>
                            </div>

                            {!isEditing && (
                                <Button
                                    type="button"
                                    onClick={() => setIsEditing(true)}
                                    className="h-9 rounded-full bg-white px-5 text-xs font-extrabold tracking-[0.14em] text-black uppercase hover:bg-neutral-200"
                                >
                                    <Pencil className="mr-1.5 size-3.5" />
                                    Edit Profile
                                </Button>
                            )}
                        </div>

                        <form onSubmit={submit} className="mt-6 flex flex-1 flex-col justify-between space-y-5">
                            <div className="space-y-5">
                                {/* Name Row */}
                                <div className="grid gap-4 sm:grid-cols-12">
                                    <div className="grid gap-1.5 sm:col-span-5">
                                        <Label
                                            htmlFor="first_name"
                                            className="text-[11px] font-bold tracking-[0.14em] text-neutral-400 uppercase"
                                        >
                                            First Name
                                        </Label>
                                        <Input
                                            id="first_name"
                                            value={data.first_name}
                                            onChange={(e) => setData('first_name', e.target.value)}
                                            required
                                            autoComplete="given-name"
                                            placeholder="First name"
                                            disabled={!isEditing}
                                            className={`h-10 rounded-xl text-base sm:text-sm ${readOnlyInputClass}`}
                                        />
                                        <InputError message={errors.first_name} />
                                    </div>

                                    <div className="grid gap-1.5 sm:col-span-2">
                                        <Label
                                            htmlFor="middle_initial"
                                            className="text-[11px] font-bold tracking-[0.14em] text-neutral-400 uppercase"
                                        >
                                            M.I.
                                        </Label>
                                        <Input
                                            id="middle_initial"
                                            value={data.middle_initial}
                                            onChange={(e) =>
                                                setData('middle_initial', e.target.value.toUpperCase().slice(0, 2))
                                            }
                                            autoComplete="middle-name"
                                            placeholder="M."
                                            maxLength={2}
                                            disabled={!isEditing}
                                            className={`h-10 rounded-xl text-center text-base sm:text-sm ${readOnlyInputClass}`}
                                        />
                                        <InputError message={errors.middle_initial} />
                                    </div>

                                    <div className="grid gap-1.5 sm:col-span-5">
                                        <Label
                                            htmlFor="last_name"
                                            className="text-[11px] font-bold tracking-[0.14em] text-neutral-400 uppercase"
                                        >
                                            Last Name
                                        </Label>
                                        <Input
                                            id="last_name"
                                            value={data.last_name}
                                            onChange={(e) => setData('last_name', e.target.value)}
                                            required
                                            autoComplete="family-name"
                                            placeholder="Last name"
                                            disabled={!isEditing}
                                            className={`h-10 rounded-xl text-base sm:text-sm ${readOnlyInputClass}`}
                                        />
                                        <InputError message={errors.last_name} />
                                    </div>
                                </div>

                                {/* Contact Row */}
                                <div className="grid gap-4 sm:grid-cols-2">
                                    <div className="grid gap-1.5">
                                        <Label
                                            htmlFor="email"
                                            className="text-[11px] font-bold tracking-[0.14em] text-neutral-400 uppercase"
                                        >
                                            Email Address
                                        </Label>
                                        <Input
                                            id="email"
                                            type="email"
                                            value={data.email}
                                            onChange={(e) => setData('email', e.target.value)}
                                            required
                                            autoComplete="username"
                                            placeholder="Email address"
                                            disabled={!isEditing}
                                            className={`h-10 rounded-xl text-base sm:text-sm ${readOnlyInputClass}`}
                                        />
                                        <InputError message={errors.email} />
                                    </div>

                                    <div className="grid gap-1.5">
                                        <Label
                                            htmlFor="cellphone_number"
                                            className="text-[11px] font-bold tracking-[0.14em] text-neutral-400 uppercase"
                                        >
                                            Cellphone Number
                                        </Label>
                                        <Input
                                            id="cellphone_number"
                                            type="tel"
                                            value={data.cellphone_number ? formatCellphone(data.cellphone_number) : ''}
                                            onChange={(e) => {
                                                const raw = e.target.value.replace(/\D/g, '');
                                                const limited = raw.slice(0, 12);
                                                setData('cellphone_number', limited ? formatCellphone(limited) : '');
                                            }}
                                            autoComplete="tel"
                                            placeholder="+63 9XX XXX YYYY"
                                            maxLength={16}
                                            disabled={!isEditing}
                                            className={`h-10 rounded-xl text-base tabular-nums sm:text-sm ${readOnlyInputClass}`}
                                        />
                                        <InputError message={errors.cellphone_number} />
                                    </div>
                                </div>

                                {/* Gender Row */}
                                <div className="grid gap-4 sm:grid-cols-2">
                                    <div className="grid gap-1.5">
                                        <Label
                                            htmlFor="gender"
                                            className="text-[11px] font-bold tracking-[0.14em] text-neutral-400 uppercase"
                                        >
                                            Gender
                                        </Label>
                                        <Select
                                            value={data.gender}
                                            onValueChange={(val) => setData('gender', val)}
                                            disabled={!isEditing}
                                        >
                                            <SelectTrigger
                                                id="gender"
                                                className={`h-10 rounded-xl text-base focus:ring-0 focus:outline-none sm:text-sm ${readOnlyInputClass}`}
                                            >
                                                <SelectValue placeholder="Select gender" />
                                            </SelectTrigger>
                                            <SelectContent className="border-white/15 bg-[#161619] text-white">
                                                <SelectItem value="Male">Male</SelectItem>
                                                <SelectItem value="Female">Female</SelectItem>
                                                <SelectItem value="Prefer not to say">Prefer not to say</SelectItem>
                                            </SelectContent>
                                        </Select>
                                        <InputError message={errors.gender} />
                                    </div>
                                </div>
                            </div>

                            {/* Action Footer */}
                            {(isEditing || recentlySuccessful) && (
                                <div className="flex flex-wrap items-center gap-3 border-t border-white/10 pt-5">
                                    {isEditing && (
                                        <>
                                            <Button
                                                type="submit"
                                                disabled={processing}
                                                className="h-10 rounded-full bg-white px-6 text-xs font-extrabold tracking-[0.14em] text-black uppercase hover:bg-neutral-200"
                                            >
                                                <UserCheck className="mr-1.5 size-3.5" />
                                                {processing ? 'Saving...' : 'Save changes'}
                                            </Button>
                                            <Button
                                                type="button"
                                                variant="outline"
                                                onClick={resetForm}
                                                disabled={processing}
                                                className="h-10 rounded-full border-white/15 bg-transparent px-5 text-xs font-bold tracking-[0.14em] text-neutral-300 uppercase hover:bg-white/10 hover:text-white"
                                            >
                                                <X className="mr-1.5 size-3.5" />
                                                Cancel
                                            </Button>
                                        </>
                                    )}

                                    {recentlySuccessful && (
                                        <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-1.5 text-xs font-semibold text-emerald-300">
                                            <CheckCircle2 className="size-3.5 text-emerald-400" />
                                            Profile changes saved
                                        </span>
                                    )}
                                </div>
                            )}
                        </form>

                        {mustVerifyEmail && user.email_verified_at === null && (
                            <div className="mt-5 rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 text-xs text-amber-200">
                                <div className="flex items-start gap-2.5">
                                    <ShieldCheck className="mt-0.5 size-4 shrink-0 text-amber-400" />
                                    <div>
                                        <p>
                                            Your email address is unverified.{' '}
                                            <Link
                                                href={route('verification.send')}
                                                method="post"
                                                as="button"
                                                className="font-bold text-white underline hover:text-neutral-200"
                                            >
                                                Click here to re-send the verification email.
                                            </Link>
                                        </p>

                                        {status === 'verification-link-sent' && (
                                            <p className="mt-2 font-semibold text-emerald-300">
                                                A new verification link has been sent to your email address.
                                            </p>
                                        )}
                                    </div>
                                </div>
                            </div>
                        )}
                    </section>

                    {/* Right Column: Update Password Card */}
                    <div className="flex lg:col-span-5 [&>div]:flex [&>div]:w-full [&>div]:max-w-none [&>div]:flex-col [&>div]:rounded-2xl [&>div]:border [&>div]:border-white/10 [&>div]:bg-[#111113] [&>div]:!p-6 sm:[&>div]:!p-8 [&_header]:border-b [&_header]:border-white/10 [&_header]:pb-5 [&_header_h2]:text-lg [&_header_h2]:font-extrabold [&_header_h2]:tracking-tight sm:[&_header_h2]:text-xl">
                        <InlinePasswordForm />
                    </div>
                </div>
            </SettingsLayout>
        </AppLayout>
    );
}
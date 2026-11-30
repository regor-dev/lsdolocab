import HeadingSmall from '@/components/heading-small';
import InputError from '@/components/input-error';
import InlinePasswordForm from '@/components/settings/InlinePasswordForm';
import SavedCheckoutAddressBanner from '@/components/settings/SavedCheckoutAddressBanner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import AppLayout from '@/layouts/app-layout';
import SettingsLayout from '@/layouts/settings/layout';
import { formatDisplayAddress, parseStoredAddress } from '@/lib/addressFormatter';
import { lookupZipCode } from '@/lib/psgc-lookup';
import { NEGROS_CITIES } from '@/components/location/negros-locations';
import { type SharedData } from '@/types';
import { formatCellphone } from '@/utils/cellphone';
import { Link, useForm, usePage } from '@inertiajs/react';
import { type ChangeEvent, type FormEventHandler, useState } from 'react';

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
    address: string | null;
    billing_address: string | null;
    billing_city: string | null;
    billing_postal_code: string | null;
    billing_country: string | null;
    email_verified_at: string | null;
}

interface ProfileProps {
    user: ProfileUser;
    customerProfile: Record<string, unknown>;
    mustVerifyEmail: boolean;
    status?: string;
}

/**
 * Splits a full name into first name, middle initial, and last name.
 * "Roger Roi Morillo" -> { first: "Roger", middle: "R", last: "Morillo" }
 */
function parseNameParts(fullName: string) {
    const parts = (fullName ?? '').trim().split(/\s+/).filter(Boolean);
    const first = parts[0] ?? '';
    const middle = parts.length > 2 ? String(parts[1]).charAt(0).toUpperCase() : '';
    const last = parts.length > 1 ? (parts[parts.length - 1] ?? '') : '';
    return { first, middle, last };
}

export default function Profile({ user, customerProfile, mustVerifyEmail, status }: ProfileProps) {
    const page = usePage<SharedData>();
    const authUser = page.props.auth?.user ?? null;
    const [isEditing, setIsEditing] = useState(false);
    const nameParts = parseNameParts(authUser?.name ?? user.name ?? '');

    const storedAddress = parseStoredAddress(authUser?.address, user.billing_postal_code ?? undefined);

    // Pre-fill street / barangay from the checkout customer profile so the
    // form matches the "Saved delivery address" card below, falling back to
    // parsing the user's stored address JSON when the profile lacks them.
    const profileStreet =
        typeof customerProfile.street === 'string' ? customerProfile.street : '';
    const profileBarangay =
        typeof customerProfile.barangay === 'string' ? customerProfile.barangay : '';
    const profileCity =
        typeof customerProfile.city === 'string' ? customerProfile.city : '';
    const parsedUserAddress = parseStoredAddress(user.address, undefined);

    const initialStreet = profileStreet || parsedUserAddress.street || storedAddress.street;
    const initialBarangay = profileBarangay || parsedUserAddress.barangay || storedAddress.barangay;
    const [street, setStreet] = useState(initialStreet);
    const [barangay, setBarangay] = useState(initialBarangay);
    const optionsCity = profileCity || parsedUserAddress.city || storedAddress.city || (user.billing_city ?? '');
    const initialBillingAddress = user.billing_address ?? [initialStreet, initialBarangay].filter(Boolean).join(', ');
    const savedAddressDisplay = formatDisplayAddress(storedAddress);
    const hasSavedAddress = storedAddress.street || storedAddress.city || storedAddress.barangay || storedAddress.province;

    const currentCity = storedAddress.city || (user.billing_city ?? '');
    const negrosCityNames = new Set(NEGROS_CITIES.map((c) => c.name));
    const extraCityOption = currentCity && !negrosCityNames.has(currentCity) ? currentCity : null;

    const storedCountry = storedAddress.country || 'Philippines';
    const countryOptions = Array.from(new Set(['Philippines', 'United States', 'Canada', 'United Kingdom', 'Australia', storedCountry]));

    const { data, setData, errors, patch, processing, recentlySuccessful } = useForm({
        first_name: nameParts.first,
        middle_initial: nameParts.middle,
        last_name: nameParts.last,
        email: user.email ?? '',
        cellphone_number: user.cellphone_number ?? '',
        address: user.address ?? '',
        billing_city: optionsCity,
        billing_postal_code: storedAddress.postal_code,
        billing_country: storedCountry,
        billing_address: initialBillingAddress,
        street: initialStreet,
        barangay: initialBarangay,
    });

    const cityEntry = NEGROS_CITIES.find((c) => c.name === optionsCity);
    const barangayOptions = cityEntry?.barangays ?? [];

    const submit: FormEventHandler = (e) => {
        e.preventDefault();
        const cityEntry = NEGROS_CITIES.find((c) => c.name === data.billing_city);
        setData('street', street);
        setData('barangay', barangay);
        setData('billing_address', [street, barangay].filter(Boolean).join(', '));
        setData(
            'address',
            JSON.stringify({
                street,
                barangay,
                city: data.billing_city,
                province: cityEntry?.province ?? storedAddress.province,
                region: '',
                country: data.billing_country,
            }),
        );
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
        setData('address', user.address ?? '');
        setData('billing_city', optionsCity);
        setData('billing_postal_code', storedAddress.postal_code);
        setData('billing_country', storedCountry);
        setData('street', initialStreet);
        setData('barangay', initialBarangay);
        setData('billing_address', initialBillingAddress);
        setStreet(initialStreet);
        setBarangay(initialBarangay);
        setIsEditing(false);
    };

    const handleCityChange = (e: ChangeEvent<HTMLSelectElement>) => {
        const city = e.target.value;
        setData('billing_city', city);
        const entry = NEGROS_CITIES.find((c) => c.name === city);
        const zip = entry?.zipCode ?? lookupZipCode(city);
        if (zip) setData('billing_postal_code', zip);
    };

    const handleCountryChange = (e: ChangeEvent<HTMLSelectElement>) => {
        setData('billing_country', e.target.value);
    };

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <SettingsLayout>
                <div className="space-y-6">
                    <HeadingSmall title="Account & Security" description="Manage your name, contact details, and password" />

                    <form onSubmit={submit} className="space-y-6">
                        <div className="grid gap-4 sm:grid-cols-3">
                            <div className="grid gap-2">
                                <Label htmlFor="first_name">First Name</Label>
                                <Input
                                    id="first_name"
                                    value={data.first_name}
                                    onChange={(e) => setData('first_name', e.target.value)}
                                    required
                                    autoComplete="given-name"
                                    placeholder="First name"
                                    disabled={!isEditing}
                                    className={!isEditing ? 'cursor-default opacity-80' : undefined}
                                />
                                <InputError message={errors.first_name} />
                            </div>

                            <div className="grid gap-2">
                                <Label htmlFor="middle_initial">Middle Initial</Label>
                                <Input
                                    id="middle_initial"
                                    value={data.middle_initial}
                                    onChange={(e) => setData('middle_initial', e.target.value.toUpperCase().slice(0, 2))}
                                    autoComplete="middle-name"
                                    placeholder="M."
                                    maxLength={2}
                                    disabled={!isEditing}
                                    className={!isEditing ? 'cursor-default opacity-80' : undefined}
                                />
                                <InputError message={errors.middle_initial} />
                            </div>

                            <div className="grid gap-2">
                                <Label htmlFor="last_name">Last Name</Label>
                                <Input
                                    id="last_name"
                                    value={data.last_name}
                                    onChange={(e) => setData('last_name', e.target.value)}
                                    required
                                    autoComplete="family-name"
                                    placeholder="Last name"
                                    disabled={!isEditing}
                                    className={!isEditing ? 'cursor-default opacity-80' : undefined}
                                />
                                <InputError message={errors.last_name} />
                            </div>
                        </div>

                        <div className="grid gap-4 sm:grid-cols-2">
                            <div className="grid gap-2">
                                <Label htmlFor="email">Email Address</Label>
                                <Input
                                    id="email"
                                    type="email"
                                    value={data.email}
                                    onChange={(e) => setData('email', e.target.value)}
                                    required
                                    autoComplete="username"
                                    placeholder="Email address"
                                    disabled={!isEditing}
                                    className={!isEditing ? 'cursor-default opacity-80' : undefined}
                                />
                                <InputError message={errors.email} />
                            </div>

                            <div className="grid gap-2">
                                <Label htmlFor="cellphone_number">Cellphone Number</Label>
                                <Input
                                    id="cellphone_number"
                                    type="tel"
                                    value={data.cellphone_number ? formatCellphone(data.cellphone_number) : ''}
                                    onChange={(e) => {
                                        const raw = e.target.value.replace(/\D/g, '');
                                        // Limit to 12 digits total including country code (63 + 10 mobile digits)
                                        const limited = raw.slice(0, 12);
                                        setData('cellphone_number', limited ? formatCellphone(limited) : '');
                                    }}
                                    autoComplete="tel"
                                    placeholder="+63 9XX XXX YYYY"
                                    maxLength={16}
                                    disabled={!isEditing}
                                    className={!isEditing ? 'cursor-default opacity-80' : undefined}
                                />
                                <InputError message={errors.cellphone_number} />
                            </div>
                        </div>

                        <div className="grid gap-2 sm:col-span-2">
                            <Label>Delivery address</Label>
                            <div className="grid gap-4 sm:grid-cols-4">
                                <div className="grid gap-2 sm:col-span-2">
                                    <Label htmlFor="street">Street / House / Unit</Label>
                                    <Input
                                        id="street"
                                        value={street}
                                        onChange={(e) => setStreet(e.target.value)}
                                        autoComplete="street-address"
                                        placeholder="Street / house / unit"
                                        disabled={!isEditing}
                                        className={!isEditing ? 'cursor-default opacity-80' : undefined}
                                    />
                                    <InputError message={errors.address} />
                                </div>

                                <div className="grid gap-2 sm:col-span-2">
                                    <Label htmlFor="barangay">Barangay</Label>
                                    {barangayOptions.length > 0 ? (
                                        <select
                                            id="barangay"
                                            value={barangay}
                                            onChange={(e) => setBarangay(e.target.value)}
                                            autoComplete="address-level1"
                                            disabled={!isEditing}
                                            className={!isEditing ? 'cursor-default opacity-80' : undefined}
                                        >
                                            <option value="">Select a barangay</option>
                                            {barangayOptions.map((barangayOption) => (
                                                <option key={barangayOption.code} value={barangayOption.name}>
                                                    {barangayOption.name}
                                                </option>
                                            ))}
                                        </select>
                                    ) : (
                                        <Input
                                            id="barangay"
                                            value={barangay}
                                            onChange={(e) => setBarangay(e.target.value)}
                                            autoComplete="address-level1"
                                            placeholder="Barangay"
                                            disabled={!isEditing}
                                            className={!isEditing ? 'cursor-default opacity-80' : undefined}
                                        />
                                    )}
                                    <InputError message={errors.barangay} />
                                </div>

                                <div className="grid gap-2">
                                    <Label htmlFor="billing_city">City</Label>
                                    <select
                                        id="billing_city"
                                        value={data.billing_city}
                                        onChange={handleCityChange}
                                        autoComplete="address-level2"
                                        disabled={!isEditing}
                                        className={!isEditing ? 'cursor-default opacity-80' : undefined}
                                    >
                                        <option value="">Select a city</option>
                                        {NEGROS_CITIES.map((city) => (
                                            <option key={city.code} value={city.name}>
                                                {city.name}
                                            </option>
                                        ))}
                                        {extraCityOption && (
                                            <option value={extraCityOption}>{extraCityOption}</option>
                                        )}
                                    </select>
                                    <InputError message={errors.billing_city} />
                                </div>

                                <div className="grid gap-2">
                                    <Label htmlFor="billing_postal_code">Postal Code</Label>
                                    <Input
                                        id="billing_postal_code"
                                        value={data.billing_postal_code}
                                        onChange={(e) => setData('billing_postal_code', e.target.value)}
                                        autoComplete="postal-code"
                                        placeholder="6119"
                                        disabled={!isEditing}
                                        className={!isEditing ? 'cursor-default opacity-80' : undefined}
                                    />
                                    <InputError message={errors.billing_postal_code} />
                                </div>

                                <div className="grid gap-2">
                                    <Label htmlFor="billing_country">Country</Label>
                                    <select
                                        id="billing_country"
                                        value={data.billing_country}
                                        onChange={handleCountryChange}
                                        autoComplete="country"
                                        disabled={!isEditing}
                                        className={!isEditing ? 'cursor-default opacity-80' : undefined}
                                    >
                                        {countryOptions.map((c) => (
                                            <option key={c} value={c}>{c}</option>
                                        ))}
                                    </select>
                                    <InputError message={errors.billing_country} />
                                </div>
                            </div>
                        </div>

                        {hasSavedAddress && (
                            <div className="grid gap-2 sm:col-span-2">
                                <span className="text-sm font-semibold text-neutral-700">Saved delivery address</span>
                                <p className="text-muted-foreground text-sm">{savedAddressDisplay}</p>
                            </div>
                        )}

                        <div className="flex items-center gap-4">
                            {!isEditing ? (
                                <Button type="button" onClick={() => setIsEditing(true)}>
                                    Edit
                                </Button>
                            ) : (
                                <>
                                    <Button type="submit" disabled={processing}>
                                        Save changes
                                    </Button>
                                    <Button type="button" variant="outline" onClick={resetForm}>
                                        Cancel
                                    </Button>
                                </>
                            )}

                            {recentlySuccessful && <p className="text-sm text-neutral-600">Saved</p>}
                        </div>
                    </form>

                    {mustVerifyEmail && user.email_verified_at === null && (
                        <div>
                            <p className="mt-2 text-sm text-neutral-800">
                                Your email address is unverified.{' '}
                                <Link
                                    href={route('verification.send')}
                                    method="post"
                                    as="button"
                                    className="rounded-md text-sm text-neutral-600 underline hover:text-neutral-900"
                                >
                                    Click here to re-send the verification email.
                                </Link>
                            </p>

                            {status === 'verification-link-sent' && (
                                <div className="mt-2 text-sm font-medium text-green-600">
                                    A new verification link has been sent to your email address.
                                </div>
                            )}
                        </div>
                    )}

                    <SavedCheckoutAddressBanner customerProfile={customerProfile} />
                    <InlinePasswordForm />
                </div>
            </SettingsLayout>
        </AppLayout>
    );
}

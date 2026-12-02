import InputError from '@/components/input-error';
import AppLayout from '@/layouts/app-layout';
import { router, useForm } from '@inertiajs/react';
import { ArrowLeft, Loader2, Save, UserPlus } from 'lucide-react';
import { type ChangeEvent, type FormEventHandler, useCallback, useEffect, useState } from 'react';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { formatCellphone } from '@/utils/cellphone';
import { getBirthDateInputBounds, hasFourDigitBirthYear, preventManualBirthDateTyping } from '@/lib/birth-date';

interface RoleOption {
    id: number;
    role_name: string;
}

interface LocationOption {
    code: string;
    name: string;
    zip_code?: string | null;
}

interface UserCreateProps {
    roles: RoleOption[];
}

export default function UserCreate({ roles = [] }: UserCreateProps) {
    const birthDateBounds = getBirthDateInputBounds();
    const { data, setData, post, processing, errors } = useForm({
        name: '',
        email: '',
        password: '',
        password_confirmation: '',
        birth_date: '',
        age: '',
        cellphone_number: '',
        address: '',
        gender: '',
        role_id: '',
        province: '',
        city: '',
        barangay: '',
        street: '',
        zip_code: '',
        postal_code: '',
    });
    const [provinces, setProvinces] = useState<LocationOption[]>([]);
    const [cities, setCities] = useState<LocationOption[]>([]);
    const [barangays, setBarangays] = useState<LocationOption[]>([]);
    const [provinceCode, setProvinceCode] = useState('');
    const [cityCode, setCityCode] = useState('');
    const [barangayCode, setBarangayCode] = useState('');
    const [zipCode, setZipCode] = useState('');
    const [street, setStreet] = useState('');
    const [provinceLoading, setProvinceLoading] = useState(false);
    const [locationError, setLocationError] = useState<string | null>(null);

    const calculateAge = (dob: string): string => {
        if (!dob) return '';
        const birthDate = new Date(dob);
        const today = new Date();
        let calculatedAge = today.getFullYear() - birthDate.getFullYear();
        const monthDiff = today.getMonth() - birthDate.getMonth();

        if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
            calculatedAge--;
        }
        return calculatedAge >= 0 ? String(calculatedAge) : '';
    };

    const handleBirthDateChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const value = e.target.value;
        if (!hasFourDigitBirthYear(value)) {
            e.currentTarget.value = data.birth_date;
            return;
        }

        const computedAge = calculateAge(value);
        setData((prevData) => ({
            ...prevData,
            birth_date: value,
            age: computedAge,
        }));
    };

    const handleAddressChange = ({
        province,
        city,
        barangay,
        zip_code,
        street: streetValue,
    }: {
        province: string;
        city: string;
        barangay: string;
        zip_code: string;
        street: string;
    }) => {
        setData('province', province);
        setData('city', city);
        setData('barangay', barangay);
        setData('street', streetValue);
        setData('zip_code', zip_code);
        setData('postal_code', zip_code);
        setData(
            'address',
            [streetValue, barangay, city, province, zip_code].filter(Boolean).join(', '),
        );
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        post('/admin/user');
    };

    const locationsApi = '/api/locations';

    async function fetchJson<T>(url: string, signal?: AbortSignal): Promise<T> {
        const response = await fetch(url, { signal });
        if (!response.ok) {
            throw new Error(`Location service returned HTTP ${response.status}.`);
        }
        return response.json() as Promise<T>;
    }

    // Load provinces on mount.
    useEffect(() => {
        setProvinceLoading(true);
        setLocationError(null);
        setProvinces([]);
        setCities([]);
        setBarangays([]);
        setProvinceCode('');
        setCityCode('');
        setBarangayCode('');
        setZipCode('');
        setStreet('');
        setData('province', '');
        setData('city', '');
        setData('barangay', '');
        setData('street', '');
        setData('zip_code', '');
        setData('postal_code', '');
        setData('address', '');
        const controller = new AbortController();
        (async () => {
            try {
                const nextProvinces = await fetchJson<LocationOption[]>(
                    `${locationsApi}/provinces`,
                    controller.signal,
                );
                if (controller.signal.aborted) return;
                setProvinces(nextProvinces);
                setLocationError(null);
            } catch (error) {
                if (!controller.signal.aborted) {
                    setLocationError(
                        error instanceof Error
                            ? error.message
                            : 'Failed to load location options.',
                    );
                }
            } finally {
                if (!controller.signal.aborted) setProvinceLoading(false);
            }
        })();
        return () => controller.abort();
    }, []);

    // Load cities for the selected province.
    useEffect(() => {
        if (!provinceCode) {
            setCities([]);
            setCityCode('');
            setBarangays([]);
            setBarangayCode('');
            setZipCode('');
            setStreet('');
            setData('city', '');
            setData('barangay', '');
            setData('street', '');
            setData('zip_code', '');
            setData('postal_code', '');
            setData('address', '');
            return;
        }
        const controller = new AbortController();
        (async () => {
            try {
                const nextCities = await fetchJson<LocationOption[]>(
                    `${locationsApi}/provinces/${encodeURIComponent(provinceCode)}/cities`,
                    controller.signal,
                );
                if (controller.signal.aborted) return;
                setCities(nextCities);
            } catch (error) {
                if (!controller.signal.aborted) {
                    setLocationError(
                        error instanceof Error
                            ? error.message
                            : 'Failed to load cities.',
                    );
                }
            }
        })();
        return () => controller.abort();
    }, [provinceCode]);

    // Load barangays for the selected city.
    useEffect(() => {
        if (!cityCode) {
            setBarangays([]);
            setBarangayCode('');
            setZipCode('');
            setStreet('');
            setData('barangay', '');
            setData('street', '');
            setData('zip_code', '');
            setData('postal_code', '');
            setData('address', '');
            return;
        }
        const controller = new AbortController();
        (async () => {
            try {
                const nextBarangays = await fetchJson<LocationOption[]>(
                    `${locationsApi}/cities/${encodeURIComponent(cityCode)}/barangays`,
                    controller.signal,
                );
                if (controller.signal.aborted) return;
                setBarangays(nextBarangays);
            } catch (error) {
                if (!controller.signal.aborted) {
                    setLocationError(
                        error instanceof Error
                            ? error.message
                            : 'Failed to load barangays.',
                    );
                }
            }
        })();
        return () => controller.abort();
    }, [cityCode]);

    // Auto-fill the postal code / zip code from the selected city.
    useEffect(() => {
        if (!cityCode) return;
        const match = cities.find((c) => c.code === cityCode);
        if (!match || match.zip_code == null) return;
        setZipCode((current) => current || String(match.zip_code));
        setData('zip_code', String(match.zip_code));
        setData('postal_code', String(match.zip_code));
    }, [cityCode, cities]);

    const selectedProvince = provinces.find((p) => p.code === provinceCode)?.name ?? '';
    const selectedCity = cities.find((c) => c.code === cityCode)?.name ?? '';
    const selectedBarangay = barangays.find((b) => b.code === barangayCode)?.name ?? '';

    const notifyChange = useCallback(() => {
        handleAddressChange({
            street,
            province: selectedProvince,
            city: selectedCity,
            barangay: selectedBarangay,
            zip_code: zipCode,
        });
    }, [zipCode, street, selectedProvince, selectedCity, selectedBarangay]);

    return (
        <AppLayout
            breadcrumbs={[
                { title: 'Dashboard', href: '/dashboard' },
                { title: 'Users', href: '/admin/user' },
                { title: 'Create User', href: '/admin/user/create' },
            ]}
        >
            <div className="mx-auto w-full max-w-5xl flex-1 space-y-6 p-4 sm:p-6 lg:p-8">
                <div className="flex items-center gap-3">
                    <Button variant="outline" size="icon" className="h-9 w-9 shrink-0" onClick={() => router.get('/admin/user')}>
                        <ArrowLeft className="h-4 w-4" />
                    </Button>
                    <div>
                        <h1 className="flex items-center gap-2 text-2xl font-bold tracking-tight">
                            <UserPlus className="text-muted-foreground hidden h-6 w-6 sm:inline-block" />
                            Create User Account
                        </h1>
                        <p className="text-muted-foreground text-sm">Register account credentials and assign system roles.</p>
                    </div>
                </div>

                <Card className="w-full shadow-sm">
                    <form onSubmit={handleSubmit}>
                        <CardHeader>
                            <CardTitle className="text-xl">User Specifications</CardTitle>
                            <CardDescription>Selecting a birth date will automatically calculate and fill the user's age.</CardDescription>
                        </CardHeader>

                        <CardContent className="space-y-6">
                            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                                <div className="space-y-2">
                                    <Label htmlFor="name">
                                        Full Name <span className="text-destructive">*</span>
                                    </Label>
                                    <Input
                                        id="name"
                                        placeholder="John Doe"
                                        value={data.name}
                                        onChange={(e) => setData('name', e.target.value)}
                                    />
                                    <InputError message={errors.name} className="mt-1" />
                                </div>
                                <div className="space-y-2">
                                    <Label htmlFor="email">
                                        Email Address <span className="text-destructive">*</span>
                                    </Label>
                                    <Input
                                        id="email"
                                        type="email"
                                        placeholder="john@example.com"
                                        value={data.email}
                                        onChange={(e) => setData('email', e.target.value)}
                                    />
                                    <InputError message={errors.email} />
                                </div>
                            </div>

                            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                                <div className="space-y-2">
                                    <Label htmlFor="password">
                                        Password <span className="text-destructive">*</span>
                                    </Label>
                                    <Input
                                        id="password"
                                        type="password"
                                        placeholder="••••••••"
                                        value={data.password}
                                        onChange={(e) => setData('password', e.target.value)}
                                    />
                                    <InputError message={errors.password} />
                                </div>
                                <div className="space-y-2">
                                    <Label htmlFor="password_confirmation">
                                        Confirm Password <span className="text-destructive">*</span>
                                    </Label>
                                    <Input
                                        id="password_confirmation"
                                        type="password"
                                        placeholder="••••••••"
                                        value={data.password_confirmation}
                                        onChange={(e) => setData('password_confirmation', e.target.value)}
                                    />
                                    <InputError message={errors.password_confirmation} />
                                </div>
                            </div>

                            <div className="grid grid-cols-1 gap-6 md:grid-cols-4">
                                <div className="space-y-2">
                                    <Label>
                                        System Role <span className="text-destructive">*</span>
                                    </Label>
                                    <Select
                                        value={data.role_id}
                                        onValueChange={(val) => setData('role_id', val)}
                                    >
                                        <SelectTrigger>
                                            <SelectValue placeholder="Assign Role" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            {roles
                                                .filter((r) => r.role_name !== 'Delivery Rider')
                                                .map((r) => (
                                                    <SelectItem key={r.id} value={String(r.id)}>
                                                        {r.role_name}
                                                    </SelectItem>
                                                ))}
                                        </SelectContent>
                                    </Select>
                                    <InputError message={errors.role_id} />
                                </div>

                                <div className="space-y-2">
                                    <Label>
                                        Gender <span className="text-destructive">*</span>
                                    </Label>
                                    <Select
                                        value={data.gender}
                                        onValueChange={(val) => setData('gender', val)}
                                    >
                                        <SelectTrigger>
                                            <SelectValue placeholder="Select Gender" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="Male">Male</SelectItem>
                                            <SelectItem value="Female">Female</SelectItem>
                                            <SelectItem value="Prefer not to say">
                                                Prefer not to say
                                            </SelectItem>
                                        </SelectContent>
                                    </Select>
                                    <InputError message={errors.gender} />
                                </div>

                                <div className="space-y-2">
                                    <Label htmlFor="birth_date">Birth Date</Label>
                                    <Input
                                        id="birth_date"
                                        type="date"
                                        className="birth-date-input"
                                        min={birthDateBounds.min}
                                        max={birthDateBounds.max}
                                        value={data.birth_date}
                                        onKeyDown={preventManualBirthDateTyping}
                                        onPaste={(e) => e.preventDefault()}
                                        onDrop={(e) => e.preventDefault()}
                                        onChange={handleBirthDateChange}
                                    />
                                    <InputError message={errors.birth_date} />
                                </div>

                                <div className="space-y-2">
                                    <Label htmlFor="age">Age (Auto)</Label>
                                    <Input
                                        id="age"
                                        type="number"
                                        placeholder="Auto-calculated"
                                        value={data.age}
                                        readOnly
                                        className="bg-muted cursor-not-allowed"
                                    />
                                </div>
                            </div>

                            {/* Province / City / Barangay / Zip Code / Street */}
                            <div className="space-y-4">
                                <div className="grid gap-2 sm:grid-cols-2">
                                    <div className="grid gap-2">
                                        <Label htmlFor="shopee-province">Province</Label>
                                        <select
                                            id="shopee-province"
                                            value={provinceCode}
                                            disabled={
                                                provinceLoading || provinces.length === 0
                                            }
                                            onChange={(event) => {
                                                const selected = provinces.find(
                                                    (p) => p.code === event.target.value,
                                                );
                                                if (!selected) return;
                                                setProvinceCode(selected.code);
                                                setCityCode('');
                                                setBarangayCode('');
                                                setZipCode('');
                                                setStreet('');
                                                setCities([]);
                                                setBarangays([]);
                                                setData('city', '');
                                                setData('barangay', '');
                                                setData('street', '');
                                                setData('zip_code', '');
                                                setData('postal_code', '');
                                                setData('address', '');
                                                notifyChange();
                                            }}
                                            className="border-input bg-background text-foreground h-10 w-full rounded-md border px-3 text-sm disabled:opacity-50"
                                        >
                                            <option value="">Select province</option>
                                            {provinces.map((p) => (
                                                <option key={p.code} value={p.code}>
                                                    {p.name}
                                                </option>
                                            ))}
                                        </select>
                                        <InputError message={errors.province} />
                                    </div>
                                    <div className="grid gap-2">
                                        <Label htmlFor="shopee-city">City / Municipality</Label>
                                        <select
                                            id="shopee-city"
                                            value={cityCode}
                                            disabled={!provinceCode || cities.length === 0}
                                            onChange={(event) => {
                                                const selected = cities.find(
                                                    (c) => c.code === event.target.value,
                                                );
                                                if (!selected) return;
                                                setCityCode(selected.code);
                                                setBarangayCode('');
                                                setZipCode('');
                                                setStreet('');
                                                setBarangays([]);
                                                setData('barangay', '');
                                                setData('street', '');
                                                setData('zip_code', '');
                                                setData('postal_code', '');
                                                setData('address', '');
                                                notifyChange();
                                            }}
                                            className="border-input bg-background text-foreground h-10 w-full rounded-md border px-3 text-sm disabled:opacity-50"
                                        >
                                            <option value="">Select city</option>
                                            {cities.map((c) => (
                                                <option key={c.code} value={c.code}>
                                                    {c.name}
                                                </option>
                                            ))}
                                        </select>
                                        <InputError message={errors.city} />
                                    </div>
                                </div>
                                <div className="grid gap-2 sm:grid-cols-2">
                                    <div className="grid gap-2">
                                        <Label htmlFor="shopee-barangay">Barangay</Label>
                                        <select
                                            id="shopee-barangay"
                                            value={barangayCode}
                                            disabled={!cityCode || barangays.length === 0}
                                            onChange={(event) => {
                                                const selected = barangays.find(
                                                    (b) => b.code === event.target.value,
                                                );
                                                if (!selected) return;
                                                setBarangayCode(selected.code);
                                                setStreet('');
                                                setData('street', '');
                                                setData('address', '');
                                                notifyChange();
                                            }}
                                            className="border-input bg-background text-foreground h-10 w-full rounded-md border px-3 text-sm disabled:opacity-50"
                                        >
                                            <option value="">Select barangay</option>
                                            {barangays.map((b) => (
                                                <option key={b.code} value={b.code}>
                                                    {b.name}
                                                </option>
                                            ))}
                                        </select>
                                        <InputError message={errors.barangay} />
                                    </div>
                                    <div className="grid gap-2">
                                        <Label htmlFor="shopee-zip">Zip Code</Label>
                                        <Input
                                            id="shopee-zip"
                                            value={zipCode}
                                            onChange={(event) => {
                                                setZipCode(event.target.value);
                                                setData('zip_code', event.target.value);
                                                setData('postal_code', event.target.value);
                                                notifyChange();
                                            }}
                                            placeholder="e.g. 6119"
                                            className="h-10 w-full"
                                        />
                                        <InputError message={errors.postal_code} />
                                    </div>
                                </div>
                                <div className="grid gap-2 sm:grid-cols-2">
                                    <div className="sm:col-span-2 grid gap-2">
                                        <Label htmlFor="shopee-street">Street / House / Unit</Label>
                                        <Input
                                            id="shopee-street"
                                            value={street}
                                            onChange={(event) => {
                                                setStreet(event.target.value);
                                                setData('street', event.target.value);
                                                notifyChange();
                                            }}
                                            placeholder="e.g. 123 J. Rizal St., Unit 5B"
                                            className="h-10 w-full"
                                        />
                                        <InputError message={errors.street} />
                                    </div>
                                </div>
                                {provinceLoading && (
                                    <p className="text-muted-foreground text-xs">
                                        Loading location options…
                                    </p>
                                )}
                                {locationError && (
                                    <p role="alert" className="text-destructive text-xs">
                                        {locationError}
                                    </p>
                                )}
                                <p className="text-muted-foreground text-xs">
                                    Pick your province, city, and barangay, then type your street. Your
                                    zip code fills in automatically from the selected city.
                                </p>
                            </div>

                            <div className="space-y-2">
                                <Label htmlFor="cellphone_number">Cellphone Number</Label>
                                <Input
                                    id="cellphone_number"
                                    type="tel"
                                    value={
                                        data.cellphone_number
                                            ? formatCellphone(data.cellphone_number)
                                            : ''
                                    }
                                    onChange={(event) => {
                                        const raw = event.target.value.replace(/\D/g, '');
                                        const limited = raw.slice(0, 12);
                                        setData(
                                            'cellphone_number',
                                            limited ? formatCellphone(limited) : '',
                                        );
                                    }}
                                    placeholder="+63 9XX XXX YYYY"
                                    maxLength={16}
                                />
                                <InputError message={errors.cellphone_number} />
                            </div>
                        </CardContent>

                        <CardFooter className="bg-muted/10 flex justify-end gap-3 border-t px-6 py-4">
                            <Button type="button" variant="outline" onClick={() => router.get('/admin/user')}>
                                Cancel
                            </Button>
                            <Button type="submit" disabled={processing} className="gap-2">
                                {processing ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                                Save User
                            </Button>
                        </CardFooter>
                    </form>
                </Card>
            </div>
        </AppLayout>
    );
}

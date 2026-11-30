import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { type SharedData } from '@/types';
import { formatCellphone } from '@/utils/cellphone';
import { Head, Link, useForm, usePage } from '@inertiajs/react';
import {
    type ChangeEvent,
    type FormEventHandler,
    useCallback,
    useEffect,
    useState,
} from 'react';

type LocationOption = {
    code: string;
    name: string;
    zip_code?: string | null;
};

interface ShopeeAddressFormProps {
    province: string;
    city: string;
    barangay: string;
    zip_code: string;
    street: string;
    onChange: (next: {
        street: string;
        province: string;
        city: string;
        barangay: string;
        zip_code: string;
    }) => void;
    error?: string | null;
    provinceError?: string | null;
    cityError?: string | null;
    barangayError?: string | null;
    zipCodeError?: string | null;
    streetError?: string | null;
    disabled?: boolean;
}

interface ProfileForm {
    [key: string]: string | number | null;
    birth_date: string;
    address: string;
    cellphone_number: string;
    postal_code: string;
    province: string;
    city: string;
    barangay: string;
    street: string;
    zip_code: string;
}

function toTitleCase(value: string): string {
    return value
        .split(' ')
        .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
        .join(' ');
}

function latestAllowedBirthDate(minimumAgeYears: number): string {
    const today = new Date();
    const latest = new Date(
        today.getFullYear() - minimumAgeYears,
        today.getMonth(),
        today.getDate(),
    );
    if (latest.getMonth() !== today.getMonth()) {
        latest.setDate(0);
    }
    return formatLocalDate(latest);
}

function formatLocalDate(date: Date): string {
    const year = String(date.getFullYear()).padStart(4, '0');
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');

    return `${year}-${month}-${day}`;
}

export default function CompleteProfile({ sessionData }: { sessionData?: Record<string, unknown> }) {
    const { auth } = usePage<SharedData>().props;
    // Strict minimum age of 18 for every user, regardless of role.
    const maxBirthDate = latestAllowedBirthDate(18);

    const sessionFormData = sessionData as Partial<ProfileForm> | undefined;

    // The address column stores a JSON object (street, barangay, city,
    // province). Parse it once so both the form fields and the location
    // picker are seeded from the same source, keeping every required field
    // bound in useForm data before post().
    const initialAddress = sessionFormData?.address ?? auth?.user?.address ?? '';
    let initialProvince = '';
    let initialCity = '';
    let initialBarangay = '';
    let initialStreet = '';
    try {
        const parsed = JSON.parse(initialAddress);
        if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
            initialProvince = String(parsed.province ?? '');
            initialCity = String(parsed.city ?? '');
            initialBarangay = String(parsed.barangay ?? '');
            initialStreet = String(parsed.street ?? '');
        }
    } catch {
        // Legacy or plain-text address: nothing to preselect.
    }

    const initialPostalCode =
        sessionFormData?.postal_code ?? auth?.user?.billing_postal_code ?? '';

    const { data, setData, post, processing, errors } = useForm<ProfileForm>({
        birth_date: sessionFormData?.birth_date ?? auth?.user?.birth_date ?? '',
        address: sessionFormData?.address ?? auth?.user?.address ?? '',
        cellphone_number:
            sessionFormData?.cellphone_number ?? auth?.user?.cellphone_number ?? '',
        postal_code: initialPostalCode,
        province: sessionFormData?.province ?? initialProvince,
        city: sessionFormData?.city ?? initialCity,
        barangay: sessionFormData?.barangay ?? initialBarangay,
        street: sessionFormData?.street ?? initialStreet,
        zip_code: initialPostalCode,
    });

    // Inline guard: the date input is capped at maxBirthDate, but surface a
    // clear error if an under-18 date is submitted anyway (e.g. pre-filled data).
    const underageBirthDate =
        data.birth_date !== '' && data.birth_date > maxBirthDate;

    const submit: FormEventHandler = (event) => {
        event.preventDefault();
        post(route('profile.complete.update'), {
            onSuccess: () => {
                // The controller redirects to the shop route on completion;
                // Inertia follows that redirect automatically.
            },
        });
    };

    const handleBirthDateChange = (event: ChangeEvent<HTMLInputElement>) => {
        setData('birth_date', event.target.value);
    };

    const handleAddressChange = ({
        province,
        city,
        barangay,
        zip_code,
        street,
    }: {
        province: string;
        city: string;
        barangay: string;
        zip_code: string;
        street: string;
    }) => {
        setData('postal_code', zip_code);
        setData('zip_code', zip_code);
        setData('province', province);
        setData('city', city);
        setData('barangay', barangay);
        setData('street', street);
        setData(
            'address',
            JSON.stringify({
                street,
                barangay,
                city,
                province,
                region: '',
                country: 'Philippines',
            }),
        );
    };

    return (
        <>
            <Head title="Complete your profile | LS Dolocab" />

            <main className="min-h-screen bg-black px-4 py-6 text-white sm:px-6 lg:px-8">
                <div className="mx-auto w-full max-w-screen-2xl rounded-2xl border border-white/10 bg-[#0b0b0b] p-5 shadow-2xl sm:p-8">
                    <div className="flex items-start justify-between gap-6">
                        <div>
                            <p className="text-xs font-bold tracking-[0.25em] text-gray-500 uppercase">
                                Account setup
                            </p>
                            <h1 className="mt-3 text-3xl font-black">Complete your profile</h1>
                            <p className="mt-3 text-sm leading-6 text-gray-400">
                                Hi {toTitleCase(auth?.user?.name ?? '')}, add your birth date and address to continue to your dashboard. Your age will be calculated from your birth date.
                            </p>
                        </div>
                        <Link
                            href={route('logout')}
                            method="post"
                            as="button"
                            className="shrink-0 text-sm font-medium text-gray-400 hover:text-white"
                        >
                            Log out
                        </Link>
                    </div>

                    <form onSubmit={submit} className="mt-8 space-y-8">
                        <div className="grid gap-2 sm:grid-cols-2">
                            <div className="grid gap-2">
                                <Label htmlFor="birth_date">Birth date</Label>
                                <Input
                                    id="birth_date"
                                    type="date"
                                    min="1900-01-01"
                                    max={maxBirthDate}
                                    value={data.birth_date}
                                    onChange={handleBirthDateChange}
                                    required
                                    disabled={processing}
                                    className="birth-date-input h-10 border-white/10 bg-[#171717] text-white"
                                />
                                <InputError
                                    message={
                                        errors.birth_date ??
                                        (underageBirthDate
                                            ? 'You must be at least 18 years old.'
                                            : undefined)
                                    }
                                />
                            </div>

                            <div className="grid gap-2">
                                <Label htmlFor="cellphone_number">Cellphone Number</Label>
                                <Input
                                    id="cellphone_number"
                                    type="tel"
                                    required
                                    value={
                                        data.cellphone_number
                                            ? formatCellphone(data.cellphone_number)
                                            : ''
                                    }
                                    onChange={(event) => {
                                        const raw = event.target.value.replace(/\D/g, '');
                                        // Limit to 12 digits total including country code (63 + 10 mobile digits)
                                        const limited = raw.slice(0, 12);
                                        setData('cellphone_number', limited
                                            ? formatCellphone(limited)
                                            : '');
                                    }}
                                    disabled={processing}
                                    placeholder="+63 9XX XXX YYYY"
                                    className="h-10 border-white/10 bg-[#171717] text-white"
                                    maxLength={16}
                                />
                                <InputError message={errors.cellphone_number} />
                            </div>
                        </div>

                        <ShopeeAddressForm
                            province={data.province}
                            city={data.city}
                            barangay={data.barangay}
                            zip_code={data.zip_code}
                            street={data.street}
                            onChange={handleAddressChange}
                            error={errors.address}
                            provinceError={errors.province}
                            cityError={errors.city}
                            barangayError={errors.barangay}
                            zipCodeError={errors.postal_code}
                            streetError={errors.street}
                            disabled={processing}
                        />
                        <div className="flex justify-end">
                            <Button
                                type="submit"
                                disabled={processing}
                                className="h-10 w-auto bg-white px-6 font-bold text-black hover:bg-gray-200"
                            >
                                {processing ? 'Saving...' : 'Save'}
                            </Button>
                        </div>
                    </form>
                </div>
            </main>
        </>
    );
}

const locationsApi = '/api/locations';

async function fetchJson<T>(url: string, signal?: AbortSignal): Promise<T> {
    const response = await fetch(url, { signal });
    if (!response.ok) {
        throw new Error(`Location service returned HTTP ${response.status}.`);
    }
    return response.json() as Promise<T>;
}

function ShopeeAddressForm({
    province: initialProvince,
    city: initialCity,
    barangay: initialBarangay,
    zip_code: initialZipCode,
    street: initialStreet,
    onChange,
    error,
    provinceError,
    cityError,
    barangayError,
    zipCodeError,
    streetError,
    disabled = false,
}: ShopeeAddressFormProps) {
    const [provinces, setProvinces] = useState<LocationOption[]>([]);
    const [cities, setCities] = useState<LocationOption[]>([]);
    const [barangays, setBarangays] = useState<LocationOption[]>([]);
    const [provinceCode, setProvinceCode] = useState('');
    const [cityCode, setCityCode] = useState('');
    const [barangayCode, setBarangayCode] = useState('');
    const [zipCode, setZipCode] = useState(initialZipCode ?? '');
    const [street, setStreet] = useState(initialStreet);
    const [provinceLoading, setProvinceLoading] = useState(false);
    const [locationError, setLocationError] = useState<string | null>(null);

    const selectedProvince = provinces.find((p) => p.code === provinceCode)?.name ?? '';
    const selectedCity = cities.find((c) => c.code === cityCode)?.name ?? '';
    const selectedBarangay = barangays.find((b) => b.code === barangayCode)?.name ?? '';

    const notifyChange = useCallback(() => {
        onChange({
            street,
            province: selectedProvince,
            city: selectedCity,
            barangay: selectedBarangay,
            zip_code: zipCode,
        });
    }, [zipCode, street, onChange, selectedProvince, selectedCity, selectedBarangay]);

    // Load provinces on mount. Cities and barangays are loaded for the
    // selected province/city once their option lists are ready.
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

    // Preselect saved province once its list loads (case-insensitive).
    // Selecting a province triggers loading its cities via the provinceCode effect below.
    useEffect(() => {
        if (!initialProvince || provinceCode) return;
        const match = provinces.find(
            (p) => p.name.toLowerCase() === initialProvince.toLowerCase(),
        );
        if (match) {
            setProvinceCode(match.code);
            setCityCode('');
            setBarangayCode('');
            setZipCode('');
            setCities([]);
            setBarangays([]);
        }
    }, [provinces, initialProvince, provinceCode]);

    // Load cities for the selected province (GET /api/locations/provinces/{code}/cities).
    useEffect(() => {
        if (!provinceCode) {
            setCities([]);
            setCityCode('');
            setBarangays([]);
            setBarangayCode('');
            setZipCode('');
            return;
        }
        const controller = new AbortController();
        (async () => {
            try {
                const nextCities = await fetchJson<LocationOption[]>(
                    `${locationsApi}/provinces/${encodeURIComponent(
                        provinceCode,
                    )}/cities`,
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

    // Preselect saved city once its list loads (case-insensitive).
    useEffect(() => {
        if (!initialCity || cityCode) return;
        const match = cities.find(
            (c) => c.name.toLowerCase() === initialCity.toLowerCase(),
        );
        if (match) {
            setCityCode(match.code);
            setBarangayCode('');
            setZipCode('');
            setBarangays([]);
        }
    }, [cities, initialCity, cityCode]);

    // Load barangays for the selected city (GET /api/locations/cities/{code}/barangays).
    useEffect(() => {
        if (!cityCode) {
            setBarangays([]);
            setBarangayCode('');
            return;
        }
        const controller = new AbortController();
        (async () => {
            try {
                const nextBarangays = await fetchJson<LocationOption[]>(
                    `${locationsApi}/cities/${encodeURIComponent(
                        cityCode,
                    )}/barangays`,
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

    // Preselect saved barangay once its list loads (case-insensitive).
    useEffect(() => {
        if (!initialBarangay || barangayCode) return;
        const match = barangays.find(
            (b) => b.name.toLowerCase() === initialBarangay.toLowerCase(),
        );
        if (match) setBarangayCode(match.code);
    }, [barangays, initialBarangay, barangayCode]);

    // Auto-fill the postal code from the selected city (the locations API
    // returns each city's zip code). Only fills in when the zip code is
    // empty so a manually typed or pre-saved value is never clobbered.
    useEffect(() => {
        if (!cityCode) return;
        const match = cities.find((c) => c.code === cityCode);
        if (!match || match.zip_code == null) return;
        setZipCode((current) => current || String(match.zip_code));
    }, [cityCode, cities]);

    function handleZipChange(value: string) {
        setZipCode(value);
        notifyChange();
    }

    function handleStreetChange(value: string) {
        setStreet(value);
        notifyChange();
    }

    return (
        <>
            <div className="space-y-4">
                <div className="grid gap-2 sm:grid-cols-2">
                    <div className="grid gap-2">
                        <Label htmlFor="shopee-province">Province</Label>
                        <select
                            id="shopee-province"
                            value={provinceCode}
                            disabled={
                                disabled ||
                                provinceLoading ||
                                provinces.length === 0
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
                                setCities([]);
                                setBarangays([]);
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
                        <InputError message={provinceError ?? undefined} />
                    </div>
                    <div className="grid gap-2">
                        <Label htmlFor="shopee-city">City / Municipality</Label>
                        <select
                            id="shopee-city"
                            value={cityCode}
                            disabled={
                                disabled || !provinceCode || cities.length === 0
                            }
                            onChange={(event) => {
                                const selected = cities.find(
                                    (c) => c.code === event.target.value,
                                );
                                if (!selected) return;
                                setCityCode(selected.code);
                                setBarangayCode('');
                                setBarangays([]);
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
                        <InputError message={cityError ?? undefined} />
                    </div>
                </div>
                <div className="grid gap-2 sm:grid-cols-2">
                    <div className="grid gap-2">
                        <Label htmlFor="shopee-barangay">Barangay</Label>
                        <select
                            id="shopee-barangay"
                            value={barangayCode}
                            disabled={
                                disabled || !cityCode || barangays.length === 0
                            }
                            onChange={(event) => {
                                const selected = barangays.find(
                                    (b) => b.code === event.target.value,
                                );
                                if (!selected) return;
                                setBarangayCode(selected.code);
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
                        <InputError message={barangayError ?? undefined} />
                    </div>
                    <div className="grid gap-2">
                        <Label htmlFor="shopee-zip">Zip Code</Label>
                        <Input
                            id="shopee-zip"
                            value={zipCode}
                            disabled={disabled}
                            onChange={(event) => handleZipChange(event.target.value)}
                            placeholder="e.g. 6119"
                            className="h-10 w-full"
                        />
                        <InputError message={zipCodeError ?? undefined} />
                    </div>
                </div>
                <div className="grid gap-2 sm:grid-cols-2">
                    <div className="sm:col-span-2 grid gap-2">
                        <Label htmlFor="shopee-street">Street / House / Unit</Label>
                        <Input
                            id="shopee-street"
                            value={street}
                            disabled={disabled}
                            onChange={(event) => handleStreetChange(event.target.value)}
                            placeholder="e.g. 123 J. Rizal St., Unit 5B"
                            className="h-10 w-full"
                        />
                        <InputError message={streetError ?? undefined} />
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
                {error && (
                    <p role="alert" className="text-destructive text-xs">{error}</p>
                )}
                <p className="text-muted-foreground text-xs">
                    Pick your province, city, and barangay, then type your street. Your zip code fills in
                    automatically from the selected city.
                </p>
            </div>
        </>
    );
}

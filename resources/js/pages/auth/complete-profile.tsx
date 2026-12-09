import InputError from '@/components/input-error';
import { type SharedData } from '@/types';
import { formatCellphone } from '@/utils/cellphone';
import { Head, Link, useForm, usePage } from '@inertiajs/react';
import {
    Building2,
    Calendar,
    Home,
    LoaderCircle,
    LogOut,
    MapPin,
    Navigation,
    Phone,
    ShieldCheck,
} from 'lucide-react';
import {
    type ChangeEvent,
    type FormEventHandler,
    useCallback,
    useEffect,
    useRef,
    useState,
} from 'react';
import AppLogoIcon from '@/components/app-logo-icon';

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
        isLocationReady: boolean;
    }) => void;
    error?: string | null;
    provinceError?: string | null;
    cityError?: string | null;
    barangayError?: string | null;
    zipCodeError?: string | null;
    streetError?: string | null;
    disabled?: boolean;
}

type ProfileForm = {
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
};

function toTitleCase(value: string): string {
    return value
        .split(' ')
        .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
        .join(' ');
}

function normalizeLocationName(value: string): string {
    return value.trim().replace(/\s+/g, ' ').toLowerCase();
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
    const maxBirthDate = latestAllowedBirthDate(18);

    const sessionFormData = sessionData as Partial<ProfileForm> | undefined;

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

    const [isLocationReady, setIsLocationReady] = useState(false);
    const [clientAddressError, setClientAddressError] = useState<string | null>(null);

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

    const underageBirthDate =
        data.birth_date !== '' && data.birth_date > maxBirthDate;

    const handleAddressChange = useCallback(
        ({
            province,
            city,
            barangay,
            zip_code,
            street,
            isLocationReady: ready,
        }: {
            province: string;
            city: string;
            barangay: string;
            zip_code: string;
            street: string;
            isLocationReady: boolean;
        }) => {
            setIsLocationReady(ready);
            if (ready) {
                setClientAddressError(null);
            }
            setData((prev) => ({
                ...prev,
                postal_code: zip_code,
                zip_code,
                province,
                city,
                barangay,
                street,
                address: JSON.stringify({
                    street: street.trim(),
                    barangay,
                    city,
                    province,
                    region: '',
                    country: 'Philippines',
                }),
            }));
        },
        [setData],
    );

    const submit: FormEventHandler = (event) => {
        event.preventDefault();

        if (!isLocationReady || !data.province || !data.city || !data.barangay) {
            setClientAddressError(
                'Please select a valid province, city/municipality, and barangay from the dropdown lists before saving.',
            );
            return;
        }

        setClientAddressError(null);
        post(route('profile.complete.update'), {
            onSuccess: () => {
                // Inertia follows the redirect automatically.
            },
        });
    };

    const handleBirthDateChange = (event: ChangeEvent<HTMLInputElement>) => {
        setData('birth_date', event.target.value);
    };

    const firstName = toTitleCase((auth?.user?.name ?? '').split(' ')[0] || '');

    return (
        <>
            <Head title="Complete your profile | LS Dolocab" />

            <div className="relative flex min-h-[100dvh] flex-col justify-between bg-[#09090B] font-sans text-white selection:bg-white selection:text-black">
                {/* Ambient Studio Lighting */}
                <div className="pointer-events-none fixed inset-0 overflow-hidden">
                    <div className="absolute -top-32 left-1/4 h-[28rem] w-[28rem] rounded-full bg-white/[0.04] blur-[140px]" />
                    <div className="absolute right-1/4 -bottom-32 h-[28rem] w-[28rem] rounded-full bg-neutral-400/[0.04] blur-[140px]" />
                </div>

                {/* Top Navigation Bar */}
                <header className="relative z-10 mx-auto flex w-full max-w-6xl items-center justify-between px-4 py-5 sm:px-8 sm:py-7">
                    <Link href="/" className="group flex items-center gap-3">
                        <div className="flex h-10 w-10 items-center justify-center rounded-full bg-white text-sm font-black tracking-tight text-black shadow-md transition-transform group-hover:scale-105">
                            <AppLogoIcon className="h-full w-full object-contain" />
                        </div>
                        <span className="text-lg font-extrabold tracking-[0.2em] text-white uppercase sm:text-xl">
                            Dolocab
                        </span>
                    </Link>

                    <Link
                        href={route('logout')}
                        method="post"
                        as="button"
                        className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.03] px-4 py-2 text-xs font-medium text-neutral-300 transition hover:border-white/25 hover:bg-white/10 hover:text-white sm:text-sm"
                    >
                        <LogOut className="h-3.5 w-3.5" />
                        <span>Log out</span>
                    </Link>
                </header>

                {/* Main Centered Split Card */}
                <main className="relative z-10 mx-auto flex w-full max-w-6xl flex-1 items-center justify-center px-4 py-4 sm:px-8 sm:py-8">
                    <div className="grid w-full max-w-5xl overflow-hidden rounded-3xl border border-white/12 bg-[#111113] shadow-[0_32px_80px_-20px_rgba(0,0,0,0.9)] lg:grid-cols-12">
                        {/* Left Panel: Editorial Showcase + Vertical Seam Tab */}
                        <div className="relative hidden min-h-[680px] flex-col justify-between overflow-hidden bg-[#0D0D0F] p-11 lg:col-span-5 lg:flex">
                            <img
                                src="https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=1200&q=90"
                                alt="Featured footwear"
                                className="pointer-events-none absolute inset-0 h-full w-full scale-105 object-cover object-left opacity-30 grayscale contrast-125"
                            />
                            <div className="pointer-events-none absolute inset-0 bg-gradient-to-tr from-black via-black/75 to-black/30" />
                            <div className="pointer-events-none absolute inset-y-0 right-0 w-24 bg-gradient-to-l from-black/85 to-transparent" />

                            {/* Top Badge */}
                            <div className="relative z-10">
                                <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-black/50 px-4 py-1.5 text-[11px] font-semibold tracking-[0.22em] text-neutral-200 uppercase backdrop-blur-md">
                                    <span className="h-1.5 w-1.5 rounded-full bg-white" />
                                    Account Setup
                                </span>
                            </div>

                            {/* Vertical Seam Active Step Pill */}
                            <div className="absolute top-1/2 right-0 z-20 flex -translate-y-1/2 flex-col items-end gap-2">
                                <span className="cursor-default rounded-l-full bg-white py-3.5 pr-6 pl-8 text-xs font-extrabold tracking-[0.2em] text-black uppercase shadow-[-8px_8px_24px_rgba(0,0,0,0.45)]">
                                    Profile
                                </span>
                            </div>

                            {/* Bottom Editorial Typography */}
                            <div className="relative z-10 pr-10">
                                <h1 className="text-3xl leading-[1.15] font-extrabold tracking-tight text-white xl:text-4xl">
                                    Almost Ready,
                                    <span className="mt-1 block text-neutral-400">
                                        {firstName || 'Welcome'}.
                                    </span>
                                </h1>
                                <p className="mt-4 text-sm leading-relaxed text-neutral-400">
                                    Add your birth date, contact number, and Philippine delivery address to unlock seamless storefront checkout.
                                </p>
                                <div className="mt-6 flex items-center gap-2.5 text-xs text-neutral-400">
                                    <ShieldCheck className="h-4 w-4 shrink-0 text-white" />
                                    <span>18+ age verification &amp; verified shipping details</span>
                                </div>
                            </div>
                        </div>

                        {/* Right Panel: Pure White Form Surface */}
                        <div className="flex flex-col justify-between bg-white px-6 py-8 text-neutral-900 sm:px-10 sm:py-10 lg:col-span-7 lg:px-12 lg:py-11">
                            {/* Mobile Step Badge */}
                            <div className="mb-5 flex items-center justify-center lg:hidden">
                                <span className="inline-flex items-center gap-2 rounded-full bg-neutral-100 px-4 py-1.5 text-[11px] font-extrabold tracking-[0.18em] text-neutral-800 uppercase">
                                    <span className="h-1.5 w-1.5 rounded-full bg-black" />
                                    Step 2 of 2 · Profile Setup
                                </span>
                            </div>

                            {/* Centered Header */}
                            <div className="flex flex-col items-center text-center">
                                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-black text-base font-black tracking-tight text-white shadow-md">
                                    <AppLogoIcon className="h-full w-full object-contain" />
                                </div>
                                <h2 className="mt-3.5 text-2xl font-extrabold tracking-tight text-neutral-950 sm:text-3xl">
                                    Complete Your Profile
                                </h2>
                                <p className="mt-1.5 max-w-md text-xs leading-relaxed text-neutral-500 sm:text-sm">
                                    Hi <span className="font-semibold text-neutral-800">{toTitleCase(auth?.user?.name ?? '')}</span>, add your birth date and delivery address to continue to the shop.
                                </p>
                            </div>

                            {/* Form */}
                            <form onSubmit={submit} className="mt-7 flex flex-col gap-5">
                                {/* Personal Details Row */}
                                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                    {/* Birth Date */}
                                    <div>
                                        <label
                                            htmlFor="birth_date"
                                            className="mb-1.5 block text-[11px] font-bold tracking-[0.14em] text-neutral-500 uppercase"
                                        >
                                            Birth Date
                                        </label>
                                        <div className="group flex items-center gap-3 rounded-xl border border-neutral-200 bg-neutral-50/70 px-3.5 py-2.5 transition-all focus-within:border-black focus-within:bg-white focus-within:ring-2 focus-within:ring-black/10">
                                            <Calendar className="h-4 w-4 shrink-0 text-neutral-400 transition-colors group-focus-within:text-black" />
                                            <input
                                                id="birth_date"
                                                type="date"
                                                min="1900-01-01"
                                                max={maxBirthDate}
                                                value={data.birth_date}
                                                onChange={handleBirthDateChange}
                                                required
                                                disabled={processing}
                                                className="w-full border-0 bg-transparent p-0 text-base text-neutral-900 focus:ring-0 focus:outline-none sm:text-sm"
                                            />
                                        </div>
                                        <InputError
                                            className="mt-1 text-xs"
                                            message={
                                                errors.birth_date ??
                                                (underageBirthDate
                                                    ? 'You must be at least 18 years old.'
                                                    : undefined)
                                            }
                                        />
                                    </div>

                                    {/* Cellphone Number */}
                                    <div>
                                        <label
                                            htmlFor="cellphone_number"
                                            className="mb-1.5 block text-[11px] font-bold tracking-[0.14em] text-neutral-500 uppercase"
                                        >
                                            Cellphone Number
                                        </label>
                                        <div className="group flex items-center gap-3 rounded-xl border border-neutral-200 bg-neutral-50/70 px-3.5 py-2.5 transition-all focus-within:border-black focus-within:bg-white focus-within:ring-2 focus-within:ring-black/10">
                                            <Phone className="h-4 w-4 shrink-0 text-neutral-400 transition-colors group-focus-within:text-black" />
                                            <input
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
                                                    const limited = raw.slice(0, 12);
                                                    setData(
                                                        'cellphone_number',
                                                        limited ? formatCellphone(limited) : '',
                                                    );
                                                }}
                                                disabled={processing}
                                                placeholder="+63 9XX XXX YYYY"
                                                maxLength={16}
                                                className="w-full border-0 bg-transparent p-0 text-base text-neutral-900 placeholder:text-neutral-400 focus:ring-0 focus:outline-none sm:text-sm"
                                            />
                                        </div>
                                        <InputError message={errors.cellphone_number} className="mt-1 text-xs" />
                                    </div>
                                </div>

                                {/* Cascading Address Form */}
                                <ShopeeAddressForm
                                    province={data.province}
                                    city={data.city}
                                    barangay={data.barangay}
                                    zip_code={data.zip_code}
                                    street={data.street}
                                    onChange={handleAddressChange}
                                    error={clientAddressError ?? errors.address}
                                    provinceError={errors.province}
                                    cityError={errors.city}
                                    barangayError={errors.barangay}
                                    zipCodeError={errors.postal_code}
                                    streetError={errors.street}
                                    disabled={processing}
                                />

                                {/* Submit CTA */}
                                <button
                                    type="submit"
                                    disabled={processing || !isLocationReady}
                                    className="mt-2 inline-flex h-12 w-full items-center justify-center rounded-full bg-black px-8 text-xs font-extrabold tracking-[0.18em] text-white uppercase shadow-md transition hover:bg-neutral-800 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-50"
                                >
                                    {processing ? (
                                        <>
                                            <LoaderCircle className="mr-2 h-4 w-4 animate-spin" />
                                            Saving Profile...
                                        </>
                                    ) : (
                                        'Save & Continue to Shop'
                                    )}
                                </button>
                            </form>
                        </div>
                    </div>
                </main>
            </div>
        </>
    );
}

const locationsApi = '/api/locations';
const locationMemoryCache = new Map<string, LocationOption[]>();

async function fetchLocations(url: string, signal?: AbortSignal): Promise<LocationOption[]> {
    const cached = locationMemoryCache.get(url);
    if (cached) {
        return cached;
    }

    const response = await fetch(url, { signal });
    if (!response.ok) {
        throw new Error(`Location service returned HTTP ${response.status}.`);
    }

    const json = (await response.json()) as LocationOption[];
    const normalized = Array.isArray(json) ? json : [];
    if (normalized.length > 0) {
        locationMemoryCache.set(url, normalized);
    }
    return normalized;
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
    const [cityLoading, setCityLoading] = useState(false);
    const [barangayLoading, setBarangayLoading] = useState(false);
    const [locationError, setLocationError] = useState<string | null>(null);

    // Keep initial values in refs so updating parent form state NEVER re-triggers API fetches
    const initialProvinceRef = useRef(initialProvince);
    const initialCityRef = useRef(initialCity);
    const initialBarangayRef = useRef(initialBarangay);

    const didPreselectProvince = useRef(false);
    const didPreselectCity = useRef(false);
    const didPreselectBarangay = useRef(false);

    const matchedProvince = provinces.find((p) => p.code === provinceCode) ?? null;
    const matchedCity = cities.find((c) => c.code === cityCode) ?? null;
    const matchedBarangay = barangays.find((b) => b.code === barangayCode) ?? null;

    const selectedProvince = matchedProvince?.name ?? '';
    const selectedCity = matchedCity?.name ?? '';
    const selectedBarangay = matchedBarangay?.name ?? '';

    const isLocationReady =
        !provinceLoading &&
        !cityLoading &&
        !barangayLoading &&
        Boolean(selectedProvince && selectedCity && selectedBarangay);

    useEffect(() => {
        onChange({
            street,
            province: selectedProvince,
            city: selectedCity,
            barangay: selectedBarangay,
            zip_code: zipCode.trim(),
            isLocationReady,
        });
    }, [
        street,
        selectedProvince,
        selectedCity,
        selectedBarangay,
        zipCode,
        isLocationReady,
        onChange,
    ]);

    // 1. Load provinces once on mount.
    useEffect(() => {
        const url = `${locationsApi}/provinces`;
        const cached = locationMemoryCache.get(url);
        if (cached) {
            setProvinces(cached);
            return;
        }

        setProvinceLoading(true);
        setLocationError(null);
        const controller = new AbortController();
        (async () => {
            try {
                const nextProvinces = await fetchLocations(url, controller.signal);
                if (controller.signal.aborted) return;
                setProvinces(nextProvinces);
            } catch (err) {
                if (!controller.signal.aborted) {
                    setLocationError(
                        err instanceof Error ? err.message : 'Failed to load provinces.',
                    );
                }
            } finally {
                if (!controller.signal.aborted) setProvinceLoading(false);
            }
        })();
        return () => controller.abort();
    }, []);

    // Preselect saved province once.
    useEffect(() => {
        const savedProvince = initialProvinceRef.current;
        if (didPreselectProvince.current || !savedProvince || provinces.length === 0) return;
        didPreselectProvince.current = true;
        const target = normalizeLocationName(savedProvince);
        const match = provinces.find((p) => normalizeLocationName(p.name) === target);
        if (match) {
            setProvinceCode(match.code);
        }
    }, [provinces]);

    // 2. Load cities ONLY when provinceCode changes.
    useEffect(() => {
        if (!provinceCode) {
            setCities([]);
            setCityCode('');
            setBarangays([]);
            setBarangayCode('');
            return;
        }

        const url = `${locationsApi}/provinces/${encodeURIComponent(provinceCode)}/cities`;
        const cached = locationMemoryCache.get(url);
        if (cached) {
            setCities(cached);
            setCityLoading(false);
            return;
        }

        setCityLoading(true);
        setLocationError(null);
        setCities([]);
        setBarangays([]);
        setBarangayCode('');

        const controller = new AbortController();
        (async () => {
            try {
                const nextCities = await fetchLocations(url, controller.signal);
                if (controller.signal.aborted) return;
                setCities(nextCities);

                const savedCity = initialCityRef.current;
                if (!didPreselectCity.current && savedCity) {
                    didPreselectCity.current = true;
                    const target = normalizeLocationName(savedCity);
                    const match = nextCities.find(
                        (c) => normalizeLocationName(c.name) === target,
                    );
                    if (match) {
                        setCityCode(match.code);
                        if (match.zip_code != null) {
                            setZipCode((curr) => curr || String(match.zip_code));
                        }
                    }
                }
            } catch (err) {
                if (!controller.signal.aborted) {
                    setLocationError(
                        err instanceof Error ? err.message : 'Failed to load cities.',
                    );
                }
            } finally {
                if (!controller.signal.aborted) setCityLoading(false);
            }
        })();
        return () => controller.abort();
    }, [provinceCode]);

    // 3. Load barangays ONLY when cityCode changes.
    useEffect(() => {
        if (!cityCode) {
            setBarangays([]);
            setBarangayCode('');
            return;
        }

        const url = `${locationsApi}/cities/${encodeURIComponent(cityCode)}/barangays`;
        const cached = locationMemoryCache.get(url);
        if (cached) {
            setBarangays(cached);
            setBarangayLoading(false);
            return;
        }

        setBarangayLoading(true);
        setLocationError(null);
        setBarangays([]);
        setBarangayCode('');

        const controller = new AbortController();
        (async () => {
            try {
                const nextBarangays = await fetchLocations(url, controller.signal);
                if (controller.signal.aborted) return;
                setBarangays(nextBarangays);

                const savedBarangay = initialBarangayRef.current;
                if (!didPreselectBarangay.current && savedBarangay) {
                    didPreselectBarangay.current = true;
                    const target = normalizeLocationName(savedBarangay);
                    const match = nextBarangays.find(
                        (b) => normalizeLocationName(b.name) === target,
                    );
                    if (match) {
                        setBarangayCode(match.code);
                    }
                }
            } catch (err) {
                if (!controller.signal.aborted) {
                    setLocationError(
                        err instanceof Error ? err.message : 'Failed to load barangays.',
                    );
                }
            } finally {
                if (!controller.signal.aborted) setBarangayLoading(false);
            }
        })();
        return () => controller.abort();
    }, [cityCode]);

    return (
        <div className="space-y-4">
            {/* Province & City */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                    <label
                        htmlFor="shopee-province"
                        className="mb-1.5 block text-[11px] font-bold tracking-[0.14em] text-neutral-500 uppercase"
                    >
                        Province
                    </label>
                    <div className="group flex items-center gap-3 rounded-xl border border-neutral-200 bg-neutral-50/70 px-3.5 py-2.5 transition-all focus-within:border-black focus-within:bg-white focus-within:ring-2 focus-within:ring-black/10">
                        <MapPin className="h-4 w-4 shrink-0 text-neutral-400 transition-colors group-focus-within:text-black" />
                        <select
                            id="shopee-province"
                            required
                            value={provinceCode}
                            disabled={disabled || provinceLoading || provinces.length === 0}
                            onChange={(event) => {
                                const nextCode = event.target.value;
                                didPreselectProvince.current = true;
                                didPreselectCity.current = true;
                                didPreselectBarangay.current = true;
                                setProvinceCode(nextCode);
                                setCityCode('');
                                setBarangayCode('');
                                setZipCode('');
                            }}
                            className="w-full border-0 bg-transparent p-0 text-base text-neutral-900 focus:ring-0 focus:outline-none disabled:opacity-50 sm:text-sm"
                        >
                            <option value="">
                                {provinceLoading ? 'Loading provinces...' : 'Select province'}
                            </option>
                            {provinces.map((p) => (
                                <option key={p.code} value={p.code}>
                                    {p.name}
                                </option>
                            ))}
                        </select>
                    </div>
                    <InputError message={provinceError ?? undefined} className="mt-1 text-xs" />
                </div>

                <div>
                    <label
                        htmlFor="shopee-city"
                        className="mb-1.5 block text-[11px] font-bold tracking-[0.14em] text-neutral-500 uppercase"
                    >
                        City / Municipality
                    </label>
                    <div className="group flex items-center gap-3 rounded-xl border border-neutral-200 bg-neutral-50/70 px-3.5 py-2.5 transition-all focus-within:border-black focus-within:bg-white focus-within:ring-2 focus-within:ring-black/10">
                        <Building2 className="h-4 w-4 shrink-0 text-neutral-400 transition-colors group-focus-within:text-black" />
                        <select
                            id="shopee-city"
                            required
                            value={cityCode}
                            disabled={disabled || !provinceCode || cityLoading || cities.length === 0}
                            onChange={(event) => {
                                const nextCode = event.target.value;
                                didPreselectCity.current = true;
                                didPreselectBarangay.current = true;
                                setCityCode(nextCode);
                                setBarangayCode('');
                                const selectedCityObj = cities.find((c) => c.code === nextCode);
                                setZipCode(
                                    selectedCityObj?.zip_code != null
                                        ? String(selectedCityObj.zip_code)
                                        : '',
                                );
                            }}
                            className="w-full border-0 bg-transparent p-0 text-base text-neutral-900 focus:ring-0 focus:outline-none disabled:opacity-50 sm:text-sm"
                        >
                            <option value="">
                                {cityLoading ? 'Loading cities...' : 'Select city'}
                            </option>
                            {cities.map((c) => (
                                <option key={c.code} value={c.code}>
                                    {c.name}
                                </option>
                            ))}
                        </select>
                    </div>
                    <InputError message={cityError ?? undefined} className="mt-1 text-xs" />
                </div>
            </div>

            {/* Barangay & Zip Code */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                    <label
                        htmlFor="shopee-barangay"
                        className="mb-1.5 block text-[11px] font-bold tracking-[0.14em] text-neutral-500 uppercase"
                    >
                        Barangay
                    </label>
                    <div className="group flex items-center gap-3 rounded-xl border border-neutral-200 bg-neutral-50/70 px-3.5 py-2.5 transition-all focus-within:border-black focus-within:bg-white focus-within:ring-2 focus-within:ring-black/10">
                        {barangayLoading ? (
                            <LoaderCircle className="h-4 w-4 shrink-0 animate-spin text-black" />
                        ) : (
                            <Navigation className="h-4 w-4 shrink-0 text-neutral-400 transition-colors group-focus-within:text-black" />
                        )}
                        <select
                            id="shopee-barangay"
                            required
                            value={barangayCode}
                            disabled={
                                disabled ||
                                !cityCode ||
                                barangayLoading ||
                                barangays.length === 0
                            }
                            onChange={(event) => {
                                didPreselectBarangay.current = true;
                                setBarangayCode(event.target.value);
                            }}
                            className="w-full border-0 bg-transparent p-0 text-base text-neutral-900 focus:ring-0 focus:outline-none disabled:opacity-50 sm:text-sm"
                        >
                            <option value="">
                                {barangayLoading ? 'Loading barangays...' : 'Select barangay'}
                            </option>
                            {barangays.map((b) => (
                                <option key={b.code} value={b.code}>
                                    {b.name}
                                </option>
                            ))}
                        </select>
                    </div>
                    <InputError message={barangayError ?? undefined} className="mt-1 text-xs" />
                </div>

                <div>
                    <label
                        htmlFor="shopee-zip"
                        className="mb-1.5 block text-[11px] font-bold tracking-[0.14em] text-neutral-500 uppercase"
                    >
                        Zip Code
                    </label>
                    <div className="group flex items-center gap-3 rounded-xl border border-neutral-200 bg-neutral-50/70 px-3.5 py-2.5 transition-all focus-within:border-black focus-within:bg-white focus-within:ring-2 focus-within:ring-black/10">
                        <MapPin className="h-4 w-4 shrink-0 text-neutral-400 transition-colors group-focus-within:text-black" />
                        <input
                            id="shopee-zip"
                            required
                            inputMode="numeric"
                            maxLength={6}
                            value={zipCode}
                            disabled={disabled}
                            onChange={(event) =>
                                setZipCode(event.target.value.replace(/\D/g, '').slice(0, 6))
                            }
                            placeholder="e.g. 6119"
                            className="w-full border-0 bg-transparent p-0 text-base text-neutral-900 placeholder:text-neutral-400 focus:ring-0 focus:outline-none sm:text-sm"
                        />
                    </div>
                    <InputError message={zipCodeError ?? undefined} className="mt-1 text-xs" />
                </div>
            </div>

            {/* Street / House / Unit */}
            <div>
                <label
                    htmlFor="shopee-street"
                    className="mb-1.5 block text-[11px] font-bold tracking-[0.14em] text-neutral-500 uppercase"
                >
                    Street / House / Unit
                </label>
                <div className="group flex items-center gap-3 rounded-xl border border-neutral-200 bg-neutral-50/70 px-3.5 py-2.5 transition-all focus-within:border-black focus-within:bg-white focus-within:ring-2 focus-within:ring-black/10">
                    <Home className="h-4 w-4 shrink-0 text-neutral-400 transition-colors group-focus-within:text-black" />
                    <input
                        id="shopee-street"
                        required
                        value={street}
                        disabled={disabled}
                        onChange={(event) => setStreet(event.target.value)}
                        placeholder="e.g. 123 J. Rizal St., Unit 5B"
                        className="w-full border-0 bg-transparent p-0 text-base text-neutral-900 placeholder:text-neutral-400 focus:ring-0 focus:outline-none sm:text-sm"
                    />
                </div>
                <InputError message={streetError ?? undefined} className="mt-1 text-xs" />
            </div>

            {locationError && (
                <p role="alert" className="text-xs font-medium text-red-600">
                    {locationError}
                </p>
            )}
            {error && (
                <p role="alert" className="text-xs font-medium text-red-600">
                    {error}
                </p>
            )}
            <p className="text-[11px] leading-relaxed text-neutral-500">
                Select your province, city/municipality, and barangay from the verified lists, then enter your street address. Your zip code fills automatically from your selected city.
            </p>
        </div>
    );
}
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

    const submit: FormEventHandler = (event) => {
        event.preventDefault();
        post(route('profile.complete.update'), {
            onSuccess: () => {
                // Inertia follows the redirect automatically.
            },
        });
    };

    const handleBirthDateChange = (event: ChangeEvent<HTMLInputElement>) => {
        setData('birth_date', event.target.value);
    };

    const handleAddressChange = useCallback(
        ({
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
        },
        [setData],
    );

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
                        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white text-sm font-black tracking-tight text-black shadow-md transition-transform group-hover:scale-105">
                            LS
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
                                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-black text-base font-black tracking-tight text-white shadow-md">
                                    LS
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
                                    error={errors.address}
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
                                    disabled={processing}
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
            } catch (err) {
                if (!controller.signal.aborted) {
                    setLocationError(
                        err instanceof Error
                            ? err.message
                            : 'Failed to load location options.',
                    );
                }
            } finally {
                if (!controller.signal.aborted) setProvinceLoading(false);
            }
        })();
        return () => controller.abort();
    }, []);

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
                    `${locationsApi}/provinces/${encodeURIComponent(provinceCode)}/cities`,
                    controller.signal,
                );
                if (controller.signal.aborted) return;
                setCities(nextCities);
            } catch (err) {
                if (!controller.signal.aborted) {
                    setLocationError(
                        err instanceof Error ? err.message : 'Failed to load cities.',
                    );
                }
            }
        })();
        return () => controller.abort();
    }, [provinceCode]);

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
                    `${locationsApi}/cities/${encodeURIComponent(cityCode)}/barangays`,
                    controller.signal,
                );
                if (controller.signal.aborted) return;
                setBarangays(nextBarangays);
            } catch (err) {
                if (!controller.signal.aborted) {
                    setLocationError(
                        err instanceof Error ? err.message : 'Failed to load barangays.',
                    );
                }
            }
        })();
        return () => controller.abort();
    }, [cityCode]);

    useEffect(() => {
        if (!initialBarangay || barangayCode) return;
        const match = barangays.find(
            (b) => b.name.toLowerCase() === initialBarangay.toLowerCase(),
        );
        if (match) setBarangayCode(match.code);
    }, [barangays, initialBarangay, barangayCode]);

    useEffect(() => {
        if (!cityCode) return;
        const match = cities.find((c) => c.code === cityCode);
        if (!match || match.zip_code == null) return;
        setZipCode((current) => current || String(match.zip_code));
    }, [cityCode, cities]);

    useEffect(() => {
        notifyChange();
    }, [notifyChange]);

    function handleZipChange(value: string) {
        setZipCode(value);
    }

    function handleStreetChange(value: string) {
        setStreet(value);
    }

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
                            }}
                            className="w-full border-0 bg-transparent p-0 text-base text-neutral-900 focus:ring-0 focus:outline-none disabled:opacity-50 sm:text-sm"
                        >
                            <option value="">Select province</option>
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
                            }}
                            className="w-full border-0 bg-transparent p-0 text-base text-neutral-900 focus:ring-0 focus:outline-none disabled:opacity-50 sm:text-sm"
                        >
                            <option value="">Select city</option>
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
                        <Navigation className="h-4 w-4 shrink-0 text-neutral-400 transition-colors group-focus-within:text-black" />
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
                            }}
                            className="w-full border-0 bg-transparent p-0 text-base text-neutral-900 focus:ring-0 focus:outline-none disabled:opacity-50 sm:text-sm"
                        >
                            <option value="">Select barangay</option>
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
                            value={zipCode}
                            disabled={disabled}
                            onChange={(event) => handleZipChange(event.target.value)}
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
                        value={street}
                        disabled={disabled}
                        onChange={(event) => handleStreetChange(event.target.value)}
                        placeholder="e.g. 123 J. Rizal St., Unit 5B"
                        className="w-full border-0 bg-transparent p-0 text-base text-neutral-900 placeholder:text-neutral-400 focus:ring-0 focus:outline-none sm:text-sm"
                    />
                </div>
                <InputError message={streetError ?? undefined} className="mt-1 text-xs" />
            </div>

            {provinceLoading && (
                <p className="text-xs text-neutral-500">
                    Loading location options…
                </p>
            )}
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
                Select your province, city, and barangay, then enter your street address. Your zip code fills automatically from your city.
            </p>
        </div>
    );
}
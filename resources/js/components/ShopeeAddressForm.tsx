import InputError from '@/components/input-error';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useCallback, useEffect, useMemo, useState } from 'react';

import {
    NEGROS_PROVINCES,
    getBarangaysByCityCode,
    getCitiesByProvinceCode,
    getZipCodeForCityCode,
} from '@/components/location/negros-locations';

type AddressValue = {
    province: string;
    city: string;
    barangay: string;
    street: string;
    zipCode: string;
};

type ShopeeAddressFormProps = {
    province?: string | null;
    city?: string | null;
    barangay?: string | null;
    street?: string | null;
    zipCode?: string | null;
    onChange: (address: AddressValue) => void;
    error?: string | null;
    provinceError?: string | null;
    cityError?: string | null;
    barangayError?: string | null;
    zipCodeError?: string | null;
    streetError?: string | null;
    disabled?: boolean;
};

export default function ShopeeAddressForm({
    province: initialProvince,
    city: initialCity,
    barangay: initialBarangay,
    street: initialStreet,
    zipCode: initialZipCode,
    onChange,
    error,
    provinceError,
    cityError,
    barangayError,
    zipCodeError,
    streetError,
    disabled = false,
}: ShopeeAddressFormProps) {
    const [provinceCode, setProvinceCode] = useState('');
    const [cityCode, setCityCode] = useState('');
    const [barangayCode, setBarangayCode] = useState('');
    const [street, setStreet] = useState(initialStreet ?? '');
    const [zipCode, setZipCode] = useState(initialZipCode ?? '');

    const cities = useMemo(() => getCitiesByProvinceCode(provinceCode), [
        provinceCode,
    ]);
    const barangays = useMemo(() => getBarangaysByCityCode(cityCode), [
        cityCode,
    ]);

    const selectedProvince =
        NEGROS_PROVINCES.find((p) => p.code === provinceCode)?.name ?? '';
    const selectedCity = cities.find((c) => c.code === cityCode)?.name ?? '';
    const selectedBarangay =
        barangays.find((b) => b.code === barangayCode)?.name ?? '';

    // Preselect saved province / city / barangay once their option lists load.
    useEffect(() => {
        if (!initialProvince || provinceCode) return;
        const match = NEGROS_PROVINCES.find(
            (p) => p.name.toLowerCase() === initialProvince.toLowerCase(),
        );
        if (match) setProvinceCode(match.code);
    }, [initialProvince, provinceCode]);

    useEffect(() => {
        if (!initialCity || cityCode) return;
        const match = cities.find(
            (c) => c.name.toLowerCase() === initialCity.toLowerCase(),
        );
        if (match) setCityCode(match.code);
    }, [cities, initialCity, cityCode]);

    useEffect(() => {
        if (!initialBarangay || barangayCode) return;
        const match = barangays.find(
            (b) => b.name.toLowerCase() === initialBarangay.toLowerCase(),
        );
        if (match) setBarangayCode(match.code);
    }, [barangays, initialBarangay, barangayCode]);

    // Auto-fill the 4-digit postal code from the chosen city.
    useEffect(() => {
        setZipCode(getZipCodeForCityCode(cityCode) ?? '');
    }, [cityCode]);

    const notifyChange = useCallback(() => {
        onChange({
            province: selectedProvince,
            city: selectedCity,
            barangay: selectedBarangay,
            street,
            zipCode,
        });
    }, [
        street,
        zipCode,
        onChange,
        selectedProvince,
        selectedCity,
        selectedBarangay,
    ]);

    const handleProvinceChange = (value: string) => {
        const selected = NEGROS_PROVINCES.find((p) => p.code === value);
        if (!selected) return;
        setProvinceCode(selected.code);
        setCityCode('');
        setBarangayCode('');
        setZipCode('');
        notifyChange();
    };

    const handleCityChange = (value: string) => {
        const selected = cities.find((c) => c.code === value);
        if (!selected) return;
        setCityCode(selected.code);
        setBarangayCode('');
        setZipCode(getZipCodeForCityCode(selected.code) ?? '');
        notifyChange();
    };

    const handleBarangayChange = (value: string) => {
        const selected = barangays.find((b) => b.code === value);
        if (!selected) return;
        setBarangayCode(selected.code);
        notifyChange();
    };

    const handleStreetChange = (value: string) => {
        setStreet(value);
        notifyChange();
    };

    const handleZipChange = (value: string) => {
        setZipCode(value);
        notifyChange();
    };

    const addressFields = (
        <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                    <Label htmlFor="shopee-province">Province</Label>
                    <select
                        id="shopee-province"
                        value={provinceCode}
                        disabled={
                            disabled ||
                            NEGROS_PROVINCES.length === 0
                        }
                        onChange={(event) =>
                            handleProvinceChange(event.target.value)
                        }
                        className="border-input bg-background text-foreground h-10 w-full rounded-md border px-3 text-sm disabled:opacity-50"
                    >
                        <option value="">Select province</option>
                        {NEGROS_PROVINCES.map((p) => (
                            <option key={p.code} value={p.code}>
                                {p.name}
                            </option>
                        ))}
                    </select>
                    <InputError message={provinceError ?? undefined} />
                </div>
                <div>
                    <Label htmlFor="shopee-city">City / Municipality</Label>
                    <select
                        id="shopee-city"
                        value={cityCode}
                        disabled={
                            disabled ||
                            !provinceCode ||
                            cities.length === 0
                        }
                        onChange={(event) =>
                            handleCityChange(event.target.value)
                        }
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
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                    <Label htmlFor="shopee-barangay">Barangay</Label>
                    <select
                        id="shopee-barangay"
                        value={barangayCode}
                        disabled={
                            disabled ||
                            !cityCode ||
                            barangays.length === 0
                        }
                        onChange={(event) =>
                            handleBarangayChange(event.target.value)
                        }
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
                <div>
                    <Label htmlFor="shopee-zip">Postal Code</Label>
                    <Input
                        id="shopee-zip"
                        value={zipCode}
                        disabled={disabled}
                        onChange={(event) => handleZipChange(event.target.value)}
                        placeholder="e.g. 6100"
                        className="h-10 w-full"
                    />
                    <InputError message={zipCodeError ?? undefined} />
                </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="sm:col-span-2">
                    <Label htmlFor="shopee-street">
                        Street / House / Unit
                    </Label>
                    <Input
                        id="shopee-street"
                        value={street}
                        disabled={disabled}
                        onChange={(event) =>
                            handleStreetChange(event.target.value)
                        }
                        placeholder="e.g. 123 J. Rizal St., Unit 5B"
                        className="h-10 w-full"
                    />
                    <InputError message={streetError ?? undefined} />
                </div>
            </div>
            {error && (
                <p role="alert" className="text-destructive text-xs">
                    {error}
                </p>
            )}
            <p className="text-muted-foreground text-xs">
                Province, city, and barangay are filtered to Negros Island only. The postal code fills in
                automatically from your chosen city.
            </p>
        </div>
    );

    return (
        <div className="space-y-6">
            {addressFields}
        </div>
    );
}

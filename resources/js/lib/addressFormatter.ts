/**
 * Safe parsing and display formatting for stored addresses.
 *
 * Addresses are stored as JSON strings like
 * {"street":"","barangay":"Barangay VI (Pob.)","city":"City of Victorias",
 * "province":"Negros Occidental","country":"Philippines"} or, occasionally, as
 * plain strings. These helpers never expose raw JSON to the UI.
 */

import { lookupZipCode } from '@/lib/psgc-lookup';

export interface StoredAddress {
    province: string;
    city: string;
    barangay: string;
    street: string;
    postal_code: string;
    country: string;
}

export interface AddressLike {
    province?: string | null;
    city?: string | null;
    barangay?: string | null;
    street?: string | null;
    postal_code?: string | null;
    country?: string | null;
}

const EMPTY_ADDRESS: StoredAddress = {
    province: '',
    city: '',
    barangay: '',
    street: '',
    postal_code: '',
    country: '',
};

function isPlainObject(value: unknown): value is Record<string, unknown> {
    return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function asString(value: unknown): string {
    if (value === null || value === undefined) return '';
    return String(value);
}

/**
 * Parse a stored address safely into { province, city, barangay, street,
 * postal_code, country }.
 *
 * Accepts a JSON object string, a bare JSON scalar/array, a plain string
 * (treated as the street line), an object, or null/undefined. All fields are
 * returned as trimmed strings, never undefined.
 *
 * When postal_code is empty it is resolved from the Negros Island city zip
 * lookup (e.g. "City of Victorias" -> "6119"), then from fallbackPostalCode,
 * so callers can pass a previously entered zip as a last resort.
 */
export function parseStoredAddress(
    rawAddress: unknown,
    fallbackPostalCode?: string | null,
): StoredAddress {
    let parsed: Record<string, unknown> | null = null;

    if (typeof rawAddress === 'string') {
        const trimmed = rawAddress.trim();
        if (!trimmed) {
            return {
                ...EMPTY_ADDRESS,
                postal_code: fallbackPostalCode ?? '',
            };
        }
        let decoded: unknown;
        try {
            decoded = JSON.parse(trimmed);
        } catch {
            // Not JSON: treat the whole plain string as the street line.
            return {
                ...EMPTY_ADDRESS,
                street: rawAddress,
                postal_code: fallbackPostalCode ?? '',
            };
        }
        if (!isPlainObject(decoded)) {
            // Valid JSON but a scalar or array — treat the whole string as
            // the street line so nothing is silently dropped.
            return {
                ...EMPTY_ADDRESS,
                street: rawAddress,
                postal_code: fallbackPostalCode ?? '',
            };
        }
        parsed = decoded;
    } else if (isPlainObject(rawAddress)) {
        parsed = rawAddress;
    }

    if (parsed === null) {
        return {
            ...EMPTY_ADDRESS,
            postal_code: fallbackPostalCode ?? '',
        };
    }

    const province = asString(parsed.province).trim();
    const city = asString(parsed.city).trim();
    const barangay = asString(parsed.barangay).trim();
    const street = asString(parsed.street).trim();
    const country = asString(parsed.country).trim();
    let postal_code = asString(parsed.postal_code).trim();

    if (!postal_code && city) {
        const zip = lookupZipCode(city);
        if (zip) postal_code = zip;
    }

    if (!postal_code && fallbackPostalCode) {
        postal_code = fallbackPostalCode;
    }

    return { province, city, barangay, street, postal_code, country };
}

/**
 * Format an address into a clean human-readable string, e.g.
 * "123 Rizal St., Barangay VI (Pob.), City of Victorias 6119, Negros
 * Occidental, Philippines". Empty parts are skipped and raw JSON is never
 * exposed.
 */
export function formatDisplayAddress(addr: AddressLike | null | undefined): string {
    if (!addr) return '';

    const street = asString(addr.street).trim();
    const barangay = asString(addr.barangay).trim();
    const city = asString(addr.city).trim();
    const postal_code = asString(addr.postal_code).trim();
    const province = asString(addr.province).trim();
    const country = asString(addr.country).trim();

    const parts: string[] = [];
    if (street) parts.push(street);
    if (barangay) parts.push(barangay);

    const cityLine = city + (postal_code ? ` ${postal_code}` : '');
    if (cityLine) parts.push(cityLine);
    if (province) parts.push(province);
    if (country) parts.push(country);

    return parts.join(', ');
}

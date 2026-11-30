/**
 * Shared PSGC / PHLPost lookup helpers for location forms.
 *
 * City/municipality names arrive from users, geocoders, and the PSGC API in
 * inconsistent forms ("Victorias", "City of Victorias", "Municipality of
 * Murcia"). These helpers normalize names and resolve zip codes and barangay
 * options without depending on any React component, so both "Victorias" and
 * "City of Victorias" resolve to postal code "6119" and a resolved city
 * returns its full barangay list.
 */

/** Matches a leading "City of " / "Municipality of " prefix, case-insensitively. */
export const CITY_PREFIX_RE = /^(?:city of|municipality of)\s+/i;

/** Standalone "City"/"Municipality" tokens (leading, trailing, or standing alone). */
export const CITY_TOKEN_RE = /\b(?:city|municipality)\b/g;

/** Leading barangay prefix variants returned by geocoders/PSGC ("Brgy.", "Barangay"). */
export const BARANGAY_PREFIX_RE = /^(?:brgy\.?\s+|barangay\s+)/i;

/**
 * Strip a leading "City of " / "Municipality of " prefix from a place name.
 * Case-insensitive; returns the input (trimmed) unchanged when no prefix is present.
 */
export function stripCityMunicipalityPrefix(name: string): string {
    return name.trim().replace(CITY_PREFIX_RE, '').trim();
}

/**
 * Strip a leading "Brgy." / "Barangay" prefix so a geocoded barangay name can
 * be matched against the city's dropdown options regardless of prefix style.
 */
export function stripBarangayPrefix(name: string): string {
    return name.replace(BARANGAY_PREFIX_RE, '').trim();
}

/**
 * Normalize a place name for comparison: strip accents, lowercase, remove
 * "City of "/"Municipality of " prefixes and standalone city/municipality
 * tokens, then collapse punctuation and whitespace.
 */
export function normalizePlaceName(name: string): string {
    return name
        .normalize('NFKD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase()
        .replace(CITY_PREFIX_RE, '')
        .replace(CITY_TOKEN_RE, '')
        .replace(/[^a-z0-9\s]/g, ' ')
        .replace(/\s+/g, ' ')
        .trim();
}

/**
 * Built-in PHLPost zip code fallbacks for every Negros Occidental and Negros
 * Oriental city/municipality, keyed by normalized name. normalizePlaceName()
 * strips accents and leading "City of " / "Municipality of " prefixes, so
 * "Victorias", "City of Victorias", "Bais" and "City of Bais" all resolve to
 * their exact 4-digit zip code without depending on any React component.
 */
export const POSTAL_CODE_FALLBACKS: Record<string, string> = {
    // Negros Occidental
    bacolod: '6100',
    bago: '6101',
    binalbagan: '6107',
    cadiz: '6121',
    calatrava: '6126',
    candoni: '6110',
    cauayan: '6112',
    'don salvador benedicto': '6133',
    'enrique b magalona': '6118',
    escalante: '6124',
    himamaylan: '6108',
    hinigaran: '6106',
    'hinoba an': '6114',
    ilog: '6109',
    isabela: '6128',
    kabankalan: '6111',
    'la carlota': '6130',
    'la castellana': '6131',
    manapla: '6120',
    'moises padilla': '6132',
    murcia: '6129',
    paraiso: '6123',
    pontevedra: '6105',
    pulupandan: '6102',
    sagay: '6122',
    'san carlos': '6127',
    'san enrique': '6104',
    silay: '6116',
    sipalay: '6113',
    talisay: '6115',
    toboso: '6125',
    valladolid: '6103',
    victorias: '6119',

    // Negros Oriental
    amlan: '6203',
    ayungon: '6210',
    bacong: '6200',
    bais: '6206',
    basay: '6222',
    bayawan: '6221',
    bindoy: '6209',
    canlaon: '6223',
    dauin: '6217',
    dumaguete: '6200',
    guihulngan: '6214',
    jimalalud: '6212',
    'la libertad': '6213',
    mabinay: '6207',
    manjuyod: '6208',
    pamplona: '6205',
    'san jose': '6202',
    'santa catalina': '6220',
    siaton: '6219',
    sibulan: '6201',
    tanjay: '6204',
    tayasan: '6211',
    valencia: '6215',
    vallehermoso: '6224',
    zamboanguita: '6218',
};

export interface ZipCodeTable {
    [city: string]: string;
}

export interface CityLike {
    name: string;
    code?: string;
    province?: string;
    zip_code?: string;
}

export interface BarangayLike {
    name: string;
    code?: string;
}

/**
 * Look up a zip code for a city name.
 *
 * Matching order:
 *  1. exact normalized match against the provided table (case- and prefix-insensitive)
 *  2. built-in fallbacks (e.g. "Victorias" or "City of Victorias" -> "6119")
 *
 * Returns undefined when no match is found, so callers can keep any manually
 * entered value instead of overwriting it with a wrong guess.
 */
export function lookupZipCode(cityName: string, codes: ZipCodeTable = {}): string | undefined {
    const trimmed = cityName.trim();
    if (!trimmed) return undefined;

    const normalized = normalizePlaceName(trimmed);

    // 1. Provided table: match keys case-insensitively and prefix-insensitively,
    //    so "City of Manila" resolves the "Manila" entry and vice versa.
    for (const [key, zip] of Object.entries(codes)) {
        const keyNormalized = normalizePlaceName(key);
        if (keyNormalized === normalized) return zip;
    }

    // 2. Built-in fallbacks: "Victorias", "CITY OF Victorias", etc. -> "6119".
    if (POSTAL_CODE_FALLBACKS[normalized] !== undefined) {
        return POSTAL_CODE_FALLBACKS[normalized];
    }

    return undefined;
}

/**
 * Resolve a city entry from a city list by name, ignoring case and
 * "City of "/"Municipality of " prefixes.
 */
export function resolveCity(cities: CityLike[], cityName: string): CityLike | undefined {
    const target = normalizePlaceName(cityName);
    if (!target) return undefined;

    for (const city of cities) {
        if (normalizePlaceName(city.name) === target) return city;
    }

    return undefined;
}

/**
 * Find a barangay option by name. Matches exactly (case-insensitive), then by
 * normalized name so "Brgy. 1", "Barangay 1", and "1" all align with an option
 * stored as "Barangay 1".
 */
export function matchBarangay(barangays: BarangayLike[], barangayName: string): BarangayLike | undefined {
    const trimmed = barangayName.trim();
    if (!trimmed || barangays.length === 0) return undefined;

    const lower = trimmed.toLowerCase();
    const normalized = normalizePlaceName(trimmed);
    const stripped = normalizePlaceName(stripBarangayPrefix(trimmed));

    for (const barangay of barangays) {
        if (barangay.name.toLowerCase() === lower) return barangay;
    }

    for (const barangay of barangays) {
        const option = normalizePlaceName(barangay.name);
        const optionStripped = normalizePlaceName(stripBarangayPrefix(barangay.name));
        if (
            option === normalized ||
            option === stripped ||
            optionStripped === normalized ||
            optionStripped === stripped
        ) {
            return barangay;
        }
    }

    return undefined;
}

/**
 * Filter barangays by a name query. Returns the full list (a copy) when the
 * query is empty, so a resolved city always returns its full barangay list.
 */
export function filterBarangays(barangays: BarangayLike[], query: string): BarangayLike[] {
    const trimmed = query.trim();
    if (!trimmed) return barangays.slice();

    const lower = trimmed.toLowerCase();
    const normalized = normalizePlaceName(trimmed);
    const stripped = normalizePlaceName(stripBarangayPrefix(trimmed));

    return barangays.filter((barangay) => {
        const name = barangay.name;
        if (name.toLowerCase().includes(lower)) return true;

        const option = normalizePlaceName(name);
        if (option.includes(normalized) || normalized.includes(option)) return true;

        const optionStripped = normalizePlaceName(stripBarangayPrefix(name));
        if (
            stripped &&
            (optionStripped.includes(stripped) || stripped.includes(optionStripped))
        )
            return true;

        return false;
    });
}

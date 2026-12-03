<?php

namespace App\Services\Location;

use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Str;

class PhilippineLocationService
{
    private const NEGROS_PROVINCES_CACHE_KEY = 'psgc:negros:provinces';
    private const PROVINCE_CITIES_CACHE_KEY = 'psgc:province:{code}:cities';
    private const CITY_BARANGAYS_CACHE_KEY = 'psgc:city:{code}:barangays';

    private const GEOCODE_CACHE_TTL = 7 * 24 * 60; // 7 days, in minutes

    private const PHILIPPINES_BBOX = '116.93,4.64,126.60,21.12';

    /** Negros Island provinces only. */
    private const NEGROS_PROVINCES = [
        ['code' => '064500000', 'name' => 'Negros Occidental', 'region' => 'Western Visayas'],
        ['code' => '074600000', 'name' => 'Negros Oriental', 'region' => 'Central Visayas'],
    ];

    /**
     * Get Negros Island provinces only (Negros Occidental and Negros Oriental).
     * Returned directly from memory — no external HTTP request.
     *
     * @return array<int, array<string, mixed>>
     */
    public function getProvinces(): array
    {
        return Cache::rememberForever(self::NEGROS_PROVINCES_CACHE_KEY, function () {
            return array_map(function (array $province): array {
                return [
                    'code' => $province['code'],
                    'name' => $province['name'],
                    'region' => $province['region'],
                ];
            }, self::NEGROS_PROVINCES);
        });
    }

    /**
     * Resolve a province input (PSGC code or province name) to its PSGC code.
     * Returns null for unknown provinces.
     */
    private function resolveProvinceCode(string $input): ?string
    {
        foreach ($this->getProvinces() as $province) {
            if ((string) ($province['code'] ?? '') === $input) {
                return $input;
            }

            if (Str::lower((string) ($province['name'] ?? '')) === Str::lower($input)) {
                return (string) ($province['code'] ?? '');
            }
        }

        return null;
    }

    /**
     * Load the local Negros Island dataset.
     *
     * @return array<string, mixed>
     */
    private static function loadLocalDataset(): array
    {
        static $dataset = null;

        if ($dataset === null) {
            $path = config_path('negros-locations.json');
            $dataset = is_file($path)
                ? json_decode((string) file_get_contents($path), true) ?? []
                : [];
        }

        return $dataset;
    }

    /**
     * All cities/municipalities from the shared dataset, keyed by PSGC code.
     *
     * @return array<string, array<string, mixed>>
     */
    private static function citiesByCode(): array
    {
        static $byCode = null;

        if ($byCode === null) {
            $byCode = [];
            foreach (self::loadLocalDataset()['cities'] ?? [] as $city) {
                $code = (string) ($city['code'] ?? '');
                if ($code !== '') {
                    $byCode[$code] = $city;
                }
            }
        }

        return $byCode;
    }

    /**
     * Get sorted cities/municipalities of a Negros Island province.
     * Accepts a PSGC province code or a province name.
     * Cached forever per province.
     *
     * @param  string  $provinceCode  PSGC province code or province name
     * @return array<int, array<string, mixed>>
     */
    public function getCitiesByProvince(string $provinceCode): array
    {
        $code = $this->resolveProvinceCode($provinceCode);

        if ($code === null) {
            return [];
        }

        $cacheKey = str_replace('{code}', $code, self::PROVINCE_CITIES_CACHE_KEY);

        return Cache::rememberForever($cacheKey, function () use ($code) {
            $cities = [];

            foreach (self::citiesByCode() as $cityCode => $city) {
                if ((string) ($city['provinceCode'] ?? '') !== $code) {
                    continue;
                }

                $cities[] = [
                    'code' => $cityCode,
                    'name' => $city['name'] ?? '',
                    'provinceCode' => $code,
                    'zip_code' => $city['zipCode'] ?? '',
                ];
            }

            usort($cities, function (array $a, array $b) {
                return strcmp((string) ($a['name'] ?? ''), (string) ($b['name'] ?? ''));
            });

            return $cities;
        });
    }

    /**
     * Resolve a city input (PSGC code or city name) to its PSGC city/municipality
     * code across both Negros Island provinces. Returns null when unknown.
     */
    private function resolveCityCode(string $input): ?string
    {
        foreach (self::citiesByCode() as $cityCode => $city) {
            if ((string) ($city['code'] ?? '') === $input) {
                return $input;
            }

            if (Str::lower((string) ($city['name'] ?? '')) === Str::lower($input)) {
                return $cityCode;
            }
        }

        return null;
    }

    /**
     * Get sorted barangays of a Negros Island city/municipality.
     * Accepts a PSGC city code or a city name.
     * Cached forever per city.
     *
     * @param  string  $cityCode  PSGC city/municipality code or city name
     * @return array<int, array<string, mixed>>
     */
    public function getBarangaysByCity(string $cityCode): array
    {
        $code = $this->resolveCityCode($cityCode);

        if ($code === null) {
            return [];
        }

        $cacheKey = str_replace('{code}', $code, self::CITY_BARANGAYS_CACHE_KEY);

        return Cache::rememberForever($cacheKey, function () use ($code) {
            $barangays = [];

            foreach (self::citiesByCode() as $cityCodeKey => $city) {
                if ((string) ($city['code'] ?? '') !== $code) {
                    continue;
                }

                foreach ($city['barangays'] ?? [] as $barangay) {
                    $barangays[] = [
                        'code' => $barangay['code'] ?? '',
                        'name' => $barangay['name'] ?? '',
                    ];
                }

                break;
            }

            usort($barangays, function (array $a, array $b) {
                return strcmp((string) ($a['name'] ?? ''), (string) ($b['name'] ?? ''));
            });

            return $barangays;
        });
    }

    /**
     * Resolve a zip code for a city, with a Photon postcode override.
     * Falls back to local Negros Island mappings when the city name is
     * recognized; returns null when unknown.
     */
    public function resolveZipCode(?string $cityName, ?string $photonPostcode = null): ?string
    {
        if ($photonPostcode !== null && $photonPostcode !== '') {
            return $photonPostcode;
        }

        if ($cityName === null || trim($cityName) === '') {
            return null;
        }

        $lookup = $this->buildZipCodeLookupMap();
        $normalized = self::normalizeZipCityName($cityName);

        if ($normalized !== '' && isset($lookup[$normalized])) {
            return $lookup[$normalized];
        }

        // A name given without a trailing " City" still resolves a table
        // entry that carries it (e.g. "Bais" matches "Bais City").
        $withoutCity = preg_replace('/\s+city\s*$/i', '', trim($cityName));
        if ($withoutCity !== trim($cityName)) {
            $stripped = self::normalizeZipCityName($withoutCity);
            if ($stripped !== '' && isset($lookup[$stripped])) {
                return $lookup[$stripped];
            }
        }

        return null;
    }

    /**
     * Strip a leading "City of " / "Municipality of " prefix (and a trailing
     * " City" where the table carries it) and lowercase the name, so zip-code
     * matching is prefix-insensitive in both directions: "Victorias" matches
     * "City of Victorias" and "City of Bais" matches "Bais City".
     */
    private static function normalizeZipCityName(string $name): string
    {
        return Str::lower(preg_replace('/^(?:city of|municipality of)\s+/i', '', trim($name)));
    }

    /**
     * Normalized city name -> zip code map built from the shared dataset.
     * Entries whose name ends in " City" are stored both with and without the
     * suffix so either form resolves to the same exact 4-digit zip code.
     *
     * @return array<string, string>
     */
    private function buildZipCodeLookupMap(): array
    {
        static $map = null;

        if ($map === null) {
            $map = [];

            foreach (self::citiesByCode() as $city) {
                $name = $city['name'] ?? '';
                $zipCode = $city['zipCode'] ?? '';

                if ($name === '' || $zipCode === '') {
                    continue;
                }

                $key = self::normalizeZipCityName($name);

                if ($key === '') {
                    continue;
                }

                $map[$key] = $zipCode;

                if (preg_match('/\s+city\s*$/i', $name)) {
                    $map[self::normalizeZipCityName(preg_replace('/\s+city\s*$/i', '', $name))] = $zipCode;
                }
            }
        }

        return $map;
    }

    /**
     * Forward-geocode a query bounded to Philippines, cached 7 days.
     * Returns empty array (Photon geocoding disabled for instant loads).
     *
     * @return array<int, array<string, mixed>>|null
     */
    public function forwardGeocode(string $query): ?array
    {
        return [];
    }

    /**
     * Reverse-geocode a lat/lon pair using Photon, cached 7 days.
     * Returns empty array (Photon geocoding disabled for instant loads).
     *
     * @return array<int, array<string, mixed>>
     */
    public function reverseGeocode(float $lat, float $lon): array
    {
        return [];
    }

    /**
     * Get all valid city names for validation (case-insensitive matching).
     * Loads from Negros Island dataset.
     *
     * @return array<int, string>
     */
    public function getAllValidCityNames(): array
    {
        $names = [];
        foreach (self::NEGROS_PROVINCES as $province) {
            $cities = $this->getCitiesByProvince($province['code']);
            foreach ($cities as $city) {
                $names[] = (string) ($city['name'] ?? '');
            }
        }
        return $names;
    }

    /**
     * Get all valid province names for validation.
     *
     * @return array<int, string>
     */
    public function getAllValidProvinceNames(): array
    {
        return array_map(
            fn (array $p) => (string) ($p['name'] ?? ''),
            self::NEGROS_PROVINCES
        );
    }

    /**
     * Get all valid barangay names for a city (case-insensitive matching).
     *
     * @return array<int, string>
     */
    public function getValidBarangayNames(string $cityCode): array
    {
        return array_map(
            fn (array $b) => (string) ($b['name'] ?? ''),
            $this->getBarangaysByCity($cityCode)
        );
    }

    /**
     * Check if a value is a valid Negros province (name or code, case-insensitive).
     */
    public function isValidProvince(string $value): bool
    {
        if ($value === '') {
            return false;
        }

        foreach (self::NEGROS_PROVINCES as $province) {
            if (Str::lower($value) === Str::lower($province['name'])) {
                return true;
            }
            if ($value === $province['code']) {
                return true;
            }
        }

        return false;
    }

    /**
     * Check if a value is a valid Negros city/municipality (name or code, case-insensitive).
     */
    public function isValidCity(string $value): bool
    {
        if ($value === '') {
            return false;
        }

        // Check by name (case-insensitive)
        foreach (self::citiesByCode() as $city) {
            if (Str::lower($value) === Str::lower($city['name'] ?? '')) {
                return true;
            }
        }

        // Check by PSGC code
        if ($this->resolveCityCode($value) !== null) {
            return true;
        }

        return false;
    }

    /**
     * Check if a value is a valid barangay for a given city (name or code, case-insensitive).
     */
    public function isValidBarangay(string $cityCode, string $barangayValue): bool
    {
        if ($barangayValue === '') {
            return false;
        }

        $barangays = $this->getBarangaysByCity($cityCode);

        foreach ($barangays as $barangay) {
            if (Str::lower($barangayValue) === Str::lower($barangay['name'] ?? '')) {
                return true;
            }
            if ($barangayValue === ($barangay['code'] ?? '')) {
                return true;
            }
        }

        return false;
    }
}

<?php

namespace App\Services\Location;

use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Str;

class PhilippineLocationService
{
    private const PHOTON_BASE_URL = 'https://photon.komoot.io';

    private const NEGROS_PROVINCES_CACHE_KEY = 'psgc:negros:provinces';
    private const PROVINCE_CITIES_CACHE_KEY = 'psgc:province:{code}:cities';
    private const CITY_BARANGAYS_CACHE_KEY = 'psgc:city:{code}:barangays';

    private const GEOCODE_CACHE_TTL = 7 * 24 * 60; // 7 days, in minutes

    /**
     * Negros Island provinces only. Every other province is excluded from this
     * service so lookups can never leak LGUs outside the island.
     *
     * @var array<int, string>
     */
    private const NEGROS_PROVINCES = [
        'Negros Occidental',
        'Negros Oriental',
    ];


    private const NEGROS_BBOX = '122.35,9.02,123.58,11.05';

    /**
     * City/municipality coordinates (lat/lng) keyed by PSGC city/municipality
     * code. Returned by the cities API so the map picker can centre on the
     * selected city without falling back to its own local table. Only Negros
     * Occidental (064500000) and Negros Oriental (074600000) are present.
     *
     * @var array<string, array{lat: float, lng: float}>
     */
    private const NEGROS_CITY_COORDINATES = [
        // Negros Occidental
        '064501000' => ['lat' => 10.6765, 'lng' => 122.9509], // Bacolod City
        '064502000' => ['lat' => 10.5389, 'lng' => 122.8364], // Bago City
        '064503000' => ['lat' => 10.1941, 'lng' => 122.8645], // Binalbagan
        '064504000' => ['lat' => 10.9544, 'lng' => 123.3056], // Cadiz City
        '064505000' => ['lat' => 10.5970, 'lng' => 123.4780], // Calatrava
        '064506000' => ['lat' => 9.8307,  'lng' => 122.6430], // Candoni
        '064507000' => ['lat' => 9.9724,  'lng' => 122.6242], // Cauayan
        '064508000' => ['lat' => 10.8769, 'lng' => 122.9814], // Enrique B. Magalona
        '064509000' => ['lat' => 10.8403, 'lng' => 123.4992], // Escalante City
        '064510000' => ['lat' => 10.0983, 'lng' => 122.8706], // Himamaylan City
        '064511000' => ['lat' => 10.2706, 'lng' => 122.8507], // Hinigaran
        '064512000' => ['lat' => 9.6018,  'lng' => 122.4670], // Hinoba-an
        '064513000' => ['lat' => 10.0333, 'lng' => 122.7667], // Ilog
        '064514000' => ['lat' => 10.2048, 'lng' => 122.9888], // Isabela
        '064515000' => ['lat' => 9.9889,  'lng' => 122.8122], // Kabankalan City
        '064516000' => ['lat' => 10.4258, 'lng' => 122.9214], // La Carlota City
        '064517000' => ['lat' => 10.3230, 'lng' => 123.0187], // La Castellana
        '064518000' => ['lat' => 10.9539, 'lng' => 123.1225], // Manapla
        '064519000' => ['lat' => 10.2708, 'lng' => 123.0734], // Moises Padilla
        '064520000' => ['lat' => 10.6047, 'lng' => 123.0408], // Murcia
        '064532000' => ['lat' => 10.5506, 'lng' => 123.2364], // Don Salvador Benedicto
        '064522000' => ['lat' => 10.5167, 'lng' => 122.8167], // Pulupandan
        '064523000' => ['lat' => 10.8964, 'lng' => 123.4244], // Sagay City
        '064524000' => ['lat' => 10.4939, 'lng' => 123.4203], // San Carlos City
        '064521000' => ['lat' => 10.3679, 'lng' => 122.8703], // Pontevedra
        '064526000' => ['lat' => 10.7953, 'lng' => 122.9764], // Silay City
        '064527000' => ['lat' => 9.7519,  'lng' => 122.4042], // Sipalay City
        '064528000' => ['lat' => 10.7372, 'lng' => 122.9669], // Talisay City
        '064525000' => ['lat' => 10.4167, 'lng' => 122.8500], // San Enrique
        '064529000' => ['lat' => 10.7155, 'lng' => 123.5172], // Toboso
        '064531000' => ['lat' => 10.9000, 'lng' => 123.0730], // City of Victorias
        '064530000' => ['lat' => 10.4614, 'lng' => 122.8241], // Valladolid
        // Negros Oriental
        '074601000' => ['lat' => 9.4636,  'lng' => 123.2266], // Amlan
        '074602000' => ['lat' => 9.8587,  'lng' => 123.1436], // Ayungon
        '074603000' => ['lat' => 9.2452,  'lng' => 123.2951], // Bacong
        '074604000' => ['lat' => 9.5906,  'lng' => 123.1219], // City of Bais
        '074605000' => ['lat' => 9.4200,  'lng' => 122.6300], // Basay
        '074606000' => ['lat' => 9.3647,  'lng' => 122.8014], // City of Bayawan
        '074607000' => ['lat' => 9.7557,  'lng' => 123.1408], // Bindoy
        '074608000' => ['lat' => 10.3861, 'lng' => 123.2219], // City of Canlaon
        '074609000' => ['lat' => 9.1911,  'lng' => 123.2655], // Dauin
        '074610000' => ['lat' => 9.3068,  'lng' => 123.3054], // Dumaguete City
        '074611000' => ['lat' => 10.1194, 'lng' => 123.2731], // City of Guihulngan
        '074612000' => ['lat' => 9.9791,  'lng' => 123.2003], // Jimalalud
        '074613000' => ['lat' => 10.0264, 'lng' => 123.2338], // La Libertad
        '074614000' => ['lat' => 9.7265,  'lng' => 122.9294], // Mabinay
        '074615000' => ['lat' => 9.6795,  'lng' => 123.1492], // Manjuyod
        '074616000' => ['lat' => 9.4722,  'lng' => 123.1184], // Pamplona
        '074617000' => ['lat' => 9.4138,  'lng' => 123.2417], // San Jose
        '074618000' => ['lat' => 9.3330,  'lng' => 122.8631], // Santa Catalina
        '074619000' => ['lat' => 9.0641,  'lng' => 123.0323], // Siaton
        '074620000' => ['lat' => 9.3589,  'lng' => 123.2847], // Sibulan
        '074621000' => ['lat' => 9.5161,  'lng' => 123.1583], // City of Tanjay
        '074622000' => ['lat' => 9.9231,  'lng' => 123.1723], // Tayasan
        '074623000' => ['lat' => 9.2817,  'lng' => 123.2446], // Valencia
        '074624000' => ['lat' => 10.3348, 'lng' => 123.3260], // Vallehermoso
        '074625000' => ['lat' => 9.1019,  'lng' => 123.1987], // Zamboanguita
    ];

    /**
     * Load the shared Negros Island dataset from config/negros-locations.json.
     * This is the single source of truth for cities, barangays and zip codes —
     * only Negros Occidental (064500000) and Negros Oriental (074600000) are
     * present, so lookups can never leak LGUs outside the island.
     *
     * @return array<string, mixed>
     */
    private static function negrosDataset(): array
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
    private static function negrosCitiesByCode(): array
    {
        static $byCode = null;

        if ($byCode === null) {
            $byCode = [];
            foreach (self::negrosDataset()['cities'] ?? [] as $city) {
                $code = (string) ($city['code'] ?? '');
                if ($code !== '') {
                    $byCode[$code] = $city;
                }
            }
        }

        return $byCode;
    }



    /**
     * Get Negros Island provinces only (Negros Occidental and Negros Oriental),
     * returned directly from memory with their PSGC codes — no external HTTP
     * request is made, so this can never throw a 500. Cached forever under
     * psgc:negros:provinces.
     *
     * @return array<int, array<string, mixed>>
     */
    public function getProvinces(): array
    {
        return Cache::rememberForever(self::NEGROS_PROVINCES_CACHE_KEY, function () {
            $provinces = [];

            foreach (self::negrosDataset()['provinces'] ?? [] as $province) {
                $provinces[] = [
                    'code' => $province['code'] ?? '',
                    'name' => $province['name'] ?? '',
                    'region' => $province['region'] ?? '',
                ];
            }

            return $provinces;
        });
    }

    /**
     * Resolve a province input (PSGC code or province name) to its PSGC code.
     * Returns null for anything outside Negros Island so lookups never leak
     * LGUs from other islands and never throw.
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
     * Get sorted cities/municipalities of a Negros Island province.
     * Accepts a PSGC province code or a province name. Falls back to an empty
     * array on HTTP failure so lookups never 500.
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

            foreach (self::negrosCitiesByCode() as $cityCode => $city) {
                if ((string) ($city['provinceCode'] ?? '') !== $code) {
                    continue;
                }

                $coordinates = self::NEGROS_CITY_COORDINATES[$cityCode] ?? [
                    'lat' => null,
                    'lng' => null,
                ];

                $cities[] = [
                    'code' => $cityCode,
                    'name' => $city['name'] ?? '',
                    'lat' => $coordinates['lat'],
                    'lng' => $coordinates['lng'],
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
     * code across both Negros Island provinces. Returns null when unknown so
     * lookups never throw.
     */
    private function resolveCityCode(string $input): ?string
    {
        foreach (self::negrosCitiesByCode() as $cityCode => $city) {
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
     * Accepts a PSGC city code or a city name. Falls back to an empty array on
     * HTTP failure so lookups never 500.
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

            foreach (self::negrosCitiesByCode() as $cityCodeKey => $city) {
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
     *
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

        $lookup = self::zipCodeLookupMap();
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
    private static function zipCodeLookupMap(): array
    {
        static $map = null;

        if ($map === null) {
            $map = [];

            foreach (self::negrosCitiesByCode() as $city) {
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
     * Forward-geocode a query bounded to Negros Island, cached 7 days.
     * Returns null when Photon is unreachable so callers keep local data.
     *
     * @return array<int, array<string, mixed>>|null
     */
    public function forwardGeocode(string $query): ?array
    {
        $cacheKey = 'psgc:forward:' . md5($query);

        try {
            return Cache::remember($cacheKey, self::GEOCODE_CACHE_TTL, function () use ($query) {
                $response = Http::timeout(8)->withoutVerifying()->get(
                    self::PHOTON_BASE_URL . '/api/',
                    [
                        'q' => $query,
                        'bbox' => self::NEGROS_BBOX,
                        'limit' => 10,
                    ],
                )->throw();

                return $response->json()['features'] ?? [];
            });
        } catch (\Throwable) {
            return null;
        }
    }

    /**
     * Reverse-geocode a lat/lon pair using Photon, cached 7 days.
     *
     * @return array<int, array<string, mixed>>
     */
    public function reverseGeocode(float $lat, float $lon): array
    {
        $cacheKey = sprintf('psgc:reverse:%.6f,%.6f', $lat, $lon);

        try {
            return Cache::remember($cacheKey, self::GEOCODE_CACHE_TTL, function () use ($lat, $lon) {
                $response = Http::timeout(8)->withoutVerifying()->get(
                    self::PHOTON_BASE_URL . '/api/reverse/',
                    [
                        'lat' => $lat,
                        'lon' => $lon,
                    ],
                )->throw();

                return $response->json()['features'] ?? [];
            });
        } catch (\Throwable) {
            return [];
        }
    }

    /**
     * Check whether a PSGC province code belongs to Negros Island.
     */
    private function isNegrosProvinceCode(string $provinceCode): bool
    {
        foreach ($this->getProvinces() as $province) {
            if ((string) ($province['code'] ?? '') === $provinceCode) {
                return true;
            }
        }

        return false;
    }

    /**
     * PSGC codes of every Negros Island city/municipality, derived from the
     * cached Negros province lists. Used to validate city codes before any
     * barangay lookup.
     *
     * @return array<int, string>
     */
    private function negrosCityCodes(): array
    {
        return array_keys(self::negrosCitiesByCode());
    }
}

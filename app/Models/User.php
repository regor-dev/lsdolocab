<?php

namespace App\Models;

use App\Models\Order;
use App\Models\StockLog;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Illuminate\Pagination\LengthAwarePaginator;
use Illuminate\Support\Facades\Storage;
use Spatie\Permission\Traits\HasRoles;

#[Fillable(['name', 'email', 'password', 'birth_date', 'age', 'gender', 'address', 'cellphone_number', 'img', 'phone', 'billing_name', 'billing_address', 'billing_city', 'billing_postal_code', 'billing_country', 'payment_method', 'payment_reference'])]
class User extends Authenticatable
{
    use HasFactory, Notifiable, HasRoles;

    protected $hidden = [
        'password',
        'remember_token',
    ];

    protected $appends = ['avatar_url'];

    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'password' => 'hashed',
        ];
    }

    public function hasCompletedProfile(): bool
    {
        return filled($this->birth_date)
            && filled($this->address)
            && filled($this->cellphone_number);
    }

    public function isCustomer(): bool
    {
        return $this->hasRole('Customer');
    }

    public function hasBillingInformation(): bool
    {
        return filled($this->billing_name)
            && filled($this->billing_address)
            && filled($this->billing_city)
            && filled($this->billing_country)
            && filled($this->payment_method);
    }

    public function getAvatarUrlAttribute(): ?string
    {
        $avatar = $this->img;

        if (empty($avatar)) {
            return null;
        }

        // External links (http(s)://) are returned as-is; local storage
        // paths are resolved through the public disk, returning null when
        // the file is missing so broken image icons never render.
        if (str_starts_with($avatar, 'http://') || str_starts_with($avatar, 'https://')) {
            return $avatar;
        }

        return Storage::disk('public')->exists($avatar)
            ? Storage::disk('public')->url($avatar)
            : null;
    }

    public function toCustomerProfile(): array
    {
        $decoded = null;
        $street = '';
        $barangay = '';

        // 1. Parse users.address when it is JSON with street/street_address
        //    and barangay keys (structured data wins).
        if (is_string($this->address)) {
            $decoded = json_decode($this->address, true);
            if (is_array($decoded)) {
                $street = (string) ($decoded['street'] ?? $decoded['street_address'] ?? '');
                $barangay = (string) ($decoded['barangay'] ?? '');
            }
        }

        // 2. Fall back: split billing_address on the last comma,
        //    "<street>, <barangay>", filling any missing parts.
        if (($street === '' || $barangay === '') && filled($this->billing_address)) {
            $raw = (string) $this->billing_address;
            $pos = strrpos($raw, ',');
            if ($pos !== false) {
                if ($street === '') {
                    $street = trim(substr($raw, 0, $pos));
                }
                if ($barangay === '') {
                    $barangay = trim(substr($raw, $pos + 1));
                }
            }
        }

        // 3. Compose the backward-compatible combined address.
        $address = implode(', ', array_filter([$street, $barangay], fn ($part) => $part !== ''));

        $city = $this->billing_city ?: ($decoded['city'] ?? null);
        $country = $this->billing_country ?: 'Philippines';

        // 4. Never leave the address blank: city, then 'Philippines'.
        if (! filled($address)) {
            $address = filled($city) ? (string) $city : 'Philippines';
        }

        return [
            'name' => $this->billing_name ?: $this->name,
            'email' => $this->email,
            'phone' => $this->cellphone_number ?: $this->phone,
            'street' => $street,
            'barangay' => $barangay,
            'address' => $address,
            'city' => $city,
            'postal_code' => $this->billing_postal_code
                ?: ($city ? \App\Services\PhilippineZipCodeService::lookup($city) : null),
            'country' => $country,
            'payment_method' => in_array($this->payment_method, ['gcash', 'cod', 'counter'], true)
                ? $this->payment_method
                : 'gcash',
            'payment_reference' => $this->payment_reference,
        ];
    }

    public function orders(): HasMany
    {
        return $this->hasMany(Order::class);
    }

    public function stockLogs(): HasMany
    {
        return $this->hasMany(StockLog::class);
    }

    public static function paginated(array $filters = []): LengthAwarePaginator
    {
        $search = trim((string) ($filters['search'] ?? ''));
        $role = trim((string) ($filters['role'] ?? ''));

        return static::query()
            // The list never needs the base64 `img` blob or billing/payment columns.
            ->select(['id', 'name', 'email', 'age', 'gender', 'address', 'created_at', 'updated_at'])
            ->selectRaw('(img IS NOT NULL) AS has_img')
            ->withCasts(['has_img' => 'boolean'])
            ->with('roles:id,name')
            ->when($search !== '', function ($query) use ($search) {
                $term = '%'.addcslashes($search, '\\%_').'%';

                $query->where(fn ($q) => $q->where('name', 'like', $term)->orWhere('email', 'like', $term));
            })
            ->when($role !== '', fn ($query) => $query->whereHas('roles', fn ($q) => is_numeric($role)
                ? $q->where('roles.id', (int) $role)
                : $q->where('roles.name', $role)))
            ->latest()
            ->latest('id')
            ->paginate(10)
            ->withQueryString();
    }

    public static function staffs(): \Illuminate\Database\Eloquent\Collection
    {
        return static::query()
            ->whereHas('roles', fn ($query) => $query->where('name', 'Staff'))
            ->orderBy('name')
            ->get(['id', 'name', 'email']);
    }

    public static function formOptions(): array
    {
        return static::query()
            ->orderBy('name')
            ->get(['id', 'name'])
            ->map(fn (User $user) => [
                'value' => $user->id,
                'label' => $user->name,
            ])
            ->all();
    }
}
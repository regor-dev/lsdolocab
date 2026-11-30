<?php

namespace App\Console\Commands;

use App\Services\ImageOptimizationService;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;

class ConvertImagesToWebp extends Command
{
    /**
     * The name and signature of the console command.
     *
     * @var string
     */
    protected $signature = 'images:convert-webp';

    /**
     * The console command description.
     *
     * @var string
     */
    protected $description = 'Convert stored product, brand, and avatar images and legacy base64 img values to WebP files on the public disk.';

    /** @var array<string, string> Storage directory => database table holding the `img` path. */
    protected const DISK_TABLES = [
        'products' => 'products',
        'brands'   => 'brands',
        'avatars'  => 'users',
    ];

    public function handle(ImageOptimizationService $images): int
    {
        $converted = 0;

        // 1. Image files already sitting on the public disk.
        foreach (self::DISK_TABLES as $directory => $table) {
            foreach (Storage::disk('public')->allFiles($directory) as $storedPath) {
                if (str_ends_with($storedPath, '.webp')) {
                    continue;
                }

                $bytes = Storage::disk('public')->get($storedPath);
                $newPath = $this->optimize($images, $bytes, $directory);
                if ($newPath === null) {
                    continue;
                }

                DB::table($table)->where('img', $storedPath)->update(['img' => $newPath]);

                if ($storedPath !== $newPath && Storage::disk('public')->exists($storedPath)) {
                    Storage::disk('public')->delete($storedPath);
                }

                $converted++;
                $this->line("  {$storedPath} => {$newPath}");
            }
        }

        // 2. Legacy data:image/...;base64, values in the `img` columns.
        foreach (self::DISK_TABLES as $directory => $table) {
            $rows = DB::table($table)->where('img', 'like', 'data:image/%')->get(['id', 'img']);

            foreach ($rows as $row) {
                if (! preg_match('#^data:image/(?:jpeg|png|gif|webp);base64,([A-Za-z0-9+/=]+)$#', $row->img, $m)) {
                    continue;
                }

                $bytes = base64_decode($m[1], true);
                if ($bytes === false || $bytes === '') {
                    continue;
                }

                $newPath = $this->optimize($images, $bytes, $directory);
                if ($newPath === null) {
                    continue;
                }

                DB::table($table)->where('id', $row->id)->update(['img' => $newPath]);
                $converted++;
                $this->line("  {$table} id {$row->id} (legacy base64) => {$newPath}");
            }
        }

        $this->info(sprintf('Converted %d image(s) to WebP.', $converted));

        return self::SUCCESS;
    }

    private function optimize(ImageOptimizationService $images, string $bytes, string $directory): ?string
    {
        try {
            return $images->storeAsWebp($bytes, $directory);
        } catch (\Throwable $e) {
            $this->warn(sprintf('Skipped unprocessable image: %s', $e->getMessage()));

            return null;
        }
    }
}

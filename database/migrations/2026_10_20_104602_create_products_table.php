<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::create('products', function (Blueprint $table) {
            $table->id();
            $table->foreignId('brand_id')->constrained('brands')->cascadeOnDelete();
            $table->foreignId('product_var_id')
            ->constrained('product_variants')
            ->cascadeOnDelete();
            $table->string('name');
            $table->text('description')->nullable();
            $table->text('img')->nullable();
            $table->json('size_stocks')->nullable();
            $table->timestamps();
            // Admin search & filter lookups.
            $table->index('name', 'products_name_index');
            $table->index('brand_id', 'products_brand_id_index');
        }); 
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('products');
    }
};

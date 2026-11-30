<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Review extends Model
{
    use HasFactory;

    protected $fillable = [
        'reviewer_name',
        'grade_level',
        'section',
        'instagram_username',
        'rating',
        'comment',
    ];

    protected $casts = [
        'rating' => 'integer',
    ];
}
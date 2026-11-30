<?php

namespace App\Http\Controllers;

use App\Models\Review;
use Illuminate\Http\Request;
use Inertia\Inertia;

class AboutController extends Controller
{
    public function index()
    {
        $reviews = Review::latest()->get();
        $averageRating = $reviews->count() > 0 ? round($reviews->avg('rating'), 1) : 0;
        $totalReviews = $reviews->count();

        return Inertia::render('about/index', [
            'reviews' => $reviews,
            'averageRating' => $averageRating,
            'totalReviews' => $totalReviews,
        ]);
    }

    public function store(Request $request)
    {
        $validated = $request->validate([
            'reviewer_name' => 'required|string|max:100',
            'grade_level' => 'required|string|max:50',
            'section' => 'required|string|max:100',
            'instagram_username' => 'nullable|string|max:64',
            'rating' => 'required|integer|min:1|max:5',
            'comment' => 'required|string|min:3|max:1000',
        ]);

        // Strip leading @ from instagram username
        if (!empty($validated['instagram_username'])) {
            $validated['instagram_username'] = ltrim($validated['instagram_username'], '@');
        }

        Review::create($validated);

        return redirect()->back()->with('success', 'Thank you for your review!');
    }
}
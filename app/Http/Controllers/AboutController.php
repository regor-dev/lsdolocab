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

        return Inertia::render('welcome', [
            'reviews' => $reviews,
            'averageRating' => $averageRating,
            'totalReviews' => $totalReviews,
        ]);
    }

    public function customerReviews()
    {
        $reviews = Review::latest()->get();
        $averageRating = $reviews->count() > 0 ? round($reviews->avg('rating'), 1) : 0;
        $totalReviews = $reviews->count();

        return Inertia::render('customer/reviews', [
            'reviews' => $reviews,
            'averageRating' => $averageRating,
            'totalReviews' => $totalReviews,
        ]);
    }

    public function store(Request $request)
    {
        $user = $request->user();

        $validated = $request->validate([
            'reviewer_name' => $user ? 'nullable|string|max:100' : 'required|string|max:100',
            'email' => 'nullable|email|max:150',
            'grade_level' => 'nullable|string|max:50',
            'section' => 'required|string|max:100',
            'instagram_username' => 'nullable|string|max:64',
            'rating' => 'required|integer|min:1|max:5',
            'comment' => 'required|string|min:3|max:1000',
        ]);

        $reviewerName = $user?->name ?? $validated['reviewer_name'];
        $email = $user?->email ?? ($validated['email'] ?? null);

        if (! empty($validated['instagram_username'])) {
            $validated['instagram_username'] = ltrim($validated['instagram_username'], '@');
        }

        Review::create([
            'reviewer_name' => $reviewerName,
            'grade_level' => $email ?: ($validated['grade_level'] ?? 'Customer'),
            'section' => $validated['section'],
            'instagram_username' => $validated['instagram_username'] ?? null,
            'rating' => $validated['rating'],
            'comment' => $validated['comment'],
        ]);

        return redirect()->back()->with('success', 'Thank you for your review!');
    }
}
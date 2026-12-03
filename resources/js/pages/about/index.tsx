import AppLayout from '@/layouts/app-layout';
import { Head, useForm } from '@inertiajs/react';
import {
    CheckCircle2,
    Instagram,
    Loader2,
    MessageSquare,
    Send,
    Sparkles,
    Star,
} from 'lucide-react';
import { type FormEventHandler, useState } from 'react';

interface Review {
    id: number;
    reviewer_name: string;
    grade_level: string;
    section: string;
    instagram_username: string | null;
    rating: number;
    comment: string;
    created_at: string;
}

interface AboutProps {
    reviews: Review[];
    averageRating: number;
    totalReviews: number;
}

const dateFormatter = new Intl.DateTimeFormat('en-PH', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
});

export default function AboutIndex({ reviews, averageRating, totalReviews }: AboutProps) {
    const [hoveredRating, setHoveredRating] = useState(0);
    const [selectedRating, setSelectedRating] = useState(0);
    const [submittedSuccess, setSubmittedSuccess] = useState(false);

    const { data, setData, post, errors, processing, reset } = useForm({
        reviewer_name: '',
        grade_level: '',
        section: '',
        instagram_username: '',
        rating: 0,
        comment: '',
    });

    const handleRatingClick = (rating: number) => {
        setSelectedRating(rating);
        setData('rating', rating);
    };

    const handleSubmit: FormEventHandler = (e) => {
        e.preventDefault();
        if (selectedRating === 0 || processing) return;

        setSubmittedSuccess(false);
        post(route('about.reviews.store'), {
            preserveScroll: true,
            onSuccess: () => {
                reset();
                setSelectedRating(0);
                setHoveredRating(0);
                setSubmittedSuccess(true);
            },
        });
    };

    const renderStars = (rating: number, interactive = false, sizeClass = 'size-4') => {
        const activeValue = interactive ? hoveredRating || selectedRating : Math.round(rating);

        return (
            <div
                className="flex items-center gap-1"
                onMouseLeave={interactive ? () => setHoveredRating(0) : undefined}
            >
                {[1, 2, 3, 4, 5].map((star) => {
                    const isFilled = star <= activeValue;
                    return (
                        <button
                            key={star}
                            type="button"
                            disabled={!interactive}
                            onClick={interactive ? () => handleRatingClick(star) : undefined}
                            onMouseEnter={interactive ? () => setHoveredRating(star) : undefined}
                            aria-label={interactive ? `Rate ${star} out of 5 stars` : undefined}
                            className={
                                interactive
                                    ? 'rounded p-0.5 transition-transform hover:scale-110 focus:outline-none'
                                    : 'cursor-default'
                            }
                        >
                            <Star
                                className={`${sizeClass} transition-colors ${
                                    isFilled
                                        ? 'fill-amber-400 text-amber-400'
                                        : 'text-neutral-700'
                                }`}
                                strokeWidth={2}
                            />
                        </button>
                    );
                })}
            </div>
        );
    };

    return (
        <AppLayout>
            <Head title="About Us | LS Dolocab" />

            <main className="mx-auto w-full max-w-6xl px-4 py-10 text-white sm:px-6 lg:px-8 lg:py-14">
                {/* Editorial Brand Story Section */}
                <section className="relative overflow-hidden rounded-3xl border border-white/10 bg-[#111113] p-6 sm:p-10 lg:p-12">
                    <div className="pointer-events-none absolute -top-24 -right-24 h-72 w-72 rounded-full bg-white/[0.03] blur-3xl" />

                    <div className="relative z-10 mx-auto max-w-3xl text-center">
                        <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.04] px-4 py-1.5 text-[11px] font-bold tracking-[0.22em] text-neutral-300 uppercase">
                            <Sparkles className="size-3 text-white" />
                            Our Story
                        </span>
                        <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-white sm:text-4xl lg:text-5xl">
                            About LS Dolocab
                        </h1>
                        <p className="mt-3 text-sm leading-relaxed text-neutral-400 sm:text-base">
                            Your trusted destination for authentic footwear across Negros Island. Every step should be taken in style, comfort, and confidence.
                        </p>
                    </div>

                    <div className="relative z-10 mx-auto mt-8 max-w-3xl space-y-4 text-center text-sm leading-relaxed text-neutral-300 sm:text-base">
                        <p>
                            <strong className="font-bold text-white">LS Dolocab</strong> started with a simple mission: to bring high-quality, stylish footwear to everyone. From everyday street classics to performance runners, we curate silhouettes that blend timeless design with modern comfort.
                        </p>
                        <p className="text-neutral-400">
                            Every pair in our catalog is handpicked from trusted global labels—including Nike, Adidas, Puma, New Balance, and Asics—so you always get verified authenticity at fair prices.
                        </p>
                    </div>

                    {/* Brand Pillars */}
                    <div className="relative z-10 mt-10 grid gap-4 border-t border-white/10 pt-8 sm:grid-cols-3">
                        <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-5 text-center">
                            <div className="text-3xl font-extrabold tracking-tight text-white tabular-nums">
                                500+
                            </div>
                            <div className="mt-1 text-xs font-semibold tracking-wider text-neutral-400 uppercase">
                                Styles Curated
                            </div>
                        </div>
                        <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-5 text-center">
                            <div className="text-3xl font-extrabold tracking-tight text-white tabular-nums">
                                5
                            </div>
                            <div className="mt-1 text-xs font-semibold tracking-wider text-neutral-400 uppercase">
                                Iconic Brands
                            </div>
                        </div>
                        <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-5 text-center">
                            <div className="text-3xl font-extrabold tracking-tight text-white tabular-nums">
                                100%
                            </div>
                            <div className="mt-1 text-xs font-semibold tracking-wider text-neutral-400 uppercase">
                                Authentic Pairs
                            </div>
                        </div>
                    </div>
                </section>

                {/* Customer Reviews Section */}
                <section className="mt-14">
                    <div className="mb-6 flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
                        <div>
                            <p className="text-[11px] font-bold tracking-[0.24em] text-neutral-400 uppercase">
                                Community Feedback
                            </p>
                            <h2 className="mt-1 text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
                                Customer Reviews
                            </h2>
                        </div>
                        <p className="text-xs text-neutral-500">
                            Verified feedback from LS Dolocab buyers
                        </p>
                    </div>

                    {/* Fixed Rating Summary Card (No Horizontal Overflow) */}
                    <div className="mb-8 rounded-2xl border border-white/10 bg-[#111113] p-6 sm:p-8">
                        <div className="grid items-center gap-8 md:grid-cols-12">
                            {/* Overall Score */}
                            <div className="flex flex-col items-center justify-center border-b border-white/10 pb-6 text-center md:col-span-4 md:border-r md:border-b-0 md:pr-6 md:pb-0">
                                <div className="text-5xl font-extrabold tracking-tight text-white tabular-nums sm:text-6xl">
                                    {averageRating.toFixed(1)}
                                </div>
                                <div className="mt-2.5">
                                    {renderStars(averageRating, false, 'size-5')}
                                </div>
                                <p className="mt-2 text-xs font-medium text-neutral-400">
                                    Based on {totalReviews} review{totalReviews !== 1 ? 's' : ''}
                                </p>
                            </div>

                            {/* Vertical Star Breakdown Bars */}
                            <div className="flex flex-col gap-2.5 md:col-span-8">
                                {[5, 4, 3, 2, 1].map((star) => {
                                    const count = reviews.filter((r) => r.rating === star).length;
                                    const percentage =
                                        totalReviews > 0 ? (count / totalReviews) * 100 : 0;

                                    return (
                                        <div key={star} className="flex items-center gap-3">
                                            <div className="flex w-10 shrink-0 items-center justify-end gap-1 text-xs font-bold text-neutral-300 tabular-nums">
                                                <span>{star}</span>
                                                <Star className="size-3.5 fill-amber-400 text-amber-400" />
                                            </div>
                                            <div className="h-2 flex-1 overflow-hidden rounded-full bg-white/10">
                                                <div
                                                    className="h-full rounded-full bg-white transition-all duration-500"
                                                    style={{ width: `${percentage}%` }}
                                                />
                                            </div>
                                            <span className="w-8 shrink-0 text-right text-xs font-semibold text-neutral-400 tabular-nums">
                                                {count}
                                            </span>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>
                    </div>

                    {/* 2-Column Layout: Write a Review + Reviews Feed */}
                    <div className="grid items-start gap-8 lg:grid-cols-12">
                        {/* Left Column: Write a Review Form */}
                        <div className="rounded-2xl border border-white/10 bg-[#111113] p-6 lg:sticky lg:top-24 lg:col-span-5">
                            <h3 className="text-lg font-extrabold tracking-tight text-white">
                                Write a Review
                            </h3>
                            <p className="mt-1 text-xs text-neutral-400">
                                Share your experience with LS Dolocab
                            </p>

                            {submittedSuccess && (
                                <div
                                    className="mt-4 flex items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-2.5 text-xs text-emerald-300"
                                    role="status"
                                >
                                    <CheckCircle2 className="size-4 shrink-0 text-emerald-400" />
                                    <span>Thank you! Your review has been posted.</span>
                                </div>
                            )}

                            <form onSubmit={handleSubmit} className="mt-5 space-y-4">
                                <div>
                                    <label
                                        htmlFor="reviewer_name"
                                        className="mb-1.5 block text-[11px] font-bold tracking-[0.14em] text-neutral-400 uppercase"
                                    >
                                        Your Name <span className="text-red-400">*</span>
                                    </label>
                                    <input
                                        id="reviewer_name"
                                        value={data.reviewer_name}
                                        onChange={(e) => setData('reviewer_name', e.target.value)}
                                        placeholder="Enter your name"
                                        required
                                        disabled={processing}
                                        className="w-full rounded-xl border border-white/15 bg-white/[0.04] px-3.5 py-2.5 text-base text-white placeholder:text-neutral-500 focus:border-white focus:outline-none sm:text-sm"
                                    />
                                    {errors.reviewer_name && (
                                        <p className="mt-1 text-xs text-red-400">{errors.reviewer_name}</p>
                                    )}
                                </div>

                                <div className="grid gap-3.5 sm:grid-cols-2">
                                    <div>
                                        <label
                                            htmlFor="grade_level"
                                            className="mb-1.5 block text-[11px] font-bold tracking-[0.14em] text-neutral-400 uppercase"
                                        >
                                            Grade Level <span className="text-red-400">*</span>
                                        </label>
                                        <input
                                            id="grade_level"
                                            value={data.grade_level}
                                            onChange={(e) => setData('grade_level', e.target.value)}
                                            placeholder="e.g. Grade 11"
                                            required
                                            disabled={processing}
                                            className="w-full rounded-xl border border-white/15 bg-white/[0.04] px-3.5 py-2.5 text-base text-white placeholder:text-neutral-500 focus:border-white focus:outline-none sm:text-sm"
                                        />
                                        {errors.grade_level && (
                                            <p className="mt-1 text-xs text-red-400">{errors.grade_level}</p>
                                        )}
                                    </div>

                                    <div>
                                        <label
                                            htmlFor="section"
                                            className="mb-1.5 block text-[11px] font-bold tracking-[0.14em] text-neutral-400 uppercase"
                                        >
                                            Section <span className="text-red-400">*</span>
                                        </label>
                                        <input
                                            id="section"
                                            value={data.section}
                                            onChange={(e) => setData('section', e.target.value)}
                                            placeholder="e.g. STEM-A"
                                            required
                                            disabled={processing}
                                            className="w-full rounded-xl border border-white/15 bg-white/[0.04] px-3.5 py-2.5 text-base text-white placeholder:text-neutral-500 focus:border-white focus:outline-none sm:text-sm"
                                        />
                                        {errors.section && (
                                            <p className="mt-1 text-xs text-red-400">{errors.section}</p>
                                        )}
                                    </div>
                                </div>

                                <div>
                                    <label
                                        htmlFor="instagram_username"
                                        className="mb-1.5 block text-[11px] font-bold tracking-[0.14em] text-neutral-400 uppercase"
                                    >
                                        Instagram <span className="font-normal text-neutral-500">(optional)</span>
                                    </label>
                                    <div className="relative">
                                        <span className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-sm text-neutral-500">
                                            @
                                        </span>
                                        <input
                                            id="instagram_username"
                                            value={data.instagram_username}
                                            onChange={(e) =>
                                                setData(
                                                    'instagram_username',
                                                    e.target.value.replace(/^@+/, ''),
                                                )
                                            }
                                            placeholder="yourusername"
                                            disabled={processing}
                                            className="w-full rounded-xl border border-white/15 bg-white/[0.04] py-2.5 pr-3.5 pl-8 text-base text-white placeholder:text-neutral-500 focus:border-white focus:outline-none sm:text-sm"
                                        />
                                    </div>
                                    {errors.instagram_username && (
                                        <p className="mt-1 text-xs text-red-400">
                                            {errors.instagram_username}
                                        </p>
                                    )}
                                </div>

                                <div>
                                    <span className="mb-1.5 block text-[11px] font-bold tracking-[0.14em] text-neutral-400 uppercase">
                                        Your Rating <span className="text-red-400">*</span>
                                    </span>
                                    <div className="flex items-center gap-3">
                                        {renderStars(selectedRating, true, 'size-6')}
                                        {selectedRating > 0 && (
                                            <span className="text-xs font-semibold text-neutral-400">
                                                {selectedRating} / 5
                                            </span>
                                        )}
                                    </div>
                                    {selectedRating === 0 && errors.rating && (
                                        <p className="mt-1 text-xs text-red-400">Please select a rating</p>
                                    )}
                                </div>

                                <div>
                                    <label
                                        htmlFor="comment"
                                        className="mb-1.5 block text-[11px] font-bold tracking-[0.14em] text-neutral-400 uppercase"
                                    >
                                        Your Review <span className="text-red-400">*</span>
                                    </label>
                                    <textarea
                                        id="comment"
                                        value={data.comment}
                                        onChange={(e) => setData('comment', e.target.value)}
                                        placeholder="Share your experience with LS Dolocab..."
                                        rows={4}
                                        required
                                        disabled={processing}
                                        className="w-full rounded-xl border border-white/15 bg-white/[0.04] px-3.5 py-2.5 text-base text-white placeholder:text-neutral-500 focus:border-white focus:outline-none sm:text-sm"
                                    />
                                    {errors.comment && (
                                        <p className="mt-1 text-xs text-red-400">{errors.comment}</p>
                                    )}
                                </div>

                                <button
                                    type="submit"
                                    disabled={processing || selectedRating === 0}
                                    className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-full bg-white px-6 text-xs font-extrabold tracking-[0.15em] text-black uppercase transition hover:bg-neutral-200 disabled:cursor-not-allowed disabled:opacity-40"
                                >
                                    {processing ? (
                                        <>
                                            <Loader2 className="size-4 animate-spin" />
                                            <span>Submitting...</span>
                                        </>
                                    ) : (
                                        <>
                                            <Send className="size-3.5" />
                                            <span>Submit Review</span>
                                        </>
                                    )}
                                </button>
                            </form>
                        </div>

                        {/* Right Column: Past Reviews Feed */}
                        <div className="space-y-4 lg:col-span-7">
                            {reviews.length > 0 ? (
                                reviews.map((review) => {
                                    const cleanHandle = review.instagram_username?.replace(/^@+/, '');

                                    return (
                                        <article
                                            key={review.id}
                                            className="rounded-2xl border border-white/10 bg-[#111113] p-6 transition hover:border-white/20"
                                        >
                                            <div className="flex flex-wrap items-start justify-between gap-3">
                                                <div className="flex items-center gap-3.5">
                                                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white text-sm font-black text-black uppercase">
                                                        {review.reviewer_name.charAt(0)}
                                                    </div>
                                                    <div>
                                                        <div className="flex flex-wrap items-center gap-2">
                                                            <h3 className="text-sm font-bold text-white">
                                                                {review.reviewer_name}
                                                            </h3>
                                                            {cleanHandle && (
                                                                <a
                                                                    href={`https://instagram.com/${encodeURIComponent(cleanHandle)}`}
                                                                    target="_blank"
                                                                    rel="noopener noreferrer"
                                                                    className="inline-flex items-center gap-1 rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-0.5 text-xs text-neutral-300 transition hover:border-white/25 hover:text-white"
                                                                >
                                                                    <Instagram className="size-3" />
                                                                    <span>@{cleanHandle}</span>
                                                                </a>
                                                            )}
                                                        </div>
                                                        <p className="mt-0.5 text-xs text-neutral-400">
                                                            {review.grade_level} · {review.section}
                                                        </p>
                                                    </div>
                                                </div>

                                                <time className="text-xs text-neutral-500">
                                                    {dateFormatter.format(new Date(review.created_at))}
                                                </time>
                                            </div>

                                            <div className="mt-4 flex items-center gap-2">
                                                {renderStars(review.rating, false, 'size-4')}
                                                <span className="text-xs font-bold text-neutral-300 tabular-nums">
                                                    {review.rating}/5
                                                </span>
                                            </div>

                                            <p className="mt-3 text-sm leading-relaxed text-neutral-300">
                                                {review.comment}
                                            </p>
                                        </article>
                                    );
                                })
                            ) : (
                                <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-white/15 bg-[#111113] px-6 py-16 text-center">
                                    <MessageSquare
                                        className="size-10 text-neutral-500"
                                        strokeWidth={1.5}
                                    />
                                    <h3 className="mt-4 text-base font-bold text-white">
                                        No reviews yet
                                    </h3>
                                    <p className="mt-1 text-sm text-neutral-400">
                                        Be the first to share your LS Dolocab experience!
                                    </p>
                                </div>
                            )}
                        </div>
                    </div>
                </section>
            </main>
        </AppLayout>
    );
}
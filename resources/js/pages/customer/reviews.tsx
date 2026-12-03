import AppLayout from '@/layouts/app-layout';
import { type SharedData } from '@/types';
import { Head, Link, useForm, usePage } from '@inertiajs/react';
import { CheckCircle2, Code2, ExternalLink, MessageSquarePlus, Star } from 'lucide-react';
import { useEffect } from 'react';

interface ReviewItem {
    id: number;
    reviewer_name: string;
    grade_level: string;
    section: string;
    instagram_username: string | null;
    rating: number;
    comment: string;
    created_at?: string;
}

interface CustomerReviewsProps {
    reviews?: ReviewItem[];
    averageRating?: number;
    totalReviews?: number;
}

const developmentTeam = [
    {
        name: 'Roger Roi O. Morillo',
        role: 'Lead Developer',
        featured: true,
    },
    {
        name: 'Kean Benedict Descalsota',
        role: 'Developer',
        featured: false,
    },
    {
        name: 'John Paul Baldomer',
        role: 'Developer',
        featured: false,
    },
    {
        name: 'Matthew Santia',
        role: 'Developer',
        featured: false,
    },
];

export default function CustomerReviews({
    reviews = [],
    averageRating = 0,
    totalReviews = 0,
}: CustomerReviewsProps) {
    const { auth, flash } = usePage<SharedData>().props;
    const user = auth?.user;

    const reviewForm = useForm({
        reviewer_name: user?.name ?? '',
        email: user?.email ?? '',
        section: '',
        instagram_username: '',
        rating: 5,
        comment: '',
    });

    useEffect(() => {
        if (user) {
            reviewForm.setData((prev) => ({
                ...prev,
                reviewer_name: user.name ?? prev.reviewer_name,
                email: user.email ?? prev.email,
            }));
        }
    }, [user?.name, user?.email]);

    function submitReview(e: React.FormEvent) {
        e.preventDefault();
        reviewForm.post(route('about.reviews.store'), {
            preserveScroll: true,
            onSuccess: () => {
                reviewForm.reset('section', 'instagram_username', 'comment');
                reviewForm.setData('rating', 5);
            },
        });
    }

    const starCounts: Record<number, number> = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
    for (const review of reviews) {
        const star = Math.min(5, Math.max(1, Math.round(Number(review.rating))));
        starCounts[star] = (starCounts[star] ?? 0) + 1;
    }

    return (
        <AppLayout>
            <Head title="Customer Reviews | LS Dolocab" />

            <main className="mx-auto w-full max-w-7xl px-4 py-8 pb-20 sm:px-6 lg:px-8">
                {flash?.success && (
                    <div
                        className="mb-6 flex items-center gap-2.5 rounded-2xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-300"
                        role="status"
                    >
                        <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
                        <span>{flash.success}</span>
                    </div>
                )}

                {/* Header */}
                <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
                    <div>
                        <p className="text-[11px] font-bold tracking-[0.24em] text-neutral-400 uppercase">
                            Community Feedback
                        </p>
                        <h1 className="mt-1 text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
                            Customer Reviews
                        </h1>
                        <p className="mt-2 max-w-xl text-sm text-neutral-400">
                            Share your experience with LS Dolocab. Your review appears both here and on our public showcase.
                        </p>
                    </div>

                    <Link
                        href="/#reviews"
                        className="inline-flex h-10 items-center gap-2 self-start rounded-full border border-white/15 bg-white/[0.04] px-4 text-xs font-bold tracking-wider text-neutral-200 uppercase transition hover:border-white/30 hover:bg-white/10 sm:self-auto"
                    >
                        <span>View on Public Page</span>
                        <ExternalLink className="h-3.5 w-3.5" />
                    </Link>
                </div>

                {/* SYSTEM DEVELOPMENT TEAM */}
                <section className="mt-8 rounded-3xl border border-white/10 bg-[#111113] p-6 sm:p-8">
                    <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
                        <div>
                            <div className="inline-flex items-center gap-2 text-xs font-bold tracking-[0.35em] text-neutral-500 uppercase">
                                <Code2 className="h-4 w-4 text-neutral-400" />
                                Behind The Platform
                            </div>
                            <h2 className="mt-3 text-2xl font-black tracking-tight text-white md:text-3xl">
                                SYSTEM DEVELOPMENT TEAM
                            </h2>
                        </div>
                        <p className="max-w-md text-sm text-neutral-400">
                            Designed and engineered to deliver seamless inventory management and member storefront shopping.
                        </p>
                    </div>

                    <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                        {developmentTeam.map((member) => (
                            <div
                                key={member.name}
                                className={`flex flex-col justify-between border p-6 transition ${
                                    member.featured
                                        ? 'border-white/40 bg-[#161618]'
                                        : 'border-white/10 bg-[#0b0b0d] hover:border-white/25'
                                }`}
                            >
                                <div>
                                    <span
                                        className={`inline-block text-[10px] font-bold tracking-[0.25em] uppercase ${
                                            member.featured ? 'text-white' : 'text-neutral-500'
                                        }`}
                                    >
                                        {member.role}
                                    </span>
                                    <h3 className="mt-2 text-base font-bold text-white">{member.name}</h3>
                                </div>

                                {member.featured && (
                                    <div className="mt-4 border-t border-white/10 pt-3">
                                        <span className="text-[11px] font-medium text-neutral-400">
                                            System Architecture &amp; Full-Stack
                                        </span>
                                    </div>
                                )}
                            </div>
                        ))}
                    </div>
                </section>

                {/* Rating Summary Card */}
                <section className="mt-8 grid grid-cols-1 gap-8 rounded-3xl border border-white/10 bg-[#111113] p-6 sm:p-8 md:grid-cols-12 md:items-center">
                    <div className="text-center md:col-span-4 md:border-r md:border-white/10 md:pr-8">
                        <p className="text-5xl font-black tracking-tight text-white">
                            {Number(averageRating || 0).toFixed(1)}
                        </p>
                        <div className="mt-3 flex items-center justify-center gap-1">
                            {[1, 2, 3, 4, 5].map((star) => (
                                <Star
                                    key={star}
                                    className={`h-4 w-4 ${
                                        star <= Math.round(Number(averageRating || 0))
                                            ? 'fill-amber-400 text-amber-400'
                                            : 'text-neutral-600'
                                    }`}
                                />
                            ))}
                        </div>
                        <p className="mt-2 text-xs text-neutral-400">
                            Based on {totalReviews} {totalReviews === 1 ? 'review' : 'reviews'}
                        </p>
                    </div>

                    <div className="space-y-2.5 md:col-span-8">
                        {[5, 4, 3, 2, 1].map((star) => {
                            const count = starCounts[star] ?? 0;
                            const percentage = totalReviews > 0 ? Math.round((count / totalReviews) * 100) : 0;
                            return (
                                <div key={star} className="flex items-center gap-3 text-xs">
                                    <span className="flex w-10 items-center gap-1 font-semibold text-neutral-300">
                                        {star} <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                                    </span>
                                    <div className="h-2 flex-1 overflow-hidden rounded-full bg-white/10">
                                        <div
                                            className="h-full rounded-full bg-white transition-all"
                                            style={{ width: `${percentage}%` }}
                                        />
                                    </div>
                                    <span className="w-8 text-right text-neutral-400 tabular-nums">{count}</span>
                                </div>
                            );
                        })}
                    </div>
                </section>

                {/* Write a Review Form */}
                <section className="mt-8 rounded-3xl border border-white/10 bg-[#111113] p-6 sm:p-8">
                    <form onSubmit={submitReview} className="space-y-5">
                        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                            <div className="flex items-center gap-2.5">
                                <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/15 bg-white/[0.04]">
                                    <MessageSquarePlus className="h-4 w-4 text-white" />
                                </div>
                                <div>
                                    <h2 className="text-base font-bold text-white">Write a Review</h2>
                                    <p className="text-xs text-neutral-400">
                                        Your name and email are automatically filled from your account.
                                    </p>
                                </div>
                            </div>

                            {/* Interactive Star Selector */}
                            <div className="flex items-center gap-1">
                                {[1, 2, 3, 4, 5].map((star) => (
                                    <button
                                        key={star}
                                        type="button"
                                        onClick={() => reviewForm.setData('rating', star)}
                                        className="rounded-lg p-1 transition hover:bg-white/5 focus:outline-none"
                                        aria-label={`Rate ${star} stars`}
                                    >
                                        <Star
                                            className={`h-6 w-6 transition ${
                                                star <= reviewForm.data.rating
                                                    ? 'fill-amber-400 text-amber-400'
                                                    : 'text-neutral-600 hover:text-neutral-400'
                                            }`}
                                        />
                                    </button>
                                ))}
                            </div>
                        </div>

                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                            <div>
                                <label className="block text-[11px] font-bold tracking-wider text-neutral-400 uppercase">
                                    Customer Name
                                </label>
                                <input
                                    type="text"
                                    value={reviewForm.data.reviewer_name}
                                    readOnly
                                    className="mt-1.5 w-full cursor-not-allowed rounded-xl border border-white/10 bg-white/[0.03] px-3.5 py-2.5 text-sm text-neutral-300"
                                />
                            </div>

                            <div>
                                <label className="block text-[11px] font-bold tracking-wider text-neutral-400 uppercase">
                                    Email Address
                                </label>
                                <input
                                    type="email"
                                    value={reviewForm.data.email}
                                    readOnly
                                    className="mt-1.5 w-full cursor-not-allowed rounded-xl border border-white/10 bg-white/[0.03] px-3.5 py-2.5 text-sm text-neutral-300"
                                />
                            </div>

                            <div>
                                <label
                                    htmlFor="customer-review-course"
                                    className="block text-[11px] font-bold tracking-wider text-neutral-300 uppercase"
                                >
                                    Course
                                </label>
                                <input
                                    id="customer-review-course"
                                    type="text"
                                    required
                                    value={reviewForm.data.section}
                                    onChange={(e) => reviewForm.setData('section', e.target.value)}
                                    placeholder="e.g. BSIT 3-A / BSCS"
                                    className="mt-1.5 w-full rounded-xl border border-white/15 bg-black/60 px-3.5 py-2.5 text-sm text-white placeholder-neutral-500 focus:border-white/40 focus:outline-none"
                                />
                                {reviewForm.errors.section && (
                                    <p className="mt-1 text-xs text-red-400">{reviewForm.errors.section}</p>
                                )}
                            </div>

                            <div>
                                <label
                                    htmlFor="customer-review-ig"
                                    className="block text-[11px] font-bold tracking-wider text-neutral-300 uppercase"
                                >
                                    Instagram <span className="font-normal text-neutral-500">(Optional)</span>
                                </label>
                                <input
                                    id="customer-review-ig"
                                    type="text"
                                    value={reviewForm.data.instagram_username}
                                    onChange={(e) => reviewForm.setData('instagram_username', e.target.value)}
                                    placeholder="@username"
                                    className="mt-1.5 w-full rounded-xl border border-white/15 bg-black/60 px-3.5 py-2.5 text-sm text-white placeholder-neutral-500 focus:border-white/40 focus:outline-none"
                                />
                                {reviewForm.errors.instagram_username && (
                                    <p className="mt-1 text-xs text-red-400">{reviewForm.errors.instagram_username}</p>
                                )}
                            </div>
                        </div>

                        <div>
                            <label
                                htmlFor="customer-review-comment"
                                className="block text-[11px] font-bold tracking-wider text-neutral-300 uppercase"
                            >
                                Comment
                            </label>
                            <textarea
                                id="customer-review-comment"
                                rows={3}
                                required
                                value={reviewForm.data.comment}
                                onChange={(e) => reviewForm.setData('comment', e.target.value)}
                                placeholder="Share your experience with your LS Dolocab pair..."
                                className="mt-1.5 w-full rounded-xl border border-white/15 bg-black/60 p-3.5 text-sm text-white placeholder-neutral-500 focus:border-white/40 focus:outline-none"
                            />
                            {reviewForm.errors.comment && (
                                <p className="mt-1 text-xs text-red-400">{reviewForm.errors.comment}</p>
                            )}
                        </div>

                        <div className="flex items-center justify-end">
                            <button
                                type="submit"
                                disabled={reviewForm.processing}
                                className="inline-flex h-11 items-center rounded-full bg-white px-7 text-xs font-extrabold tracking-[0.15em] text-black uppercase transition hover:bg-neutral-200 disabled:opacity-50"
                            >
                                {reviewForm.processing ? 'Submitting...' : 'Submit Review'}
                            </button>
                        </div>
                    </form>
                </section>

                {/* All Published Reviews */}
                <section className="mt-10">
                    <div className="mb-4 flex items-center justify-between">
                        <h2 className="text-lg font-extrabold tracking-tight text-white">
                            All Customer Reviews ({totalReviews})
                        </h2>
                        <span className="text-xs text-neutral-500">Synced with public landing page</span>
                    </div>

                    {reviews.length > 0 ? (
                        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
                            {reviews.map((review) => (
                                <div
                                    key={review.id}
                                    className="flex flex-col justify-between rounded-2xl border border-white/10 bg-[#111113] p-6"
                                >
                                    <div>
                                        <div className="flex items-start justify-between gap-2">
                                            <div className="min-w-0">
                                                <p className="truncate text-sm font-bold text-white">{review.reviewer_name}</p>
                                                {review.grade_level && (
                                                    <p className="truncate text-[11px] text-neutral-500">{review.grade_level}</p>
                                                )}
                                            </div>
                                            <div className="flex shrink-0 items-center gap-0.5">
                                                {[1, 2, 3, 4, 5].map((star) => (
                                                    <Star
                                                        key={star}
                                                        className={`h-3.5 w-3.5 ${
                                                            star <= review.rating
                                                                ? 'fill-amber-400 text-amber-400'
                                                                : 'text-neutral-600'
                                                        }`}
                                                    />
                                                ))}
                                            </div>
                                        </div>

                                        <div className="mt-2.5">
                                            <span className="inline-block rounded-md border border-white/10 bg-white/[0.04] px-2.5 py-0.5 text-[10px] font-semibold tracking-wider text-neutral-300 uppercase">
                                                {review.section}
                                            </span>
                                        </div>

                                        <p className="mt-3 text-xs leading-6 text-neutral-300">{review.comment}</p>
                                    </div>

                                    {review.instagram_username && (
                                        <p className="mt-4 border-t border-white/10 pt-3 text-[11px] text-neutral-500">
                                            @{review.instagram_username}
                                        </p>
                                    )}
                                </div>
                            ))}
                        </div>
                    ) : (
                        <div className="rounded-2xl border border-dashed border-white/15 bg-[#111113] p-12 text-center">
                            <p className="text-sm text-neutral-400">
                                No customer reviews yet. Be the first to share your feedback above!
                            </p>
                        </div>
                    )}
                </section>
            </main>
        </AppLayout>
    );
}
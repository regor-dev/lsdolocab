import { Star, Instagram, MessageSquare, Send, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import AppLayout from '@/layouts/app-layout';
import { Head, useForm } from '@inertiajs/react';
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

export default function AboutIndex({ reviews, averageRating, totalReviews }: AboutProps) {
    const [hoveredRating, setHoveredRating] = useState(0);
    const [selectedRating, setSelectedRating] = useState(0);
    const [isSubmitting, setIsSubmitting] = useState(false);

    const { data, setData, post, errors, processing } = useForm({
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

    const handleRatingHover = (rating: number) => {
        setHoveredRating(rating);
    };

    const handleRatingLeave = () => {
        setHoveredRating(0);
    };

    const handleSubmit: FormEventHandler = (e) => {
        e.preventDefault();
        if (selectedRating === 0) return;
        setIsSubmitting(true);
        post(route('about.reviews.store'), {
            onFinish: () => {
                setIsSubmitting(false);
                setSelectedRating(0);
                setHoveredRating(0);
            },
        });
    };

    const formatDate = (dateString: string) => {
        return new Date(dateString).toLocaleDateString('en-PH', {
            year: 'numeric',
            month: 'long',
            day: 'numeric',
        });
    };

    const renderStars = (rating: number, interactive = false) => {
        const stars = [];
        for (let i = 1; i <= 5; i++) {
            const isFilled = interactive
                ? i <= (hoveredRating || selectedRating)
                : i <= rating;
            stars.push(
                <Star
                    key={i}
                    className={`size-6 cursor-pointer transition-colors ${
                        isFilled ? 'fill-yellow-400 text-yellow-400' : 'text-gray-300 dark:text-gray-600'
                    }`}
                    onClick={interactive ? () => handleRatingClick(i) : undefined}
                    onMouseEnter={interactive ? () => handleRatingHover(i) : undefined}
                    onMouseLeave={interactive ? handleRatingLeave : undefined}
                    strokeWidth={2}
                />
            );
        }
        return <div className="flex items-center gap-1">{stars}</div>;
    };

    return (
        <AppLayout>
            <Head title="About Us | LS Dolocab" />

            <main className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
                {/* About Us Section */}
                <section className="mb-16">
                    <div className="text-center mb-10">
                        <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">About LS Dolocab</h1>
                        <p className="mt-4 text-lg text-muted-foreground max-w-2xl mx-auto">
                            Your trusted destination for premium footwear. We believe that every step should be taken in style, comfort, and confidence.
                        </p>
                    </div>

                    <Card className="border-border/50">
                        <CardContent className="pt-6">
                            <div className="space-y-6 text-muted-foreground leading-relaxed">
                                <p>
                                    <strong>LS Dolocab</strong> started with a simple mission: to bring high-quality, stylish footwear to everyone.
                                    From classic sneakers to performance running shoes, we curate a collection that blends timeless design with modern comfort.
                                </p>
                                <p>
                                    Every pair in our store is handpicked for quality, durability, and style. We work with trusted brands like Nike, Adidas, Puma,
                                    New Balance, and Asics to ensure you get authentic products at fair prices.
                                </p>
                                <p>
                                    Whether you're looking for your next daily driver, a pair for your morning runs, or something special for a night out,
                                    LS Dolocab has you covered. Our easy-to-use storefront lets you browse by brand, filter by size, and checkout seamlessly.
                                </p>
                                <div className="grid gap-4 sm:grid-cols-3 pt-4 border-t">
                                    <div className="text-center p-4 rounded-lg bg-muted/50">
                                        <div className="text-3xl font-bold text-primary">500+</div>
                                        <div className="text-sm text-muted-foreground">Styles Available</div>
                                    </div>
                                    <div className="text-center p-4 rounded-lg bg-muted/50">
                                        <div className="text-3xl font-bold text-primary">5</div>
                                        <div className="text-sm text-muted-foreground">Top Brands</div>
                                    </div>
                                    <div className="text-center p-4 rounded-lg bg-muted/50">
                                        <div className="text-3xl font-bold text-primary">100%</div>
                                        <div className="text-sm text-muted-foreground">Authentic Products</div>
                                    </div>
                                </div>
                            </div>
                        </CardContent>
                    </Card>
                </section>

                {/* Reviews Section */}
                <section>
                    <div className="mb-8">
                        <h2 className="text-3xl font-bold tracking-tight">Customer Reviews</h2>
                        <p className="mt-2 text-muted-foreground">See what our customers have to say about their experience.</p>
                    </div>

                    {/* Review Stats */}
                    <Card className="mb-8 border-border/50">
                        <CardContent className="pt-6">
                            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-6">
                                <div className="flex items-center gap-4">
                                    <div className="text-5xl font-bold text-primary">{averageRating.toFixed(1)}</div>
                                    <div>
                                        {renderStars(Math.round(averageRating * 2) / 2)}
                                        <div className="text-sm text-muted-foreground">
                                            Based on {totalReviews} review{totalReviews !== 1 ? 's' : ''}
                                        </div>
                                    </div>
                                </div>
                                <div className="flex items-center gap-6 sm:gap-10">
                                    {[5, 4, 3, 2, 1].map((star) => {
                                        const count = reviews.filter((r) => r.rating === star).length;
                                        const percentage = totalReviews > 0 ? (count / totalReviews) * 100 : 0;
                                        return (
                                            <div key={star} className="flex items-center gap-2 w-full sm:w-64">
                                                <span className="text-sm font-medium w-8 text-right">{star}</span>
                                                <Star className="size-4 fill-yellow-400 text-yellow-400" />
                                                <div className="flex-1 h-2 bg-muted rounded-full overflow-hidden">
                                                    <div
                                                        className="h-full bg-primary transition-all"
                                                        style={{ width: `${percentage}%` }}
                                                    />
                                                </div>
                                                <span className="text-sm text-muted-foreground w-10">{count}</span>
                                            </div>
                                        );
                                    })}
                                </div>
                            </div>
                        </CardContent>
                    </Card>

                    {/* Write a Review Form */}
                    <Card className="mb-8 border-border/50">
                        <CardHeader>
                            <CardTitle>Write a Review</CardTitle>
                            <CardDescription>Share your experience with LS Dolocab</CardDescription>
                        </CardHeader>
                        <CardContent>
                            <form onSubmit={handleSubmit} className="space-y-6">
                                <div className="grid gap-4 sm:grid-cols-2">
                                    <div className="space-y-2">
                                        <Label htmlFor="reviewer_name">Your Name <span className="text-destructive">*</span></Label>
                                        <Input
                                            id="reviewer_name"
                                            value={data.reviewer_name}
                                            onChange={(e) => setData('reviewer_name', e.target.value)}
                                            placeholder="Enter your name"
                                            required
                                            disabled={processing}
                                        />
                                        {errors.reviewer_name && <p className="text-destructive text-sm">{errors.reviewer_name}</p>}
                                    </div>

                                    <div className="space-y-2">
                                        <Label htmlFor="grade_level">Grade Level <span className="text-destructive">*</span></Label>
                                        <Input
                                            id="grade_level"
                                            value={data.grade_level}
                                            onChange={(e) => setData('grade_level', e.target.value)}
                                            placeholder="e.g., Grade 10, College Freshman"
                                            required
                                            disabled={processing}
                                        />
                                        {errors.grade_level && <p className="text-destructive text-sm">{errors.grade_level}</p>}
                                    </div>
                                </div>

                                <div className="grid gap-4 sm:grid-cols-2">
                                    <div className="space-y-2">
                                        <Label htmlFor="section">Section <span className="text-destructive">*</span></Label>
                                        <Input
                                            id="section"
                                            value={data.section}
                                            onChange={(e) => setData('section', e.target.value)}
                                            placeholder="e.g., St. Francis, Section A"
                                            required
                                            disabled={processing}
                                        />
                                        {errors.section && <p className="text-destructive text-sm">{errors.section}</p>}
                                    </div>

                                    <div className="space-y-2">
                                        <Label htmlFor="instagram_username">Instagram Username (optional)</Label>
                                        <div className="relative">
                                            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground">@</span>
                                            <Input
                                                id="instagram_username"
                                                value={data.instagram_username}
                                                onChange={(e) => setData('instagram_username', e.target.value)}
                                                placeholder="yourusername"
                                                className="pl-7"
                                                disabled={processing}
                                            />
                                        </div>
                                        {errors.instagram_username && <p className="text-destructive text-sm">{errors.instagram_username}</p>}
                                    </div>
                                </div>

                                <div className="space-y-2">
                                    <Label>Your Rating <span className="text-destructive">*</span></Label>
                                    <div
                                        className="flex items-center gap-1"
                                        onMouseLeave={handleRatingLeave}
                                    >
                                        {renderStars(selectedRating, true)}
                                    </div>
                                    {selectedRating === 0 && errors.rating && (
                                        <p className="text-destructive text-sm">Please select a rating</p>
                                    )}
                                </div>

                                <div className="space-y-2">
                                    <Label htmlFor="comment">Your Review <span className="text-destructive">*</span></Label>
                                    <Textarea
                                        id="comment"
                                        value={data.comment}
                                        onChange={(e) => setData('comment', e.target.value)}
                                        placeholder="Share your experience with LS Dolocab..."
                                        rows={4}
                                        required
                                        disabled={processing}
                                    />
                                    {errors.comment && <p className="text-destructive text-sm">{errors.comment}</p>}
                                </div>

                                <Button type="submit" className="w-full sm:w-auto" disabled={processing || isSubmitting || selectedRating === 0}>
                                    {processing || isSubmitting ? (
                                        <>
                                            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                            Submitting...
                                        </>
                                    ) : (
                                        <>
                                            <Send className="mr-2 h-4 w-4" />
                                            Submit Review
                                        </>
                                    )}
                                </Button>
                            </form>
                        </CardContent>
                    </Card>

                    {/* Past Reviews Feed */}
                    <div className="space-y-4">
                        {reviews.length > 0 ? (
                            reviews.map((review) => (
                                <Card key={review.id} className="border-border/50">
                                    <CardContent className="pt-6">
                                        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
                                            <div className="flex items-start gap-4">
                                                <div className="bg-primary/10 text-primary flex h-12 w-12 items-center justify-center rounded-full text-xl font-bold">
                                                    {review.reviewer_name.charAt(0).toUpperCase()}
                                                </div>
                                                <div>
                                                    <div className="flex items-center gap-2">
                                                        <h3 className="font-semibold">{review.reviewer_name}</h3>
                                                        {review.instagram_username && (
                                                            <a
                                                                href={`https://instagram.com/${review.instagram_username}`}
                                                                target="_blank"
                                                                rel="noopener noreferrer"
                                                                className="flex items-center gap-1 text-sm text-muted-foreground hover:text-primary transition-colors"
                                                            >
                                                                <Instagram className="size-3.5" />
                                                                @{review.instagram_username}
                                                            </a>
                                                        )}
                                                    </div>
                                                    <p className="text-sm text-muted-foreground">
                                                        {review.grade_level} - {review.section}
                                                    </p>
                                                </div>
                                            </div>
                                            <div className="flex items-center gap-2 text-sm text-muted-foreground">
                                                <MessageSquare className="size-3.5" />
                                                {formatDate(review.created_at)}
                                            </div>
                                        </div>

                                        <div className="mt-4 flex items-center gap-1">
                                            {renderStars(review.rating)}
                                            <span className="text-sm font-medium ml-2">{review.rating}/5</span>
                                        </div>

                                        <p className="mt-4 text-muted-foreground leading-relaxed">{review.comment}</p>
                                    </CardContent>
                                </Card>
                            ))
                        ) : (
                            <Card className="border-border/50">
                                <CardContent className="py-12 text-center">
                                    <MessageSquare className="text-muted-foreground mx-auto size-12 mb-4" strokeWidth={1.5} />
                                    <h3 className="text-lg font-semibold">No reviews yet</h3>
                                    <p className="text-muted-foreground mt-1">Be the first to share your experience!</p>
                                </CardContent>
                            </Card>
                        )}
                    </div>
                </section>
            </main>
        </AppLayout>
    );
}
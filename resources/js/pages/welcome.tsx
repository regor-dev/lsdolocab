import { Head, Link, useForm, usePage } from '@inertiajs/react';
import {
    ArrowRight,
    Award,
    CheckCircle2,
    Clock,
    Code2,
    Lock,
    MapPin,
    Menu,
    PackageCheck,
    ShieldCheck,
    ShoppingBag,
    Sparkles,
    Star,
    Truck,
} from 'lucide-react';
import AppLogoIcon from '@/components/app-logo-icon';
import { useEffect, useState } from 'react';

import type { SharedData } from '@/types';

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

interface WelcomeProps {
    reviews?: ReviewItem[];
    averageRating?: number;
    totalReviews?: number;
}

const featuredProducts = [
    {
        id: 1,
        name: 'ASICS GEL-KAYANO 31',
        brand: 'ASICS',
        category: 'Running Shoes',
        price: '₱5,495',
        available: true,
        image: 'https://0990b9.a-cdn.akinoncloud.com/products/2025/02/07/4619271/bf5a74e7-67a9-41e6-9dd2-352c8fcb3458_size3840x3840_cropCenter.jpg',
    },
    {
        id: 2,
        name: 'Adidas Ultraboost',
        brand: 'Adidas',
        category: 'Running Shoes',
        price: '₱6,299',
        available: true,
        image: 'https://images.unsplash.com/photo-1511499008188-de491bbbae98?auto=format&fit=crop&w=800',
    },
    {
        id: 3,
        name: 'Nike Dunk Low',
        brand: 'Nike',
        category: 'Casual Shoes',
        price: '₱4,995',
        available: false,
        image: 'https://images.unsplash.com/photo-1552346154-21d32810aba3?w=800',
    },
];

const shopHighlights = [
    {
        icon: ShieldCheck,
        title: '100% Authentic Pairs',
        description:
            'Every pair in our catalog is handpicked from trusted global labels, verified, and inspected before being listed on our storefront.',
    },
    {
        icon: PackageCheck,
        title: 'Real-Time Size Inventory',
        description:
            'Registered members unlock live US size availability, exact pair counts, and instant reservation upon checkout.',
    },
    {
        icon: Truck,
        title: 'Tracked Order Fulfillment',
        description:
            'Monitor your order from pending confirmation to dispatch and delivery directly from your customer account.',
    },
    {
        icon: Award,
        title: 'Curated Everyday & Performance Lineup',
        description:
            'From everyday street classics to long-distance performance runners, we curate silhouettes that blend timeless design with comfort.',
    },
];

const shoppingSteps = [
    {
        step: '01',
        title: 'Create Your Member Account',
        description:
            'Sign up in seconds and complete your delivery profile so your orders are ready for seamless processing.',
    },
    {
        step: '02',
        title: 'Unlock Full Catalog & Sizing',
        description:
            'Browse the complete LS Dolocab store with full product specifications, colorways, and exact per-size stock.',
    },
    {
        step: '03',
        title: 'Reserve & Track Your Pair',
        description:
            'Add your size to cart or buy directly, then track every status update from your personal Order History.',
    },
];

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

export default function Welcome({
    reviews = [],
    averageRating = 0,
    totalReviews = 0,
}: WelcomeProps) {
    const { auth, flash } = usePage<SharedData>().props;
    const user = auth?.user;
    const [menuOpen, setMenuOpen] = useState(false);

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
        <>
            <Head title="LS Dolocab | Step Into Style" />

            <main className="min-h-screen bg-black text-white">
                {/* NAVIGATION */}
                <header className="sticky top-0 z-50 border-b border-white/10 bg-black/95 backdrop-blur">
                    <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-5">
                        {/* LS DOLOCAB LOGO */}
                        <Link href="/" className="flex items-center gap-3">
                            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-white">
                                <AppLogoIcon className="h-5 w-5" />
                            </div>

                            <span className="text-xl font-bold tracking-[0.15em] text-gray-300">Dolocab</span>
                        </Link>

                        {/* Desktop Navigation */}
                        <nav className="hidden items-center gap-8 text-sm font-medium md:flex">
                            <a href="#home" className="transition hover:text-gray-400">
                                Home
                            </a>

                            <a href="#products" className="transition hover:text-gray-400">
                                Collection
                            </a>

                            <a href="#how-it-works" className="transition hover:text-gray-400">
                                How It Works
                            </a>

                            <a href="#about" className="transition hover:text-gray-400">
                                About Us
                            </a>
                        </nav>

                        {/* Login and Register */}
                        <div className="hidden items-center gap-3 md:flex">
                            {user ? (
                                <Link
                                    href={route('dashboard')}
                                    className="bg-white px-6 py-2.5 text-sm font-bold text-black transition hover:bg-gray-300"
                                >
                                    Enter Store
                                </Link>
                            ) : (
                                <>
                                    <Link
                                        href={route('login')}
                                        className="border border-white/40 px-6 py-2.5 text-sm font-bold text-white transition hover:bg-white hover:text-black"
                                    >
                                        Login
                                    </Link>

                                    <Link
                                        href={route('register')}
                                        className="bg-white px-6 py-2.5 text-sm font-bold text-black transition hover:bg-gray-300"
                                    >
                                        Register
                                    </Link>
                                </>
                            )}
                        </div>

                        {/* Mobile Menu Button */}
                        <button
                            type="button"
                            onClick={() => setMenuOpen(!menuOpen)}
                            className="text-white md:hidden"
                            aria-label="Toggle navigation menu"
                        >
                            <Menu size={25} />
                        </button>
                    </div>

                    {/* Mobile Navigation */}
                    {menuOpen && (
                        <div className="border-t border-white/10 bg-black px-6 py-5 md:hidden">
                            <nav className="flex flex-col gap-5 text-sm">
                                <a href="#home" onClick={() => setMenuOpen(false)}>
                                    Home
                                </a>

                                <a href="#products" onClick={() => setMenuOpen(false)}>
                                    Collection
                                </a>

                                <a href="#how-it-works" onClick={() => setMenuOpen(false)}>
                                    How It Works
                                </a>

                                <a href="#about" onClick={() => setMenuOpen(false)}>
                                    About Us
                                </a>

                                <div className="flex flex-col gap-3 border-t border-white/10 pt-5">
                                    {user ? (
                                        <Link href={route('dashboard')} className="bg-white px-5 py-3 text-center font-bold text-black">
                                            Enter Store
                                        </Link>
                                    ) : (
                                        <>
                                            <Link href={route('login')} className="border border-white/40 px-5 py-3 text-center font-bold">
                                                Login
                                            </Link>

                                            <Link href={route('register')} className="bg-white px-5 py-3 text-center font-bold text-black">
                                                Register
                                            </Link>
                                        </>
                                    )}
                                </div>
                            </nav>
                        </div>
                    )}
                </header>

                {/* HERO SECTION */}
                <section id="home" className="relative flex min-h-[680px] items-center overflow-hidden">
                    <div
                        className="absolute inset-0 bg-cover bg-center opacity-40 grayscale"
                        style={{
                            backgroundImage: "url('https://images.unsplash.com/photo-1552346154-21d32810aba3?w=1800')",
                        }}
                    />

                    <div className="absolute inset-0 bg-gradient-to-r from-black via-black/85 to-black/35" />

                    <div className="relative z-10 mx-auto w-full max-w-7xl px-6 py-24">
                        <div className="max-w-2xl">
                            <p className="mb-5 text-sm font-bold tracking-[0.4em] text-gray-400 uppercase">Welcome to LS Dolocab</p>

                            <h1 className="text-5xl leading-tight font-black tracking-tight md:text-7xl">
                                STEP INTO
                                <br />
                                <span className="text-gray-400">YOUR STYLE.</span>
                            </h1>

                            <p className="mt-7 max-w-lg text-base leading-8 text-gray-300 md:text-lg">
                                Your trusted destination for authentic footwear across Negros Island. Preview our showcase below, then sign in to
                                unlock full sizing, live stock counts, and member checkout.
                            </p>

                            <div className="mt-10 flex flex-wrap gap-4">
                                <a
                                    href="#products"
                                    className="inline-flex items-center gap-3 bg-white px-8 py-4 text-sm font-bold text-black transition hover:bg-gray-300"
                                >
                                    Preview Showcase
                                    <ArrowRight size={18} />
                                </a>

                                {user ? (
                                    <Link
                                        href={route('dashboard')}
                                        className="border border-white/50 px-8 py-4 text-sm font-bold text-white transition hover:bg-white hover:text-black"
                                    >
                                        Go to Storefront
                                    </Link>
                                ) : (
                                    <Link
                                        href={route('login')}
                                        className="border border-white/50 px-8 py-4 text-sm font-bold text-white transition hover:bg-white hover:text-black"
                                    >
                                        Sign In to Shop
                                    </Link>
                                )}
                            </div>
                        </div>
                    </div>

                    <div className="absolute right-10 bottom-10 hidden text-right md:block">
                        <p className="text-xs font-bold tracking-[0.4em] text-gray-500 uppercase">Quality · Comfort · Style</p>
                    </div>
                </section>

                {/* BRAND VALUES */}
                <section className="border-y border-white/10 bg-[#0a0a0a]">
                    <div className="mx-auto grid max-w-7xl grid-cols-1 divide-y divide-white/10 px-6 md:grid-cols-3 md:divide-x md:divide-y-0">
                        <div className="py-9 text-center">
                            <h3 className="text-lg font-bold tracking-wider">QUALITY</h3>
                            <p className="mt-2 text-sm text-gray-500">Verified, authentic footwear you can rely on.</p>
                        </div>

                        <div className="py-9 text-center">
                            <h3 className="text-lg font-bold tracking-wider">COMFORT</h3>
                            <p className="mt-2 text-sm text-gray-500">Engineered cushioning made for every step.</p>
                        </div>

                        <div className="py-9 text-center">
                            <h3 className="text-lg font-bold tracking-wider">STYLE</h3>
                            <p className="mt-2 text-sm text-gray-500">Clean silhouettes to express yourself with confidence.</p>
                        </div>
                    </div>
                </section>

                {/* PUBLIC SHOWCASE SECTION */}
                <section id="products" className="mx-auto max-w-7xl px-6 py-24">
                    <div className="mb-14 flex flex-col justify-between gap-5 md:flex-row md:items-end">
                        <div>
                            <p className="mb-3 text-xs font-bold tracking-[0.4em] text-gray-500 uppercase">Public Showcase</p>

                            <h2 className="text-4xl font-black md:text-5xl">FEATURED SHOES</h2>

                            <p className="mt-4 max-w-xl text-gray-400">
                                A glimpse of what is currently rotating in our catalog. Sign in to view full product specifications, available US
                                sizes, and place an order.
                            </p>
                        </div>

                        <div className="flex items-center gap-2 text-sm text-gray-400">
                            <ShoppingBag size={18} />
                            <span>Members-Only Storefront Access</span>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-3">
                        {featuredProducts.map((product) => (
                            <div
                                key={product.id}
                                className="group flex flex-col overflow-hidden border border-white/10 bg-[#0b0b0b] transition hover:border-white/40"
                            >
                                <div className="relative overflow-hidden bg-[#151515]">
                                    <img
                                        src={product.image}
                                        alt={product.name}
                                        className="h-72 w-full object-cover grayscale transition duration-500 group-hover:scale-105 group-hover:grayscale-0"
                                    />
                                    <span className="absolute top-3 left-3 border border-white/15 bg-black/80 px-2.5 py-1 text-[10px] font-bold tracking-widest text-gray-300 uppercase backdrop-blur-sm">
                                        {product.brand}
                                    </span>
                                </div>

                                <div className="flex flex-1 flex-col justify-between p-6">
                                    <div>
                                        <p className="text-xs tracking-widest text-gray-500 uppercase">{product.category}</p>

                                        <h3 className="mt-2 text-xl font-bold">{product.name}</h3>

                                        <div className="mt-4 flex items-center justify-between border-t border-white/10 pt-4">
                                            <div>
                                                <p className="text-[10px] tracking-widest text-gray-500 uppercase">Starting Price</p>
                                                <span className="text-lg font-bold">{product.price}</span>
                                            </div>

                                            <span
                                                className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                                                    product.available
                                                        ? 'border-emerald-500/40 bg-emerald-950/30 text-emerald-400'
                                                        : 'border-red-500/40 bg-red-950/30 text-red-400'
                                                }`}
                                            >
                                                {product.available ? 'Available in Store' : 'Currently Unavailable'}
                                            </span>
                                        </div>
                                    </div>

                                    <div className="mt-6">
                                        {user ? (
                                            <Link
                                                href={route('dashboard')}
                                                className="inline-flex w-full items-center justify-center gap-2 bg-white px-4 py-3 text-xs font-bold tracking-wider text-black uppercase transition hover:bg-gray-300"
                                            >
                                                View Sizes & Buy in Store
                                                <ArrowRight size={15} />
                                            </Link>
                                        ) : (
                                            <Link
                                                href={route('login')}
                                                className="inline-flex w-full items-center justify-center gap-2 border border-white/25 bg-white/5 px-4 py-3 text-xs font-bold tracking-wider text-white uppercase transition hover:bg-white hover:text-black"
                                            >
                                                <Lock size={14} />
                                                Sign In to View Details & Buy
                                            </Link>
                                        )}
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>

                    {/* Member Callout Banner */}
                    <div className="mt-12 flex flex-col items-start justify-between gap-6 border border-white/10 bg-[#0b0b0b] p-8 md:flex-row md:items-center">
                        <div className="space-y-1">
                            <p className="text-xs font-bold tracking-[0.3em] text-gray-400 uppercase">Full Catalog Inside</p>
                            <h3 className="text-xl font-bold">Looking for exact US sizes, stock counts, and instant checkout?</h3>
                            <p className="text-sm text-gray-400">
                                Log in or create a free LS Dolocab account to browse all brands, filter by size, and place your order.
                            </p>
                        </div>

                        <div className="flex shrink-0 flex-wrap gap-3">
                            {user ? (
                                <Link
                                    href={route('dashboard')}
                                    className="inline-flex items-center gap-2 bg-white px-6 py-3 text-xs font-bold tracking-wider text-black uppercase transition hover:bg-gray-300"
                                >
                                    Open Full Storefront
                                    <ArrowRight size={16} />
                                </Link>
                            ) : (
                                <>
                                    <Link
                                        href={route('login')}
                                        className="border border-white/40 px-6 py-3 text-xs font-bold tracking-wider text-white uppercase transition hover:bg-white hover:text-black"
                                    >
                                        Login
                                    </Link>
                                    <Link
                                        href={route('register')}
                                        className="bg-white px-6 py-3 text-xs font-bold tracking-wider text-black uppercase transition hover:bg-gray-300"
                                    >
                                        Register Free
                                    </Link>
                                </>
                            )}
                        </div>
                    </div>
                </section>

                {/* HOW IT WORKS SECTION */}
                <section id="how-it-works" className="border-y border-white/10 bg-[#090909]">
                    <div className="mx-auto max-w-7xl px-6 py-24">
                        <div className="max-w-2xl">
                            <p className="text-xs font-bold tracking-[0.4em] text-gray-500 uppercase">Simple Process</p>
                            <h2 className="mt-4 text-4xl font-black md:text-5xl">HOW SHOPPING WORKS</h2>
                            <p className="mt-4 text-gray-400">
                                We keep our store member-gated so every size reservation and stock count stays accurate in real time.
                            </p>
                        </div>

                        <div className="mt-14 grid grid-cols-1 gap-8 md:grid-cols-3">
                            {shoppingSteps.map((item) => (
                                <div key={item.step} className="border border-white/10 bg-black p-8">
                                    <span className="text-3xl font-black tracking-tighter text-gray-600">{item.step}</span>
                                    <h3 className="mt-5 text-xl font-bold">{item.title}</h3>
                                    <p className="mt-3 text-sm leading-7 text-gray-400">{item.description}</p>
                                </div>
                            ))}
                        </div>
                    </div>
                </section>

                {/* DETAILED ABOUT US SECTION */}
                <section id="about" className="mx-auto max-w-7xl px-6 py-24">
                    {/* Store Metrics Bar */}
                    <div className="mb-16 grid grid-cols-1 gap-6 sm:grid-cols-3">
                        <div className="border border-white/10 bg-[#0b0b0b] px-6 py-8 text-center">
                            <p className="text-4xl font-black tracking-tight">500+</p>
                            <p className="mt-2 text-xs font-bold tracking-[0.25em] text-gray-400 uppercase">Styles Curated</p>
                        </div>

                        <div className="border border-white/10 bg-[#0b0b0b] px-6 py-8 text-center">
                            <p className="text-4xl font-black tracking-tight">5</p>
                            <p className="mt-2 text-xs font-bold tracking-[0.25em] text-gray-400 uppercase">Iconic Brands</p>
                        </div>

                        <div className="border border-white/10 bg-[#0b0b0b] px-6 py-8 text-center">
                            <p className="text-4xl font-black tracking-tight">100%</p>
                            <p className="mt-2 text-xs font-bold tracking-[0.25em] text-gray-400 uppercase">Authentic Pairs</p>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 gap-16 lg:grid-cols-12 lg:items-start">
                        {/* Left Column: Brand Story & Mission */}
                        <div className="lg:col-span-7">
                            <div className="inline-flex items-center gap-2 border border-white/15 bg-[#0b0b0b] px-3 py-1 text-xs font-bold tracking-[0.3em] text-gray-400 uppercase">
                                <Sparkles className="h-3.5 w-3.5 text-white" />
                                Our Story
                            </div>

                            <h2 className="mt-5 text-4xl leading-tight font-black md:text-5xl">ABOUT LS DOLOCAB.</h2>

                            <div className="mt-8 space-y-6 text-base leading-8 text-gray-300">
                                <p>
                                    <strong className="font-semibold text-white">LS Dolocab</strong> is your trusted destination for authentic
                                    footwear across Negros Island—started with a simple mission to bring high-quality, stylish footwear to everyone.
                                </p>

                                <p className="text-gray-400">
                                    From everyday street classics to performance runners, we curate silhouettes that blend timeless design with modern
                                    comfort. Every pair in our catalog is handpicked from trusted global labels—including{' '}
                                    <span className="text-gray-200">Nike, Adidas, Puma, New Balance, and ASICS</span>—so you always get verified
                                    authenticity at fair prices.
                                </p>

                                <p className="text-gray-400">
                                    By keeping full sizing, detailed product views, and checkout exclusive to registered accounts, we protect stock
                                    accuracy, prevent duplicate reservations, and give every customer a personalized dashboard to monitor their orders
                                    from placement to delivery.
                                </p>
                            </div>

                            {/* Store Quick Facts */}
                            <div className="mt-10 grid grid-cols-1 gap-4 border-t border-white/10 pt-8 sm:grid-cols-3">
                                <div className="flex items-start gap-3">
                                    <MapPin className="mt-1 h-5 w-5 shrink-0 text-gray-400" />
                                    <div>
                                        <p className="text-xs font-bold tracking-wider text-gray-400 uppercase">Location</p>
                                        <p className="mt-1 text-sm text-gray-200">Negros Island · Nationwide Delivery</p>
                                    </div>
                                </div>

                                <div className="flex items-start gap-3">
                                    <Clock className="mt-1 h-5 w-5 shrink-0 text-gray-400" />
                                    <div>
                                        <p className="text-xs font-bold tracking-wider text-gray-400 uppercase">Store Hours</p>
                                        <p className="mt-1 text-sm text-gray-200">Online 24/7 · Daily Dispatch</p>
                                    </div>
                                </div>

                                <div className="flex items-start gap-3">
                                    <Sparkles className="mt-1 h-5 w-5 shrink-0 text-gray-400" />
                                    <div>
                                        <p className="text-xs font-bold tracking-wider text-gray-400 uppercase">Catalog</p>
                                        <p className="mt-1 text-sm text-gray-200">Running, Lifestyle & Classics</p>
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Right Column: Visual + Shop Guarantees */}
                        <div className="space-y-6 lg:col-span-5">
                            <div className="relative overflow-hidden border border-white/10">
                                <img
                                    src="https://images.unsplash.com/photo-1495555961986-6d4c1ecb7be3?w=1000"
                                    alt="LS Dolocab curated footwear"
                                    className="h-72 w-full object-cover grayscale"
                                />
                                <div className="border-t border-white/10 bg-[#0b0b0b] p-5">
                                    <p className="text-xs font-bold tracking-[0.3em] text-gray-400 uppercase">Our Promise</p>
                                    <p className="mt-1 text-sm text-gray-300">
                                        Every order is verified by our staff before fulfillment to ensure accurate sizing and pristine condition.
                                    </p>
                                </div>
                            </div>

                            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-1">
                                {shopHighlights.map((highlight) => {
                                    const Icon = highlight.icon;
                                    return (
                                        <div
                                            key={highlight.title}
                                            className="flex items-start gap-4 border border-white/10 bg-[#0b0b0b] p-5 transition hover:border-white/25"
                                        >
                                            <div className="flex h-10 w-10 shrink-0 items-center justify-center border border-white/15 bg-black">
                                                <Icon className="h-5 w-5 text-white" />
                                            </div>
                                            <div>
                                                <h3 className="text-sm font-bold">{highlight.title}</h3>
                                                <p className="mt-1 text-xs leading-6 text-gray-400">{highlight.description}</p>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>
                    </div>

                    {/* SYSTEM DEVELOPMENT TEAM */}
                    <div className="mt-20 border-t border-white/10 pt-16">
                        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
                            <div>
                                <div className="inline-flex items-center gap-2 text-xs font-bold tracking-[0.35em] text-gray-500 uppercase">
                                    <Code2 className="h-4 w-4 text-gray-400" />
                                    Behind The Platform
                                </div>
                                <h3 className="mt-3 text-2xl font-black tracking-tight md:text-3xl">SYSTEM DEVELOPMENT TEAM</h3>
                            </div>
                            <p className="max-w-md text-sm text-gray-400">
                                Designed and engineered to deliver seamless inventory management and member storefront shopping.
                            </p>
                        </div>

                        <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                            {developmentTeam.map((member) => (
                                <div
                                    key={member.name}
                                    className={`flex flex-col justify-between border p-6 transition ${
                                        member.featured
                                            ? 'border-white/40 bg-[#111111]'
                                            : 'border-white/10 bg-[#0b0b0b] hover:border-white/25'
                                    }`}
                                >
                                    <div>
                                        <span
                                            className={`inline-block text-[10px] font-bold tracking-[0.25em] uppercase ${
                                                member.featured ? 'text-white' : 'text-gray-500'
                                            }`}
                                        >
                                            {member.role}
                                        </span>
                                        <h4 className="mt-2 text-base font-bold text-white">{member.name}</h4>
                                    </div>

                                    {member.featured && (
                                        <div className="mt-4 border-t border-white/10 pt-3">
                                            <span className="text-[11px] font-medium text-gray-400">System Architecture &amp; Full-Stack</span>
                                        </div>
                                    )}
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* CUSTOMER REVIEWS SECTION (Below Development Team) */}
                    <div id="reviews" className="mt-20 border-t border-white/10 pt-16">
                        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
                            <div>
                                <p className="text-xs font-bold tracking-[0.35em] text-gray-500 uppercase">Community Feedback</p>
                                <h3 className="mt-3 text-2xl font-black tracking-tight md:text-3xl">CUSTOMER REVIEWS</h3>
                            </div>
                            <p className="text-sm text-gray-400">Verified feedback from LS Dolocab buyers</p>
                        </div>

                        {flash?.success && (
                            <div
                                className="mt-6 flex items-center gap-2.5 border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-300"
                                role="status"
                            >
                                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
                                <span>{flash.success}</span>
                            </div>
                        )}

                        {/* Rating Summary Card */}
                        <div className="mt-8 grid grid-cols-1 gap-8 border border-white/10 bg-[#0b0b0b] p-8 md:grid-cols-12 md:items-center">
                            <div className="text-center md:col-span-4 md:border-r md:border-white/10 md:pr-8">
                                <p className="text-5xl font-black tracking-tight">{Number(averageRating || 0).toFixed(1)}</p>
                                <div className="mt-3 flex items-center justify-center gap-1">
                                    {[1, 2, 3, 4, 5].map((star) => (
                                        <Star
                                            key={star}
                                            className={`h-4 w-4 ${
                                                star <= Math.round(Number(averageRating || 0))
                                                    ? 'fill-amber-400 text-amber-400'
                                                    : 'text-gray-600'
                                            }`}
                                        />
                                    ))}
                                </div>
                                <p className="mt-2 text-xs text-gray-400">
                                    Based on {totalReviews} {totalReviews === 1 ? 'review' : 'reviews'}
                                </p>
                            </div>

                            <div className="space-y-2.5 md:col-span-8">
                                {[5, 4, 3, 2, 1].map((star) => {
                                    const count = starCounts[star] ?? 0;
                                    const percentage = totalReviews > 0 ? Math.round((count / totalReviews) * 100) : 0;
                                    return (
                                        <div key={star} className="flex items-center gap-3 text-xs">
                                            <span className="flex w-10 items-center gap-1 font-semibold text-gray-300">
                                                {star} <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                                            </span>
                                            <div className="h-2 flex-1 overflow-hidden rounded-full bg-white/10">
                                                <div
                                                    className="h-full rounded-full bg-white transition-all"
                                                    style={{ width: `${percentage}%` }}
                                                />
                                            </div>
                                            <span className="w-8 text-right text-gray-400 tabular-nums">{count}</span>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>

                        {/* Review Submission Form */}
                        <div className="mt-6 border border-white/10 bg-[#0b0b0b] p-6 sm:p-8">
                            {user ? (
                                <form onSubmit={submitReview} className="space-y-5">
                                    <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
                                        <div>
                                            <h4 className="text-sm font-bold tracking-wider uppercase">Write a Review</h4>
                                            <p className="mt-1 text-xs text-gray-400">
                                                Your account name and email are automatically attached.
                                            </p>
                                        </div>

                                        {/* Star Selector */}
                                        <div className="flex items-center gap-1">
                                            {[1, 2, 3, 4, 5].map((star) => (
                                                <button
                                                    key={star}
                                                    type="button"
                                                    onClick={() => reviewForm.setData('rating', star)}
                                                    className="p-1 focus:outline-none"
                                                    aria-label={`Rate ${star} stars`}
                                                >
                                                    <Star
                                                        className={`h-6 w-6 transition ${
                                                            star <= reviewForm.data.rating
                                                                ? 'fill-amber-400 text-amber-400'
                                                                : 'text-gray-600 hover:text-gray-400'
                                                        }`}
                                                    />
                                                </button>
                                            ))}
                                        </div>
                                    </div>

                                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                                        <div>
                                            <label className="block text-[11px] font-bold tracking-wider text-gray-400 uppercase">
                                                Customer Name
                                            </label>
                                            <input
                                                type="text"
                                                value={reviewForm.data.reviewer_name}
                                                readOnly
                                                className="mt-1.5 w-full cursor-not-allowed border border-white/10 bg-white/[0.03] px-3 py-2.5 text-sm text-gray-300"
                                            />
                                        </div>

                                        <div>
                                            <label className="block text-[11px] font-bold tracking-wider text-gray-400 uppercase">
                                                Email Address
                                            </label>
                                            <input
                                                type="email"
                                                value={reviewForm.data.email}
                                                readOnly
                                                className="mt-1.5 w-full cursor-not-allowed border border-white/10 bg-white/[0.03] px-3 py-2.5 text-sm text-gray-300"
                                            />
                                        </div>

                                        <div>
                                            <label
                                                htmlFor="review-course"
                                                className="block text-[11px] font-bold tracking-wider text-gray-300 uppercase"
                                            >
                                                Course
                                            </label>
                                            <input
                                                id="review-course"
                                                type="text"
                                                required
                                                value={reviewForm.data.section}
                                                onChange={(e) => reviewForm.setData('section', e.target.value)}
                                                placeholder="e.g. BSIT 3-A / BSCS"
                                                className="mt-1.5 w-full border border-white/15 bg-black px-3 py-2.5 text-sm text-white placeholder-gray-600 focus:border-white/40 focus:outline-none"
                                            />
                                            {reviewForm.errors.section && (
                                                <p className="mt-1 text-xs text-red-400">{reviewForm.errors.section}</p>
                                            )}
                                        </div>

                                        <div>
                                            <label
                                                htmlFor="review-ig"
                                                className="block text-[11px] font-bold tracking-wider text-gray-300 uppercase"
                                            >
                                                Instagram <span className="font-normal text-gray-500">(Optional)</span>
                                            </label>
                                            <input
                                                id="review-ig"
                                                type="text"
                                                value={reviewForm.data.instagram_username}
                                                onChange={(e) => reviewForm.setData('instagram_username', e.target.value)}
                                                placeholder="@username"
                                                className="mt-1.5 w-full border border-white/15 bg-black px-3 py-2.5 text-sm text-white placeholder-gray-600 focus:border-white/40 focus:outline-none"
                                            />
                                            {reviewForm.errors.instagram_username && (
                                                <p className="mt-1 text-xs text-red-400">{reviewForm.errors.instagram_username}</p>
                                            )}
                                        </div>
                                    </div>

                                    <div>
                                        <label
                                            htmlFor="review-comment"
                                            className="block text-[11px] font-bold tracking-wider text-gray-300 uppercase"
                                        >
                                            Comment
                                        </label>
                                        <textarea
                                            id="review-comment"
                                            rows={3}
                                            required
                                            value={reviewForm.data.comment}
                                            onChange={(e) => reviewForm.setData('comment', e.target.value)}
                                            placeholder="Share your experience with your LS Dolocab pair..."
                                            className="mt-1.5 w-full border border-white/15 bg-black p-3 text-sm text-white placeholder-gray-600 focus:border-white/40 focus:outline-none"
                                        />
                                        {reviewForm.errors.comment && (
                                            <p className="mt-1 text-xs text-red-400">{reviewForm.errors.comment}</p>
                                        )}
                                    </div>

                                    <button
                                        type="submit"
                                        disabled={reviewForm.processing}
                                        className="bg-white px-6 py-2.5 text-xs font-bold tracking-wider text-black uppercase transition hover:bg-gray-300 disabled:opacity-50"
                                    >
                                        {reviewForm.processing ? 'Submitting...' : 'Submit Review'}
                                    </button>
                                </form>
                            ) : (
                                <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
                                    <div>
                                        <h4 className="text-sm font-bold tracking-wider uppercase">Have a pair from LS Dolocab?</h4>
                                        <p className="mt-1 text-xs text-gray-400">
                                            Sign in to your account to submit a verified review with your name, email, course, and rating.
                                        </p>
                                    </div>
                                    <Link
                                        href={route('login')}
                                        className="shrink-0 border border-white/40 px-5 py-2.5 text-xs font-bold tracking-wider text-white uppercase transition hover:bg-white hover:text-black"
                                    >
                                        Sign In to Review
                                    </Link>
                                </div>
                            )}
                        </div>

                        {/* Individual Review Cards */}
                        {reviews.length > 0 ? (
                            <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-3">
                                {reviews.map((review) => (
                                    <div key={review.id} className="flex flex-col justify-between border border-white/10 bg-[#0b0b0b] p-6">
                                        <div>
                                            <div className="flex items-start justify-between gap-2">
                                                <div className="min-w-0">
                                                    <p className="truncate text-sm font-bold text-white">{review.reviewer_name}</p>
                                                    {review.grade_level && (
                                                        <p className="truncate text-[11px] text-gray-500">{review.grade_level}</p>
                                                    )}
                                                </div>
                                                <div className="flex shrink-0 items-center gap-0.5">
                                                    {[1, 2, 3, 4, 5].map((star) => (
                                                        <Star
                                                            key={star}
                                                            className={`h-3.5 w-3.5 ${
                                                                star <= review.rating
                                                                    ? 'fill-amber-400 text-amber-400'
                                                                    : 'text-gray-600'
                                                            }`}
                                                        />
                                                    ))}
                                                </div>
                                            </div>

                                            <div className="mt-2.5">
                                                <span className="inline-block border border-white/15 bg-black px-2 py-0.5 text-[10px] font-semibold tracking-wider text-gray-300 uppercase">
                                                    {review.section}
                                                </span>
                                            </div>

                                            <p className="mt-3 text-xs leading-6 text-gray-300">{review.comment}</p>
                                        </div>

                                        {review.instagram_username && (
                                            <p className="mt-4 border-t border-white/10 pt-3 text-[11px] text-gray-500">
                                                @{review.instagram_username}
                                            </p>
                                        )}
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <div className="mt-6 border border-white/10 bg-[#0b0b0b] p-8 text-center">
                                <p className="text-sm text-gray-400">No customer reviews yet. Be the first verified buyer to share feedback!</p>
                            </div>
                        )}
                    </div>

                    {/* Bottom CTA Strip */}
                    <div className="mt-20 border border-white/15 bg-[#0b0b0b] px-8 py-12 text-center">
                        <div className="mx-auto max-w-2xl">
                            <div className="inline-flex items-center gap-2 border border-white/15 bg-black px-3 py-1 text-xs font-semibold text-gray-300">
                                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
                                Free Member Registration
                            </div>

                            <h3 className="mt-5 text-3xl font-black md:text-4xl">READY TO FIND YOUR NEXT PAIR?</h3>

                            <p className="mt-4 text-sm leading-7 text-gray-400 md:text-base">
                                Sign in to explore the full LS Dolocab catalog, check live per-size availability, and place your order in minutes.
                            </p>

                            <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
                                {user ? (
                                    <Link
                                        href={route('dashboard')}
                                        className="inline-flex items-center gap-3 bg-white px-8 py-4 text-sm font-bold text-black transition hover:bg-gray-300"
                                    >
                                        Enter LS Dolocab Store
                                        <ArrowRight size={18} />
                                    </Link>
                                ) : (
                                    <>
                                        <Link
                                            href={route('register')}
                                            className="inline-flex items-center gap-3 bg-white px-8 py-4 text-sm font-bold text-black transition hover:bg-gray-300"
                                        >
                                            Create Account
                                            <ArrowRight size={18} />
                                        </Link>

                                        <Link
                                            href={route('login')}
                                            className="border border-white/40 px-8 py-4 text-sm font-bold text-white transition hover:bg-white hover:text-black"
                                        >
                                            Sign In
                                        </Link>
                                    </>
                                )}
                            </div>
                        </div>
                    </div>
                </section>

                {/* FOOTER */}
                <footer className="border-t border-white/10 bg-[#080808]">
                    <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-6 px-6 py-10 text-center md:flex-row md:text-left">
                        {/* FOOTER LOGO */}
                        <Link href="/" className="flex items-center gap-3">
                            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-white">
                                <AppLogoIcon className="h-5 w-5" />
                            </div>

                            <div className="text-left">
                                <h2 className="text-xl font-black tracking-[0.15em] text-gray-300">Dolocab</h2>

                                <p className="mt-1 text-xs text-gray-500">Quality. Comfort. Style.</p>
                            </div>
                        </Link>

                        <div className="flex flex-wrap justify-center gap-6 text-sm text-gray-400">
                            <a href="#home" className="transition hover:text-white">
                                Home
                            </a>

                            <a href="#products" className="transition hover:text-white">
                                Collection
                            </a>

                            <a href="#how-it-works" className="transition hover:text-white">
                                How It Works
                            </a>

                            <a href="#about" className="transition hover:text-white">
                                About Us
                            </a>

                            {!user && (
                                <>
                                    <Link href={route('login')} className="transition hover:text-white">
                                        Login
                                    </Link>
                                    <Link href={route('register')} className="transition hover:text-white">
                                        Register
                                    </Link>
                                </>
                            )}
                        </div>

                        <p className="text-xs text-gray-600">© {new Date().getFullYear()} LS Dolocab. All rights reserved.</p>
                    </div>
                </footer>
            </main>
        </>
    );
}
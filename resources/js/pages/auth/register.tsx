import { Head, Link, useForm } from '@inertiajs/react';
import { ArrowLeft, ChevronDown, Eye, EyeOff, LoaderCircle, Lock, Mail, User, Users } from 'lucide-react';
import { FormEventHandler, useState } from 'react';

import InputError from '@/components/input-error';
import TextLink from '@/components/text-link';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import AppLogoIcon from '@/components/app-logo-icon';

type RegisterForm = {
    name: string;
    email: string;
    password: string;
    password_confirmation: string;
    gender: string;
};

export default function Register() {
    const [showPassword, setShowPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);

    const { data, setData, post, processing, errors, reset } = useForm<RegisterForm>({
        name: '',
        email: '',
        password: '',
        password_confirmation: '',
        gender: '',
    });

    const submit: FormEventHandler = (e) => {
        e.preventDefault();

        post(route('register'), {
            onFinish: () => reset('password', 'password_confirmation'),
        });
    };

    return (
        <>
            <Head title="Register | LS Dolocab" />

            <div className="relative flex min-h-[100dvh] flex-col justify-between bg-[#09090B] font-sans text-white selection:bg-white selection:text-black">
                {/* Ambient Studio Lighting */}
                <div className="pointer-events-none fixed inset-0 overflow-hidden">
                    <div className="absolute -top-32 left-1/4 h-[28rem] w-[28rem] rounded-full bg-white/[0.04] blur-[140px]" />
                    <div className="absolute right-1/4 -bottom-32 h-[28rem] w-[28rem] rounded-full bg-neutral-400/[0.04] blur-[140px]" />
                </div>

                {/* Top Navigation Bar */}
                <header className="relative z-10 mx-auto flex w-full max-w-6xl items-center justify-between px-4 py-5 sm:px-8 sm:py-7">
                    <Link href="/" className="group flex items-center gap-3">
                        <div className="flex h-10 w-10 items-center justify-center rounded-full bg-white text-sm font-black tracking-tight text-black shadow-md transition-transform group-hover:scale-105">
                            <AppLogoIcon className="h-full w-full object-contain" />
                        </div>
                        <span className="text-lg font-extrabold tracking-[0.2em] text-white uppercase sm:text-xl">
                            Dolocab
                        </span>
                    </Link>

                    <Link
                        href="/"
                        className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.03] px-4 py-2 text-xs font-medium text-neutral-300 transition hover:border-white/25 hover:bg-white/10 hover:text-white sm:text-sm"
                    >
                        <ArrowLeft className="h-3.5 w-3.5" />
                        <span>Back to Home</span>
                    </Link>
                </header>

                {/* Main Centered Split Card */}
                <main className="relative z-10 mx-auto flex w-full max-w-6xl flex-1 items-center justify-center px-4 py-4 sm:px-8 sm:py-8">
                    <div className="grid w-full max-w-5xl overflow-hidden rounded-3xl border border-white/12 bg-[#111113] shadow-[0_32px_80px_-20px_rgba(0,0,0,0.9)] lg:grid-cols-12">
                        {/* Left Panel: Editorial Showcase + Vertical Seam Tabs */}
                        <div className="relative hidden min-h-[680px] flex-col justify-between overflow-hidden bg-[#0D0D0F] p-11 lg:col-span-6 lg:flex">
                            <img
                                src="https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=1200&q=90"
                                alt="Featured footwear"
                                className="pointer-events-none absolute inset-0 h-full w-full scale-105 object-cover object-left opacity-30 grayscale contrast-125"
                            />
                            <div className="pointer-events-none absolute inset-0 bg-gradient-to-tr from-black via-black/75 to-black/30" />
                            <div className="pointer-events-none absolute inset-y-0 right-0 w-28 bg-gradient-to-l from-black/85 to-transparent" />

                            {/* Top Badge */}
                            <div className="relative z-10">
                                <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-black/50 px-4 py-1.5 text-[11px] font-semibold tracking-[0.22em] text-neutral-200 uppercase backdrop-blur-md">
                                    <span className="h-1.5 w-1.5 rounded-full bg-white" />
                                    Premium Footwear Store
                                </span>
                            </div>

                            {/* Vertical Seam Mode Switcher */}
                            <div className="absolute top-1/2 right-0 z-20 flex -translate-y-1/2 flex-col items-end gap-2.5">
                                <Link
                                    href={route('login')}
                                    className="rounded-l-full py-3.5 pr-7 pl-9 text-xs font-bold tracking-[0.2em] text-neutral-400 uppercase transition hover:bg-white/10 hover:text-white"
                                >
                                    Login
                                </Link>
                                <span className="cursor-default rounded-l-full bg-white py-3.5 pr-7 pl-9 text-xs font-extrabold tracking-[0.2em] text-black uppercase shadow-[-8px_8px_24px_rgba(0,0,0,0.45)]">
                                    Sign Up
                                </span>
                            </div>

                            {/* Bottom Editorial Typography */}
                            <div className="relative z-10 max-w-sm pr-16">
                                <h1 className="text-4xl leading-[1.15] font-extrabold tracking-tight text-white">
                                    Be Part of
                                    <span className="mt-1 block text-neutral-400">LS Dolocab.</span>
                                </h1>
                                <p className="mt-4 text-sm leading-relaxed text-neutral-400">
                                    Create your account for faster checkout, real-time stock updates, and complete order tracking.
                                </p>
                            </div>
                        </div>

                        {/* Right Panel: Pure White Form Surface */}
                        <div className="flex flex-col justify-between bg-white px-6 py-8 text-neutral-900 sm:px-12 sm:py-10 lg:col-span-6 lg:px-14 lg:py-11">
                            {/* Mobile / Tablet Top Mode Switcher */}
                            <div className="mb-6 flex items-center rounded-full border border-neutral-200 bg-neutral-100 p-1 lg:hidden">
                                <Link
                                    href={route('login')}
                                    className="flex-1 rounded-full py-2.5 text-center text-xs font-bold tracking-[0.16em] text-neutral-500 uppercase transition hover:text-black"
                                >
                                    Login
                                </Link>
                                <span className="flex-1 rounded-full bg-black py-2.5 text-center text-xs font-extrabold tracking-[0.16em] text-white uppercase shadow-sm">
                                    Sign Up
                                </span>
                            </div>

                            {/* Centered Header */}
                            <div className="flex flex-col items-center text-center">
                                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-black text-base font-black tracking-tight text-white shadow-md">
                                    <AppLogoIcon className="h-full w-full object-contain" />
                                </div>
                                <h2 className="mt-3.5 text-2xl font-extrabold tracking-tight text-neutral-950 sm:text-3xl">
                                    Create Account
                                </h2>
                                <p className="mt-1 text-xs text-neutral-500 sm:text-sm">
                                    Enter your details to join LS Dolocab
                                </p>
                            </div>

                            {/* Registration Form */}
                            <form className="mt-6 flex flex-col gap-4" onSubmit={submit}>
                                {/* Full Name */}
                                <div>
                                    <label htmlFor="name" className="mb-1 block text-[11px] font-bold tracking-[0.14em] text-neutral-500 uppercase">
                                        Full Name
                                    </label>
                                    <div className="group flex items-center gap-3 rounded-xl border border-neutral-200 bg-neutral-50/70 px-3.5 py-2.5 transition-all focus-within:border-black focus-within:bg-white focus-within:ring-2 focus-within:ring-black/10">
                                        <User className="h-4 w-4 shrink-0 text-neutral-400 transition-colors group-focus-within:text-black" />
                                        <input
                                            id="name"
                                            type="text"
                                            required
                                            autoFocus
                                            tabIndex={1}
                                            autoComplete="name"
                                            value={data.name}
                                            onChange={(e) => setData('name', e.target.value)}
                                            disabled={processing}
                                            placeholder="Juan Dela Cruz"
                                            className="w-full border-0 bg-transparent p-0 text-base text-neutral-900 placeholder:text-neutral-400 focus:ring-0 focus:outline-none sm:text-sm"
                                        />
                                    </div>
                                    <InputError message={errors.name} className="mt-1 text-xs" />
                                </div>

                                {/* Email Address */}
                                <div>
                                    <label htmlFor="email" className="mb-1 block text-[11px] font-bold tracking-[0.14em] text-neutral-500 uppercase">
                                        Email Address
                                    </label>
                                    <div className="group flex items-center gap-3 rounded-xl border border-neutral-200 bg-neutral-50/70 px-3.5 py-2.5 transition-all focus-within:border-black focus-within:bg-white focus-within:ring-2 focus-within:ring-black/10">
                                        <Mail className="h-4 w-4 shrink-0 text-neutral-400 transition-colors group-focus-within:text-black" />
                                        <input
                                            id="email"
                                            type="email"
                                            required
                                            tabIndex={2}
                                            autoComplete="email"
                                            value={data.email}
                                            onChange={(e) => setData('email', e.target.value)}
                                            disabled={processing}
                                            placeholder="you@example.com"
                                            className="w-full border-0 bg-transparent p-0 text-base text-neutral-900 placeholder:text-neutral-400 focus:ring-0 focus:outline-none sm:text-sm"
                                        />
                                    </div>
                                    <InputError message={errors.email} className="mt-1 text-xs" />
                                </div>

                                {/* Password & Confirm Password (Side-by-side on sm+, stacked on phone) */}
                                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                    <div>
                                        <label htmlFor="password" className="mb-1 block text-[11px] font-bold tracking-[0.14em] text-neutral-500 uppercase">
                                            Password
                                        </label>
                                        <div className="group flex items-center gap-2.5 rounded-xl border border-neutral-200 bg-neutral-50/70 px-3.5 py-2.5 transition-all focus-within:border-black focus-within:bg-white focus-within:ring-2 focus-within:ring-black/10">
                                            <Lock className="h-4 w-4 shrink-0 text-neutral-400 transition-colors group-focus-within:text-black" />
                                            <input
                                                id="password"
                                                type={showPassword ? 'text' : 'password'}
                                                required
                                                tabIndex={3}
                                                autoComplete="new-password"
                                                value={data.password}
                                                onChange={(e) => setData('password', e.target.value)}
                                                disabled={processing}
                                                placeholder="Password"
                                                className="w-full border-0 bg-transparent p-0 text-base text-neutral-900 placeholder:text-neutral-400 focus:ring-0 focus:outline-none sm:text-sm"
                                            />
                                            <button
                                                type="button"
                                                onClick={() => setShowPassword((prev) => !prev)}
                                                aria-label={showPassword ? 'Hide password' : 'Show password'}
                                                className="text-neutral-400 transition hover:text-black"
                                            >
                                                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                                            </button>
                                        </div>
                                        <InputError message={errors.password} className="mt-1 text-xs" />
                                    </div>

                                    <div>
                                        <label
                                            htmlFor="password_confirmation"
                                            className="mb-1 block text-[11px] font-bold tracking-[0.14em] text-neutral-500 uppercase"
                                        >
                                            Confirm
                                        </label>
                                        <div className="group flex items-center gap-2.5 rounded-xl border border-neutral-200 bg-neutral-50/70 px-3.5 py-2.5 transition-all focus-within:border-black focus-within:bg-white focus-within:ring-2 focus-within:ring-black/10">
                                            <Lock className="h-4 w-4 shrink-0 text-neutral-400 transition-colors group-focus-within:text-black" />
                                            <input
                                                id="password_confirmation"
                                                type={showConfirmPassword ? 'text' : 'password'}
                                                required
                                                tabIndex={4}
                                                autoComplete="new-password"
                                                value={data.password_confirmation}
                                                onChange={(e) => setData('password_confirmation', e.target.value)}
                                                disabled={processing}
                                                placeholder="Confirm"
                                                className="w-full border-0 bg-transparent p-0 text-base text-neutral-900 placeholder:text-neutral-400 focus:ring-0 focus:outline-none sm:text-sm"
                                            />
                                            <button
                                                type="button"
                                                onClick={() => setShowConfirmPassword((prev) => !prev)}
                                                aria-label={showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'}
                                                className="text-neutral-400 transition hover:text-black"
                                            >
                                                {showConfirmPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                                            </button>
                                        </div>
                                        <InputError message={errors.password_confirmation} className="mt-1 text-xs" />
                                    </div>
                                </div>

                                {/* Gender Select */}
                                <div>
                                    <label className="mb-1 block text-[11px] font-bold tracking-[0.14em] text-neutral-500 uppercase">
                                        Gender
                                    </label>
                                    <div className="relative flex items-center gap-3 rounded-xl border border-neutral-200 bg-neutral-50/70 px-3.5 py-1 transition-all focus-within:border-black focus-within:bg-white focus-within:ring-2 focus-within:ring-black/10">
                                        <Users className="h-4 w-4 shrink-0 text-neutral-400" />
                                        <Select value={data.gender} onValueChange={(val) => setData('gender', val)} required>
                                            <SelectTrigger
                                                aria-label="Gender"
                                                className="h-9 w-full border-0 bg-transparent px-0 text-base text-neutral-900 shadow-none focus:ring-0 data-[placeholder]:text-neutral-400 sm:text-sm appearance-none outline-none focus:outline-none focus:ring-0"
                                                disabled={processing}
                                            >
                                                <SelectValue placeholder="Select gender" />
                                            </SelectTrigger>
                                            <SelectContent className="border-neutral-200 bg-white text-neutral-900">
                                                <SelectItem value="Male">Male</SelectItem>
                                                <SelectItem value="Female">Female</SelectItem>
                                                <SelectItem value="Prefer not to say">Prefer not to say</SelectItem>
                                            </SelectContent>
                                        </Select>
                                        <ChevronDown className="absolute right-3 h-4 w-4 text-neutral-400 pointer-events-none" />
                                    </div>
                                    <InputError message={errors.gender} className="mt-1 text-xs" />
                                </div>

                                {/* Full-Width Pill CTA */}
                                <button
                                    type="submit"
                                    tabIndex={5}
                                    disabled={processing}
                                    className="mt-2 inline-flex h-12 w-full items-center justify-center rounded-full bg-black px-8 text-xs font-extrabold tracking-[0.18em] text-white uppercase shadow-md transition hover:bg-neutral-800 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-50"
                                >
                                    {processing ? (
                                        <>
                                            <LoaderCircle className="mr-2 h-4 w-4 animate-spin" />
                                            Creating Account...
                                        </>
                                    ) : (
                                        'Create Account'
                                    )}
                                </button>
                            </form>

                            {/* Footer */}
                            <div className="mt-7 border-t border-neutral-100 pt-4 text-center">
                                <p className="text-xs text-neutral-500 sm:text-sm">
                                    Already have an account?{' '}
                                    <TextLink
                                        href={route('login')}
                                        tabIndex={6}
                                        className="font-bold text-black underline-offset-4 hover:underline"
                                    >
                                        Log in
                                    </TextLink>
                                </p>
                            </div>
                        </div>
                    </div>
                </main>
            </div>
        </>
    );
}
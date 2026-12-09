import { Head, Link, useForm } from '@inertiajs/react';
import { ArrowLeft, Eye, EyeOff, LoaderCircle, Lock, Mail } from 'lucide-react';
import { FormEventHandler, useState } from 'react';

import InputError from '@/components/input-error';
import TextLink from '@/components/text-link';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import AppLogoIcon from '@/components/app-logo-icon';

type LoginForm = {
    email: string;
    password: string;
    remember: boolean;
};

interface LoginProps {
    status?: string;
    canResetPassword: boolean;
}

export default function Login({ status, canResetPassword }: LoginProps) {
    const [showPassword, setShowPassword] = useState(false);
    const { data, setData, post, processing, errors, reset } = useForm<LoginForm>({
        email: '',
        password: '',
        remember: false,
    });

    const submit: FormEventHandler = (e) => {
        e.preventDefault();

        post(route('login'), {
            onFinish: () => reset('password'),
        });
    };

    return (
        <>
            <Head title="Login | LS Dolocab" />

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
                        <div className="relative hidden min-h-[620px] flex-col justify-between overflow-hidden bg-[#0D0D0F] p-11 lg:col-span-6 lg:flex">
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
                                <span className="cursor-default rounded-l-full bg-white py-3.5 pr-7 pl-9 text-xs font-extrabold tracking-[0.2em] text-black uppercase shadow-[-8px_8px_24px_rgba(0,0,0,0.45)]">
                                    Login
                                </span>
                                <Link
                                    href={route('register')}
                                    className="rounded-l-full py-3.5 pr-7 pl-9 text-xs font-bold tracking-[0.2em] text-neutral-400 uppercase transition hover:bg-white/10 hover:text-white"
                                >
                                    Sign Up
                                </Link>
                            </div>

                            {/* Bottom Editorial Typography */}
                            <div className="relative z-10 max-w-sm pr-16">
                                <h1 className="text-4xl leading-[1.15] font-extrabold tracking-tight text-white">
                                    Step Into
                                    <span className="mt-1 block text-neutral-400">Something Better.</span>
                                </h1>
                                <p className="mt-4 text-sm leading-relaxed text-neutral-400">
                                    Curated silhouettes, real-time size availability, and effortless order tracking.
                                </p>
                            </div>
                        </div>

                        {/* Right Panel: Pure White Form Surface */}
                        <div className="flex flex-col justify-between bg-white px-6 py-8 text-neutral-900 sm:px-12 sm:py-11 lg:col-span-6 lg:px-14 lg:py-12">
                            {/* Mobile / Tablet Top Mode Switcher */}
                            <div className="mb-7 flex items-center rounded-full border border-neutral-200 bg-neutral-100 p-1 lg:hidden">
                                <span className="flex-1 rounded-full bg-black py-2.5 text-center text-xs font-extrabold tracking-[0.16em] text-white uppercase shadow-sm">
                                    Login
                                </span>
                                <Link
                                    href={route('register')}
                                    className="flex-1 rounded-full py-2.5 text-center text-xs font-bold tracking-[0.16em] text-neutral-500 uppercase transition hover:text-black"
                                >
                                    Sign Up
                                </Link>
                            </div>

                            {/* Centered Header */}
                            <div className="flex flex-col items-center text-center">
                                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-black text-base font-black tracking-tight text-white shadow-md">
                                    <AppLogoIcon className="h-full w-full object-contain" />
                                </div>
                                <h2 className="mt-4 text-2xl font-extrabold tracking-tight text-neutral-950 sm:text-3xl">
                                    Welcome Back
                                </h2>
                                <p className="mt-1.5 text-xs text-neutral-500 sm:text-sm">
                                    Sign in to your LS Dolocab account
                                </p>
                            </div>

                            {/* Status Alert */}
                            {status && (
                                <div className="mt-5 rounded-xl border border-neutral-200 bg-neutral-100 px-4 py-3 text-center text-xs font-medium text-neutral-800">
                                    {status}
                                </div>
                            )}

                            {/* Login Form */}
                            <form className="mt-8 flex flex-col gap-6" onSubmit={submit}>
                                {/* Email Input */}
                                <div>
                                    <label htmlFor="email" className="mb-1.5 block text-[11px] font-bold tracking-[0.14em] text-neutral-500 uppercase">
                                        Email Address
                                    </label>
                                    <div className="group flex items-center gap-3 rounded-xl border border-neutral-200 bg-neutral-50/70 px-3.5 py-2.5 transition-all focus-within:border-black focus-within:bg-white focus-within:ring-2 focus-within:ring-black/10">
                                        <Mail className="h-4 w-4 shrink-0 text-neutral-400 transition-colors group-focus-within:text-black" />
                                        <input
                                            id="email"
                                            type="email"
                                            required
                                            autoFocus
                                            tabIndex={1}
                                            autoComplete="email"
                                            value={data.email}
                                            onChange={(e) => setData('email', e.target.value)}
                                            placeholder="you@example.com"
                                            className="w-full border-0 bg-transparent p-0 text-base text-neutral-900 placeholder:text-neutral-400 focus:ring-0 focus:outline-none sm:text-sm"
                                        />
                                    </div>
                                    <InputError message={errors.email} className="mt-1.5 text-xs" />
                                </div>

                                {/* Password Input with Show/Hide Toggle */}
                                <div>
                                    <div className="mb-1.5 flex items-center justify-between">
                                        <label htmlFor="password" className="text-[11px] font-bold tracking-[0.14em] text-neutral-500 uppercase">
                                            Password
                                        </label>
                                        {canResetPassword && (
                                            <TextLink
                                                href={route('password.request')}
                                                className="text-xs font-semibold text-neutral-500 no-underline transition hover:text-black"
                                                tabIndex={5}
                                            >
                                                Forgot password?
                                            </TextLink>
                                        )}
                                    </div>
                                    <div className="group flex items-center gap-3 rounded-xl border border-neutral-200 bg-neutral-50/70 px-3.5 py-2.5 transition-all focus-within:border-black focus-within:bg-white focus-within:ring-2 focus-within:ring-black/10">
                                        <Lock className="h-4 w-4 shrink-0 text-neutral-400 transition-colors group-focus-within:text-black" />
                                        <input
                                            id="password"
                                            type={showPassword ? 'text' : 'password'}
                                            required
                                            tabIndex={2}
                                            autoComplete="current-password"
                                            value={data.password}
                                            onChange={(e) => setData('password', e.target.value)}
                                            placeholder="Enter your password"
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
                                    <InputError message={errors.password} className="mt-1.5 text-xs" />
                                </div>

                                {/* Remember Me */}
                                <div className="flex items-center space-x-2.5">
                                    <Checkbox
                                        id="remember"
                                        name="remember"
                                        tabIndex={3}
                                        checked={data.remember}
                                        onCheckedChange={(checked) => setData('remember', checked === true)}
                                        className="border-neutral-300 data-[state=checked]:border-black data-[state=checked]:bg-black data-[state=checked]:text-white"
                                    />
                                    <Label htmlFor="remember" className="cursor-pointer text-xs font-medium text-neutral-600 sm:text-sm">
                                        Keep me signed in
                                    </Label>
                                </div>

                                {/* Full-Width Pill CTA on Mobile, Balanced Pill on Desktop */}
                                <button
                                    type="submit"
                                    tabIndex={4}
                                    disabled={processing}
                                    className="mt-1 inline-flex h-12 w-full items-center justify-center rounded-full bg-black px-8 text-xs font-extrabold tracking-[0.18em] text-white uppercase shadow-md transition hover:bg-neutral-800 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-50"
                                >
                                    {processing ? (
                                        <>
                                            <LoaderCircle className="mr-2 h-4 w-4 animate-spin" />
                                            Logging in...
                                        </>
                                    ) : (
                                        'Login'
                                    )}
                                </button>
                            </form>

                            {/* Footer */}
                            <div className="mt-8 border-t border-neutral-100 pt-5 text-center">
                                <p className="text-xs text-neutral-500 sm:text-sm">
                                    Don&apos;t have an account?{' '}
                                    <TextLink
                                        href={route('register')}
                                        tabIndex={6}
                                        className="font-bold text-black underline-offset-4 hover:underline"
                                    >
                                        Sign up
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
import { signup } from '@/app/auth/actions'
import Link from 'next/link'
import { Mail, Lock, Sparkles, UserPlus } from 'lucide-react'
import { InteractiveBackground } from '@/components/InteractiveBackground'

export default async function SignupPage({
    searchParams,
}: {
    searchParams: Promise<{ message: string; error: string }>
}) {
    const { message, error } = await searchParams;

    return (
        <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-slate-950 text-slate-100 font-sans">
            <InteractiveBackground />

            <div className="relative z-10 w-full max-w-md px-6 animate-in">
                <div className="mb-8 text-center">
                    <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-purple-600/20 text-purple-500 shadow-xl shadow-purple-500/10 border border-purple-500/20">
                        <Sparkles className="h-6 w-6" />
                    </div>
                    <h1 className="mt-4 text-3xl font-black tracking-tight text-white uppercase" suppressHydrationWarning>
                        GABI<span className="text-purple-500" suppressHydrationWarning>MAKE</span>
                    </h1>
                    <p className="mt-2 text-sm text-slate-300" suppressHydrationWarning>
                        Start your creative journey today
                    </p>
                </div>

                <div className="overflow-hidden rounded-3xl border border-slate-800 bg-slate-900/50 p-8 shadow-2xl backdrop-blur-xl ring-1 ring-white/5">
                    <form className="space-y-4">
                        <div className="space-y-1.5">
                            <label htmlFor="email" className="ml-1 text-xs font-semibold text-slate-400 uppercase tracking-wider" suppressHydrationWarning>
                                Email Address
                            </label>
                            <div className="relative group">
                                <Mail className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400 transition-colors group-focus-within:text-purple-500" />
                                <input
                                    id="email"
                                    name="email"
                                    type="email"
                                    required
                                    className="block w-full rounded-2xl border border-slate-700 bg-slate-800/50 pl-11 pr-4 py-2.5 text-white placeholder-slate-500 outline-none transition-all focus:border-purple-500/50 focus:bg-slate-800 focus:ring-4 focus:ring-purple-500/10"
                                    placeholder="you@future.com"
                                />
                            </div>
                        </div>

                        <div className="space-y-1.5">
                            <label htmlFor="confirmEmail" className="ml-1 text-xs font-semibold text-slate-400 uppercase tracking-wider" suppressHydrationWarning>
                                Confirm Email
                            </label>
                            <div className="relative group">
                                <Mail className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400 transition-colors group-focus-within:text-purple-500" />
                                <input
                                    id="confirmEmail"
                                    name="confirmEmail"
                                    type="email"
                                    required
                                    className="block w-full rounded-2xl border border-slate-700 bg-slate-800/50 pl-11 pr-4 py-2.5 text-white placeholder-slate-500 outline-none transition-all focus:border-purple-500/50 focus:bg-slate-800 focus:ring-4 focus:ring-purple-500/10"
                                    placeholder="repeat your email"
                                />
                            </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <div className="space-y-1.5">
                                <label htmlFor="password" title="password" className="ml-1 text-xs font-semibold text-slate-400 uppercase tracking-wider" suppressHydrationWarning>
                                    Password
                                </label>
                                <div className="relative group">
                                    <Lock className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400 transition-colors group-focus-within:text-purple-500" />
                                    <input
                                        id="password"
                                        name="password"
                                        type="password"
                                        required
                                        className="block w-full rounded-2xl border border-slate-700 bg-slate-800/50 pl-11 pr-4 py-2.5 text-white placeholder-slate-500 outline-none transition-all focus:border-purple-500/50 focus:bg-slate-800 focus:ring-4 focus:ring-purple-500/10"
                                        placeholder="••••••••"
                                    />
                                </div>
                            </div>

                            <div className="space-y-1.5">
                                <label htmlFor="confirmPassword" title="password" className="ml-1 text-xs font-semibold text-slate-400 uppercase tracking-wider" suppressHydrationWarning>
                                    Repeat Password
                                </label>
                                <div className="relative group">
                                    <Lock className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400 transition-colors group-focus-within:text-purple-500" />
                                    <input
                                        id="confirmPassword"
                                        name="confirmPassword"
                                        type="password"
                                        required
                                        className="block w-full rounded-2xl border border-slate-700 bg-slate-800/50 pl-11 pr-4 py-2.5 text-white placeholder-slate-500 outline-none transition-all focus:border-purple-500/50 focus:bg-slate-800 focus:ring-4 focus:ring-purple-500/10"
                                        placeholder="••••••••"
                                    />
                                </div>
                            </div>
                        </div>

                        <div className="flex items-start gap-3 px-1 py-4">
                            <input
                                type="checkbox"
                                id="terms"
                                required
                                className="mt-1 h-4 w-4 rounded border-slate-700 bg-slate-800/50 text-purple-600 focus:ring-purple-500/20"
                            />
                            <label htmlFor="terms" className="text-[10px] font-medium text-slate-500 leading-normal uppercase tracking-wider">
                                I agree to the <span className="text-slate-300 font-bold">Terms of Magic</span> and <span className="text-slate-300 font-bold">Privacy Policy</span>. I confirm all photos used for AI training are mine or I have legal authorization.
                                <span className="block mt-1 text-slate-600">All data is purged within 24 hours.</span>
                            </label>
                        </div>

                        <div className="pt-2">
                            <button
                                formAction={signup}
                                className="group relative w-full overflow-hidden rounded-2xl bg-gradient-to-r from-blue-600 to-purple-600 p-[1px] transition-all hover:scale-[1.02] active:scale-95 shadow-lg shadow-purple-500/20"
                            >
                                <div className="relative flex w-full items-center justify-center gap-2 rounded-[15px] bg-slate-900 py-3.5 transition-colors group-hover:bg-transparent" suppressHydrationWarning>
                                    <span className="text-sm font-bold uppercase tracking-widest text-white" suppressHydrationWarning>Create My Account</span>
                                    <UserPlus className="h-4 w-4" />
                                </div>
                            </button>
                        </div>

                        {message && (
                            <div className="animate-in slide-in-from-bottom-2">
                                <p className="rounded-xl border border-emerald-500/20 bg-emerald-500/10 py-3 text-center text-xs font-bold text-emerald-400 px-4">
                                    ✨ {message}
                                </p>
                            </div>
                        )}
                        {error && (
                            <div className="animate-in slide-in-from-bottom-2">
                                <p className="rounded-xl border border-rose-500/20 bg-rose-500/10 py-3 text-center text-xs font-bold text-rose-400 px-4">
                                    ⚠️ {error}
                                </p>
                            </div>
                        )}
                    </form>

                    <div className="mt-8 text-center" suppressHydrationWarning>
                        <p className="text-sm text-slate-300" suppressHydrationWarning>
                            Already have an account?{' '}
                            <Link href="/login" className="font-bold text-white hover:text-purple-500 underline decoration-purple-500/30 underline-offset-4 transition-all" suppressHydrationWarning>
                                Sign In
                            </Link>
                        </p>
                    </div>
                </div>

                <div className="mt-8 flex items-center justify-center gap-4 opacity-30" suppressHydrationWarning>
                    <div className="h-[1px] w-6 bg-slate-700" />
                    <span className="text-[10px] font-black uppercase tracking-[3px] text-slate-500" suppressHydrationWarning>
                        GABIMAKE AI &copy; 2026
                    </span>
                    <div className="h-[1px] w-6 bg-slate-700" />
                </div>
            </div>
        </div>
    )
}

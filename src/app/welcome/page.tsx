import { createClient } from '@/utils/supabase/server'
import { redirect } from 'next/navigation'
import Link from 'next/link'
import { Sparkles, PartyPopper, ArrowRight, LayoutDashboard } from 'lucide-react'
import { InteractiveBackground } from '@/components/InteractiveBackground'

export default async function WelcomePage() {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()

    if (!user) {
        redirect('/login')
    }

    // Use email prefix as a placeholder for name
    const name = user.email?.split('@')[0] || 'Member'

    return (
        <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-slate-950 text-slate-100 font-sans">
            <InteractiveBackground />

            <div className="relative z-10 w-full max-w-xl px-6 text-center animate-in">
                <div className="mb-8 flex justify-center">
                    <div className="relative">
                        <div className="absolute -inset-4 rounded-full bg-blue-500/20 blur-2xl animate-pulse" />
                        <div className="relative flex h-24 w-24 items-center justify-center rounded-3xl bg-slate-900 border border-slate-800 shadow-2xl">
                            <PartyPopper className="h-12 w-12 text-blue-500" />
                        </div>
                    </div>
                </div>

                <h1 className="text-5xl font-black tracking-tight text-white uppercase italic leading-tight" suppressHydrationWarning>
                    Welcome to the <br />
                    <span className="bg-gradient-to-r from-blue-500 to-purple-500 bg-clip-text text-transparent">Magic Universe</span>
                </h1>

                <p className="mt-6 text-2xl font-bold text-slate-200" suppressHydrationWarning>
                    Hello, <span className="text-blue-400 capitalize">{name}</span>!
                </p>

                <p className="mt-2 text-slate-400 max-w-md mx-auto" suppressHydrationWarning>
                    Your account is now verified. You're ready to start your journey into generative AI and creative mastery.
                </p>

                <div className="mt-12 flex flex-col sm:flex-row items-center justify-center gap-4">
                    <Link
                        href="/dashboard"
                        className="group relative w-full sm:w-auto overflow-hidden rounded-2xl bg-gradient-to-r from-blue-600 to-purple-600 p-[1px] transition-all hover:scale-105 active:scale-95 shadow-xl shadow-blue-500/20"
                    >
                        <div className="relative flex items-center justify-center gap-3 rounded-[15px] bg-slate-900 px-8 py-4 transition-colors group-hover:bg-transparent">
                            <LayoutDashboard className="h-5 w-5 text-blue-400 group-hover:text-white" />
                            <span className="text-sm font-black uppercase tracking-widest text-white">Go to Dashboard</span>
                            <ArrowRight className="h-5 w-5 text-white transition-transform group-hover:translate-x-1" />
                        </div>
                    </Link>

                    <Link
                        href="/login"
                        className="text-sm font-bold text-slate-500 hover:text-white transition-colors uppercase tracking-widest px-8 py-4"
                    >
                        Back to Login
                    </Link>
                </div>

                <div className="mt-16 flex items-center justify-center gap-4 opacity-30">
                    <div className="h-[1px] w-12 bg-slate-700" />
                    <Sparkles className="h-4 w-4 text-slate-500" />
                    <div className="h-[1px] w-12 bg-slate-700" />
                </div>
            </div>
        </div>
    )
}

import Link from 'next/link'
import { ShieldAlert, Sparkles, ArrowRight } from 'lucide-react'

export default function AccessDenied() {
    return (
        <div className="flex min-h-[60vh] flex-col items-center justify-center p-6 text-center">
            <div className="relative mb-8">
                <div className="absolute -inset-4 rounded-full bg-blue-500/20 blur-2xl animate-pulse" />
                <div className="relative flex h-24 w-24 items-center justify-center rounded-3xl bg-slate-900 border border-slate-800 shadow-2xl">
                    <ShieldAlert className="h-12 w-12 text-rose-500" />
                </div>
            </div>

            <h2 className="mb-4 text-3xl font-black tracking-tight text-white uppercase italic">
                Oops! <span className="text-blue-500">Magic Denied</span>
            </h2>

            <p className="mb-10 max-w-md text-lg font-medium text-slate-400">
                It seems like your AI hasn't met you yet. <br />
                <span className="text-slate-200">Log in to start the magic!</span>
            </p>

            <Link
                href="/login"
                className="group relative overflow-hidden rounded-2xl bg-gradient-to-r from-blue-600 to-purple-600 p-[1px] transition-all hover:scale-105 active:scale-95 shadow-xl shadow-blue-500/20"
            >
                <div className="relative flex items-center gap-3 rounded-[15px] bg-slate-900 px-8 py-4 transition-colors group-hover:bg-transparent">
                    <Sparkles className="h-5 w-5 text-blue-400 group-hover:text-white" />
                    <span className="text-sm font-black uppercase tracking-widest text-white">Teleport to Login</span>
                    <ArrowRight className="h-5 w-5 text-white transition-transform group-hover:translate-x-1" />
                </div>
            </Link>
        </div>
    )
}

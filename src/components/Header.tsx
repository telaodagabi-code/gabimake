import Link from 'next/link'
import { createClient } from '@/utils/supabase/server'
import { signOut } from '@/app/auth/actions'
import RealtimeCredits from './RealtimeCredits'
import { LogOut, Sparkles, Settings, LayoutDashboard, Zap } from 'lucide-react'

export default async function Header() {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()

    if (!user) return null

    const { data: profile } = await supabase
        .from('profiles')
        .select('credits')
        .eq('id', user.id)
        .single()

    return (
        <header className="fixed top-0 left-0 right-0 z-50 border-b border-white/5 bg-slate-950/80 backdrop-blur-xl">
            <div className="flex h-16 w-full items-center justify-between px-6">
                <div className="flex items-center gap-8">
                    <Link href="/dashboard" className="flex items-center gap-2 group min-w-[176px]">
                        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-600/20 text-blue-500 border border-blue-500/20 group-hover:scale-110 transition-transform shadow-lg shadow-blue-500/10">
                            <Sparkles className="h-5 w-5" />
                        </div>
                        <span className="text-lg font-black tracking-tighter text-white uppercase italic">
                            GABI<span className="text-blue-500 font-black">MAKE</span>
                        </span>
                    </Link>
                </div>

                <nav className="flex items-center gap-4 sm:gap-6">
                    <Link
                        href="/pricing"
                        className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-white/5 border border-white/10 text-slate-300 hover:bg-blue-500/10 hover:border-blue-500/20 hover:text-blue-400 transition-all text-xs font-bold uppercase tracking-widest"
                    >
                        <Zap className="h-3 w-3" />
                        Comprar Créditos
                    </Link>

                    <RealtimeCredits initialCredits={profile?.credits ?? null} userId={user.id} />

                    <div className="h-4 w-px bg-white/10" />

                    <div className="flex items-center gap-2 sm:gap-4">
                        <div className="hidden lg:flex flex-col items-end">
                            <span className="text-[10px] font-black uppercase tracking-widest text-slate-500 leading-none mb-1">Artist</span>
                            <span className="text-[11px] font-bold text-slate-300 leading-none">{user.email?.split('@')[0]}</span>
                        </div>

                        <Link
                            href="/settings"
                            className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-900 border border-slate-800 text-slate-400 hover:border-blue-500/50 hover:text-white transition-all group"
                        >
                            <Settings className="h-4 w-4 transition-transform group-hover:rotate-90" />
                        </Link>

                        <form action={signOut}>
                            <button className="flex h-10 w-10 items-center justify-center rounded-xl bg-rose-500/10 text-rose-500 border border-rose-500/20 hover:bg-rose-500 hover:text-white transition-all shadow-lg shadow-rose-500/5">
                                <LogOut className="h-4 w-4" />
                            </button>
                        </form>
                    </div>
                </nav>
            </div>
        </header>
    )
}

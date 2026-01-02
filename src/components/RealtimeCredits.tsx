'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/utils/supabase/client'
import { Coins } from 'lucide-react'
import { Skeleton } from './ui/Skeleton'

export default function RealtimeCredits({ initialCredits, userId }: { initialCredits: number | null, userId: string }) {
    const [credits, setCredits] = useState<number | null>(initialCredits)
    const [loading, setLoading] = useState(initialCredits === null)
    const supabase = createClient()

    useEffect(() => {
        // Only fetch if initial credits weren't provided or we want to double check
        if (credits === null) {
            const fetchCredits = async () => {
                const { data } = await supabase
                    .from('profiles')
                    .select('credits')
                    .eq('id', userId)
                    .single()

                if (data) setCredits(data.credits)
                setLoading(false)
            }
            fetchCredits()
        }

        const channel = supabase
            .channel('profile_changes')
            .on(
                'postgres_changes',
                {
                    event: 'UPDATE',
                    schema: 'public',
                    table: 'profiles',
                    filter: `id=eq.${userId}`,
                },
                (payload) => {
                    setCredits(payload.new.credits)
                }
            )
            .subscribe()

        return () => {
            supabase.removeChannel(channel)
        }
    }, [userId, supabase, credits])

    if (loading) {
        return (
            <div className="flex items-center gap-2 rounded-full bg-white/5 border border-white/10 px-4 py-1.5">
                <Coins className="h-4 w-4 text-slate-500" />
                <Skeleton className="h-4 w-12" />
            </div>
        )
    }

    return (
        <div className="flex items-center gap-2 rounded-full bg-blue-500/10 border border-blue-500/20 px-4 py-1.5 shadow-[0_0_15px_-5px_#3b82f6]">
            <Coins className="h-4 w-4 text-blue-500 animate-pulse" />
            <span className="text-sm font-black text-white">
                {credits ?? 0}
            </span>
            <span className="text-[10px] font-bold text-blue-400/70 uppercase tracking-tighter">Credits</span>
        </div>
    )
}

'use client'

import { useState } from 'react'
import { ShieldCheck, Lock, Trash2, CheckCircle2, Loader2, UserCheck } from 'lucide-react'
import { createClient } from '@/utils/supabase/client'
import { cn } from '@/utils/cn'

interface ConsentModalProps {
    userId: string
    onAccept: () => void
}

export default function ConsentModal({ userId, onAccept }: ConsentModalProps) {
    const [isUpdating, setIsUpdating] = useState(false)
    const supabase = createClient()

    const handleAccept = async () => {
        setIsUpdating(true)
        try {
            const { error } = await supabase
                .from('profiles')
                .update({ consent_accepted: true })
                .eq('id', userId)

            if (error) throw error
            onAccept()
        } catch (error) {
            console.error('Error updating consent:', error)
            alert('Failed to save consent. Please try again.')
        } finally {
            setIsUpdating(false)
        }
    }

    return (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 sm:p-6 backdrop-blur-md bg-slate-950/80">
            <div className="relative w-full max-w-lg overflow-hidden rounded-[2.5rem] border border-slate-800 bg-slate-900 shadow-2xl animate-slide-up">
                {/* Decorative Background */}
                <div className="absolute top-0 left-0 w-full h-32 bg-gradient-to-b from-blue-600/10 to-transparent" />

                <div className="relative p-8 sm:p-10">
                    <div className="mb-6 flex justify-center">
                        <div className="flex h-20 w-20 items-center justify-center rounded-3xl bg-blue-500/10 text-blue-500 shadow-inner">
                            <ShieldCheck className="h-10 w-10" />
                        </div>
                    </div>

                    <h2 className="mb-4 text-center text-3xl font-black tracking-tight text-white uppercase italic">
                        Privacy <span className="text-blue-500">First</span>
                    </h2>

                    <p className="mb-8 text-center text-slate-400 font-medium">
                        At Gabimake, your privacy is our core value. Please review and accept our data policy to continue.
                    </p>

                    <div className="space-y-4 mb-10">
                        <div className="flex items-start gap-4 rounded-2xl bg-slate-800/40 p-4 border border-slate-800/50">
                            <Lock className="h-5 w-5 text-blue-400 shrink-0 mt-0.5" />
                            <div>
                                <p className="text-sm font-bold text-white uppercase tracking-wider mb-1">Encrypted Storage</p>
                                <p className="text-xs text-slate-500 leading-relaxed">Your training photos are stored securely and only used to build your private AI model.</p>
                            </div>
                        </div>

                        <div className="flex items-start gap-4 rounded-2xl bg-slate-800/40 p-4 border border-slate-800/50">
                            <Trash2 className="h-5 w-5 text-rose-400 shrink-0 mt-0.5" />
                            <div>
                                <p className="text-sm font-bold text-white uppercase tracking-wider mb-1">Auto-Deletion</p>
                                <p className="text-xs text-slate-500 leading-relaxed">All original training photos are permanently deleted from our servers within 24 hours.</p>
                            </div>
                        </div>

                        <div className="flex items-start gap-4 rounded-2xl bg-slate-800/40 p-4 border border-slate-800/50">
                            <CheckCircle2 className="h-5 w-5 text-emerald-400 shrink-0 mt-0.5" />
                            <div>
                                <p className="text-sm font-bold text-white uppercase tracking-wider mb-1">Private Model</p>
                                <p className="text-xs text-slate-500 leading-relaxed">Your resulting LoRA model is unique to you and will never be shared or used by others.</p>
                            </div>
                        </div>

                        <div className="flex items-start gap-4 rounded-2xl bg-amber-500/10 p-4 border border-amber-500/20">
                            <UserCheck className="h-5 w-5 text-amber-500 shrink-0 mt-0.5" />
                            <div>
                                <p className="text-sm font-bold text-amber-500 uppercase tracking-wider mb-1">Likeness Rights</p>
                                <p className="text-xs text-amber-200/60 leading-relaxed font-medium">You certify that you own the rights to the uploaded photos or have explicit legal authorization from the individual pictured.</p>
                            </div>
                        </div>
                    </div>

                    <button
                        onClick={handleAccept}
                        disabled={isUpdating}
                        className="group relative w-full overflow-hidden rounded-2xl bg-gradient-to-r from-blue-600 to-purple-600 p-[1px] transition-all hover:scale-[1.02] active:scale-95 disabled:opacity-50"
                    >
                        <div className="relative flex w-full items-center justify-center gap-3 rounded-[15px] bg-slate-900 py-4.5 transition-colors group-hover:bg-transparent">
                            {isUpdating ? (
                                <Loader2 className="h-5 w-5 animate-spin text-blue-400" />
                            ) : (
                                <span className="text-sm font-black uppercase tracking-widest text-white">Accept & Enter Studio</span>
                            )}
                        </div>
                    </button>

                    <p className="mt-4 text-center text-[10px] text-slate-500 uppercase tracking-widest">
                        By clicking, you agree to our Terms of Magic
                    </p>
                </div>
            </div>
        </div>
    )
}

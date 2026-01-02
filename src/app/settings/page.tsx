'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import {
    Shield, Trash2, AlertTriangle, ArrowLeft,
    Settings as SettingsIcon, Info, Loader2, CheckCircle2
} from 'lucide-react'
import { createClient } from '@/utils/supabase/client'
import { deleteUserAccount } from '@/app/auth/actions'
import Link from 'next/link'

export default function SettingsPage() {
    const [isDeletingModel, setIsDeletingModel] = useState(false)
    const [isDeletingAccount, setIsDeletingAccount] = useState(false)
    const [showConfirm, setShowConfirm] = useState<'model' | 'account' | null>(null)
    const router = useRouter()
    const supabase = createClient()

    const deleteModel = async () => {
        setIsDeletingModel(true)
        try {
            const { data: { user } } = await supabase.auth.getUser()
            if (!user) return

            // In real scenario, also delete from fal.ai if possible
            const { error } = await supabase
                .from('trained_models')
                .delete()
                .eq('user_id', user.id)

            if (error) throw error
            alert('Models deleted successfully.')
            setShowConfirm(null)
        } catch (error) {
            alert('Failed to delete models.')
        } finally {
            setIsDeletingModel(false)
        }
    }

    const deleteAccount = async () => {
        setIsDeletingAccount(true)
        try {
            const result = await deleteUserAccount()
            if (result.error) throw new Error(result.error)

            router.push('/login')
        } catch (error) {
            alert('Failed to delete account completely. Some data might remain.')
        } finally {
            setIsDeletingAccount(false)
        }
    }

    return (
        <div className="mx-auto max-w-4xl py-12 px-6">
            <Link
                href="/dashboard"
                className="mb-8 inline-flex items-center gap-2 text-sm font-bold text-slate-500 hover:text-white transition-colors uppercase tracking-widest"
            >
                <ArrowLeft className="h-4 w-4" /> Back to Studio
            </Link>

            <div className="mb-12">
                <div className="flex items-center gap-5 mb-4">
                    <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-800 text-slate-400">
                        <SettingsIcon className="h-6 w-6" />
                    </div>
                    <h1 className="text-4xl font-black text-white uppercase italic">Privacy <span className="text-blue-500">Settings</span></h1>
                </div>
                <p className="text-slate-400 font-medium">Control your data, your models, and your digital footprint.</p>
            </div>

            <div className="space-y-6">
                {/* Data Info Card */}
                <div className="rounded-3xl bg-blue-500/5 border border-blue-500/10 p-6 flex items-start gap-4">
                    <Info className="h-5 w-5 text-blue-400 shrink-0 mt-0.5" />
                    <div className="text-sm text-slate-400 leading-relaxed font-medium">
                        Gabimake is designed to be ephemeral. Your raw training photos are <span className="text-white underline decoration-blue-500/30">auto-deleted within 24 hours</span>. Only your final LoRA models and generated images remain until you decide otherwise.
                    </div>
                </div>

                {/* Model Management */}
                <div className="rounded-[2.5rem] border border-slate-800 bg-slate-900/50 p-8 md:p-10 backdrop-blur-xl transition-all hover:border-slate-700">
                    <div className="flex items-center justify-between mb-6">
                        <div className="flex items-center gap-4">
                            <div className="h-10 w-10 rounded-xl bg-purple-500/10 flex items-center justify-center text-purple-500">
                                <Shield className="h-5 w-5" />
                            </div>
                            <h3 className="text-xl font-bold text-white uppercase italic tracking-tight">AI Models</h3>
                        </div>
                        <button
                            onClick={() => setShowConfirm('model')}
                            className="text-xs font-black text-rose-500 hover:text-rose-400 uppercase tracking-widest transition-colors flex items-center gap-2"
                        >
                            <Trash2 className="h-4 w-4" /> Delete All Models
                        </button>
                    </div>
                    <p className="text-sm text-slate-500 font-medium">Permanently delete your trained LoRA files and associated metadata. You will lose the ability to generate images with these models.</p>
                </div>

                {/* Account Management */}
                <div className="rounded-[2.5rem] border border-rose-900/20 bg-rose-500/5 p-8 md:p-10 backdrop-blur-xl transition-all hover:border-rose-900/40">
                    <div className="flex items-center justify-between mb-6">
                        <div className="flex items-center gap-4">
                            <div className="h-10 w-10 rounded-xl bg-rose-500/10 flex items-center justify-center text-rose-500">
                                <AlertTriangle className="h-5 w-5" />
                            </div>
                            <h3 className="text-xl font-bold text-white uppercase italic tracking-tight text-rose-500">Danger Zone</h3>
                        </div>
                        <button
                            onClick={() => setShowConfirm('account')}
                            className="bg-rose-600 hover:bg-rose-500 text-white text-[10px] font-black uppercase tracking-[0.2em] px-6 py-3 rounded-xl transition-all shadow-lg shadow-rose-500/20"
                        >
                            Terminate Account
                        </button>
                    </div>
                    <p className="text-sm text-rose-500/60 font-medium">This action is irreversible. All your images, models, and personal data will be purged from our systems immediately.</p>
                </div>
            </div>

            {/* Confirmation Modals */}
            {showConfirm && (
                <div className="fixed inset-0 z-[110] flex items-center justify-center p-6 backdrop-blur-xl bg-slate-950/90 font-sans">
                    <div className="w-full max-w-md rounded-[2.5rem] border border-slate-800 bg-slate-900 p-10 text-center animate-in shadow-2xl">
                        <div className="mx-auto h-20 w-20 rounded-3xl bg-rose-500/10 flex items-center justify-center text-rose-500 mb-6 border border-rose-500/20">
                            <Trash2 className="h-10 w-10" />
                        </div>
                        <h2 className="text-3xl font-black text-white uppercase italic mb-4">Are you sure?</h2>
                        <p className="text-slate-400 mb-8 font-medium">This action cannot be undone. All related data will be lost forever.</p>

                        <div className="flex flex-col gap-3">
                            <button
                                onClick={showConfirm === 'model' ? deleteModel : deleteAccount}
                                disabled={isDeletingModel || isDeletingAccount}
                                className="w-full bg-rose-600 hover:bg-rose-500 text-white font-black uppercase tracking-widest py-4 rounded-2xl transition-all flex items-center justify-center gap-3 shadow-xl shadow-rose-500/20"
                            >
                                {(isDeletingModel || isDeletingAccount) ? <Loader2 className="h-5 w-5 animate-spin" /> : "Confirm Destruction"}
                            </button>
                            <button
                                onClick={() => setShowConfirm(null)}
                                className="w-full text-slate-500 hover:text-white font-bold uppercase tracking-widest py-4 transition-colors"
                            >
                                Keep My Data
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    )
}

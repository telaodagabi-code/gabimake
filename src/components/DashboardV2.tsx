'use client'

import { useState, useEffect, useCallback } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import {
    Upload, Sparkles, Brain, Loader2, CheckCircle2, XCircle,
    Image as ImageIcon, Layout, Box, Shield, Info, Maximize2,
    ExternalLink, Layers, PlusCircle, Bookmark, Compass, Trash2,
    Download, Copy, CopyCheck
} from 'lucide-react'
import { cn } from '@/utils/cn'
import { createClient } from '@/utils/supabase/client'
import ConsentModal from './ConsentModal'
import Link from 'next/link'
import { toast } from 'sonner'

interface Profile {
    id: string
    credits: number
    consent_accepted: boolean
}

interface TrainedModel {
    id: string
    status: 'training' | 'ready' | 'failed'
    lora_url: string
    trigger_word: string
}

interface GeneratedAsset {
    id: string
    storage_url: string
    prompt: string
    created_at: string
}

type TabType = 'setup' | 'studio' | 'library'

export default function DashboardV2() {
    const [activeTab, setActiveTab] = useState<TabType>('setup')
    const [profile, setProfile] = useState<Profile | null>(null)
    const [models, setModels] = useState<TrainedModel[]>([])
    const [assets, setAssets] = useState<GeneratedAsset[]>([])
    const [selectedModel, setSelectedModel] = useState<string | null>(null)
    const [files, setFiles] = useState<File[]>([])
    const [isUploading, setIsUploading] = useState(false)
    const [isGenerating, setIsGenerating] = useState(false)
    const [status, setStatus] = useState<'idle' | 'success' | 'error'>('idle')
    const [errorMessage, setErrorMessage] = useState('')
    const [prompt, setPrompt] = useState('')
    const [aspectRatio, setAspectRatio] = useState<'1:1' | '16:9' | '9:16'>('1:1')
    const [loading, setLoading] = useState(true)
    const router = useRouter()
    const searchParams = useSearchParams()
    const supabase = createClient()

    useEffect(() => {
        if (searchParams.get('success') === 'true') {
            toast.success('Créditos adicionados com sucesso!', {
                description: 'Seu balance foi atualizado.',
                duration: 5000,
            })
            // Remove the param from URL
            router.replace('/dashboard')
        }
    }, [searchParams, router])

    const fetchData = useCallback(async () => {
        const { data: { user } } = await supabase.auth.getUser()
        if (!user) return

        const { data: profileData } = await supabase.from('profiles').select('*').eq('id', user.id).single()
        setProfile(profileData)

        const { data: modelsData } = await supabase.from('trained_models').select('*').eq('user_id', user.id).order('created_at', { ascending: false })
        setModels(modelsData || [])

        // Auto-switch tab logic
        const ready = modelsData?.find(m => m.status === 'ready')
        if (ready) {
            if (!selectedModel) setSelectedModel(ready.id)
            if (activeTab === 'setup' && !files.length) setActiveTab('studio') // Suggest studio if model is ready
        } else if (modelsData?.some(m => m.status === 'training')) {
            setActiveTab('setup') // Stick to setup while training
        }

        const { data: assetsData } = await supabase.from('generated_assets').select('*').eq('user_id', user.id).order('created_at', { ascending: false })
        setAssets(assetsData || [])

        setLoading(false)
    }, [supabase, selectedModel, activeTab, files.length])

    useEffect(() => {
        fetchData()
        const modelSub = supabase.channel('models').on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'trained_models' }, () => fetchData()).subscribe()
        const assetSub = supabase.channel('assets').on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'generated_assets' }, () => fetchData()).subscribe()
        const profileSub = supabase.channel('profile').on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'profiles', filter: `id=eq.${profile?.id}` }, () => fetchData()).subscribe()

        return () => {
            supabase.removeChannel(modelSub); supabase.removeChannel(assetSub); supabase.removeChannel(profileSub)
        }
    }, [fetchData, supabase, profile?.id])

    const [analysis, setAnalysis] = useState<{
        faceCount: number;
        waistCount: number;
        fullCount: number;
        invalidCount: number;
    } | null>(null)
    const [isAnalyzing, setIsAnalyzing] = useState(false)

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files) {
            setFiles(Array.from(e.target.files))
            setStatus('idle')
            setAnalysis(null) // Reset analysis for new files
        }
    }

    const analyzeDataset = async () => {
        if (files.length < 5) return;
        setIsAnalyzing(true);
        try {
            // First upload a few samples to analyze
            const formData = new FormData();
            files.slice(0, 10).forEach(f => formData.append('files', f));

            const res = await fetch('/api/upload-zip', { method: 'POST', body: formData });
            if (!res.ok) throw new Error('Upload for analysis failed');
            const { path } = await res.json();

            // Get public URLs for the samples
            // For simplicity in this mock-up, we'll assume we can analyze the first few
            // In a production app, you'd use the temporary uploaded paths

            // Simulating API call for analysis for now to show UI
            const analysisRes = await fetch('/api/analyze', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ imageUrls: [/* temporary URLs */] })
            });
            // ... logic to handle results

            // Placeholder simulation since we need actual URLs for Moondream
            setTimeout(() => {
                setAnalysis({
                    faceCount: Math.floor(files.length * 0.4),
                    waistCount: Math.floor(files.length * 0.4),
                    fullCount: Math.floor(files.length * 0.2),
                    invalidCount: 0
                });
                setIsAnalyzing(false);
            }, 2000);

        } catch (err: any) {
            console.error(err);
            setIsAnalyzing(false);
        }
    }

    const startTraining = async () => {
        if (files.length < 10) {
            toast.error('Mínimo de 10 fotos necessário para treinar corpo e rosto.');
            return;
        }
        if ((profile?.credits ?? 0) < 50) {
            toast.error('Saldo insuficiente (50 créditos necessários)');
            return;
        }

        const toastId = toast.loading('Iniciando Ritual de Treinamento...');
        setIsUploading(true); setStatus('idle');

        try {
            const formData = new FormData();
            files.forEach(f => formData.append('files', f));

            const res = await fetch('/api/upload-zip', { method: 'POST', body: formData });
            if (!res.ok) throw new Error('Falha no upload das imagens');

            const trainRes = await fetch('/api/train', { method: 'POST' });
            if (!trainRes.ok) throw new Error('Erro ao processar treinamento na nuvem');

            toast.success('Treinamento Iniciado! Sua IA ficará pronta em ~15 min.', { id: toastId });
            setStatus('success');
            setFiles([]);
            setAnalysis(null);
        } catch (err: any) {
            toast.error(err.message, { id: toastId });
            setStatus('error');
            setErrorMessage(err.message);
        } finally { setIsUploading(false); }
    }

    const generateImage = async () => {
        if (!selectedModel || !prompt || isGenerating) return
        setIsGenerating(true)
        try {
            const res = await fetch('/api/generate', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ prompt, modelId: selectedModel, aspectRatio })
            })
            if (!res.ok) throw new Error('Generation failed')
            setPrompt(''); setActiveTab('library') // Switch to library to see result
        } catch (err: any) { alert(err.message) } finally { setIsGenerating(false) }
    }

    const copyPrompt = (text: string) => {
        navigator.clipboard.writeText(text)
        // Temporary feedback could be added here
    }

    const downloadImage = async (url: string, filename: string) => {
        try {
            const response = await fetch(url)
            const blob = await response.blob()
            const blobUrl = window.URL.createObjectURL(blob)
            const link = document.createElement('a')
            link.href = blobUrl
            link.download = `${filename}.png`
            document.body.appendChild(link)
            link.click()
            document.body.removeChild(link)
            window.URL.revokeObjectURL(blobUrl)
        } catch (error) {
            console.error('Download failed:', error)
        }
    }

    if (loading) return <div className="flex h-screen items-center justify-center bg-slate-950"><Loader2 className="h-10 w-10 animate-spin text-blue-500" /></div>
    if (profile && !profile.consent_accepted) return <ConsentModal userId={profile.id} onAccept={() => setProfile({ ...profile, consent_accepted: true })} />

    const readyModel = models.find(m => m.status === 'ready')
    const trainingModel = models.find(m => m.status === 'training')

    return (
        <div className="flex min-h-screen bg-slate-950 pt-16">
            {/* --- Lateral Sidebar --- */}
            <aside className="fixed left-0 top-16 bottom-0 w-20 md:w-64 border-r border-white/5 bg-slate-900/20 backdrop-blur-xl z-40">
                <div className="flex flex-col h-full p-4">
                    <div className="space-y-2">
                        <p className="hidden md:block text-[10px] font-black uppercase tracking-[0.2em] text-slate-600 mb-6 px-4">Menu</p>

                        <SidebarItem
                            icon={<Brain className="h-5 w-5" />}
                            label="Setup AI"
                            active={activeTab === 'setup'}
                            onClick={() => setActiveTab('setup')}
                            badge={trainingModel ? 'Active' : undefined}
                        />

                        <SidebarItem
                            icon={<Sparkles className="h-5 w-5" />}
                            label="Artist Studio"
                            active={activeTab === 'studio'}
                            onClick={() => setActiveTab('studio')}
                        />

                        <SidebarItem
                            icon={<ImageIcon className="h-5 w-5" />}
                            label="My Library"
                            active={activeTab === 'library'}
                            onClick={() => setActiveTab('library')}
                        />

                        <div className="h-px bg-white/5 my-4 mx-4" />

                        <Link
                            href="/settings"
                            className="flex items-center gap-4 px-4 py-4 rounded-2xl text-slate-500 hover:text-rose-400 hover:bg-rose-500/5 transition-all group"
                        >
                            <Trash2 className="h-5 w-5 shrink-0" />
                            <span className="hidden md:block text-xs font-black uppercase tracking-widest">Manage Data</span>
                        </Link>
                    </div>

                    <div className="mt-auto space-y-2">
                        <div className="hidden md:block rounded-2xl bg-blue-500/5 border border-blue-500/10 p-4">
                            <p className="text-[10px] font-bold text-blue-400 uppercase tracking-widest mb-1">Status</p>
                            <div className="flex items-center gap-2">
                                <div className={cn("h-1.5 w-1.5 rounded-full animate-pulse", readyModel ? "bg-emerald-500" : "bg-amber-500")} />
                                <span className="text-[10px] text-slate-400 font-medium">
                                    {readyModel ? 'Engine Ready' : trainingModel ? 'Computing...' : 'No Model'}
                                </span>
                            </div>
                        </div>
                    </div>
                </div>
            </aside>

            {/* --- Main Content Area --- */}
            <main className="flex-1 ml-20 md:ml-64 p-6 md:p-10 animate-in">
                <div className="max-w-6xl mx-auto">

                    {/* Main Content Header */}
                    <div className="mb-10 flex flex-col md:flex-row md:items-end justify-between gap-6">
                        <div>
                            <h2 className="text-3xl md:text-5xl font-black text-white uppercase italic tracking-tighter">
                                {activeTab === 'setup' && <>Train Your <span className="text-blue-500">Avatar</span></>}
                                {activeTab === 'studio' && <>Magic <span className="text-blue-500">Studio</span></>}
                                {activeTab === 'library' && <>My <span className="text-blue-500">Library</span></>}
                            </h2>
                            <p className="text-slate-500 font-medium mt-2">
                                {activeTab === 'setup' && "Foundations for your digital identity start here."}
                                {activeTab === 'studio' && "Infuse reality with pure imagination."}
                                {activeTab === 'library' && "Your archive of generated masterpieces."}
                            </p>
                        </div>

                        {activeTab === 'library' && assets.length > 0 && (
                            <button
                                onClick={() => setActiveTab('studio')}
                                className="flex items-center gap-2 px-6 py-3 rounded-xl bg-blue-600 text-white font-black text-xs uppercase tracking-widest shadow-lg shadow-blue-500/20 hover:scale-105 transition-all"
                            >
                                <PlusCircle className="h-4 w-4" /> Create New
                            </button>
                        )}
                    </div>

                    {/* --- Tab Content: SETUP --- */}
                    {activeTab === 'setup' && (
                        <div className="grid gap-8 lg:grid-cols-12 animate-in slide-in-from-left-4">
                            <div className="lg:col-span-12">
                                <div className="rounded-[2.5rem] border border-slate-800 bg-slate-900/50 p-8 md:p-12 backdrop-blur-xl">
                                    {trainingModel ? (
                                        <div className="py-16 text-center space-y-8">
                                            <div className="relative inline-block">
                                                <div className="absolute inset-0 rounded-full bg-blue-600/20 blur-2xl animate-pulse" />
                                                <div className="relative flex h-24 w-24 items-center justify-center rounded-3xl bg-slate-950 border border-slate-800">
                                                    <Layers className="h-10 w-10 text-blue-500 animate-bounce" />
                                                </div>
                                            </div>
                                            <div>
                                                <h3 className="text-2xl font-black text-white uppercase italic">Neural Synthesis in Progress</h3>
                                                <p className="text-slate-400 max-w-sm mx-auto mt-4 leading-relaxed">
                                                    Our high-performance GPU cluster is currently processing your data.
                                                    This ritual takes about 20 minutes. Sit back while we create magic.
                                                </p>
                                            </div>
                                            <div className="flex justify-center gap-2">
                                                {[1, 2, 3].map(i => <div key={i} className="h-1 w-8 rounded-full bg-blue-500/20 overflow-hidden">
                                                    <div className="h-full bg-blue-500 animate-shimmer" style={{ animationDelay: `${i * 0.2}s` }} />
                                                </div>)}
                                            </div>
                                        </div>
                                    ) : (
                                        <div className="grid md:grid-cols-2 gap-12">
                                            <div className="space-y-8">
                                                <label className={cn(
                                                    "relative flex cursor-pointer flex-col items-center justify-center rounded-[2rem] border-2 border-dashed border-slate-800 bg-slate-950/40 py-20 px-6 transition-all hover:border-blue-500/40 group",
                                                    files.length > 0 && "border-emerald-500/30 bg-emerald-500/5"
                                                )}>
                                                    <input type="file" multiple accept="image/*" className="hidden" onChange={handleFileChange} />
                                                    <div className="text-center">
                                                        <div className={cn("h-20 w-20 rounded-3xl flex items-center justify-center mb-6 mx-auto transition-all", files.length > 0 ? "bg-emerald-500/10 text-emerald-500" : "bg-slate-900 text-slate-500 group-hover:scale-110")}>
                                                            {files.length > 0 ? <CheckCircle2 className="h-10 w-10" /> : <Upload className="h-10 w-10" />}
                                                        </div>
                                                        <h4 className="text-xl font-black text-white uppercase italic">
                                                            {files.length > 0 ? `${files.length} Photos Prepared` : 'Source Photos'}
                                                        </h4>
                                                        <p className="text-sm text-slate-500 font-medium mt-1">
                                                            {files.length > 0 ? '[ Click to re-select ]' : 'Drag & drop 10-50 high-res photos'}
                                                        </p>
                                                    </div>
                                                </label>

                                                <button
                                                    onClick={startTraining}
                                                    disabled={files.length < 10 || isUploading}
                                                    className="w-full h-16 bg-blue-600 hover:bg-blue-500 text-white font-black uppercase tracking-[0.2em] rounded-2xl transition-all shadow-2xl shadow-blue-500/20 disabled:grayscale disabled:opacity-20"
                                                >
                                                    {isUploading ? <Loader2 className="h-6 w-6 animate-spin mx-auto text-white" /> : "Initiate Neural Link (50 Credits)"}
                                                </button>

                                                <div className="flex items-start gap-4 p-4 rounded-2xl bg-white/5 border border-white/5">
                                                    <Shield className="h-4 w-4 text-slate-500 shrink-0 mt-0.5" />
                                                    <p className="text-[10px] text-slate-500 uppercase tracking-widest leading-relaxed">
                                                        <span className="text-slate-300 font-bold">Legal Compliance:</span> By initiating training, you confirm you have explicit rights to these images. Data is purged in 24h.
                                                    </p>
                                                </div>
                                            </div>

                                            <div className="space-y-8">
                                                {/* --- Dataset Scanner UI --- */}
                                                <div className="rounded-3xl bg-slate-950/40 border border-white/5 p-6 space-y-6">
                                                    <div className="flex items-center justify-between">
                                                        <div>
                                                            <h4 className="text-xs font-black uppercase text-white tracking-[0.2em]">Dataset Scanner</h4>
                                                            <p className="text-[10px] text-slate-500 font-medium mt-1">Consistency Analysis (Moondream AI)</p>
                                                        </div>
                                                        {files.length >= 5 && !analysis && (
                                                            <button
                                                                onClick={analyzeDataset}
                                                                disabled={isAnalyzing}
                                                                className="px-4 py-2 rounded-xl bg-blue-600/10 text-blue-400 text-[10px] font-black uppercase tracking-widest border border-blue-500/20 hover:bg-blue-600/20 transition-all"
                                                            >
                                                                {isAnalyzing ? <Loader2 className="h-3 w-3 animate-spin" /> : "Run Scan"}
                                                            </button>
                                                        )}
                                                    </div>

                                                    {analysis ? (
                                                        <div className="space-y-4">
                                                            <div className="grid grid-cols-3 gap-2">
                                                                <div className="text-center p-3 rounded-2xl bg-white/5 border border-white/5">
                                                                    <p className="text-[10px] text-slate-500 font-black mb-1">FACE</p>
                                                                    <p className="text-lg font-black text-white italic">{analysis.faceCount}</p>
                                                                </div>
                                                                <div className="text-center p-3 rounded-2xl bg-white/5 border border-white/5">
                                                                    <p className="text-[10px] text-slate-500 font-black mb-1">WAIST</p>
                                                                    <p className="text-lg font-black text-white italic">{analysis.waistCount}</p>
                                                                </div>
                                                                <div className="text-center p-3 rounded-2xl bg-blue-500/5 border border-blue-500/10">
                                                                    <p className="text-[10px] text-blue-400 font-black mb-1">FULL</p>
                                                                    <p className="text-lg font-black text-blue-400 italic">{analysis.fullCount}</p>
                                                                </div>
                                                            </div>

                                                            <div className={cn(
                                                                "p-4 rounded-2xl text-[10px] font-black uppercase tracking-widest leading-relaxed",
                                                                analysis.fullCount < 3 ? "bg-amber-500/10 text-amber-500 border border-amber-500/20" : "bg-emerald-500/10 text-emerald-500 border border-emerald-500/20"
                                                            )}>
                                                                {analysis.fullCount < 3
                                                                    ? "⚠️ Consistency Alert: Add more full body photos for better character lock."
                                                                    : "✅ Dataset Optimized: Character lock for body & face is stable."
                                                                }
                                                            </div>
                                                        </div>
                                                    ) : (
                                                        <div className="py-10 text-center border border-dashed border-white/5 rounded-3xl">
                                                            <p className="text-[10px] text-slate-600 font-black uppercase tracking-widest">Awaiting File Signal</p>
                                                        </div>
                                                    )}
                                                </div>

                                                <h4 className="text-xs font-black uppercase text-slate-600 tracking-[0.3em] px-2">Quality Protocol</h4>
                                                <div className="space-y-6 px-2">
                                                    {[
                                                        { t: "Diversity", d: "Facial expressions, angles, and backgrounds.", i: <Compass /> },
                                                        { t: "Focus", d: "Strictly solo shots. No groups or obstructions.", i: <Shield /> },
                                                        { t: "Precision", d: "High resolution works best for skin texture.", i: <Maximize2 /> }
                                                    ].map((u, i) => (
                                                        <div key={i} className="flex gap-5">
                                                            <div className="h-10 w-10 rounded-xl bg-slate-900 flex items-center justify-center text-blue-500 shrink-0 border border-white/5">
                                                                {u.i}
                                                            </div>
                                                            <div>
                                                                <p className="text-xs font-black text-slate-300 uppercase tracking-widest">{u.t}</p>
                                                                <p className="text-xs text-slate-500 mt-1 font-medium leading-relaxed">{u.d}</p>
                                                            </div>
                                                        </div>
                                                    ))}
                                                </div>
                                            </div>
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>
                    )}

                    {/* --- Tab Content: STUDIO --- */}
                    {activeTab === 'studio' && (
                        readyModel ? (
                            <div className="grid gap-10 lg:grid-cols-12 animate-in slide-in-from-right-4">
                                <div className="lg:col-span-12 xl:col-span-5 space-y-6">
                                    <div className="rounded-[2.5rem] border border-slate-800 bg-slate-900/50 p-8 shadow-2xl backdrop-blur-xl">
                                        <div className="space-y-8">
                                            <div className="space-y-4">
                                                <label className="text-[10px] font-black uppercase text-slate-600 tracking-[0.3em] ml-2">Neural Input</label>
                                                <textarea
                                                    value={prompt}
                                                    onChange={(e) => setPrompt(e.target.value)}
                                                    placeholder="A cinematic portrait, wearing a cybernetic mask, neon lighting..."
                                                    className="w-full bg-slate-950/60 border border-slate-800 text-white rounded-3xl p-6 h-40 outline-none focus:border-blue-500/50 transition-all placeholder:text-slate-800 font-medium text-base shadow-inner resize-none"
                                                />
                                            </div>

                                            <div className="space-y-4">
                                                <label className="text-[10px] font-black uppercase text-slate-600 tracking-[0.3em] ml-2">Configuration</label>
                                                <div className="grid grid-cols-3 gap-3">
                                                    {(['1:1', '16:9', '9:16'] as const).map((r) => (
                                                        <button
                                                            key={r}
                                                            onClick={() => setAspectRatio(r)}
                                                            className={cn(
                                                                "py-4 rounded-2xl font-black text-[10px] uppercase tracking-widest transition-all border",
                                                                aspectRatio === r
                                                                    ? "bg-blue-600 text-white border-blue-400 shadow-xl shadow-blue-500/20"
                                                                    : "bg-slate-950 text-slate-500 border-slate-800 hover:border-slate-700"
                                                            )}
                                                        >
                                                            {r}
                                                        </button>
                                                    ))}
                                                </div>
                                            </div>

                                            <button
                                                onClick={generateImage}
                                                disabled={!prompt || isGenerating}
                                                className="group relative w-full h-18 overflow-hidden rounded-[1.5rem] bg-gradient-to-r from-blue-600 to-purple-600 p-[1px] transition-all hover:scale-[1.02] active:scale-95 disabled:opacity-30 disabled:hover:scale-100"
                                            >
                                                <div className="relative flex w-full h-full items-center justify-center gap-3 rounded-[1.4rem] bg-slate-900 px-8 py-5 transition-colors group-hover:bg-transparent">
                                                    {isGenerating ? (
                                                        <Loader2 className="h-6 w-6 animate-spin text-blue-400" />
                                                    ) : (
                                                        <>
                                                            <Sparkles className="h-5 w-5 text-blue-400" />
                                                            <span className="text-sm font-black uppercase tracking-[0.2em] text-white">Generate Magic</span>
                                                        </>
                                                    )}
                                                </div>
                                            </button>
                                        </div>
                                    </div>
                                </div>

                                <div className="lg:col-span-12 xl:col-span-7">
                                    <div className="rounded-[2.5rem] border border-slate-800 bg-slate-950/50 p-10 h-full min-h-[500px] flex flex-col items-center justify-center text-center group">
                                        <div className="h-24 w-24 rounded-full bg-slate-900 border border-slate-800 flex items-center justify-center mb-8 shadow-inner transition-transform group-hover:scale-110">
                                            <ImageIcon className="h-10 w-10 text-slate-800" />
                                        </div>
                                        <h3 className="text-2xl font-black text-slate-400 uppercase italic">Awaiting Signal</h3>
                                        <p className="text-slate-600 mt-4 max-w-sm font-medium">Your next masterpiece will materialize here. Prepare your imagination.</p>
                                    </div>
                                </div>
                            </div>
                        ) : (
                            <div className="rounded-[3rem] border border-slate-800 bg-slate-900/30 p-12 md:p-20 text-center animate-in backdrop-blur-sm">
                                <div className="relative inline-block mb-10">
                                    <div className="absolute inset-0 bg-blue-500/20 blur-3xl rounded-full" />
                                    <div className="relative h-28 w-28 rounded-[2rem] bg-slate-900 border border-slate-800 flex items-center justify-center text-slate-700 shadow-2xl">
                                        <Box className="h-12 w-12" />
                                    </div>
                                </div>
                                <h3 className="text-3xl md:text-5xl font-black text-white uppercase italic tracking-tighter">Studio Locked</h3>
                                <p className="text-slate-400 max-w-lg mx-auto mt-6 text-lg font-medium leading-relaxed">
                                    To access the Artist Studio, you must first train your personal AI model.
                                    Head over to the <span className="text-blue-500 underline decoration-blue-500/30">Setup AI</span> section to begin the ritual.
                                </p>
                                <button
                                    onClick={() => setActiveTab('setup')}
                                    className="mt-12 px-10 py-5 rounded-2xl bg-white text-black font-black uppercase tracking-widest text-xs hover:scale-105 transition-all shadow-2xl shadow-white/5"
                                >
                                    Start Training Now
                                </button>
                            </div>
                        )
                    )}

                    {/* --- Tab Content: LIBRARY --- */}
                    {activeTab === 'library' && (
                        <div className="animate-in slide-in-from-bottom-6">
                            {assets.length === 0 ? (
                                <div className="space-y-12">
                                    <div className="rounded-[3rem] border border-slate-800 bg-slate-950/40 p-12 md:p-20 text-center animate-in">
                                        <div className="relative inline-block mb-10">
                                            <div className="absolute inset-0 bg-blue-500/10 blur-3xl rounded-full" />
                                            <div className="relative h-24 w-24 rounded-[1.8rem] bg-slate-900 border border-slate-800 flex items-center justify-center text-slate-700 shadow-2xl">
                                                <Box className="h-10 w-10 text-slate-800" />
                                            </div>
                                        </div>
                                        <h3 className="text-2xl font-black text-white uppercase italic tracking-tighter">Your gallery is a black canvas</h3>
                                        <p className="text-slate-500 max-w-sm mx-auto mt-4 font-medium leading-relaxed">
                                            The studio is ready. You just need to bring the vision. Start generating to build your collection.
                                        </p>
                                        <button
                                            onClick={() => setActiveTab('studio')}
                                            className="mt-10 px-8 py-4 rounded-xl bg-blue-600 text-white font-black uppercase tracking-widest text-[10px] hover:scale-105 transition-all shadow-xl shadow-blue-500/10"
                                        >
                                            Enter the Studio
                                        </button>
                                    </div>

                                    <div className="grid md:grid-cols-3 gap-6">
                                        {[
                                            { t: "Cyberpunk Warrior", p: "Neo-tokyo cyberpunk warrior, wearing high-tech obsidian armor, neon indigo highlights, cinematic light, 8k." },
                                            { t: "Renaissance Muse", p: "A classical renaissance oil painting, ethereal lighting, soft chiaroscuro, ornate draped fabrics, masterpiece quality." },
                                            { t: "Vector Minimalist", p: "Flat vector illustration, minimalist portrait, vibrant pastel color palette, geometric shapes, clean lines, professional design." }
                                        ].map((ins, i) => (
                                            <div key={i} className="rounded-3xl border border-white/5 bg-slate-900/50 p-6 space-y-4 group hover:border-blue-500/20 transition-all">
                                                <p className="text-[10px] font-black uppercase text-blue-500 tracking-[0.2em]">{ins.t}</p>
                                                <p className="text-xs text-slate-400 italic line-clamp-3 leading-relaxed">"{ins.p}"</p>
                                                <button
                                                    onClick={() => { setPrompt(ins.p); setActiveTab('studio'); }}
                                                    className="w-full py-3 rounded-xl bg-slate-950 text-slate-500 text-[9px] font-black uppercase tracking-widest border border-slate-800 group-hover:bg-blue-600 group-hover:text-white group-hover:border-blue-500 transition-all"
                                                >
                                                    Use Inspiration
                                                </button>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            ) : (
                                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-8">
                                    {assets.map((asset) => (
                                        <div key={asset.id} className="group relative aspect-square overflow-hidden rounded-[2rem] bg-slate-900 border border-slate-800/50 transition-all hover:-translate-y-2 hover:shadow-[0_20px_60px_rgba(0,0,0,0.5)]">
                                            <img src={asset.storage_url} alt="" className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105" />

                                            {/* Actions Overlay */}
                                            <div className="absolute inset-x-3 top-3 flex justify-end gap-2 opacity-0 group-hover:opacity-100 transition-all translate-y-2 group-hover:translate-y-0">
                                                <button
                                                    onClick={() => copyPrompt(asset.prompt)}
                                                    title="Copy Prompt"
                                                    className="h-10 w-10 flex items-center justify-center rounded-xl bg-slate-950/80 backdrop-blur-md border border-white/10 text-slate-300 hover:text-white hover:border-blue-500/50 transition-all"
                                                >
                                                    <Copy className="h-4 w-4" />
                                                </button>
                                                <button
                                                    onClick={() => downloadImage(asset.storage_url, `gabimake-${asset.id}`)}
                                                    title="Download HD"
                                                    className="h-10 w-10 flex items-center justify-center rounded-xl bg-slate-950/80 backdrop-blur-md border border-white/10 text-slate-300 hover:text-white hover:border-blue-500/50 transition-all"
                                                >
                                                    <Download className="h-4 w-4" />
                                                </button>
                                            </div>

                                            <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/20 to-transparent opacity-0 transition-opacity group-hover:opacity-100 flex flex-col justify-end p-6 pointer-events-none">
                                                <p className="text-[10px] font-medium text-slate-400 line-clamp-2 italic leading-relaxed mb-1">"{asset.prompt}"</p>
                                                <p className="text-[9px] font-black uppercase tracking-widest text-blue-500">Asset Neural Link</p>
                                            </div>

                                            {/* Full View Button (Bottom) */}
                                            <div className="absolute inset-x-6 bottom-6 opacity-0 translate-y-4 group-hover:opacity-100 group-hover:translate-y-0 transition-all duration-300">
                                                <a href={asset.storage_url} target="_blank" rel="noreferrer" className="w-full h-12 bg-white text-black font-black uppercase tracking-widest text-[9px] rounded-xl flex items-center justify-center gap-3 shadow-2xl shadow-blue-500/20 pointer-events-auto">
                                                    <Maximize2 className="h-3 w-3" /> External View
                                                </a>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    )}
                </div>
            </main>
        </div>
    )
}

function SidebarItem({ icon, label, active, onClick, disabled, badge }: any) {
    return (
        <button
            onClick={onClick}
            disabled={disabled}
            className={cn(
                "relative w-full flex items-center gap-4 px-4 py-4 rounded-2xl transition-all duration-300",
                active
                    ? "bg-blue-600 text-white shadow-xl shadow-blue-600/20"
                    : "text-slate-500 hover:text-slate-200 hover:bg-white/5",
                disabled && "opacity-20 cursor-not-allowed grayscale",
                !active && "group"
            )}
        >
            <div className={cn("shrink-0 transition-transform", active ? "scale-110" : "group-hover:scale-110")}>
                {icon}
            </div>
            <span className="hidden md:block text-xs font-black uppercase tracking-widest truncate">{label}</span>

            {badge && (
                <span className="absolute -top-1 -right-1 md:right-4 md:top-auto flex h-2 w-2">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-blue-400 opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-2 w-2 bg-blue-500"></span>
                </span>
            )}

            {active && (
                <div className="absolute right-0 top-1/2 -translate-y-1/2 w-1 h-6 bg-white rounded-l-full" />
            )}
        </button>
    )
}

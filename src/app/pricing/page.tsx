'use client';

import { useState, useEffect, Suspense } from 'react';
import { PRICING_PLANS } from '@/config/pricing';
import { Check, Sparkles, Zap, Package, Loader2 } from 'lucide-react';
import { cn } from '@/utils/cn';
import { toast } from 'sonner';
import { useSearchParams, useRouter } from 'next/navigation';

function PricingContent() {
    const [loading, setLoading] = useState<string | null>(null);
    const searchParams = useSearchParams();
    const router = useRouter();

    useEffect(() => {
        if (searchParams.get('canceled') === 'true') {
            toast.error('Pagamento cancelado.', {
                description: 'Você pode tentar novamente quando desejar.',
            });
            router.replace('/pricing');
        }
    }, [searchParams, router]);

    const handlePurchase = async (priceId: string) => {
        const toastId = toast.loading('Preparando seu checkout...');
        try {
            setLoading(priceId);
            console.log('Sending priceId:', priceId);

            const response = await fetch('/api/checkout', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ priceId }),
            });

            console.log('Response status:', response.status);
            const data = await response.json();
            console.log('Response data:', data);

            if (data.url) {
                toast.success('Redirecionando para o Stripe...', { id: toastId });
                window.location.href = data.url;
            } else {
                console.error('Checkout error:', data);
                const errorMsg = data.error || data.message || 'Erro desconhecido';
                toast.error(errorMsg, { id: toastId });
            }
        } catch (err: any) {
            console.error('Purchase error:', err);
            toast.error(err.message || 'Ocorreu um erro inesperado.', { id: toastId });
        } finally {
            setLoading(null);
        }
    };

    return (
        <div className="min-h-screen bg-slate-950 pt-24 pb-12 px-6">
            {/* Background decoration */}
            <div className="fixed inset-0 overflow-hidden pointer-events-none">
                <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-blue-600/10 blur-[120px] rounded-full" />
                <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-indigo-600/10 blur-[120px] rounded-full" />
            </div>

            <div className="max-w-6xl mx-auto relative z-10">
                <div className="text-center mb-16">
                    <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-500/10 border border-blue-500/20 text-blue-400 text-xs font-bold tracking-widest uppercase mb-4">
                        <Sparkles className="h-3 w-3" />
                        Planos de Créditos
                    </div>
                    <h1 className="text-4xl md:text-6xl font-black text-white mb-6 tracking-tight">
                        ESCOLHA SEU <span className="text-blue-500 italic">PACK</span>
                    </h1>
                    <p className="text-slate-400 text-lg max-w-2xl mx-auto">
                        Adquira créditos para treinar modelos e gerar fotos incríveis.
                        Sem assinaturas, pague apenas pelo que usar.
                    </p>
                </div>

                <div className="grid md:grid-cols-3 gap-8">
                    {PRICING_PLANS.map((plan) => (
                        <div
                            key={plan.id}
                            className={cn(
                                "group relative p-8 rounded-3xl transition-all duration-300",
                                "bg-slate-900/50 backdrop-blur-xl border border-white/5",
                                "hover:border-blue-500/50 hover:bg-slate-900/80 hover:translate-y-[-4px]",
                                "flex flex-col h-full",
                                plan.popular && "ring-2 ring-blue-500 border-blue-500/20"
                            )}
                        >
                            {plan.popular && (
                                <div className="absolute -top-4 left-1/2 -translate-x-1/2 bg-blue-600 text-white text-[10px] font-black uppercase tracking-widest px-4 py-1.5 rounded-full shadow-lg shadow-blue-500/20">
                                    Mais Popular
                                </div>
                            )}

                            <div className="mb-8">
                                <div className="flex items-center gap-2 mb-2">
                                    <Package className="h-5 w-5 text-blue-400" />
                                    <h2 className="text-xl font-bold text-white uppercase italic">{plan.name}</h2>
                                </div>
                                <p className="text-slate-400 text-sm leading-relaxed">{plan.description}</p>
                            </div>

                            <div className="mb-8">
                                <div className="flex items-baseline gap-1">
                                    <span className="text-4xl font-black text-white">R$ {plan.price.toFixed(2).replace('.', ',')}</span>
                                </div>
                                <div className="text-blue-400 font-bold mt-1">
                                    {plan.credits} Créditos
                                </div>
                            </div>

                            <ul className="space-y-4 mb-8 flex-grow">
                                {plan.features.map((feature, idx) => (
                                    <li key={idx} className="flex items-center gap-3 text-sm text-slate-300">
                                        <div className="flex-shrink-0 h-5 w-5 rounded-full bg-blue-500/10 flex items-center justify-center">
                                            <Check className="h-3 w-3 text-blue-500" />
                                        </div>
                                        {feature}
                                    </li>
                                ))}
                            </ul>

                            <button
                                onClick={() => handlePurchase(plan.priceId)}
                                disabled={loading !== null}
                                className={cn(
                                    "w-full py-4 rounded-2xl font-black uppercase tracking-widest text-xs transition-all flex items-center justify-center gap-2",
                                    plan.popular
                                        ? "bg-blue-600 text-white hover:bg-blue-700 shadow-xl shadow-blue-600/20"
                                        : "bg-white/5 text-white hover:bg-white/10 border border-white/10 hover:border-white/20",
                                    loading === plan.priceId && "opacity-70 cursor-not-allowed"
                                )}
                            >
                                {loading === plan.priceId ? (
                                    <>
                                        <Loader2 className="h-4 w-4 animate-spin" />
                                        Processando...
                                    </>
                                ) : (
                                    <>
                                        <Zap className="h-4 w-4" />
                                        Comprar Agora
                                    </>
                                )}
                            </button>
                        </div>
                    ))}
                </div>

                <div className="mt-20 text-center">
                    <p className="text-slate-500 text-sm">
                        Pagamento processado de forma segura via <strong>Stripe</strong>.
                        Problemas? <a href="mailto:contato@gabimake.com" className="text-blue-500 hover:underline">Entre em contato</a>.
                    </p>
                </div>
            </div>
        </div>
    );
}

export default function PricingPage() {
    return (
        <Suspense fallback={<div className="min-h-screen bg-slate-950 flex items-center justify-center"><Loader2 className="h-10 w-10 animate-spin text-blue-500" /></div>}>
            <PricingContent />
        </Suspense>
    );
}

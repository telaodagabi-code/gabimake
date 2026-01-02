import { createClient } from '@/utils/supabase/server';
import { stripe } from '@/utils/stripe';
import { NextResponse } from 'next/server';
import { PRICING_PLANS } from '@/config/pricing';

export async function POST(req: Request) {
    console.log('🛒 Checkout API called');

    try {
        const body = await req.json();
        const { priceId } = body;

        console.log('📦 Received priceId:', priceId);
        console.log('📋 Available plans:', PRICING_PLANS.map(p => ({ id: p.id, priceId: p.priceId })));

        const supabase = await createClient();
        const { data: { user } } = await supabase.auth.getUser();

        if (!user) {
            console.log('❌ User not authenticated');
            return NextResponse.json({ error: 'Unauthorized', message: 'Você precisa estar logado.' }, { status: 401 });
        }

        console.log('👤 User:', user.email);

        const plan = PRICING_PLANS.find(p => p.priceId === priceId);

        if (!plan) {
            console.log('❌ Plan not found for priceId:', priceId);
            return NextResponse.json({
                error: 'Plano não encontrado',
                receivedPriceId: priceId,
                availablePriceIds: PRICING_PLANS.map(p => p.priceId)
            }, { status: 400 });
        }

        // Check if using placeholder
        if (priceId.includes('placeholder')) {
            console.log('⚠️ Using placeholder priceId - Stripe won\'t work');
            return NextResponse.json({
                error: 'Configuração incompleta',
                message: 'O ID do preço ainda está como placeholder. Configure NEXT_PUBLIC_STRIPE_PRICE_ID_* no .env.local'
            }, { status: 400 });
        }

        console.log('✅ Plan found:', plan.name, '- Creating Stripe session...');

        const session = await stripe.checkout.sessions.create({
            payment_method_types: ['card'],
            line_items: [{ price: priceId, quantity: 1 }],
            mode: 'subscription',
            success_url: `${process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000'}/dashboard?success=true`,
            cancel_url: `${process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000'}/pricing?canceled=true`,
            customer_email: user.email,
            subscription_data: {
                metadata: {
                    userId: user.id,
                    credits: plan.credits.toString(),
                },
            },
        });

        console.log('🎉 Stripe session created:', session.id);
        return NextResponse.json({ sessionId: session.id, url: session.url });

    } catch (err: any) {
        console.error('💥 Stripe Checkout Error:', err.message);
        console.error('Full error:', err);
        return NextResponse.json({
            error: err.message || 'Erro desconhecido',
            type: err.type || 'unknown'
        }, { status: 500 });
    }
}

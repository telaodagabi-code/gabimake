import { stripe } from '@/utils/stripe';
import { createAdminClient } from '@/utils/supabase/admin';
import { headers } from 'next/headers';
import { NextResponse } from 'next/server';

export async function POST(req: Request) {
    const body = await req.text();
    const signature = (await headers()).get('stripe-signature') as string;

    let event;

    try {
        // Skip signature verification for mock local testing
        // SECURITY: Requires both development mode AND explicit env var
        const allowMock = process.env.NODE_ENV === 'development' && process.env.ALLOW_MOCK_WEBHOOKS === 'true';
        if (allowMock && signature === 'mock_signature') {
            event = JSON.parse(body);
        } else {
            event = stripe.webhooks.constructEvent(
                body,
                signature,
                process.env.STRIPE_WEBHOOK_SECRET!
            );
        }
    } catch (err: any) {
        return NextResponse.json({ error: `Webhook Error: ${err.message}` }, { status: 400 });
    }

    // Handle checkout complete (first subscription payment)
    if (event.type === 'checkout.session.completed') {
        const session = event.data.object as any;

        // For subscriptions, metadata is in subscription_data, not session.metadata
        // We need to fetch the subscription to get the metadata
        let userId: string | undefined;
        let creditsToPurchase: number = 0;

        if (session.subscription) {
            const subscription = await stripe.subscriptions.retrieve(session.subscription);
            userId = subscription.metadata?.userId;
            creditsToPurchase = parseInt(subscription.metadata?.credits || '0');
        } else {
            userId = session.metadata?.userId;
            creditsToPurchase = parseInt(session.metadata?.credits || '0');
        }

        if (!userId || !creditsToPurchase) {
            console.error('Webhook Error: Missing metadata', { sessionId: session.id, userId, creditsToPurchase });
            return NextResponse.json({ received: true }); // Don't fail the webhook
        }

        await processCredits(userId, creditsToPurchase, session.id);
    }

    // Handle recurring payments (subscription renewals)
    if (event.type === 'invoice.payment_succeeded') {
        const invoice = event.data.object as any;

        if (invoice.subscription) {
            const subscription = await stripe.subscriptions.retrieve(invoice.subscription);
            const userId = subscription.metadata?.userId;
            const creditsToPurchase = parseInt(subscription.metadata?.credits || '0');

            if (userId && creditsToPurchase) {
                await processCredits(userId, creditsToPurchase, invoice.id);
                console.log(`🔄 Recurring payment: Added ${creditsToPurchase} credits to user ${userId}`);
            }
        }
    }

    if (event.type === 'checkout.session.async_payment_failed' || event.type === 'invoice.payment_failed') {
        const obj = event.data.object as any;
        const supabase = createAdminClient();

        await supabase
            .from('orders')
            .update({ status: 'failed' })
            .eq('stripe_session_id', obj.id);

        console.log(`❌ Payment failed for: ${obj.id}`);
    }

    return NextResponse.json({ received: true });
}

// Helper function to add credits
async function processCredits(userId: string, credits: number, sessionId: string) {
    const supabase = createAdminClient();

    // 1. Log the order
    await supabase
        .from('orders')
        .upsert({
            stripe_session_id: sessionId,
            user_id: userId,
            status: 'completed',
            credits_purchased: credits,
        }, { onConflict: 'stripe_session_id' });

    // 2. Update user credits
    const { data: profile } = await supabase
        .from('profiles')
        .select('credits')
        .eq('id', userId)
        .single();

    await supabase
        .from('profiles')
        .update({ credits: (profile?.credits || 0) + credits })
        .eq('id', userId);

    // 3. Log transaction
    await supabase
        .from('credit_transactions')
        .insert({
            user_id: userId,
            amount: credits,
            type: 'purchase',
            description: `Assinatura - Créditos mensais (${sessionId})`,
        });

    console.log(`✅ Added ${credits} credits to user ${userId}`);
}

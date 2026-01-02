import Stripe from 'stripe';

const stripeKey = process.env.STRIPE_SECRET_KEY;

if (!stripeKey) {
    console.warn('⚠️ STRIPE_SECRET_KEY is missing!');
}

// Stripe requires a non-empty string that looks like a key
// We use a dummy key for dev only if the real one is missing to prevent top-level crashes
export const stripe = new Stripe(stripeKey || 'missing_key_check_env', {
    apiVersion: '2025-01-27.acacia' as any,
    typescript: true,
});

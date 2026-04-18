import Stripe from 'stripe';

if (!process.env.STRIPE_SK) {
    throw new Error('STRIPE_SECRET_KEY is not defined in environment variables');
}

export const stripe = new Stripe(process.env.STRIPE_SK, {
    apiVersion: '2024-12-18.acacia' as any,
});

// Aggiungiamo la costante anche qui o importala dalla tua lib/currencies
const ZERO_DECIMAL_CURRENCIES = new Set([
    'bif', 'clp', 'djf', 'gnf', 'jpy', 'kmf', 'krw', 'mga', 
    'pyg', 'rwf', 'ugx', 'vnd', 'vuv', 'xaf', 'xof', 'xpf'
]);

export async function getPriceDetails(priceId: string, targetCurrency?: string) {
    const price = await stripe.prices.retrieve(priceId, {
        expand: ['product', 'currency_options'],
    });

    let amount = price.unit_amount;
    let currency = price.currency;

    if (targetCurrency && price.currency_options && price.currency_options[targetCurrency.toLowerCase()]) {
        amount = price.currency_options[targetCurrency.toLowerCase()].unit_amount;
        currency = targetCurrency.toLowerCase();
    }

    // --- FIX QUI ---
    // Determiniamo il divisore in base alla valuta
    const divisor = ZERO_DECIMAL_CURRENCIES.has(currency.toLowerCase()) ? 1 : 100;

    return {
        id: price.id,
        amount: (amount || 0) / divisor, // Usa il divisore dinamico
        currency: currency,
        interval: price.recurring?.interval || 'one-time',
        productName: (price.product as Stripe.Product).name,
    };
}
import Stripe from 'stripe';

if (!process.env.NEXT_PUBLIK_STRIPE_SK) {
    throw new Error('STRIPE_SECRET_KEY is not defined in environment variables');
}

export const stripe = new Stripe(process.env.NEXT_PUBLIK_STRIPE_SK, {
    apiVersion: '2024-12-18.acacia' as any,
});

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

    return {
        id: price.id,
        amount: (amount || 0) / 100,
        currency: currency,
        interval: price.recurring?.interval || 'one-time',
        productName: (price.product as Stripe.Product).name,
    };
}

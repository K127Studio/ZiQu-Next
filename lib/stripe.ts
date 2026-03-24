import Stripe from 'stripe';

if (!process.env.NEXT_PUBLIK_STRIPE_SK) {
    throw new Error('STRIPE_SECRET_KEY is not defined in environment variables');
}

export const stripe = new Stripe(process.env.NEXT_PUBLIK_STRIPE_SK, {
    apiVersion: '2024-12-18.acacia' as any,
});

export async function getPriceDetails(priceId: string) {
    const price = await stripe.prices.retrieve(priceId, {
        expand: ['product'],
    });
    return {
        id: price.id,
        amount: (price.unit_amount || 0) / 100,
        currency: price.currency,
        interval: price.recurring?.interval || 'one-time',
        productName: (price.product as Stripe.Product).name,
    };
}

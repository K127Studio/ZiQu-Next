const { PrismaClient } = require('@prisma/client');
const Stripe = require('stripe');
require('dotenv').config({ path: '.env.local' });

const prisma = new PrismaClient();
const stripeKey = process.env.NEXT_PUBLIK_STRIPE_SK || process.env.STRIPE_SECRET_KEY;
const stripe = new Stripe(stripeKey);

async function main() {
    const sub = await prisma.subscription.findFirst({
        where: { stripePriceIdMonthly: { not: null } }
    });
    if (!sub) return;
    
    // Test API call WITHOUT Stripe object expansion
    const price = await stripe.prices.retrieve(sub.stripePriceIdMonthly);
    
    console.log("Keys in price object:", Object.keys(price));
    console.log("Does currency_options exist?", !!price.currency_options);
}
main().finally(() => prisma.$disconnect());

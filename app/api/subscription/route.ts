import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { stripe } from "@/lib/stripe";
import { NextResponse as NextResp } from "next/server";

export async function GET(req: Request) {
    try {
        const { searchParams } = new URL(req.url);
        const requestedCurrency = searchParams.get('currency')?.toLowerCase() || 'eur';

        const subscriptions = await prisma.subscription.findMany({
            orderBy: { name: 'asc' }
        });

        // Fetch actual prices from Stripe
        const subscriptionsWithPrices = await Promise.all(subscriptions.map(async (sub) => {
            const plan = { ...sub };
            
            try {
                if (sub.stripePriceIdMonthly) {
                    const price = await stripe.prices.retrieve(sub.stripePriceIdMonthly, { expand: ['currency_options'] });
                    const amount = price.currency_options?.[requestedCurrency]?.unit_amount;
                    if (amount !== undefined && amount !== null) {
                        plan.priceMonthly = amount / 100;
                    } else if (price.currency === requestedCurrency) {
                        if (price.unit_amount) plan.priceMonthly = price.unit_amount / 100;
                    }
                }
                if (sub.stripePriceIdSemestral) {
                    const price = await stripe.prices.retrieve(sub.stripePriceIdSemestral, { expand: ['currency_options'] });
                    const amount = price.currency_options?.[requestedCurrency]?.unit_amount;
                    if (amount !== undefined && amount !== null) {
                        plan.priceSemestral = amount / 100;
                    } else if (price.currency === requestedCurrency) {
                        if (price.unit_amount) plan.priceSemestral = price.unit_amount / 100;
                    }
                }
                if (sub.stripePriceIdAnnual) {
                    const price = await stripe.prices.retrieve(sub.stripePriceIdAnnual, { expand: ['currency_options'] });
                    const amount = price.currency_options?.[requestedCurrency]?.unit_amount;
                    if (amount !== undefined && amount !== null) {
                        plan.priceAnnual = amount / 100;
                    } else if (price.currency === requestedCurrency) {
                        if (price.unit_amount) plan.priceAnnual = price.unit_amount / 100;
                    }
                }
            } catch (stripeError: any) {
                console.error(`Failed to fetch Stripe price for ${sub.name} in ${requestedCurrency}:`, stripeError.message);
            }
            
            return plan;
        }));

        return NextResp.json(subscriptionsWithPrices);
    } catch (error: any) {
        return NextResp.json({ error: error.message }, { status: 500 });
    }
}

export async function POST(req: Request) {
    try {
        const session = await getServerSession(authOptions);

        if (!session || (session.user as any).role !== "SUPERUSER") {
            return NextResp.json({ error: "Unauthorized" }, { status: 401 });
        }

        const data = await req.json();

        const newSubscription = await prisma.subscription.create({
            data: {
                name: data.name,
                stripePriceIdMonthly: data.stripePriceIdMonthly || null,
                stripePriceIdSemestral: data.stripePriceIdSemestral || null,
                stripePriceIdAnnual: data.stripePriceIdAnnual || null,
                maxQuizzes: data.maxQuizzes !== null ? data.maxQuizzes : null,
                maxSessionsPerMonth: data.maxSessionsPerMonth !== null ? data.maxSessionsPerMonth : null,
                hasAiAssistant: data.hasAiAssistant || false,
                themes: data.themeIds && data.themeIds.length > 0 ? {
                    connect: data.themeIds.map((id: string) => ({ id }))
                } : undefined
            }
        });

        return NextResp.json({ success: true, id: newSubscription.id });
    } catch (error: any) {
        console.error("[Subscription API Error]:", error);
        if (error.code === 'P2002') {
            return NextResp.json({ error: "A subscription with this name already exists." }, { status: 400 });
        }
        return NextResp.json({ error: error.message }, { status: 500 });
    }
}

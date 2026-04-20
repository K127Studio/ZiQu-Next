import { AuthenticatedUser, UserRole } from "@/types";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { stripe } from "@/lib/stripe";
import { NextResponse as NextResp } from "next/server";

const ZERO_DECIMAL_CURRENCIES = new Set([
    'bif', 'clp', 'djf', 'gnf', 'jpy', 'kmf', 'krw', 'mga', 
    'pyg', 'rwf', 'ugx', 'vnd', 'vuv', 'xaf', 'xof', 'xpf'
]);


export async function GET(req: Request) {
    try {
        const { searchParams } = new URL(req.url);
        const requestedCurrency = searchParams.get('currency')?.toLowerCase() || 'eur';

        const subscriptions = await prisma.subscription.findMany({
            orderBy: { name: 'asc' }
        });

        // Determina il divisore: 1 per le valute senza decimali, 100 per le altre (USD, EUR, ecc.)
        const divisor = ZERO_DECIMAL_CURRENCIES.has(requestedCurrency) ? 1 : 100;

        // Fetch actual prices from Stripe
        const subscriptionsWithPrices = await Promise.all(subscriptions.map(async (sub) => {
            const plan = { ...sub };

            try {
                if (sub.stripePriceIdMonthly) {
                    const price = await stripe.prices.retrieve(sub.stripePriceIdMonthly, { expand: ['currency_options'] });
                    const amount = price.currency_options?.[requestedCurrency]?.unit_amount;
                    if (amount !== undefined && amount !== null) {
                        plan.priceMonthly = amount / divisor;
                    } else if (price.currency === requestedCurrency) {
                        if (price.unit_amount) plan.priceMonthly = price.unit_amount / divisor;
                    }
                }
                
                if (sub.stripePriceIdSemestral) {
                    const price = await stripe.prices.retrieve(sub.stripePriceIdSemestral, { expand: ['currency_options'] });
                    const amount = price.currency_options?.[requestedCurrency]?.unit_amount;
                    if (amount !== undefined && amount !== null) {
                        plan.priceSemestral = amount / divisor;
                    } else if (price.currency === requestedCurrency) {
                        if (price.unit_amount) plan.priceSemestral = price.unit_amount / divisor;
                    }
                }
                
                if (sub.stripePriceIdAnnual) {
                    const price = await stripe.prices.retrieve(sub.stripePriceIdAnnual, { expand: ['currency_options'] });
                    const amount = price.currency_options?.[requestedCurrency]?.unit_amount;
                    if (amount !== undefined && amount !== null) {
                        plan.priceAnnual = amount / divisor;
                    } else if (price.currency === requestedCurrency) {
                        if (price.unit_amount) plan.priceAnnual = price.unit_amount / divisor;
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

        if (!session || (session.user as AuthenticatedUser).role !== UserRole.SUPERUSER) {
            return NextResp.json({ error: "Unauthorized" }, { status: 401 });
        }

        const data = await req.json();

        // Backend Validation
        const errors: string[] = [];
        if (!data.name) errors.push("name");

        const isNumeric = (val: any) => val !== undefined && val !== null && val !== "" && !isNaN(Number(val));

        if (!isNumeric(data.maxQuizzes)) errors.push("maxQuizzes");
        if (!isNumeric(data.maxSessionsPerMonth)) errors.push("maxSessionsPerMonth");

        if (data.hasAiAssistant === undefined || data.hasAiAssistant === null) {
            errors.push("hasAiAssistant");
        }

        if (errors.length > 0) {
            return NextResp.json({
                error: "validationError",
                errors
            }, { status: 400 });
        }

        const newSubscription = await prisma.subscription.create({
            data: {
                name: data.name,
                stripePriceIdMonthly: data.stripePriceIdMonthly || null,
                stripePriceIdSemestral: data.stripePriceIdSemestral || null,
                stripePriceIdAnnual: data.stripePriceIdAnnual || null,
                maxQuizzes: parseInt(data.maxQuizzes, 10),
                maxSessionsPerMonth: parseInt(data.maxSessionsPerMonth, 10),
                hasAiAssistant: !!data.hasAiAssistant,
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

import { AuthenticatedUser, UserRole } from "@/types";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { stripe } from "@/lib/stripe";
import { NextRequest, NextResponse } from "next/server";

export async function GET(req: NextRequest) {
    try {
        const session = await getServerSession(authOptions);
        if (!session || (session.user as AuthenticatedUser).role !== UserRole.SUPERUSER) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
        }

        const { searchParams } = new URL(req.url);
        const q = searchParams.get("q") || "";
        const page = parseInt(searchParams.get("page") || "1");
        const limit = parseInt(searchParams.get("limit") || "12");
        const skip = (page - 1) * limit;

        const where = q ? {
            name: { contains: q, mode: 'insensitive' as const }
        } : {};

        const [subscriptionsRaw, totalItems] = await Promise.all([
            prisma.subscription.findMany({
                where,
                orderBy: { priceMonthly: 'asc' },
                skip,
                take: limit
            }),
            prisma.subscription.count({ where })
        ]);

        // Fetch real prices from Stripe
        const subscriptionsWithPrices = await Promise.all(subscriptionsRaw.map(async (plan) => {
            const prices: { label: string; amount: number; currency: string }[] = [];
            try {
                if (plan.stripePriceIdMonthly) {
                    const p = await stripe.prices.retrieve(plan.stripePriceIdMonthly);
                    if (p.unit_amount) prices.push({ label: 'Monthly', amount: p.unit_amount / 100, currency: p.currency.toUpperCase() });
                }
                if (plan.stripePriceIdSemestral) {
                    const p = await stripe.prices.retrieve(plan.stripePriceIdSemestral);
                    if (p.unit_amount) prices.push({ label: '6 Months', amount: p.unit_amount / 100, currency: p.currency.toUpperCase() });
                }
                if (plan.stripePriceIdAnnual) {
                    const p = await stripe.prices.retrieve(plan.stripePriceIdAnnual);
                    if (p.unit_amount) prices.push({ label: 'Annual', amount: p.unit_amount / 100, currency: p.currency.toUpperCase() });
                }
            } catch (e: any) {
                console.error(`[Subscriptions API] Stripe error for plan ${plan.name}:`, e.message);
            }
            return { ...plan, stripePrices: prices };
        }));

        return NextResponse.json({
            subscriptions: subscriptionsWithPrices,
            totalItems,
            totalPages: Math.ceil(totalItems / limit),
            currentPage: page
        });
    } catch (error) {
        console.error("[Subscriptions SuperAdmin GET Error]", error);
        return NextResponse.json({ error: "Internal error" }, { status: 500 });
    }
}

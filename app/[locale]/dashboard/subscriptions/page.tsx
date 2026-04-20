import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { stripe } from "@/lib/stripe";
import { getTranslations } from "next-intl/server";
import { SubscriptionsClientWrapper } from "@/components/superadmin/subscriptions/SubscriptionsClientWrapper";

export const dynamic = "force-dynamic";

export default async function SubscriptionsPage({ 
    params, 
    searchParams 
}: { 
    params: Promise<{ locale: string }>;
    searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
    const { locale } = await params;
    const resolvedSearchParams = await searchParams;
    const session = await getServerSession(authOptions);
    const t = await getTranslations('SuperAdmin');

    if (!session || (session.user as any).role !== "SUPERUSER") {
        redirect(`/${locale}/dashboard`);
    }

    const page = Number(resolvedSearchParams.page) || 1;
    const limit = Number(resolvedSearchParams.limit) || 12;
    const q = typeof resolvedSearchParams.q === 'string' ? resolvedSearchParams.q.trim() : '';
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

    // Fetch real prices from Stripe only for plans that have price IDs set
    const plansWithPrices = await Promise.all(subscriptionsRaw.map(async (plan) => {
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
            console.error(`[Subscriptions page] Stripe error for plan ${plan.name}:`, e.message);
        }
        return { ...plan, stripePrices: prices };
    }));

    return (
        <div className="animate-in fade-in duration-700">
            <SubscriptionsClientWrapper 
                initialSubscriptions={plansWithPrices}
                totalItems={totalItems}
                totalPages={Math.ceil(totalItems / limit)}
                currentPage={page}
                currentLimit={limit}
                currentSearch={q}
                locale={locale}
            />
        </div>
    );
}

import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getTranslations } from "next-intl/server";
import { HostsClientWrapper } from "@/components/superadmin/hosts/HostsClientWrapper";
import { Prisma } from "@prisma/client";

export const dynamic = "force-dynamic";

export default async function HostsPage({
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
    const searchString = typeof resolvedSearchParams.q === 'string' ? resolvedSearchParams.q.trim() : '';

    const skip = (page - 1) * limit;

    let whereClause: Prisma.QuizHostWhereInput = {};

    if (searchString) {
        const normalizedSearch = searchString.replace(/\s+/g, '');
        const isEmail = searchString.includes('@');

        if (isEmail) {
            whereClause = { user: { email: { contains: searchString, mode: 'insensitive' } } };
        } else if (/^\+?[\d\-\(\)]+$/.test(normalizedSearch)) {
            whereClause = { phone: { contains: normalizedSearch, mode: 'insensitive' } };
        } else {
            whereClause = {
                OR: [
                    { user: { name: { contains: searchString, mode: 'insensitive' } } },
                    { user: { email: { contains: searchString, mode: 'insensitive' } } }
                ]
            };
        }
    }

    // LOAD LEGGERO: Prendiamo solo logo, email, nome, sub e per la revenue. Niente date o conteggi.
    const [hosts, totalItems, subscriptions, revenueGroups] = await Promise.all([
        prisma.quizHost.findMany({
            where: whereClause,
            select: {
                id: true,
                userId: true,
                logo: true,
                user: { select: { name: true, email: true } },
                subscription: { select: { name: true } },
                subscriptionPlans: {
                    select: {
                        stripeCustomerId: true,
                        stripeSubscriptionId: true,
                    },
                    orderBy: { createdAt: 'desc' },
                    take: 1,
                }
            },
            orderBy: { id: 'desc' },
            skip,
            take: limit
        }),
        prisma.quizHost.count({ where: whereClause }),
        prisma.subscription.findMany(),
        (prisma.subscriptionPlan as any).groupBy({
            by: ['hostId', 'currency'],
            _sum: { paidAmount: true },
            where: { paidAmount: { gt: 0 } }
        })
    ]);

    const revenueMap: Record<string, { amount: number; currency: string }[]> = {};
    for (const group of revenueGroups) {
        const hostId = (group as any).hostId as string;
        const currency = ((group as any).currency as string) || 'USD';
        const amount = (group as any)._sum?.paidAmount ?? 0;
        if (!revenueMap[hostId]) revenueMap[hostId] = [];
        revenueMap[hostId].push({ amount, currency });
    }

    const hostsData = hosts.map(h => {
        const latestPlan = (h as any).subscriptionPlans?.[0];
        return {
            id: h.id,
            userId: h.userId,
            logo: h.logo ? 'base64_omitted' : null,
            user: {
                name: h.user.name,
                email: h.user.email
            },
            subscription: h.subscription ? { name: h.subscription.name } : null,
            stripeCustomerId: latestPlan?.stripeCustomerId || null,
            stripeSubscriptionId: latestPlan?.stripeSubscriptionId || null,
            revenue: revenueMap[h.id] || []
        };
    });

    const totalPages = Math.ceil(totalItems / limit);

    return (
        <div className="space-y-8">
            <div>
                <h1 className="text-3xl font-black text-custom-dark dark:text-custom-cream uppercase transition-colors">
                    {t('hostsTitle')}
                </h1>
                <p className="text-custom-dark/60 dark:text-custom-cream/60 font-medium italic transition-colors">
                    {t('hostsSubtitle')}
                </p>
            </div>

            <HostsClientWrapper
                initialHosts={hostsData}
                currentPage={page}
                totalPages={totalPages}
                totalItems={totalItems}
                currentLimit={limit}
                currentSearch={searchString}
                subscriptions={subscriptions}
            />
        </div>
    );
}
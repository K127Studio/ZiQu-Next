import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getTranslations } from "next-intl/server";
import { HostsClientWrapper } from "@/components/HostsClientWrapper";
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
        // Remove spaces and normalize for better matching if it's a phone number
        const normalizedSearch = searchString.replace(/\s+/g, '');
        const isEmail = searchString.includes('@');

        if (isEmail) {
            whereClause = {
                user: {
                    email: {
                        contains: searchString,
                        mode: 'insensitive'
                    }
                }
            };
        } else if (/^\+?[\d\-\(\)]+$/.test(normalizedSearch)) {
            whereClause = {
                phone: {
                    contains: normalizedSearch,
                    mode: 'insensitive'
                }
            };
        } else {
            whereClause = {
                OR: [
                    {
                        user: {
                            name: {
                                contains: searchString,
                                mode: 'insensitive'
                            }
                        }
                    },
                    {
                        user: {
                            email: {
                                contains: searchString,
                                mode: 'insensitive'
                            }
                        }
                    }
                ]
            };
        }
    }

    const [hosts, totalItems, subscriptions, revenueGroups] = await Promise.all([
        prisma.quizHost.findMany({
            where: whereClause,
            include: {
                user: true,
                subscription: true,
                subscriptionPlans: {
                    select: {
                        stripeCustomerId: true,
                        stripeSubscriptionId: true,
                        status: true,
                        paidAmount: true,
                        currency: true,
                    },
                    orderBy: { createdAt: 'desc' },
                    take: 10,
                },
                _count: {
                    select: { quizzes: true }
                }
            },
            orderBy: {
                id: 'desc'
            },
            skip,
            take: limit
        }),
        prisma.quizHost.count({
            where: whereClause
        }),
        prisma.subscription.findMany(),
        (prisma.subscriptionPlan as any).groupBy({
            by: ['hostId', 'currency'],
            _sum: { paidAmount: true },
            where: { paidAmount: { gt: 0 } }
        })
    ]);

    // Build a revenue lookup: hostId -> [{ amount, currency }]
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
            totalPlayers: h.totalPlayers,
            createdAt: (h as any).createdAt?.toISOString() || new Date().toISOString(),
            user: {
                name: h.user.name,
                email: h.user.email,
                lastSession: (h as any).lastActiveSession?.toISOString() || null
            },
            subscription: h.subscription ? {
                name: h.subscription.name
            } : null,
            stripeCustomerId: latestPlan?.stripeCustomerId || null,
            stripeSubscriptionId: latestPlan?.stripeSubscriptionId || null,
            revenue: revenueMap[h.id] || [],
            _count: h._count
        };
    });

    const totalPages = Math.ceil(totalItems / limit);

    return (
        <div className="space-y-8">
            <div>
                <h1 className="text-3xl font-black text-custom-dark dark:text-white uppercase transition-colors">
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

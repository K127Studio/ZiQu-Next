import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { convertToUsd } from "@/lib/currencies";
import { AuthenticatedUser, UserRole } from "@/types";
import { Prisma } from "@prisma/client";

export async function GET(req: NextRequest) {
    try {
        const session = await getServerSession(authOptions);
        const user = session?.user as AuthenticatedUser | undefined;

        if (!user || user.role !== UserRole.SUPERUSER) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
        }

        const { searchParams } = new URL(req.url);
        const page = Number(searchParams.get('page')) || 1;
        const limit = Number(searchParams.get('limit')) || 12;
        const q = searchParams.get('q')?.trim() || '';
        const skip = (page - 1) * limit;

        let whereClause: Prisma.QuizHostWhereInput = {};
        if (q) {
            const isEmail = q.includes('@');
            if (isEmail) {
                whereClause = { user: { email: { contains: q, mode: 'insensitive' } } };
            } else if (/^\+?[\d\-\(\)]+$/.test(q.replace(/\s+/g, ''))) {
                whereClause = { phone: { contains: q, mode: 'insensitive' } };
            } else {
                whereClause = {
                    OR: [
                        { user: { name: { contains: q, mode: 'insensitive' } } },
                        { user: { email: { contains: q, mode: 'insensitive' } } }
                    ]
                };
            }
        }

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
                        select: { stripeCustomerId: true, stripeSubscriptionId: true },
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
            prisma.subscriptionPlan.groupBy({
                by: ['hostId', 'currency'],
                _sum: { paidAmount: true },
                where: { paidAmount: { gt: 0 } }
            })
        ]);

        // Calcolo Revenue Centralizzato
        const revenueMap: Record<string, number> = {};
        for (const group of revenueGroups) {
            const hostId = group.hostId;
            const currency = group.currency || 'USD';
            const amount = Number(group._sum.paidAmount) || 0;
            if (!revenueMap[hostId]) revenueMap[hostId] = 0;
            revenueMap[hostId] += convertToUsd(amount, currency);
        }

        const hostsData = hosts.map(h => ({
            id: h.id,
            userId: h.userId,
            hasLogo: !!h.logo, // Solo booleano, niente buffer pesante
            user: h.user,
            subscription: h.subscription,
            stripeCustomerId: h.subscriptionPlans[0]?.stripeCustomerId || null,
            stripeSubscriptionId: h.subscriptionPlans[0]?.stripeSubscriptionId || null,
            revenue: revenueMap[h.id] || 0
        }));

        return NextResponse.json({
            hosts: hostsData,
            totalItems,
            totalPages: Math.ceil(totalItems / limit),
            subscriptions
        });
    } catch (error) {
        return NextResponse.json({ error: "Internal Error" }, { status: 500 });
    }
}
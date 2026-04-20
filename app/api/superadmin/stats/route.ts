// app/api/admin/dashboard-stats/route.ts
import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { convertToUsd, cleanAmount } from "@/lib/currencies";
import { AuthenticatedUser, UserRole } from "@/types";

export async function GET() {
    try {
        const session = await getServerSession(authOptions);
        const user = session?.user as AuthenticatedUser | undefined;

        // Protezione rigorosa: SOLO Superuser
        if (!user || user.role !== UserRole.SUPERUSER) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
        }

        // --- INIZIO LOGICA ORIGINALE PRISMA ---
        const totalHosts = await prisma.quizHost.count();
        const totalQuizzes = await prisma.quiz.count();
        const activeSubscribers = await prisma.subscriptionPlan.count({
            where: { status: "ACTIVE" }
        });
        const revenuePlans = await prisma.subscriptionPlan.findMany({
            select: { paidAmount: true, currency: true }
        });

        const totalRevenue = revenuePlans.reduce((sum, plan) =>
            sum + convertToUsd(plan.paidAmount, plan.currency || 'USD'),
        0);

        const finalTotalRevenue = cleanAmount(totalRevenue, 'usd');

        // Fetch distribution and timelines for charts
        const subDistributionRaw = await prisma.subscriptionPlan.groupBy({
            by: ['subscriptionId'],
            where: { status: "ACTIVE" },
            _count: { _all: true }
        });
        
        const subscriptions = await prisma.subscription.findMany({
            select: { id: true, name: true }
        });
        
        const subDistribution = subDistributionRaw.map(item => ({
            name: subscriptions.find(s => s.id === item.subscriptionId)?.name || 'Unknown',
            count: item._count._all
        }));

        const unassignedCount = await prisma.quizHost.count({
            where: {
                subscriptionPlans: {
                    none: { status: "ACTIVE" }
                }
            }
        });

        if (unassignedCount > 0) {
            subDistribution.push({
                name: 'unassigned', 
                count: unassignedCount
            });
        }

        const sixMonthsAgo = new Date();
        sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);
        sixMonthsAgo.setDate(1);

        const monthlyRevenueRaw = await prisma.subscriptionPlan.findMany({
            where: { createdAt: { gte: sixMonthsAgo } },
            select: { paidAmount: true, createdAt: true, currency: true }
        });

        const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
        const revenueByMonth: Record<string, number> = {};
        const hostsByMonth: Record<string, number> = {};

        for (let i = 0; i < 6; i++) {
            const d = new Date();
            d.setMonth(d.getMonth() - i);
            const key = `${months[d.getMonth()]} ${d.getFullYear()}`;
            revenueByMonth[key] = 0;
            hostsByMonth[key] = 0;
        }

        monthlyRevenueRaw.forEach(item => {
            const d = new Date(item.createdAt);
            const key = `${months[d.getMonth()]} ${d.getFullYear()}`;
            if (revenueByMonth[key] !== undefined) {
                revenueByMonth[key] += convertToUsd(item.paidAmount, item.currency || 'USD');
            }
        });

        const monthlyHostsRaw = await prisma.quizHost.findMany({
            where: { createdAt: { gte: sixMonthsAgo } },
            select: { createdAt: true }
        });

        monthlyHostsRaw.forEach(item => {
            const d = new Date(item.createdAt);
            const key = `${months[d.getMonth()]} ${d.getFullYear()}`;
            if (hostsByMonth[key] !== undefined) hostsByMonth[key] += 1;
        });

        const hostRankingPlans = await prisma.subscriptionPlan.findMany({
            select: { hostId: true, paidAmount: true, currency: true }
        });

        const rankingMap: Record<string, number> = {};
        hostRankingPlans.forEach(plan => {
            const usdAmount = convertToUsd(plan.paidAmount, plan.currency || 'USD');
            rankingMap[plan.hostId] = (rankingMap[plan.hostId] || 0) + usdAmount;
        });

        const sortedHosts = Object.entries(rankingMap)
            .sort(([, a], [, b]) => b - a)
            .slice(0, 5);

        const hostIds = sortedHosts.map(([id]) => id);
        const hostsInfo = await prisma.quizHost.findMany({
            where: { id: { in: hostIds } },
            include: { user: { select: { name: true } } }
        });

        const hostRanking = sortedHosts.map(([hostId, revenue]) => ({
            name: hostsInfo.find(h => h.id === hostId)?.user?.name || 'Unknown Host',
            revenue: revenue
        }));

        // Prepariamo l'oggetto di risposta finale
        const responseData = {
            totalHosts,
            totalQuizzes,
            activeSubscribers,
            finalTotalRevenue,
            chartData: {
                distributions: { subscriptions: subDistribution },
                timelines: {
                    revenue: Object.entries(revenueByMonth).map(([month, amount]) => ({ month, amount })).reverse(),
                    hosts: Object.entries(hostsByMonth).map(([month, count]) => ({ month, count })).reverse()
                },
                ranking: hostRanking
            }
        };

        return NextResponse.json(responseData);

    } catch (error) {
        console.error("[Admin Stats API Error]:", error);
        return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
    }
}
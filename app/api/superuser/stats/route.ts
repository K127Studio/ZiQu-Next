import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { convertToUsd } from "@/lib/currencies";

export async function GET() {
    const session = await getServerSession(authOptions);

    if (!session || (session.user as any).role !== "SUPERUSER") {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    try {
        // 1. Basic Stats
        const totalHosts = await prisma.quizHost.count();
        const totalQuizzes = await prisma.quiz.count();
        const activeSubscribers = await prisma.subscriptionPlan.count({
            where: { status: "ACTIVE" }
        });

        const revenuePlans = await prisma.subscriptionPlan.findMany({
            select: { paidAmount: true, currency: true }
        });
        const totalRevenue = revenuePlans.reduce((sum, plan) => sum + convertToUsd(plan.paidAmount, plan.currency || 'USD'), 0);

        // 2. Subscription Distribution (Active only)
        const subDistributionRaw = await prisma.subscriptionPlan.groupBy({
            by: ['subscriptionId'],
            where: { status: "ACTIVE" },
            _count: {
                _all: true
            }
        });

        // Get subscription names
        const subscriptions = await prisma.subscription.findMany({
            select: { id: true, name: true }
        });

        const subDistribution = subDistributionRaw.map(item => ({
            name: subscriptions.find(s => s.id === item.subscriptionId)?.name || 'Unknown',
            count: item._count._all
        }));

        // 3. Revenue over Time (Last 6 Months)
        const sixMonthsAgo = new Date();
        sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);
        sixMonthsAgo.setDate(1); // Start of month

        const monthlyRevenueRaw = await prisma.subscriptionPlan.findMany({
            where: {
                createdAt: { gte: sixMonthsAgo }
            },
            select: {
                paidAmount: true,
                createdAt: true,
                currency: true
            }
        });

        const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
        const revenueByMonth: Record<string, number> = {};

        // Pre-fill last 6 months
        for (let i = 0; i < 6; i++) {
            const d = new Date();
            d.setMonth(d.getMonth() - i);
            const key = `${months[d.getMonth()]} ${d.getFullYear()}`;
            revenueByMonth[key] = 0;
        }

        monthlyRevenueRaw.forEach(item => {
            const d = new Date(item.createdAt);
            const key = `${months[d.getMonth()]} ${d.getFullYear()}`;
            if (revenueByMonth[key] !== undefined) {
                revenueByMonth[key] += convertToUsd(item.paidAmount, item.currency || 'USD');
            }
        });

        const revenueTimeline = Object.entries(revenueByMonth)
            .map(([month, amount]) => ({ month, amount }))
            .reverse();

        // 4. New Hosts over Time (Last 6 Months)
        const monthlyHostsRaw = await prisma.quizHost.findMany({
            where: {
                createdAt: { gte: sixMonthsAgo }
            },
            select: {
                createdAt: true
            }
        });

        const hostsByMonth: Record<string, number> = {};
        for (let i = 0; i < 6; i++) {
            const d = new Date();
            d.setMonth(d.getMonth() - i);
            const key = `${months[d.getMonth()]} ${d.getFullYear()}`;
            hostsByMonth[key] = 0;
        }

        monthlyHostsRaw.forEach(item => {
            const d = new Date(item.createdAt);
            const key = `${months[d.getMonth()]} ${d.getFullYear()}`;
            if (hostsByMonth[key] !== undefined) {
                hostsByMonth[key] += 1;
            }
        });

        const hostsTimeline = Object.entries(hostsByMonth)
            .map(([month, count]) => ({ month, count }))
            .reverse();

        return NextResponse.json({
            stats: {
                totalHosts,
                totalQuizzes,
                activeSubscribers,
                totalRevenue
            },
            distributions: {
                subscriptions: subDistribution
            },
            timelines: {
                revenue: revenueTimeline,
                hosts: hostsTimeline
            }
        });

    } catch (error) {
        console.error("Stats Error:", error);
        return NextResponse.json({ error: "Failed to fetch statistics" }, { status: 500 });
    }
}

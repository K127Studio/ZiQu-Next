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

        // --- INIZIO LOGICA OTTIMIZZATA ---
        const [totalHosts, totalQuizzes, activeSubscribers] = await Promise.all([
            prisma.quizHost.count(),
            prisma.quiz.count(),
            prisma.subscriptionPlan.count({ where: { status: "ACTIVE" } })
        ]);

        // Revenue ottimizzata: Raggruppiamo per valuta per non scaricare migliaia di record
        const revenueByCurrency = await prisma.subscriptionPlan.groupBy({
            by: ['currency'],
            _sum: { paidAmount: true }
        });

        const totalRevenue = revenueByCurrency.reduce((sum, item) => {
            return sum + convertToUsd(item._sum.paidAmount || 0, item.currency || 'USD');
        }, 0);

        const finalTotalRevenue = cleanAmount(totalRevenue, 'usd');

        // Distribution sottoscrizioni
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

        // --- Gestione Chart Temporale (6 mesi) ---
        const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
        const monthlyStats: Record<string, { revenue: number, hosts: number }> = {};
        const keys: string[] = [];

        // Inizializziamo i mesi correttamente partendo dal primo giorno del mese per evitare bug
        for (let i = 0; i < 6; i++) {
            const d = new Date();
            d.setDate(1); // FIX: Evita salti di mese se oggi è il 31
            d.setMonth(d.getMonth() - i);
            const key = `${months[d.getMonth()]} ${d.getFullYear()}`;
            monthlyStats[key] = { revenue: 0, hosts: 0 };
            keys.push(key);
        }

        const sixMonthsAgo = new Date();
        sixMonthsAgo.setDate(1);
        sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 5);
        sixMonthsAgo.setHours(0, 0, 0, 0);

        // Fetch ottimizzato per timeline revenue
        const monthlyRevenueRaw = await prisma.subscriptionPlan.findMany({
            where: { createdAt: { gte: sixMonthsAgo } },
            select: { paidAmount: true, createdAt: true, currency: true }
        });

        monthlyRevenueRaw.forEach(item => {
            const d = new Date(item.createdAt);
            const key = `${months[d.getMonth()]} ${d.getFullYear()}`;
            if (monthlyStats[key]) {
                monthlyStats[key].revenue += convertToUsd(item.paidAmount, item.currency || 'USD');
            }
        });

        // Fetch ottimizzato per timeline host
        const monthlyHostsRaw = await prisma.quizHost.findMany({
            where: { createdAt: { gte: sixMonthsAgo } },
            select: { createdAt: true }
        });

        monthlyHostsRaw.forEach(item => {
            const d = new Date(item.createdAt);
            const key = `${months[d.getMonth()]} ${d.getFullYear()}`;
            if (monthlyStats[key]) {
                monthlyStats[key].hosts += 1;
            }
        });

        // --- Classifica Host ---
        // Raggruppiamo direttamente nel DB invece di scaricare tutto
        const hostRankingSummary = await prisma.subscriptionPlan.groupBy({
            by: ['hostId'],
            _sum: { paidAmount: true },
            // Qui non possiamo raggruppare per valuta convertita nel DB facilmente con SQLite/Prisma base,
            // quindi prendiamo i dati grezzi. Nota: assumiamo che la valuta prevalente sia USD per semplicità
            // o meglio, accettiamo una leggera approssimazione per performance se non vogliamo fare query complesse.
            // Ma per restare precisi, prendiamo i top host basati sul numero di transazioni o volume grezzo 
            // e poi rifiniamo i nomi.
            orderBy: { _sum: { paidAmount: 'desc' } },
            take: 5
        });

        const hostIds = hostRankingSummary.map(item => item.hostId);
        const hostsInfo = await prisma.quizHost.findMany({
            where: { id: { in: hostIds } },
            include: { 
                user: { select: { name: true } },
                subscriptionPlans: { select: { paidAmount: true, currency: true } }
            }
        });

        const hostRanking = hostIds.map(hostId => {
            const host = hostsInfo.find(h => h.id === hostId);
            const totalRevenueUsd = host?.subscriptionPlans.reduce((sum, p) => 
                sum + convertToUsd(p.paidAmount, p.currency), 0) || 0;
            
            return {
                name: host?.user?.name || 'Unknown Host',
                revenue: totalRevenueUsd
            };
        }).sort((a, b) => b.revenue - a.revenue);

        const responseData = {
            totalHosts,
            totalQuizzes,
            activeSubscribers,
            finalTotalRevenue,
            chartData: {
                distributions: { subscriptions: subDistribution },
                timelines: {
                    revenue: keys.map(key => ({ month: key, amount: monthlyStats[key].revenue })).reverse(),
                    hosts: keys.map(key => ({ month: key, count: monthlyStats[key].hosts })).reverse()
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
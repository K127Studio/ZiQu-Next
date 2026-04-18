import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { Link } from '@/lib/navigation';
import {
    Users,
    Gamepad2,
    Trophy,
    ExternalLink,
    Palette,
    HandCoins,
    TrendingUp,
    Clock,
    Users as UsersIcon,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { CreateQuizButton } from "@/components/CreateQuizButton";
import StatsCharts from "@/components/superadmin/dashboard/StatsCharts";
import { Button } from "@/components/common/button";
import DashboardTabHeading from "@/components/common/dashboard-tab-heading";
import { getTranslations } from "next-intl/server";
import { getCurrencyForHost, formatPrice, convertToUsd, cleanAmount } from "@/lib/currencies";
import countryPricesData from "@/lib/country_prices.json";
export const dynamic = "force-dynamic";

/**
 * Calcola il potenziale guadagno extra generato dall'app per l'host.
 * @param {number} totalPlayers - Numero totale di utenti unici collegati.
 * @param {number} sessions - Numero di serate/sessioni di quiz effettuate.
 * @param {number} avgTicket - Scontrino medio standard (default 18€).
 * @param {number} attractionRate - % di nuovi clienti portati dal quiz (default 30%).
 * @param {number} upsellRate - % di incremento spesa per la permanenza (default 25%).
 * @returns {Object} Un oggetto contenente il breakdown del guadagno.
 */
function getExtraRevenue(
    countryCode: string | null | undefined,
    totalPlayers: number,
    sessions: number,
    attractionRate = 0.30,
    upsellRate = 0.25
) {
    let avgTicket = 18; // Default fallback
    if (countryCode) {
        const code = countryCode.toLowerCase();
        const countryData = (countryPricesData as any)[code];
        if (countryData) {
            avgTicket = countryData.beer_price + countryData.dinner_price;
        }
    }
    // 1. NUOVI RICAVI
    const newCustomers = totalPlayers * attractionRate;
    const newCustomerRevenue = newCustomers * avgTicket;

    // 2. UPSELLING
    const existingPlayers = totalPlayers * (1 - attractionRate);
    const extraSpendPerPerson = avgTicket * upsellRate;
    const upsellExistingRevenue = existingPlayers * extraSpendPerPerson;

    // 3. PERMANENZA
    const avgQuizDurationHours = 1.5;
    const estimatedExtraHours = sessions * avgQuizDurationHours;

    // 4. TOTALE GENERATO
    const totalExtraRevenue = Math.round(newCustomerRevenue + upsellExistingRevenue);

    return {
        totalExtraRevenue: totalExtraRevenue,
        newCustomerRevenue: Math.round(newCustomerRevenue),
        upsellExistingRevenue: Math.round(upsellExistingRevenue),
        extraHours: estimatedExtraHours,
        averageExtraPerPlayer: totalPlayers > 0 ? (totalExtraRevenue / totalPlayers).toFixed(2) : "0.00"
    };
}


export default async function DashboardPage({ params }: { params: Promise<{ locale: string }> }) {
    const { locale } = await params;
    const session = await getServerSession(authOptions);
    const t = await getTranslations('Dashboard');

    if (!session) {
        redirect(`/${locale}/sign-in`);
    }

    const user = session.user as any;

    // Se è un QUIZ_HOST, recuperiamo il suo profilo completo
    let hostProfile = null;
    let quizCount = 0;
    if (user.role === "QUIZ_HOST") {
        hostProfile = (await (prisma.quizHost as any).findUnique({
            where: { userId: user.id },
            include: {
                user: { select: { name: true } },
                _count: {
                    select: { quizzes: true }
                },
                subscriptionPlans: {
                    where: { status: "ACTIVE" },
                    orderBy: { createdAt: "desc" },
                    take: 1,
                    include: {
                        subscription: true
                    }
                },
                subscription: true
            }
        } as any)) as any;
        quizCount = hostProfile?._count?.quizzes || 0;
    }

    if (user.role === "SUPERUSER") {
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

        // Per sicurezza estrema sui residui del reduce (floating point error)
        // puoi fare un'ultima passata, ma usa una logica coerente
        const finalTotalRevenue = cleanAmount(totalRevenue, 'usd');;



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

        // Calculate unassigned hosts (hosts with no active plan)
        const unassignedCount = await prisma.quizHost.count({
            where: {
                subscriptionPlans: {
                    none: {
                        status: "ACTIVE"
                    }
                }
            }
        });

        if (unassignedCount > 0) {
            subDistribution.push({
                name: 'unassigned', // Key for translation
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

        // 3. Host Revenue Ranking
        const hostRankingPlans = await prisma.subscriptionPlan.findMany({
            select: {
                hostId: true,
                paidAmount: true,
                currency: true
            }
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

        const chartData = {
            distributions: { subscriptions: subDistribution },
            timelines: {
                revenue: Object.entries(revenueByMonth).map(([month, amount]) => ({ month, amount })).reverse(),
                hosts: Object.entries(hostsByMonth).map(([month, count]) => ({ month, count })).reverse()
            },
            ranking: hostRanking
        };

        return (
            <div className="space-y-12">
                <DashboardTabHeading
                    title={t('superuser.title')}
                    subtitle={t('superuser.subtitle')}
                />


                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-6">
                    <StatCard icon={Users} label={t('superuser.hosts')} value={totalHosts.toString()} color="indigo" />
                    <StatCard icon={Gamepad2} label={t('superuser.quizzes')} value={totalQuizzes.toString()} color="pink" />
                    <StatCard icon={Trophy} label={t('superuser.activePlans')} value={activeSubscribers.toString()} color="emerald" />
                    <StatCard icon={Palette} label={t('superuser.revenue')} value={formatPrice(finalTotalRevenue, 'usd')} color="indigo" />
                </div>

                <div className="space-y-6">
                    <h2 className="text-xl font-black text-custom-dark dark:text-custom-cream uppercase tracking-tight">
                        {t('superuser.analytics')}
                    </h2>
                    <StatsCharts data={chartData} />
                </div>
            </div>
        );
    }

    const bannerUrl = hostProfile?.banner ? `/api/host/image?type=banner&userId=${user.id}&t=${Date.now()}` : null;

    return (
        <div className="space-y-10">
            {/* Header & Stats Section with Optional Banner */}
            <div className={cn(
                "relative rounded-4xl overflow-hidden transition-all duration-500",
                bannerUrl ? "p-10 mb-6 shadow-2xl" : ""
            )}>
                {bannerUrl && (
                    <>
                        <div className="absolute inset-0 z-0">
                            <img src={bannerUrl} alt="Banner" className="w-full h-full object-cover" />
                            <div className="absolute inset-0 bg-slate-900/40" />
                        </div>
                    </>
                )}

                <div className="relative z-10 space-y-10">
                    {/* Welcome Header */}
                    <DashboardTabHeading
                        title={t('welcome', { name: hostProfile?.user?.name || user.name })}
                        subtitle={t('subtitle')}
                        invertColors={!!bannerUrl} // Diventa true se bannerUrl esiste
                        sticky={!bannerUrl} // Magari se c'è il banner non vuoi che sia sticky
                    >
                        <CreateQuizButton
                            locale={locale}
                            t={t('createBtn')}
                            quizCount={quizCount}
                            maxQuizzes={hostProfile?.subscriptionPlans?.[0]?.subscription?.maxQuizzes ?? 1}
                        />
                    </DashboardTabHeading>

                    {hostProfile?.subscriptionPlans?.[0] ? (
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                            <StatCard icon={Gamepad2} label={t('stats.myQuizzes')} value={quizCount.toString()} color="indigo" isGlass={!!bannerUrl} />
                            <StatCard icon={Users} label={t('stats.players')} value={(hostProfile?.totalPlayers || 0).toString()} color="pink" isGlass={!!bannerUrl} />
                            <StatCard icon={Trophy} label={t('stats.bestScore')} value={hostProfile?.bestScore ? hostProfile.bestScore.toString() : "-"} color="emerald" isGlass={!!bannerUrl} />
                        </div>
                    ) : (
                        <div className="grid grid-cols-1 gap-6 rounded-4xl bg-linear-to-r dark:from-custom-purple dark:via-custom-baby dark:to-custom-pink from-custom-baby via-custom-cream to-custom-purple p-8 md:p-16 text-white shadow-2xl shadow-custom-purple/20">
                            <div className="flex flex-col gap-6">

                                <p className="text-2xl font-black text-custom-dark dark:text-custom-cream transition-colors">{t('noSubscription')}</p>
                                <p className="text-lg font-bold text-custom-dark dark:text-custom-cream transition-colors">{t('noSubscriptionDescription')}</p>

                            </div>

                            <div className="flex justify-end">
                                <Button
                                    href="/plans"
                                    variant="secondary"
                                >
                                    {t('upgradeNow')}
                                </Button>
                            </div>
                        </div>
                    )}
                </div>
            </div>

            {/* Host Profile Info Section */}
            <div className={cn("grid grid-cols-1 lg:grid-cols-3 gap-8", bannerUrl ? "" : "")}>
                <div className="lg:col-span-2 flex flex-col h-full">
                    <div className="bg-custom-cream dark:bg-custom-dark p-8 rounded-4xl shadow-sm border border-custom-dark/10 dark:border-custom-cream/10 transition-colors h-full">
                        <h2 className="text-xs font-black uppercase tracking-widest text-custom-dark/40 dark:text-custom-cream/40 mb-6">{t('hostInfo')}</h2>
                        <div className="flex flex-col md:flex-row gap-8 items-start">
                            {hostProfile?.logo && (
                                <div className="w-24 h-24 rounded-3xl overflow-hidden border-2 border-slate-100 shadow-sm shrink-0">
                                    <img src={`/api/host/image?type=logo&userId=${user.id}&t=${Date.now()}`} alt="Logo" className="w-full h-full object-cover" />
                                </div>
                            )}
                            <div className="space-y-4 flex-1">
                                <div>
                                    <p className="text-[10px] font-black uppercase text-custom-dark/40 dark:text-custom-cream/40 tracking-tighter mb-0.5">{t('businessName')}</p>
                                    <p className="text-xl font-bold text-custom-dark dark:text-custom-cream transition-colors">{hostProfile?.user?.name || user.name}</p>
                                </div>
                                <div>
                                    <p className="text-[10px] font-black uppercase text-custom-dark/40 dark:text-custom-cream/40 tracking-tighter mb-0.5">{t('contactEmail')}</p>
                                    <p className="font-bold text-custom-dark dark:text-custom-cream transition-colors">{user.email}</p>
                                </div>
                                {hostProfile?.phone && (
                                    <div>
                                        <p className="text-[10px] font-black uppercase text-custom-dark/40 dark:text-custom-cream/40 tracking-tighter mb-0.5">{t('phone')}</p>
                                        <p className="font-bold text-custom-dark dark:text-custom-cream transition-colors">{hostProfile.phone}</p>
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                </div>

                {/* Quick Actions / Info */}
                <Link href="/plans" className="flex flex-col h-full space-y-6">
                    <div className="bg-custom-purple/10 dark:bg-custom-purple/20 border border-custom-purple/10 dark:border-custom-purple/30 p-8 rounded-4xl transition-colors flex-1 flex flex-col justify-center">
                        <h3 className="text-custom-purple dark:text-custom-cyan font-black uppercase text-xs tracking-widest mb-2 flex items-center gap-2 transition-colors">
                            {t('subscription')} <ExternalLink size={14} />
                        </h3>
                        {hostProfile?.subscriptionPlans?.[0] ? (
                            <>
                                <p className="text-custom-purple dark:text-custom-cyan/80 font-bold transition-colors text-lg">
                                    {hostProfile.subscriptionPlans[0].subscription?.name || t('standardPlan')}
                                </p>
                                <p className="text-[10px] text-custom-purple/60 dark:text-custom-cyan/40 font-bold uppercase mt-1 transition-colors">
                                    {t('renewal')}: {new Date(hostProfile.subscriptionPlans[0].endDate).toLocaleDateString()}
                                </p>

                                <div className="mt-4 space-y-2 border-t border-custom-purple/10 pt-4">
                                    <div className="flex justify-between items-center text-[10px] font-black uppercase tracking-widest text-custom-purple/60 dark:text-custom-cyan/40">
                                        <span>{t('sessionsLeft')}</span>
                                        <span className="text-custom-purple dark:text-custom-cyan">
                                            {hostProfile.subscriptionPlans[0].sessionsLeft} / {hostProfile.subscriptionPlans[0].subscription?.maxSessionsPerMonth ?? '∞'}
                                        </span>
                                    </div>
                                    <div className="flex justify-between items-center text-[10px] font-black uppercase tracking-widest text-custom-purple/60 dark:text-custom-cyan/40">
                                        <span>{t('activeQuiz')}</span>
                                        <span className="text-custom-purple dark:text-custom-cyan">
                                            {quizCount} / {hostProfile.subscriptionPlans[0].subscription?.maxQuizzes ?? '∞'}
                                        </span>
                                    </div>
                                </div>
                            </>
                        ) : (
                            <Link
                                href={`/plans`}
                                className="text-custom-purple dark:text-custom-cyan/80 font-bold transition-colors text-lg hover:text-custom-pink"
                            >
                                {t('viewPlans') || 'View Plans & Upgrade'} →
                            </Link>
                        )}
                    </div>
                </Link>
            </div>

            {/* Extra Revenue Statistics Section */}
            {hostProfile?.subscriptionPlans?.[0] && hostProfile.subscriptionPlans[0].subscription && (
                <div className={`bg-custom-dark dark:bg-white p-8 lg:p-12 rounded-4xl shadow-2xl relative overflow-hidden transition-colors mt-8 ${bannerUrl ? "" : ""}`}>
                    {/* Background decorations */}
                    <div className="absolute top-0 right-0 w-64 h-64 bg-custom-purple/20 rounded-full blur-3xl -translate-y-1/2 translate-x-1/3"></div>
                    <div className="absolute bottom-0 left-0 w-64 h-64 bg-custom-pink/20 rounded-full blur-3xl translate-y-1/3 -translate-x-1/3"></div>

                    <div className="relative z-10 flex flex-col lg:flex-row gap-8 lg:items-center">
                        <div className="lg:w-1/3 space-y-4">
                            <h2 className="text-3xl font-black text-white dark:text-custom-dark tracking-tight uppercase">
                                {t('revenue.title') || 'Extra Revenue'}
                            </h2>
                            <p className="text-custom-cream/60 dark:text-custom-dark/60 font-medium italic">
                                {t('revenue.subtitle') || 'Insights'}
                            </p>

                            {(() => {
                                const plan = hostProfile.subscriptionPlans[0];
                                const maxSessions = plan.subscription?.maxSessionsPerMonth || 4;
                                // For simplicity, sessions played = maxSessions - sessionsLeft
                                const sessionsPlayed = Math.max(0, maxSessions - plan.sessionsLeft);
                                const players = sessionsPlayed === 0 ? 0 : (hostProfile.totalPlayers || 0);
                                const revData = getExtraRevenue(hostProfile.country, players, sessionsPlayed);

                                // Determine text based on typical pricing structure hints
                                // This assumes monthly as default, unless duration specifies otherwise
                                let durationStr = plan.subscription?.name?.toLowerCase() || 'monthly';
                                if (durationStr.includes('annual') || durationStr.includes('year') || durationStr.includes('12')) {
                                    durationStr = 'annual';
                                } else if (durationStr.includes('semestral') || durationStr.includes('6')) {
                                    durationStr = 'semestral';
                                } else {
                                    durationStr = 'monthly';
                                }

                                const narrativeText = t(`revenue.${durationStr}`, {
                                    sessions: sessionsPlayed,
                                    players: players,
                                    revenue: revData.totalExtraRevenue
                                });

                                return (
                                    <>
                                        <div className="bg-white/5 dark:bg-custom-dark/5 p-6 rounded-3xl border border-white/10 dark:border-custom-dark/10 backdrop-blur-md mt-6">
                                            <p className="text-white dark:text-custom-dark leading-relaxed font-medium">
                                                {narrativeText}
                                            </p>
                                        </div>
                                    </>
                                );
                            })()}
                        </div>

                        <div className="lg:w-2/3 lg:pl-12 mt-8 lg:mt-0 lg:border-l border-white/10 dark:border-custom-dark/10">
                            {(() => {
                                const plan = hostProfile.subscriptionPlans[0];
                                const maxSessions = plan.subscription?.maxSessionsPerMonth || 4;
                                const sessionsPlayed = Math.max(0, maxSessions - plan.sessionsLeft);
                                const players = sessionsPlayed === 0 ? 0 : (hostProfile.totalPlayers || 0);
                                const revData = getExtraRevenue(hostProfile.country, players, sessionsPlayed);

                                const currency = getCurrencyForHost(hostProfile.country, locale);

                                return (
                                    <div className="grid grid-cols-2 sm:grid-cols-2 xl:grid-cols-2 gap-6">
                                        <div className="bg-white/10 dark:bg-custom-dark/5 p-6 rounded-3xl border border-white/5 dark:border-custom-dark/5 hover:bg-white/20 transition-all">
                                            <HandCoins className="text-amber-400 mb-4" size={28} />
                                            <p className="text-white dark:text-custom-dark text-3xl font-black mb-1">
                                                {formatPrice(revData.totalExtraRevenue, currency)}
                                            </p>
                                            <p className="text-custom-cream/60 dark:text-custom-dark/60 text-xs font-black uppercase tracking-widest">{t('revenue.totalExtraRevenue') || 'Total Extra Revenues'}</p>
                                        </div>
                                        <div className="bg-white/10 dark:bg-custom-dark/5 p-6 rounded-3xl border border-white/5 dark:border-custom-dark/5 hover:bg-white/20 transition-all">
                                            <UsersIcon className="text-custom-cyan mb-4" size={28} />
                                            <p className="text-white dark:text-custom-dark text-3xl font-black mb-1">
                                                {formatPrice(revData.newCustomerRevenue, currency)}
                                            </p>
                                            <p className="text-custom-cream/60 dark:text-custom-dark/60 text-xs font-black uppercase tracking-widest">{t('revenue.newCustomers')}</p>
                                        </div>
                                        <div className="bg-white/10 dark:bg-custom-dark/5 p-6 rounded-3xl border border-white/5 dark:border-custom-dark/5 hover:bg-white/20 transition-all">
                                            <TrendingUp className="text-custom-pink mb-4" size={28} />
                                            <p className="text-white dark:text-custom-dark text-3xl font-black mb-1">
                                                {formatPrice(revData.upsellExistingRevenue, currency)}
                                            </p>
                                            <p className="text-custom-cream/60 dark:text-custom-dark/60 text-xs font-black uppercase tracking-widest">{t('revenue.upselling')}</p>
                                        </div>
                                        <div className="bg-white/10 dark:bg-custom-dark/5 p-6 rounded-3xl border border-white/5 dark:border-custom-dark/5 hover:bg-white/20 transition-all">
                                            <Clock className="text-emerald-400 mb-4" size={28} />
                                            <p className="text-white dark:text-custom-dark text-3xl font-black mb-1">
                                                {revData.extraHours}h
                                            </p>
                                            <p className="text-custom-cream/60 dark:text-custom-dark/60 text-xs font-black uppercase tracking-widest">{t('revenue.extraHours')}</p>
                                        </div>
                                    </div>
                                );
                            })()}
                        </div>
                    </div>
                </div>
            )}
        </div>
    );

}

function StatCard({ icon: Icon, label, value, color, isGlass }: { icon: any, label: string, value: string, color: string, isGlass?: boolean }) {
    const colorClasses: any = {
        indigo: "bg-custom-purple/10 dark:bg-custom-purple/30 text-custom-purple dark:text-custom-cyan border-custom-purple/10 dark:border-custom-purple/20",
        pink: "bg-custom-pink/10 dark:bg-custom-pink/30 text-custom-pink border-custom-pink/10 dark:border-custom-pink/20",
        emerald: "bg-emerald-50 dark:bg-emerald-900/30 text-emerald-600 dark:text-emerald-400 border-emerald-100 dark:border-emerald-800",
    };

    return (
        <div className={cn(
            "p-8 rounded-2xl shadow-sm border transition-all duration-300 flex items-center gap-6",
            isGlass
                ? "bg-white/10 dark:bg-custom-dark/20 backdrop-blur-xl border-white/20 dark:border-custom-cream/10 hover:bg-white/20 dark:hover:bg-custom-dark/30"
                : "bg-custom-cream dark:bg-custom-dark border-custom-dark/10 dark:border-custom-cream/10 hover:shadow-md dark:hover:shadow-custom-purple/10"
        )}>
            <div className={cn("p-4 rounded-3xl border flex items-center justify-center transition-colors shadow-inner", colorClasses[color])}>
                <Icon size={24} />
            </div>
            <div>
                <p className={cn(
                    "text-[10px] font-black uppercase tracking-widest mb-1",
                    isGlass ? "text-custom-dark/60 dark:text-custom-cream/60" : "text-custom-dark/40 dark:text-custom-cream/40"
                )}>
                    {label}
                </p>
                <p className={cn(
                    "text-2xl font-black tracking-tight transition-colors",
                    isGlass ? "text-custom-dark dark:text-custom-cream" : "text-custom-dark dark:text-custom-cream"
                )}>
                    {value}
                </p>
            </div>
        </div>
    );
}

import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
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
import { getCurrencyForHost, formatPrice } from "@/lib/currencies";
import countryPricesData from "@/lib/country_prices.json";

// NUOVI IMPORT PER API E TIPI GLOBALI
import { fetchInternal } from "@/lib/api-utils";
import { AuthenticatedUser } from "@/types";


import { SubscriptionPlanWithDetails, HostProfileWithRelations, SuperadminDashboardStats } from "@/types/templates/dashboard";
export const dynamic = "force-dynamic";

/**
 * Calcola il potenziale guadagno extra generato dall'app per l'host.
 * @param {string | null | undefined} countryCode - Il codice del paese dell'host.
 * @param {number} totalPlayers - Numero totale di utenti unici collegati.
 * @param {number} sessions - Numero di serate/sessioni di quiz effettuate.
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
        // Tipizzazione sicura per il JSON dei prezzi
        const countryData = (countryPricesData as Record<string, { beer_price: number, dinner_price: number }>)[code];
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

    // Utilizzo del tipo globale per l'utente della sessione
    const user = session.user as AuthenticatedUser;

    let hostProfile: HostProfileWithRelations | null = null;
    let quizCount = 0;

    if (user.role === "QUIZ_HOST") {
        // 1. Recuperiamo solo i dati base dell'Host e i conteggi
        hostProfile = await fetchInternal<HostProfileWithRelations>(`/api/host/${user.id}`);
        if (hostProfile) {
            // Estraiamo il conteggio dei quiz in modo sicuro
            quizCount = hostProfile._count?.quizzes ?? hostProfile.quizzes?.length ?? 0;

            // 2. Chiamata separata alla NUOVA API per ottenere solo i piani ATTIVI di questo specifico host
            const activePlans = await fetchInternal<SubscriptionPlanWithDetails[]>(
                `/api/subscription-plans?hostId=${hostProfile.id}&status=ACTIVE`
            );

            // 3. Assegniamo i piani recuperati all'oggetto hostProfile affinché il resto della pagina (UI)
            // continui a funzionare esattamente come prima leggendo hostProfile.subscriptionPlans[0]
            hostProfile.subscriptionPlans = activePlans || [];
        }
    }

    if (user.role === "SUPERUSER") {
        // Facciamo un'unica chiamata API centralizzata per tutte le statistiche!
        const adminStats = await fetchInternal<SuperadminDashboardStats>(
            '/api/superadmin/stats',
            86400
        );
        // Fallback di sicurezza in caso l'API fallisca
        if (!adminStats) {
            return (
                <div className="p-8 text-center text-red-500">
                   {t('superuser.errorLoadingStats')}
                </div>
            );
        }

        return (
            <div className="space-y-12">
                <DashboardTabHeading
                    title={t('superuser.title')}
                    subtitle={t('superuser.subtitle')}
                />

                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-6">
                    <StatCard icon={Users} label={t('superuser.hosts')} value={adminStats.totalHosts.toString()} color="indigo" />
                    <StatCard icon={Gamepad2} label={t('superuser.quizzes')} value={adminStats.totalQuizzes.toString()} color="pink" />
                    <StatCard icon={Trophy} label={t('superuser.activePlans')} value={adminStats.activeSubscribers.toString()} color="emerald" />
                    <StatCard icon={Palette} label={t('superuser.revenue')} value={formatPrice(adminStats.finalTotalRevenue, 'usd')} color="indigo" />
                </div>

                <div className="space-y-6">
                    <h2 className="text-xl font-black text-custom-dark dark:text-custom-cream uppercase tracking-tight">
                        {t('superuser.analytics')}
                    </h2>
                    <StatsCharts data={adminStats.chartData} />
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
                        title={t('welcome', { name: hostProfile?.user?.name || user.name || "" })}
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
                                const plan = hostProfile.subscriptionPlans![0];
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
                                const plan = hostProfile.subscriptionPlans![0];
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

function StatCard({ icon: Icon, label, value, color, isGlass }: { icon: React.ElementType, label: string, value: string, color: string, isGlass?: boolean }) {
    const colorClasses: Record<string, string> = {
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
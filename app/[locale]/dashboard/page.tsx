import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import Link from "next/link";
import {
    Users,
    Gamepad2,
    Trophy,
    ExternalLink,
    Plus
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { CreateQuizButton } from "@/components/CreateQuizButton";

import { getTranslations } from "next-intl/server";

export const dynamic = "force-dynamic";

export default async function DashboardPage({ params }: { params: Promise<{ locale: string }> }) {
    const { locale } = await params;
    const session = await getServerSession(authOptions);
    const t = await getTranslations('Dashboard');

    if (!session) {
        redirect(`/${locale}/login`);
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
        return (
            <div className="space-y-8">
                <div>
                    <h1 className="text-3xl font-black text-custom-dark dark:text-white uppercase transition-colors">
                        {t('superuser.title')}
                    </h1>
                    <p className="text-custom-dark/60 dark:text-custom-cream/60 font-medium italic transition-colors">
                        {t('superuser.subtitle')}
                    </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    <StatCard icon={Users} label={t('superuser.hosts')} value="24" color="indigo" />
                    <StatCard icon={Gamepad2} label={t('superuser.quizzes')} value="156" color="pink" />
                    <StatCard icon={Trophy} label={t('superuser.participants')} value="1.2k" color="emerald" />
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
                bannerUrl ? "p-10 mb-6 shadow-2xl" : "p-4"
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
                    <div className="flex justify-between gap-4">
                        <div>
                            <h1 className={cn(
                                "text-4xl font-black uppercase tracking-tight transition-colors",
                                bannerUrl ? "text-white" : "text-custom-dark dark:text-white"
                            )}>
                                {t('welcome', { name: hostProfile?.user?.name || user.name })}
                            </h1>
                            <p className={cn(
                                "font-medium italic transition-colors",
                                bannerUrl ? "text-custom-dark/10" : "text-custom-dark/60 dark:text-custom-cream/60"
                            )}>
                                {t('subtitle')}
                            </p>
                        </div>
                        <div className="flex gap-3">
                            <CreateQuizButton 
                                locale={locale} 
                                t={t('createBtn')} 
                                quizCount={quizCount} 
                                maxQuizzes={
                                    hostProfile?.subscriptionPlans?.[0]?.subscription?.maxQuizzes ?? 1
                                } 
                            />
                        </div>
                    </div>

                    {/* Stats Grid */}
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                        <StatCard icon={Gamepad2} label={t('stats.myQuizzes')} value={quizCount.toString()} color="indigo" isGlass={!!bannerUrl} />
                        <StatCard icon={Users} label={t('stats.players')} value={(hostProfile?.totalPlayers || 0).toString()} color="pink" isGlass={!!bannerUrl} />
                        <StatCard icon={Trophy} label={t('stats.bestScore')} value={hostProfile?.bestScore ? hostProfile.bestScore.toString() : "-"} color="emerald" isGlass={!!bannerUrl} />
                    </div>
                </div>
            </div>

            {/* Host Profile Info Section */}
            <div className={cn("grid grid-cols-1 lg:grid-cols-3 gap-8", bannerUrl ? "" : "px-4")}>
                <div className="lg:col-span-2 flex flex-col h-full">
                    <div className="bg-white dark:bg-custom-dark p-8 rounded-4xl shadow-sm border border-custom-dark/10 dark:border-custom-cream/10 transition-colors h-full">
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
                                    <p className="text-xl font-bold text-custom-dark dark:text-white transition-colors">{hostProfile?.user?.name || user.name}</p>
                                </div>
                                <div>
                                    <p className="text-[10px] font-black uppercase text-custom-dark/40 dark:text-custom-cream/40 tracking-tighter mb-0.5">{t('contactEmail')}</p>
                                    <p className="font-bold text-custom-dark/60 dark:text-custom-cream/60 transition-colors">{user.email}</p>
                                </div>
                                {hostProfile?.phone && (
                                    <div>
                                        <p className="text-[10px] font-black uppercase text-custom-dark/40 dark:text-custom-cream/40 tracking-tighter mb-0.5">{t('phone')}</p>
                                        <p className="font-bold text-custom-dark/60 dark:text-custom-cream/60 transition-colors">{hostProfile.phone}</p>
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                </div>

                {/* Quick Actions / Info */}
                <div className="flex flex-col h-full space-y-6">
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
                                href={`/${locale}/plans`}
                                className="text-custom-purple dark:text-custom-cyan/80 font-bold transition-colors text-lg hover:text-custom-pink"
                            >
                                {t('viewPlans') || 'View Plans & Upgrade'} →
                            </Link>
                        )}
                    </div>
                </div>
            </div>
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
                : "bg-white dark:bg-custom-dark border-custom-dark/10 dark:border-custom-cream/10 hover:shadow-md dark:hover:shadow-custom-purple/10"
        )}>
            <div className={cn("p-4 rounded-3xl border flex items-center justify-center transition-colors shadow-inner", colorClasses[color])}>
                <Icon size={24} />
            </div>
            <div>
                <p className={cn(
                    "text-[10px] font-black uppercase tracking-widest mb-1",
                    isGlass ? "text-slate-100/60" : "text-slate-400"
                )}>
                    {label}
                </p>
                <p className={cn(
                    "text-3xl font-black tracking-tight transition-colors",
                    isGlass ? "text-white" : "text-slate-900 dark:text-white"
                )}>
                    {value}
                </p>
            </div>
        </div>
    );
}

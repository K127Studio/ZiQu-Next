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
        hostProfile = (await prisma.quizHost.findUnique({
            where: { userId: user.id },
            include: {
                user: { select: { name: true } },
                _count: {
                    select: { quizzes: true }
                }
            }
        })) as any;
        quizCount = hostProfile?._count?.quizzes || 0;
    }

    if (user.role === "SUPERUSER") {
        return (
            <div className="space-y-8">
                <div>
                    <h1 className="text-3xl font-black text-slate-900 dark:text-white uppercase transition-colors">
                        {t('superuser.title')}
                    </h1>
                    <p className="text-slate-500 dark:text-slate-400 font-medium italic transition-colors">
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
                "relative rounded-[2.5rem] overflow-hidden transition-all duration-500",
                bannerUrl ? "p-10 -m-4 mb-6 shadow-2xl" : "p-0"
            )}>
                {bannerUrl && (
                    <>
                        <div className="absolute inset-0 z-0">
                            <img src={bannerUrl} alt="Banner" className="w-full h-full object-cover" />
                            <div className="absolute inset-0 bg-slate-900/40 backdrop-blur-[2px]" />
                        </div>
                    </>
                )}

                <div className="relative z-10 space-y-10">
                    {/* Welcome Header */}
                    <div className="flex justify-between gap-4">
                        <div>
                            <h1 className={cn(
                                "text-4xl font-black uppercase tracking-tight transition-colors",
                                bannerUrl ? "text-white" : "text-slate-900 dark:text-white"
                            )}>
                                {t('welcome', { name: hostProfile?.user?.name || user.name })}
                            </h1>
                            <p className={cn(
                                "font-medium italic transition-colors",
                                bannerUrl ? "text-slate-100/80" : "text-slate-500 dark:text-slate-400"
                            )}>
                                {t('subtitle')}
                            </p>
                        </div>
                        <div className="flex gap-3">
                            <Link
                                href={`/${locale}/dashboard/create`}
                                className="bg-indigo-600 text-white px-8 py-3 rounded-2xl font-black uppercase text-xs tracking-widest hover:bg-indigo-700 transition-all shadow-lg active:scale-95 flex items-center gap-2"
                            >
                                <Plus size={16} /> {t('createBtn')}
                            </Link>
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
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                <div className="lg:col-span-2 space-y-6">
                    <div className="bg-white dark:bg-slate-900 p-8 rounded-[2.5rem] shadow-sm border border-slate-100 dark:border-slate-800 transition-colors">
                        <h2 className="text-xs font-black uppercase tracking-widest text-slate-400 mb-6">{t('hostInfo')}</h2>
                        <div className="flex flex-col md:flex-row gap-8 items-start">
                            {hostProfile?.logo && (
                                <div className="w-24 h-24 rounded-3xl overflow-hidden border-2 border-slate-100 shadow-sm shrink-0">
                                    <img src={`/api/host/image?type=logo&userId=${user.id}&t=${Date.now()}`} alt="Logo" className="w-full h-full object-cover" />
                                </div>
                            )}
                            <div className="space-y-4 flex-1">
                                <div>
                                    <p className="text-[10px] font-black uppercase text-slate-400 tracking-tighter mb-0.5">{t('businessName')}</p>
                                    <p className="text-xl font-bold text-slate-900 dark:text-white transition-colors">{hostProfile?.user?.name || user.name}</p>
                                </div>
                                <div>
                                    <p className="text-[10px] font-black uppercase text-slate-400 tracking-tighter mb-0.5">{t('contactEmail')}</p>
                                    <p className="font-bold text-slate-600 dark:text-slate-300 transition-colors">{user.email}</p>
                                </div>
                                {hostProfile?.phone && (
                                    <div>
                                        <p className="text-[10px] font-black uppercase text-slate-400 tracking-tighter mb-0.5">{t('phone')}</p>
                                        <p className="font-bold text-slate-600 dark:text-slate-300 transition-colors">{hostProfile.phone}</p>
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                </div>

                {/* Quick Actions / Info */}
                <div className="space-y-6">
                    <div className="bg-indigo-50 dark:bg-indigo-900/20 border border-indigo-100 dark:border-indigo-800 p-6 rounded-[2.5rem] transition-colors">
                        <h3 className="text-indigo-900 dark:text-indigo-400 font-black uppercase text-xs tracking-widest mb-2 flex items-center gap-2 transition-colors">
                            {t('subscription')} <ExternalLink size={14} />
                        </h3>
                        <p className="text-indigo-600 dark:text-indigo-300 font-bold transition-colors">{t('standardPlan')}</p>
                        <p className="text-[10px] text-indigo-400 dark:text-indigo-500 font-bold uppercase mt-1 transition-colors">{t('renewal')}: 04/01/2026</p>
                    </div>
                </div>
            </div>
        </div>
    );
}

function StatCard({ icon: Icon, label, value, color, isGlass }: { icon: any, label: string, value: string, color: string, isGlass?: boolean }) {
    const colorClasses: any = {
        indigo: "bg-indigo-50 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-400 border-indigo-100 dark:border-indigo-800",
        pink: "bg-pink-50 dark:bg-pink-900/30 text-pink-600 dark:text-pink-400 border-pink-100 dark:border-pink-800",
        emerald: "bg-emerald-50 dark:bg-emerald-900/30 text-emerald-600 dark:text-emerald-400 border-emerald-100 dark:border-emerald-800",
    };

    return (
        <div className={cn(
            "p-8 rounded-[2.5rem] shadow-sm border transition-all duration-300 flex items-center gap-6",
            isGlass
                ? "bg-white/10 dark:bg-slate-900/20 backdrop-blur-xl border-white/20 dark:border-slate-800/40 hover:bg-white/20 dark:hover:bg-slate-900/30"
                : "bg-white dark:bg-slate-900 border-slate-100 dark:border-slate-800 hover:shadow-md dark:hover:shadow-indigo-900/10"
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

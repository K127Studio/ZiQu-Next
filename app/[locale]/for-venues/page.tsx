'use client';

import { useTranslations } from 'next-intl';
import { Link } from "@/lib/navigation";
import {
    TrendingUp,
    FileX,
    Wallet,
    Cpu,
    Gamepad2,
    ArrowRight,
    CheckCircle2,
    Zap,
    Star,
    Sparkles,
    Users,
    Clock,
    ShoppingCart,
    BarChart3,
    Calculator as CalculatorIcon
} from "lucide-react";
import Navbar from "@/components/marketing/Navbar";
import Hero from "@/components/marketing/Hero";

export default function WhyZiQuPage() {
    const t = useTranslations("WhyZiQu");
    const tL = useTranslations("Landing");

    const features = [
        { id: 'value', icon: TrendingUp, color: 'text-emerald-500', bg: 'bg-emerald-500', num: '01' },
        { id: 'immersive', icon: Gamepad2, color: 'text-custom-yellow', bg: 'bg-custom-yellow', num: '02' },
        { id: 'noPaper', icon: FileX, color: 'text-custom-pink', bg: 'bg-custom-pink', num: '03' },
        { id: 'affordable', icon: Wallet, color: 'text-custom-cyan', bg: 'bg-custom-cyan', num: '04' },
        { id: 'aiPower', icon: Cpu, color: 'text-custom-purple', bg: 'bg-custom-purple', num: '05', isPremium: true },
    ];

    const stats = [
        { value: '+40%', labelKey: 'stats.footfall', color: 'from-custom-purple to-custom-pink', icon: Users },
        { value: '×2', labelKey: 'stats.dwellTime', color: 'from-custom-cyan to-emerald-500', icon: Clock },
        { value: '+25%', labelKey: 'stats.revenue', color: 'from-custom-pink to-custom-yellow', icon: ShoppingCart },
        { value: '70%', labelKey: 'stats.loyalty', color: 'from-emerald-500 to-custom-purple', icon: BarChart3 },
    ];

    return (
        <main className="min-h-screen bg-custom-cream dark:bg-custom-dark transition-colors duration-500 overflow-hidden font-sans selection:bg-custom-purple selection:text-white relative">

            <Navbar variant="absolute" page="venues" />

            <Hero pt="pt-32 md:pt-40">
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-16 items-center text-left">
                    {/* Left: Text */}
                    <div className="animate-in fade-in slide-in-from-bottom-8 duration-700">
                        <div className="inline-flex items-center gap-2 bg-custom-purple/10 dark:bg-custom-purple/20 px-4 py-1.5 rounded-full mb-8">
                            <Sparkles className="text-custom-purple" size={14} />
                            <span className="text-[10px] font-black uppercase tracking-widest text-custom-purple dark:text-custom-cyan">{t('badge')}</span>
                        </div>
                        <h1 className="text-6xl md:text-7xl font-black text-custom-dark dark:text-white uppercase tracking-tighter leading-[0.85] mb-8">
                            {t('title')}
                        </h1>
                        <p className="text-lg text-custom-dark/60 dark:text-custom-cream/60 font-medium leading-relaxed mb-10 max-w-lg">
                            {t('subtitle')}
                        </p>
                        <div className="flex flex-wrap gap-4">
                            <Link href="/login" className="inline-flex items-center gap-3 bg-custom-dark dark:bg-white text-white dark:text-custom-dark px-8 py-4 rounded-3xl font-black uppercase text-xs tracking-widest hover:bg-custom-purple dark:hover:bg-custom-purple dark:hover:text-white transition-all shadow-2xl shadow-black/10 active:scale-95 group">
                                {t('cta')}
                                <ArrowRight className="group-hover:translate-x-1 transition-transform" size={16} />
                            </Link>
                            <Link href="/plans" className="inline-flex items-center gap-2 text-custom-dark/60 dark:text-custom-cream/60 px-8 py-4 rounded-3xl font-black uppercase text-xs tracking-widest border border-custom-dark/10 dark:border-custom-cream/10 hover:border-custom-purple/40 hover:text-custom-purple transition-all">
                                {t('viewPlansBtn')}
                            </Link>
                        </div>
                    </div>

                    {/* Right: Stat Pills */}
                    <div className="grid grid-cols-2 gap-4 animate-in fade-in slide-in-from-bottom-8 duration-700 delay-150">
                        {stats.map((stat, i) => (
                            <div
                                key={i}
                                className="relative overflow-hidden bg-white/60 dark:bg-custom-dark/60 rounded-3xl p-6 border border-custom-dark/10 dark:border-custom-cream/10 backdrop-blur-sm group hover:-translate-y-1 transition-all duration-1000 hover:shadow-xl"
                            >
                                <div className={`absolute top-0 right-0 w-24 h-24 bg-linear-to-br ${stat.color} opacity-10 rounded-full translate-x-6 -translate-y-6 group-hover:opacity-80 duration-1000 transition-opacity`} />
                                <stat.icon className="text-custom-dark/30 dark:text-custom-cream/30 mb-3" size={20} />
                                <div className={`text-4xl font-black bg-linear-to-r ${stat.color} bg-clip-text text-transparent tracking-tighter mb-1`}>
                                    {stat.value}
                                </div>
                                <div className="text-[10px] font-black uppercase tracking-widest text-custom-dark/40 dark:text-custom-cream/40">
                                    {t(stat.labelKey)}
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            </Hero>

            {/* ─── FEATURE LIST ─── */}
            <section className="bg-white/30 dark:bg-custom-dark/30 backdrop-blur-sm border-b border-custom-dark/5 dark:border-custom-cream/5 mt-64">
                <div className="max-w-7xl mx-auto px-6 py-24">
                    <div className="mb-16 text-center">
                        <h2 className="text-5xl font-black text-custom-dark dark:text-white uppercase tracking-tighter">
                            {t('featuresTitle')} <span className="text-transparent bg-clip-text bg-linear-to-r from-custom-purple to-custom-pink">{t('featuresHighlight')}</span>
                        </h2>
                    </div>
                    <div className="space-y-6">
                        {features.map((f, i) => (
                            <div
                                key={f.id}
                                className="group flex flex-col md:flex-row items-start md:items-center gap-8 bg-white/60 dark:bg-custom-dark/40 rounded-3xl p-8 border border-custom-dark/5 dark:border-custom-cream/5 hover:border-custom-purple/30 transition-all duration-300 hover:-translate-y-0.5 hover:shadow-xl"
                            >
                                {/* Icon */}
                                <div className={`shrink-0 w-14 h-14 ${f.bg}/10 rounded-2xl flex items-center justify-center group-hover:scale-110 group-hover:${f.bg}/20 transition-all duration-500 ${f.color}`}>
                                    <f.icon size={28} />
                                </div>
                                {/* Content */}
                                <div className="flex-1">
                                    <div className="flex items-center gap-3 mb-2 flex-wrap">
                                        <h3 className={`text-2xl font-black text-custom-dark dark:text-white uppercase tracking-tight`}>
                                            {t(`sections.${f.id}.title`)}
                                        </h3>
                                        {f.isPremium && (
                                            <span className="bg-custom-purple text-white text-[8px] font-black uppercase px-2.5 py-1 rounded-full tracking-widest shadow-md shadow-custom-purple/30">
                                                ✦ Ultimate AI
                                            </span>
                                        )}
                                    </div>
                                    <p className="text-custom-dark/60 dark:text-custom-cream/60 font-medium leading-relaxed max-w-2xl">
                                        {t(`sections.${f.id}.desc`)}
                                    </p>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            </section>

            {/* ─── CALCULATOR CTA ─── */}
            <section className="py-24 px-6 relative overflow-hidden">
                <div className="max-w-7xl mx-auto">
                    <div className="relative group">
                        {/* Decorative background effects */}
                        <div className="absolute -inset-1 bg-linear-to-r from-custom-purple to-custom-cyan rounded-[3rem] blur-xl opacity-20 group-hover:opacity-40 transition-opacity duration-1000" />

                        <div className="relative bg-white dark:bg-custom-dark rounded-[2.8rem] p-12 md:p-20 border border-custom-dark/5 dark:border-white/5 overflow-hidden shadow-2xl">
                            {/* Large background icon */}
                            <div className="absolute -right-24 -bottom-24 text-custom-dark/5 dark:text-white/5 select-none pointer-events-none transition-transform duration-700 group-hover:scale-110 group-hover:-rotate-12">
                                <CalculatorIcon size={480} strokeWidth={0.5} />
                            </div>

                            <div className="relative z-10 grid lg:grid-cols-2 gap-12 items-center text-left">
                                <div className="animate-in fade-in slide-in-from-left-8 duration-700">
                                    <div className="w-16 h-16 bg-linear-to-br from-custom-purple to-custom-cyan rounded-2xl flex items-center justify-center shadow-xl shadow-custom-purple/20 mb-8 group-hover:scale-110 transition-transform">
                                        <CalculatorIcon className="text-white" size={28} strokeWidth={2.5} />
                                    </div>
                                    <h2 className="text-4xl md:text-6xl font-black text-custom-dark dark:text-white uppercase tracking-tighter leading-[0.9] mb-6">
                                        {t('calculatorCTA.title')}
                                    </h2>
                                    <p className="text-xl text-custom-dark/60 dark:text-custom-cream/60 font-medium max-w-xl leading-relaxed">
                                        {t('calculatorCTA.desc')}
                                    </p>
                                </div>

                                <div className="flex justify-center lg:justify-end animate-in fade-in slide-in-from-right-8 duration-700">
                                    <Link
                                        href="/calculator"
                                        className="inline-flex items-center gap-4 bg-linear-to-r from-custom-purple to-custom-cyan text-white px-12 py-6 rounded-[2.5rem] font-black uppercase text-sm tracking-widest hover:shadow-2xl hover:shadow-custom-purple/40 hover:-translate-y-1 transition-all active:scale-95 group/btn"
                                    >
                                        {t('calculatorCTA.btn')}
                                        <ArrowRight className="group-hover/btn:translate-x-2 transition-transform" size={20} strokeWidth={3} />
                                    </Link>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            {/* ─── INDUSTRY DATA ─── */}
            <section className="max-w-7xl mx-auto px-6 py-32">
                {/* Section Header */}
                <div className="mb-16 flex flex-col md:flex-row md:items-end justify-between gap-8">
                    <div>
                        <div className="inline-flex items-center gap-2 bg-emerald-500/10 px-4 py-1.5 rounded-full mb-5">
                            <span className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse" />
                            <span className="text-[10px] font-black uppercase tracking-widest text-emerald-600 dark:text-emerald-400">{t('dataBadge')}</span>
                        </div>
                        <h2 className="text-5xl md:text-6xl font-black text-custom-dark dark:text-white uppercase tracking-tighter leading-none">
                            {t('data.title')}
                        </h2>
                    </div>
                    <p className="text-base text-custom-dark/40 dark:text-custom-cream/40 font-medium italic max-w-sm">
                        {t('data.intro')}
                    </p>
                </div>

                {/* Stats Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                    {[
                        { val: t('data.footfall.traffic'), labelKey: 'footfallLabels.traffic', desc: t('data.footfall.trafficDesc'), accent: 'border-custom-purple', num: 'text-custom-purple', bg: 'bg-custom-purple/5 dark:bg-custom-purple/10' },
                        { val: t('data.footfall.dwell'), labelKey: 'footfallLabels.dwell', desc: t('data.footfall.dwellDesc'), accent: 'border-custom-cyan', num: 'text-custom-cyan', bg: 'bg-custom-cyan/5 dark:bg-custom-cyan/10' },
                        { val: t('data.footfall.loyalty'), labelKey: 'footfallLabels.loyalty', desc: t('data.footfall.loyaltyDesc'), accent: 'border-custom-pink', num: 'text-custom-pink', bg: 'bg-custom-pink/5 dark:bg-custom-pink/10' },
                        { val: t('data.consumption.totalIncrease'), labelKey: 'consumptionLabels.total', desc: t('data.consumption.totalIncreaseDesc'), accent: 'border-emerald-500', num: 'text-emerald-500', bg: 'bg-emerald-500/5 dark:bg-emerald-500/10' },
                        { val: t('data.consumption.drinks'), labelKey: 'consumptionLabels.drinks', desc: t('data.consumption.drinksDesc'), accent: 'border-custom-yellow', num: 'text-custom-yellow', bg: 'bg-custom-yellow/5 dark:bg-custom-yellow/10' },
                        { val: t('data.consumption.avgCheck'), labelKey: 'consumptionLabels.avgCheck', desc: t('data.consumption.avgCheckDesc'), accent: 'border-custom-purple', num: 'text-custom-purple', bg: 'bg-custom-purple/5 dark:bg-custom-purple/10' },
                    ].map((item, i) => (
                        <div
                            key={i}
                            className={`group relative rounded-3xl p-8 border-2 ${item.accent} ${item.bg} backdrop-blur-sm hover:-translate-y-1 transition-all duration-300 hover:shadow-xl overflow-hidden`}
                        >
                            {/* Big number */}
                            <div className={`text-2xl md:text-5xl font-black tracking-tighter leading-none mb-5 ${item.num} group-hover:scale-105 transition-transform origin-left`}>
                                {item.val}
                            </div>
                            {/* Divider */}
                            <div className={`w-10 h-0.5 ${item.accent.replace('border-', 'bg-')} mb-4 opacity-60`} />
                            {/* Label */}
                            <div className="text-[10px] font-black uppercase tracking-widest text-custom-dark dark:text-white mb-2">
                                {t(item.labelKey)}
                            </div>
                            {/* Desc */}
                            <p className="text-sm text-custom-dark/50 dark:text-custom-cream/50 font-medium leading-relaxed">
                                {item.desc}
                            </p>
                        </div>
                    ))}
                </div>
            </section>

            {/* ─── FINAL CTA ─── */}
            <section className="max-w-7xl mx-auto px-6 pb-32">
                <div className="relative rounded-[3rem] overflow-hidden bg-custom-dark dark:bg-white p-16 md:p-24 text-center">
                    {/* Background decoration */}
                    <div className="absolute inset-0 bg-linear-to-br from-custom-purple/20 via-transparent to-custom-cyan/20" />
                    <div className="absolute -top-1/2 -left-1/4 w-full h-full bg-custom-purple/10 rounded-full blur-[120px]" />
                    <div className="absolute -bottom-1/2 -right-1/4 w-full h-full bg-custom-cyan/10 rounded-full blur-[120px]" />

                    <div className="relative z-10">
                        <div className="flex justify-center mb-8">
                            <div className="flex gap-1">
                                {[...Array(5)].map((_, i) => (
                                    <Star key={i} className="text-custom-yellow" size={24} fill="currentColor" />
                                ))}
                            </div>
                        </div>
                        <h2 className="text-5xl md:text-7xl font-black text-white dark:text-custom-dark uppercase tracking-tighter mb-6 leading-none">
                            {t('cta2.headline')}<br /><span className="text-custom-purple dark:text-custom-purple">{t('cta2.headlineHighlight')}</span>
                        </h2>
                        <p className="text-lg text-white/60 dark:text-custom-dark/60 font-medium mb-12 max-w-lg mx-auto">
                            {t('cta2.desc')}
                        </p>
                        <div className="flex flex-col sm:flex-row gap-4 justify-center">
                            <Link href="/login" className="inline-flex items-center justify-center gap-3 bg-white dark:bg-custom-dark text-custom-dark dark:text-white px-10 py-5 rounded-3xl font-black uppercase text-xs tracking-widest hover:bg-custom-purple hover:text-white dark:hover:bg-custom-purple dark:hover:text-white transition-all shadow-2xl active:scale-95 group">
                                {t('cta2.startFree')}
                                <Zap className="group-hover:animate-bounce" size={16} fill="currentColor" />
                            </Link>
                            <Link href="/plans" className="inline-flex items-center justify-center gap-3 bg-white/10 dark:bg-black/10 text-white dark:text-custom-dark px-10 py-5 rounded-3xl font-black uppercase text-xs tracking-widest hover:bg-white/20 transition-all border border-white/20 dark:border-black/20">
                                {t('cta2.viewPlans')}
                                <ArrowRight size={16} />
                            </Link>
                        </div>

                        <div className="mt-12 flex flex-wrap justify-center gap-8 text-white/40 dark:text-custom-dark/40">
                            {[
                                { icon: CheckCircle2, labelKey: 'cta2.guarantee1' },
                                { icon: CheckCircle2, labelKey: 'cta2.guarantee2' },
                                { icon: CheckCircle2, labelKey: 'cta2.guarantee3' },
                            ].map((item, i) => (
                                <div key={i} className="flex items-center gap-2 text-[10px] font-black uppercase tracking-widest">
                                    <item.icon size={14} className="text-emerald-500" />
                                    {t(item.labelKey)}
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            </section>


            {/* Footer */}
            <footer className="relative z-10 border-t border-custom-dark/5 dark:border-custom-cream/5 py-12 text-center">
                <p className="text-custom-dark/20 dark:text-custom-cream/20 text-[10px] font-black uppercase tracking-widest">
                    ZiQu 2026 — {tL('footer')}
                </p>
            </footer>
        </main>
    );
}

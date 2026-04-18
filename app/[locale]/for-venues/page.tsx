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
    Users,
    Clock,
    ShoppingCart,
    BarChart3,
    Calculator as CalculatorIcon
} from "lucide-react";
import Navbar from "@/components/layout/Navbar";
import Hero from "@/components/layout/Hero";
import Footer from "@/components/layout/Foooter";
import ActionButton from '@/components/guest/action-button';
import { AuraCard } from '@/components/special-effects/aura-card';

export default function ForVenuesPage() {
    const t = useTranslations("ForVenues");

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

            <Navbar variant="absolute" page="for-venues" />

            <Hero pt="pt-32 md:pt-40"
                bgImage="/images/for-venues/bg-light.png"
                darkModeBgImage="/images/for-venues/bg-dark.png"
            >
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-16 items-center text-left">
                    {/* Left: Text - Forzato a 1 secondo con opacità pura */}
                    <div className="animate-in fade-in fill-mode-both duration-1000 ease-in-out">

                        <h1 className="text-6xl md:text-7xl font-black text-custom-dark dark:text-custom-cream uppercase tracking-tighter leading-[0.85] mb-8">
                            {t('title')}
                        </h1>
                        <p className="text-lg text-custom-dark/60 dark:text-custom-cream/60 font-medium leading-relaxed mb-10 max-w-lg">
                            {t('subtitle')}
                        </p>
                        <div className="flex flex-wrap gap-4">
                            <ActionButton href="/sign-in" variant="primary" icon={ArrowRight}>
                                {t('cta')}
                            </ActionButton>
                            <ActionButton href="/plans" variant="secondary">
                                {t('viewPlansBtn')}
                            </ActionButton>
                        </div>
                    </div>

                    {/* Right: Stat Pills - Fade-in con delay leggermente più lungo per l'effetto "rivelazione" */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 animate-in fade-in fill-mode-both duration-1000 delay-500 ease-in-out">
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
            <section className="backdrop-blur-sm border-b border-custom-dark/5 dark:border-custom-cream/5 mt-16 md:mt-32 lg:mt-64">
                <div className="max-w-7xl mx-auto px-6 py-24">
                    <div className="mb-16 text-center">
                        <h2 className="text-5xl font-black text-custom-dark dark:text-custom-cream uppercase tracking-tighter">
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
                                        <h3 className={`text-2xl font-black text-custom-dark dark:text-custom-cream uppercase tracking-tight`}>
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

            <section className="py-48 px-6  relative overflow-hidden">
                <div className="max-w-7xl mx-auto flex justify-center">

                    {/* ─── ECCO LA TUA NUOVA AURA CARD ─── */}
                    <AuraCard
                        containerClassName="w-full"
                        className="p-8 sm:p-12 md:p-20 bg-custom-cream/80 dark:bg-custom-dark/80 backdrop-blur-xl backdrop-saturate-50 backdrop-contrast-75"

                        // 🎨 I tuoi colori (puoi usare HEX o var CSS)
                        colors={['var(--color-custom-purple)', 'var(--color-custom-cyan)', '#fb64b6']}

                        // 🌪 Animazioni base
                        spinSpeed={4}
                        pulseSpeed={12}

                        // ☀️ Creste Solari e Organicità
                        waveIntensity={20} // Alzalo per onde più folli, abbassalo per onde più dolci
                        waveSpeed={4}      // Velocità di "ebollizione" del plasma
                        randomness={0.2}   // Movimento irregolare (non meccanico)
                    >
                        {/* IL CONTENUTO DELLA CARD RIMANE IDENTICO A PRIMA! */}
                        {/* Large background icon */}
                        <div className="absolute -right-24 -bottom-24 text-custom-dark/5 dark:text-white/5 select-none pointer-events-none transition-transform duration-700 group-hover:scale-110 group-hover:-rotate-12">
                            <CalculatorIcon size={480} strokeWidth={0.5} />
                        </div>

                        <div className="relative z-10 grid lg:grid-cols-2 gap-12 items-end text-left">
                            <div className="animate-in fade-in slide-in-from-left-8 duration-700">

                                <h2 className="mt-16 text-4xl md:text-6xl font-black text-custom-dark dark:text-custom-cream uppercase tracking-tighter leading-[0.9] mb-6">
                                    {t('calculatorCTA.title')}
                                </h2>
                                <p className="text-xl text-custom-dark/60 dark:text-custom-cream/60 font-medium max-w-xl leading-relaxed">
                                    {t('calculatorCTA.desc')}
                                </p>
                            </div>

                            <div className="flex justify-center lg:justify-end animate-in fade-in slide-in-from-right-8 duration-700">
                                <ActionButton href="/calculator" variant="gradient" size="lg" icon={ArrowRight}>
                                    {t('calculatorCTA.btn')}
                                </ActionButton>
                            </div>
                        </div>
                    </AuraCard>

                </div>
            </section>




            <Footer />
        </main>
    );
}

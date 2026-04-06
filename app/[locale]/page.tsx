import { useTranslations } from 'next-intl';
import { Link } from "@/lib/navigation";
import { ArrowRight, Zap, Rocket, Star } from "lucide-react";
import Navbar from "@/components/layout/Navbar";
import Hero from "@/components/layout/Hero";
import Footer from "@/components/layout/Foooter";
import ActionButton from '@/components/guest/action-button';

export default function Home() {
  const t = useTranslations("Home");
  const tL = useTranslations("Landing");

  return (
    <main className="min-h-screen bg-custom-cream dark:bg-custom-dark transition-colors duration-500 overflow-hidden relative selection:bg-custom-purple selection:text-white font-sans">
      <Navbar variant="absolute" page="home" />

      <Hero pt="pt-40 md:pt-48">
        <div className="inline-flex items-center gap-2 bg-custom-purple/10 dark:bg-custom-purple/20 px-6 py-2 rounded-full mb-10 animate-bounce">
          <span className="text-[10px] font-black uppercase tracking-widest text-custom-purple dark:text-custom-cyan">
            {tL("brandSubtitle")}
          </span>
        </div>

        <h1 className="text-7xl md:text-9xl font-black text-custom-dark dark:text-white uppercase tracking-tight mb-8 leading-[0.9] transition-colors">
          {t("title").split(' ').map((word: string, i: number) => (
            <span key={i} className={i % 2 !== 0 ? "text-transparent bg-clip-text bg-linear-to-r from-custom-purple to-custom-cyan" : ""}>
              {word}{' '}
            </span>
          ))}
        </h1>

        <p className="max-w-2xl mx-auto text-lg md:text-xl text-custom-dark/60 dark:text-custom-cream/60 font-medium italic mb-12 leading-relaxed px-4 transition-colors">
          {t("subtitle")}
        </p>

        <div className="flex flex-col md:flex-row items-center justify-center gap-6">
          <Link
            href="/dashboard"
            className="group w-full md:w-auto bg-custom-dark dark:bg-custom-cream text-white dark:text-custom-dark px-12 py-5 rounded-4xl font-black uppercase text-sm tracking-[0.2em] hover:scale-105 hover:rotate-1 active:scale-95 transition-all duration-500 shadow-2xl shadow-custom-purple/20 flex items-center justify-center gap-4"
          >
            {t("getStarted")}
            <ArrowRight className="group-hover:translate-x-2 transition-transform" />
          </Link>
        </div>
      </Hero>

      {/* Features Preview */}
      <div className="mt-32 px-6 grid grid-cols-1 lg:grid-cols-3 gap-8 max-w-7xl mx-auto">
        {[
          { icon: Zap, color: "text-custom-purple", key: "ultraFast" },
          { icon: Rocket, color: "text-custom-cyan", key: "easySetup" },
          { icon: Star, color: "text-custom-yellow", key: "interactive" }
        ].map((feature, idx) => (
          <div key={idx} className="group bg-white/40 dark:bg-custom-dark/40 p-10 rounded-[3rem] border border-custom-dark/10 dark:border-custom-cream/10 backdrop-blur-sm hover:border-custom-purple/50 transition-all duration-500 text-left hover:-translate-y-2">
            <div className={`w-14 h-14 bg-custom-cream dark:bg-custom-dark rounded-2xl flex items-center justify-center mb-6 group-hover:scale-110 group-hover:rotate-6 transition-all duration-500 ${feature.color}`}>
              <feature.icon size={28} strokeWidth={2.5} />
            </div>
            <h3 className="text-2xl font-black text-custom-dark dark:text-white uppercase mb-3">
              {tL(`features.${feature.key}.title`)}
            </h3>
            <p className="text-custom-dark/60 dark:text-custom-cream/60 font-medium italic leading-relaxed">
              {tL(`features.${feature.key}.desc`)}
            </p>
          </div>
        ))}
      </div>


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


      <Footer />
    </main>
  );
}

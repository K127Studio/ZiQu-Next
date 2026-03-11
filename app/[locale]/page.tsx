import { useTranslations } from 'next-intl';
import { Link } from "@/lib/navigation";
import { ArrowRight, Gamepad2, Trophy, Clock, CheckCircle2, Zap, Rocket, Star } from "lucide-react";

export default function Home() {
  const t = useTranslations("Home");
  const tL = useTranslations("Landing");

  return (
    <main className="min-h-screen bg-custom-cream dark:bg-custom-dark transition-colors duration-500 overflow-hidden relative selection:bg-custom-purple selection:text-white font-sans">
      {/* Dynamic Background Elements */}
      <div className="absolute top-0 left-0 w-full h-full overflow-hidden pointer-events-none">
        <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-custom-purple/10 dark:bg-custom-purple/10 rounded-full blur-[120px] animate-pulse" />
        <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-custom-cyan/10 dark:bg-custom-cyan/10 rounded-full blur-[120px] animate-pulse delay-700" />
      </div>

      {/* Navigation */}
      <nav className="relative z-10 max-w-7xl mx-auto px-6 py-8 flex justify-between items-center">
        <div className="flex items-center gap-3 group px-4 py-2 bg-white/20 dark:bg-custom-dark/20 backdrop-blur-xl rounded-2xl border border-custom-dark/10 dark:border-custom-cream/10 transition-all hover:border-custom-purple/50">
          <div className="w-10 h-10 bg-linear-to-br from-custom-purple to-custom-pink rounded-xl flex items-center justify-center shadow-lg shadow-custom-purple/20 group-hover:scale-110 group-hover:rotate-3 transition-all duration-500">
            <Trophy className="text-white" size={20} strokeWidth={2.5} />
          </div>
          <span className="text-2xl font-black text-custom-dark dark:text-white uppercase tracking-tighter">ZiQu</span>
        </div>
        <Link
          href="/login"
          className="bg-white dark:bg-custom-dark text-custom-dark dark:text-white px-8 py-3 rounded-2xl font-black uppercase text-xs tracking-widest hover:bg-custom-dark hover:text-white dark:hover:bg-white dark:hover:text-custom-dark transition-all duration-500 shadow-xl shadow-custom-dark/5 dark:shadow-none border border-custom-dark/10 dark:border-custom-cream/10"
        >
          {t("login")}
        </Link>
      </nav>

      {/* Hero Section */}
      <section className="relative z-10 max-w-7xl mx-auto px-6 pt-20 pb-32 text-center">
        <div className="inline-flex items-center gap-2 bg-custom-purple/10 dark:bg-custom-purple/20 px-6 py-2 rounded-full mb-10 animate-bounce">
          <span className="text-[10px] font-black uppercase tracking-widest text-custom-purple dark:text-custom-cyan">
            {tL("brandSubtitle")}
          </span>
        </div>

        <h1 className="text-7xl md:text-9xl font-black text-custom-dark dark:text-white uppercase tracking-tight mb-8 leading-[0.9] transition-colors">
          {t("title").split(' ').map((word, i) => (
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

        {/* Features Preview */}
        <div className="mt-32 grid grid-cols-1 md:grid-cols-3 gap-8">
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
      </section>

      {/* Footer */}
      <footer className="relative z-10 max-w-7xl mx-auto px-6 py-12 border-t border-custom-dark/10 dark:border-custom-cream/10 text-center">
        <p className="text-custom-dark/30 dark:text-custom-cream/30 text-[10px] font-black uppercase tracking-widest transition-colors">
          {tL("footer")}
        </p>
      </footer>
    </main>
  );
}

import { useTranslations } from 'next-intl';
import { Gamepad2, AlertTriangle, Home } from 'lucide-react';
import { Link } from '@/lib/navigation';
import Navbar from '@/components/layout/Navbar';
import Footer from '@/components/layout/Foooter';
import Hero from '@/components/layout/Hero';

export default function NotFoundPage() {
    const t = useTranslations('NotFound');

    return (
        <main className="min-h-screen bg-custom-cream dark:bg-custom-dark transition-colors duration-500 overflow-hidden relative selection:bg-custom-purple selection:text-white font-sans flex flex-col justify-between">
            <Navbar variant="absolute" />

            <Hero pt="pt-32 md:pt-40"
                bgImage="/images/not-found/bg-light.png"
                darkModeBgImage="/images/not-found/bg-dark.png"
            >
                <div className="z-10 flex flex-col items-center text-center space-y-6 md:space-y-8 max-w-2xl mx-auto animate-in zoom-in duration-700 relative">
                    {/* Background floating elements within Hero */}


                    <div className="w-full relative z-10 flex flex-col items-center justify-center px-4">
                        <h1 className="text-[10rem] md:text-[14rem] font-black text-custom-dark dark:text-custom-cream uppercase tracking-tighter leading-none mix-blend-overlay opacity-90 drop-shadow-2xl mb-2 hover:scale-105 transition-transform duration-700">
                            404
                        </h1>
                        <h2 className="text-2xl md:text-4xl font-black uppercase text-custom-dark dark:text-custom-cream tracking-tight mb-4 drop-shadow-lg">
                            {t('title')}
                        </h2>
                        <p className="text-custom-dark/80 dark:text-custom-cream/80 font-medium italic text-lg md:text-xl max-w-lg mb-10 drop-shadow-md">
                            {t('subtitle')}
                        </p>

                        <Link
                            href="/"
                            className="bg-custom-pink text-white w-full md:w-auto md:px-12 py-5 rounded-2xl font-black uppercase text-sm md:text-base tracking-widest hover:bg-custom-cyan transition-all active:scale-95 flex items-center justify-center gap-3 shadow-[0_0_20px_rgba(251,100,182,0.4)] hover:shadow-[0_0_20px_rgba(45,212,191,0.6)] mx-auto"
                        >
                            <Home size={20} />
                            {t('backHome')}
                        </Link>
                    </div>
                </div>
       
            </Hero>

            <div className="my-48">

            </div>
            <Footer />
        </main>
    );
}

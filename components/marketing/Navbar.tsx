'use client';

import { useTranslations } from 'next-intl';
import { Link } from "@/lib/navigation";
import { Trophy } from "lucide-react";

import Simple from '../darkModeSwitch/Simple';

interface NavbarProps {
    variant?: 'absolute' | 'sticky';
    page?: 'home' | 'venues' | 'calculator';
}

export default function Navbar({ variant = 'absolute', page = 'home' }: NavbarProps) {
    const t = useTranslations("Home");
    const tL = useTranslations("Landing");
    const tW = useTranslations("WhyZiQu");
    const tC = useTranslations("Calculator");

    const navClasses = variant === 'absolute' 
        ? "absolute top-0 inset-x-0 z-50" 
        : "sticky top-0 z-50 bg-custom-cream/80 dark:bg-custom-dark/80 backdrop-blur-xl border-b border-custom-dark/5 dark:border-custom-cream/5";

    return (
        <nav className={navClasses}>
            <div className="max-w-7xl mx-auto px-6 py-6 flex justify-between items-center">
                <Link href="/" className="flex items-center gap-3 group">
                    <span className="text-4xl font-black text-custom-pink font-view dark:text-custom-pink text-stroke-2 text-stroke-custom-dark dark:text-stroke-custom-cream uppercase tracking-tighter transition-transform group-hover:scale-105 active:scale-95">
                        ZiQu
                    </span>
                </Link>

                <div className="flex items-center gap-4 sm:gap-6">
                    <Simple 
                        className="text-custom-dark/60 dark:text-custom-cream/60 hover:text-custom-purple dark:hover:text-custom-cyan transition-colors"
                        duration={750}
                    />
                    {page === 'home' ? (
                        <>
                            <Link
                                href="/for-venues"
                                className="text-custom-dark/40 dark:text-custom-cream/40 px-4 py-2 rounded-xl font-black uppercase text-[10px] tracking-widest hover:text-custom-purple hover:bg-custom-purple/5 transition-all duration-300 hidden sm:block"
                            >
                                {tL("whyLink")}
                            </Link>
                            <Link
                                href="/login"
                                className="bg-white dark:bg-custom-dark text-custom-dark dark:text-white px-8 py-3 rounded-2xl font-black uppercase text-xs tracking-widest hover:bg-custom-dark hover:text-white dark:hover:bg-white dark:hover:text-custom-dark transition-all duration-500 shadow-xl shadow-custom-dark/5 dark:shadow-none border border-custom-dark/10 dark:border-custom-cream/10 active:scale-95"
                            >
                                {t("login")}
                            </Link>
                        </>
                    ) : page === 'venues' ? (
                        <>
                            <Link 
                                href="/plans" 
                                className="text-[10px] font-black uppercase tracking-widest text-custom-dark/50 dark:text-custom-cream/50 px-4 py-2 rounded-xl hover:text-custom-purple transition-colors hidden sm:block"
                            >
                                {tW('navPlans')}
                            </Link>
                            <Link 
                                href="/login" 
                                className="bg-custom-purple text-white px-6 py-2.5 rounded-2xl font-black uppercase text-[10px] tracking-widest hover:bg-custom-pink transition-all shadow-lg shadow-custom-purple/20 active:scale-95"
                            >
                                {tW('startFree')}
                            </Link>
                        </>
                    ) : (
                        <>
                            <Link 
                                href="/for-venues" 
                                className="text-[10px] font-black uppercase tracking-widest text-custom-dark/50 dark:text-custom-cream/50 px-4 py-2 rounded-xl hover:text-custom-purple transition-colors hidden sm:block"
                            >
                                {tC('navBack')}
                            </Link>
                            <Link 
                                href="/login" 
                                className="bg-custom-purple text-white px-6 py-2.5 rounded-2xl font-black uppercase text-[10px] tracking-widest hover:bg-custom-pink transition-all shadow-lg shadow-custom-purple/20 active:scale-95"
                            >
                                {tC('navStart')}
                            </Link>
                        </>
                    )}
                </div>
            </div>
        </nav>
    );
}

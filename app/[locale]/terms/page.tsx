'use client';

import { useTranslations } from 'next-intl';
import { 
    FileCheck, 
    UserCog, 
    ImageOff, 
    CreditCard, 
    Lightbulb, 
    ShieldAlert, 
    PowerOff,
    Mail
} from "lucide-react";
import Navbar from "@/components/layout/Navbar";
import Hero from "@/components/layout/Hero";
import Footer from "@/components/layout/Foooter";
import ActionButton from '@/components/guest/action-button';

export default function TermsOfServicePage() {
    const t = useTranslations("Terms");

    // Variabili d'ambiente
    const companyName = process.env.NEXT_PUBLIC_COMPANY_NAME || "Ziqu";
    const companyAddress = process.env.NEXT_PUBLIC_COMPANY_ADDRESS || "Address not specified";
    const contactEmail = process.env.NEXT_PUBLIC_COMPANY_LEGAL_CONTACT_EMAIL || "customerservice@ziqu.com";

    const termSections = [
        { id: 'acceptance', icon: FileCheck, color: 'text-emerald-500', bg: 'bg-emerald-500' },
        { id: 'account', icon: UserCog, color: 'text-custom-yellow', bg: 'bg-custom-yellow' },
        { id: 'ugc', icon: ImageOff, color: 'text-custom-pink', bg: 'bg-custom-pink' },
        { id: 'subscriptions', icon: CreditCard, color: 'text-custom-cyan', bg: 'bg-custom-cyan' },
        { id: 'intellectualProperty', icon: Lightbulb, color: 'text-custom-purple', bg: 'bg-custom-purple' },
        { id: 'liability', icon: ShieldAlert, color: 'text-emerald-500', bg: 'bg-emerald-500' },
        { id: 'termination', icon: PowerOff, color: 'text-custom-pink', bg: 'bg-custom-pink' },
    ];

    return (
        <main className="min-h-screen bg-custom-cream dark:bg-custom-dark transition-colors duration-500 overflow-hidden font-sans selection:bg-custom-purple selection:text-white relative">
            
            <Navbar variant="absolute" page="terms" />

            <Hero pt="pt-32 md:pt-40">
                <div className="max-w-4xl mx-auto text-center animate-in fade-in fill-mode-both duration-1000 ease-in-out">
                    <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-custom-cream/60 dark:bg-custom-cream/20 text-custom-dark dark:text-custom-cream border border-custom-dark/20 dark:border-custom-cream/20 text-sm font-black uppercase tracking-widest mb-8">
                        {t('badge')}
                    </div>
                    <h1 className="text-5xl md:text-7xl font-black text-custom-dark dark:text-custom-cream uppercase tracking-tighter leading-[0.85] mb-8">
                        {t('title')}
                    </h1>
                    <p className="text-lg text-custom-dark/60 dark:text-custom-cream/60 font-medium leading-relaxed mb-10 max-w-2xl mx-auto">
                        {t('subtitle')}
                    </p>
                </div>
            </Hero>

            {/* ─── TERMS SECTIONS ─── */}
            <section className="backdrop-blur-sm relative z-10 pb-32 pt-16">
                <div className="max-w-7xl mx-auto px-6">
                    <div className="space-y-8">
                        {termSections.map((section) => (
                            <div 
                                key={section.id}
                                className="group flex flex-col md:flex-row items-start gap-8 bg-white/60 dark:bg-custom-dark/40 rounded-3xl p-8 md:p-10 border border-custom-dark/5 dark:border-custom-cream/5 hover:border-custom-purple/30 transition-all duration-300 shadow-sm hover:shadow-xl"
                            >
                                <div className={`shrink-0 w-16 h-16 ${section.bg}/10 rounded-2xl flex items-center justify-center group-hover:scale-110 group-hover:${section.bg}/20 transition-all duration-500 ${section.color}`}>
                                    <section.icon size={32} />
                                </div>
                                <div className="flex-1">
                                    <h2 className="text-2xl md:text-3xl font-black text-custom-dark dark:text-custom-cream uppercase tracking-tight mb-4">
                                        {t(`sections.${section.id}.title`)}
                                    </h2>
                                    <div className="text-custom-dark/70 dark:text-custom-cream/70 font-medium leading-relaxed whitespace-pre-line space-y-4">
                                        {t(`sections.${section.id}.content`, {
                                            companyName: companyName,
                                            companyAddress: companyAddress,
                                            contactEmail: contactEmail
                                        })}
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            </section>

            {/* ─── CONTACT CTA CON EFFETTO HOVER TRANSLATE ─── */}
            <section className="group relative overflow-hidden py-32 px-6 border-t border-custom-dark/5 dark:border-custom-cream/5 bg-white/30 dark:bg-black/20">
                
                {/* Background Blobs con effetto Traslazione Inversa */}
                <div className="absolute inset-0 pointer-events-none z-0 overflow-hidden opacity-30 group-hover:opacity-70 transition-opacity duration-1000 ease-in-out">
                    <div className="absolute bg-custom-purple rounded-full blur-[120px] transition-all duration-1000 ease-in-out
                        top-[-20%] left-[-10%] w-[20%] h-[50%] -rotate-45 saturate-100
                        group-hover:top-[-30%] group-hover:left-[50%] group-hover:w-[60%] group-hover:h-[150%] group-hover:rotate-45 group-hover:saturate-150" 
                    />
                    <div className="absolute bg-custom-cyan rounded-full blur-[120px] transition-all duration-1000 ease-in-out
                        top-[-30%] left-[50%] w-[60%] h-[150%] rotate-45 saturate-100
                        group-hover:top-[-20%] group-hover:left-[-10%] group-hover:w-[20%] group-hover:h-[50%] group-hover:-rotate-45 group-hover:saturate-150" 
                    />
                </div>

                <div className="relative z-10 max-w-3xl mx-auto text-center">
                    <h3 className="text-4xl md:text-5xl font-black text-custom-dark dark:text-custom-cream uppercase tracking-tight mb-6 transition-transform duration-500 group-hover:scale-105">
                        {t('contact.title')}
                    </h3>
                    <p className="text-lg text-custom-dark/60 dark:text-custom-cream/70 font-medium mb-10 max-w-xl mx-auto">
                        {t('contact.desc')}
                    </p>
                    <div className="flex justify-center">
                        <ActionButton href={`mailto:${contactEmail}`} variant="primary" icon={Mail}>
                            {contactEmail}
                        </ActionButton>
                    </div>
                </div>
            </section>

            <Footer />
        </main>
    );
}
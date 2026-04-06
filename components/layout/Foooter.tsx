'use client';

import { useTranslations } from 'next-intl';
import { Link } from "@/lib/navigation";
import { Twitter, Linkedin, Instagram } from 'lucide-react';

export default function Footer() {
    const t = useTranslations("Footer"); // Assicurati di aggiungere le chiavi nei tuoi file JSON!
    const currentYear = new Date().getFullYear();

    return (
        <footer className="bg-white dark:bg-custom-dark border-t border-custom-dark/5 dark:border-custom-cream/5 pt-16 pb-8 transition-colors duration-500">
            <div className="max-w-7xl mx-auto px-6">

                {/* ─── MAIN FOOTER CONTENT ─── */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-12 lg:gap-8 mb-16">

                    {/* Brand Column (Prende più spazio) */}
                    <div className="lg:col-span-4 flex flex-col gap-2 md:gap-4">
                        <Link href="/" className="inline-block w-fit mx-auto md:mx-0">
                            {/* Stesso logo stile Navbar */}
                            <span className="text-6xl sm:text-7xl md:text-4xl font-black text-custom-pink font-view dark:text-custom-pink text-stroke-2 text-stroke-custom-dark dark:text-stroke-custom-cream uppercase tracking-tighter transition-transform hover:scale-105 active:scale-95 block">
                                ZiQu
                            </span>
                        </Link>
                        <p className="hidden md:block text-sm font-medium text-custom-dark/60 dark:text-custom-cream/60 max-w-sm leading-relaxed">
                            {t('description') || "Elevate your venue's experience with intelligent, interactive quizzes and data-driven insights."}
                        </p>

                        {/* Social Icons */}
                        <div className="hidden md:flex items-center gap-4 mt-2">
                            {[
                                { icon: Twitter, href: "#" },
                                { icon: Linkedin, href: "#" },
                                { icon: Instagram, href: "#" }
                            ].map((social, i) => (
                                <a
                                    key={i}
                                    href={social.href}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="w-10 h-10 rounded-xl bg-custom-dark/5 dark:bg-custom-cream/5 flex items-center justify-center text-custom-dark/60 dark:text-custom-cream/60 hover:bg-custom-purple hover:text-white dark:hover:bg-custom-cyan dark:hover:text-white transition-all duration-300 hover:-translate-y-1"
                                >
                                    <social.icon size={18} />
                                </a>
                            ))}
                        </div>
                    </div>

                    {/* Links Columns (Distribuiti uniformemente) */}
                    <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-16 sm:gap-8">

                        {/* Product Column */}
                        <div className="flex flex-col gap-4">
                            <h4 className="text-md sm:text-xs font-black uppercase tracking-widest text-custom-dark dark:text-custom-pink mb-2 text-center sm:text-left">
                                {t('product') || "Product"}
                            </h4>
                            <FooterLink href="/for-venues">{t('features') || "Features"}</FooterLink>
                            <FooterLink href="/plans">{t('pricing') || "Pricing"}</FooterLink>
                            <FooterLink href="/calculator">{t('calculator') || "ROI Calculator"}</FooterLink>
                            <FooterLink href="/work-with-us">{t('workWithUs') || "Work with us"}</FooterLink>
                        </div>

                        {/* Company Column */}
                        <div className="flex flex-col gap-4">
                            <h4 className="text-md sm:text-xs font-black uppercase tracking-widest text-custom-dark dark:text-custom-pink mb-2 text-center sm:text-left">
                                {t('company') || "Company"}
                            </h4>
                            <FooterLink href="/about">{t('about') || "About Us"}</FooterLink>
                            <FooterLink href="/blog">{t('blog') || "Blog"}</FooterLink>
                            <FooterLink href="hello@ziqu.com" isMail={true}>{t('contact') || "Contact"}</FooterLink>
                        </div>

                        {/* Legal Column */}
                        <div className="flex flex-col gap-4">
                            <h4 className="text-md sm:text-xs font-black uppercase tracking-widest text-custom-dark dark:text-custom-pink mb-2 text-center sm:text-left">
                                {t('legal') || "Legal"}
                            </h4>
                            <FooterLink href="/privacy">{t('privacy') || "Privacy Policy"}</FooterLink>
                            <FooterLink href="/terms">{t('terms') || "Terms of Service"}</FooterLink>
                            <FooterLink href="/cookies">{t('cookies') || "Cookie Policy"}</FooterLink>
                        </div>

                    </div>
                </div>

                {/* ─── BOTTOM FOOTER (Copyright & Extra) ─── */}
                <div className="pt-8 border-t border-custom-dark/5 dark:border-custom-cream/5 ">
                    <div className="flex md:hidden items-center justify-center gap-4 mt-2">
                        {[
                            { icon: Twitter, href: "#" },
                            { icon: Linkedin, href: "#" },
                            { icon: Instagram, href: "#" }
                        ].map((social, i) => (
                            <a
                                key={i}
                                href={social.href}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="w-10 h-10 rounded-xl bg-custom-dark/5 dark:bg-custom-cream/5 flex items-center justify-center text-custom-dark/60 dark:text-custom-cream/60 hover:bg-custom-purple hover:text-white dark:hover:bg-custom-purple dark:hover:text-white transition-all duration-300 hover:-translate-y-1"
                            >
                                <social.icon size={18} />
                            </a>
                        ))}
                    </div>
                    <div className="pt-8 flex flex-col sm:flex-row items-center justify-between gap-4">
                        <p className="text-xs font-bold text-custom-dark/40 dark:text-custom-cream/40 tracking-wide">
                            © {currentYear} ZiQu. {t('allRights') || "All rights reserved."}
                        </p>

                        {/* Placeholder per il selettore lingua (se deciderai di metterlo qui) */}
                        <div className="flex items-center gap-2 text-xs font-bold text-custom-dark/40 dark:text-custom-cream/40">
                            <span>IT</span>
                            <span className="w-1 h-1 rounded-full bg-custom-dark/20 dark:bg-custom-cream/20" />
                            <span className="hover:text-custom-purple cursor-pointer transition-colors">EN</span>
                        </div>
                    </div>
                </div>
            </div>

        </footer>
    );
}

// Piccolo sub-componente per non ripetere le stesse classi 100 volte
function FooterLink({ href, children, isMail = false }: { href: string; children: React.ReactNode, isMail?: boolean }) {
    return (
        <Link
            href={isMail ? `mailto:${href}` : href as any}
            className="mx-auto sm:mx-0 text-md sm:text-sm font-medium text-custom-dark/60 dark:text-custom-cream/60 hover:text-custom-purple dark:hover:text-custom-cyan transition-colors w-fit relative after:content-[''] after:absolute after:-bottom-0.5 after:left-0 after:w-0 after:h-[1.5px] after:bg-custom-purple dark:after:bg-custom-cyan hover:after:w-full after:transition-all after:duration-300"
        >
            {children}
        </Link>
    );
}
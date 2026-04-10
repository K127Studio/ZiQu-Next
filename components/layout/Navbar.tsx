'use client';

import { useState, useEffect } from 'react';
import { useTranslations } from 'next-intl';
import { Link } from "@/lib/navigation";
import { Menu, X } from 'lucide-react';
import ActionButton from '@/components/guest/action-button';
import Switch from '@/components/common/dark-mode-switch/switch';
import LocaleSelector from '@/components/guest/locale-selector';
import { cn } from '@/lib/utils';
import { useSession } from 'next-auth/react';

interface NavbarProps {
    variant?: 'absolute' | 'sticky';
    page?: 'home' | 'for-venues' | 'calculator';
}

export default function Navbar({ variant = 'absolute', page = 'home' }: NavbarProps) {
    const [isOpen, setIsOpen] = useState(false);
    const tH = useTranslations("Home");
    const tF = useTranslations("Footer");
    const tL = useTranslations("Landing");
    const tW = useTranslations("ForVenues");
    const tC = useTranslations("Calculator");
    const tS = useTranslations("Sidebar");
    const { data: session } = useSession();

    useEffect(() => {
        document.body.style.overflow = isOpen ? 'hidden' : 'unset';
    }, [isOpen]);

    const closeMenu = () => setIsOpen(false);

    return (
        <nav className={cn(
            "w-full z-100 transition-all duration-300",
            variant === 'absolute' ? "absolute top-0 left-0" : "sticky top-0 bg-custom-cream/95 dark:bg-custom-dark/95 backdrop-blur-md border-b border-custom-dark/5"
        )}>
            <div className="max-w-7xl mx-auto px-6 h-20 flex justify-between items-center relative z-50">

                {/* LOGO */}
                <Link href="/" className="group relative z-110" onClick={closeMenu}>
                    <span className="hidden md:block text-3xl font-black text-custom-pink font-view text-stroke-2 text-stroke-custom-dark dark:text-stroke-custom-cream uppercase tracking-tighter">
                        ZiQu
                    </span>
                    <span className="md:hidden text-4xl font-black text-custom-baby font-view text-stroke-2 text-stroke-custom-dark dark:text-stroke-custom-cream uppercase tracking-tighter">
                        ?
                    </span>
                </Link>

                {/* DESKTOP LINKS & CONTROLS */}
                <div className="hidden md:flex items-center gap-4">
                    <LocaleSelector variant="flags" />
                    <div className="w-px h-6 bg-custom-dark/40 dark:bg-custom-cream/40 mx-2" />
                    <Switch idPrefix="nav-desktop-" duration={750} />
                    <div className="w-px h-6 bg-custom-dark/40 dark:bg-custom-cream/40 mx-2" />
                    <DesktopNavLinks page={page} tH={tH} tL={tL} tW={tW} tC={tC} tS={tS} session={session} />
                </div>

                {/* MOBILE HAMBURGER */}
                <button
                    onClick={() => setIsOpen(!isOpen)}
                    className="md:hidden relative z-110 p-2 text-custom-dark dark:text-custom-cream"
                >
                    {isOpen ? <X size={28} /> : <Menu size={28} />}
                </button>
            </div>

            {/* MOBILE MODAL */}
            <div className={cn(
                "fixed inset-0 z-100 bg-custom-cream dark:bg-custom-dark transition-transform duration-700 ease-in-out md:hidden flex flex-col",
                isOpen ? "translate-x-0" : "translate-x-full"
            )}>
                <div className="h-20 px-6 flex justify-between items-center shrink-0 border-b border-custom-dark/5">
                    {/* Re-Logo nel modale */}
                    <span className="text-4xl font-black text-custom-baby font-view text-stroke-2 text-stroke-custom-dark dark:text-stroke-custom-cream uppercase tracking-tighter">
                        ?
                    </span>
                    {/* Tasto Chiudi */}
                    <button
                        onClick={closeMenu}
                        className="p-2 text-custom-dark dark:text-custom-cream "
                    >
                        <X size={28} strokeWidth={3} />
                    </button>
                </div>
                {/* Area Links Scrollabile */}
                <div className="flex-1 overflow-y-auto pt-28 pb-10 px-10">
                    <div className="grid grid-cols-1 gap-10">

                        <div className="flex flex-col gap-4 text-center">
                            <p className="text-[10px] font-black uppercase tracking-[0.2em] text-custom-purple dark:text-custom-cyan opacity-60">
                                {tF('product')}
                            </p>
                            <ModalLink href="/for-venues" onClick={closeMenu}>{tF('features')}</ModalLink>
                            <ModalLink href="/plans" onClick={closeMenu}>{tF('pricing')}</ModalLink>
                            <ModalLink href="/calculator" onClick={closeMenu}>{tF('calculator')}</ModalLink>
                        </div>

                        <div className="flex flex-col gap-4 text-center">
                            <p className="text-[10px] font-black uppercase tracking-[0.2em] text-custom-purple dark:text-custom-cyan opacity-60">
                                {tF('company')}
                            </p>
                            <ModalLink href="/about" onClick={closeMenu}>{tF('about')}</ModalLink>
                            <ModalLink href="/blog" onClick={closeMenu}>{tF('blog')}</ModalLink>
                            <ModalLink href="hello@ziqu.com" isMail onClick={closeMenu}>{tF('contact')}</ModalLink>
                        </div>

                        <div className="flex flex-col gap-4 text-center">
                            <p className="text-[10px] font-black uppercase tracking-[0.2em] text-custom-purple dark:text-custom-cyan opacity-60">
                                {tF('legal')}
                            </p>
                            <ModalLink href="/privacy" onClick={closeMenu}>{tF('privacy')}</ModalLink>
                            <ModalLink href="/terms" onClick={closeMenu}>{tF('terms')}</ModalLink>
                        </div>

                        <div className="pt-6 flex flex-col items-center">
                            {session ? (
                                <ActionButton href="/dashboard" variant="primary" size="lg" fullWidth onClick={closeMenu}>
                                    {tS("dashboard")}
                                </ActionButton>
                            ) : (
                                <ActionButton href="/login" variant="primary" size="lg" fullWidth onClick={closeMenu}>
                                    {tH("login")}
                                </ActionButton>
                            )}
                        </div>
                    </div>
                </div>

                {/* Bottom Section: Theme Switch */}
                <div className="p-8 border-t border-custom-dark/10 bg-custom-cream/50 dark:bg-custom-dark/50 backdrop-blur-md">
                    <div className="flex justify-between items-center max-w-xs mx-auto">
                        <Switch idPrefix="nav-mobile-" className="scale-125" duration={750} forceMotion />
                        <div className="w-px h-6 bg-custom-dark/40 dark:bg-custom-cream/40 mx-2" />
                        <LocaleSelector variant="flags" />
                    </div>
                </div>
            </div>
        </nav>
    );
}

// --- Helper: Desktop Nav Links ---
function DesktopNavLinks({ page, tH, tL, tW, tC, tS, session }: any) {
    if (session) {
        return (
            <div className="flex items-center gap-4">
                {page === 'home' && (
                    <ActionButton href="/for-venues" variant="secondary" size="sm">
                        {tL("whyLink")}
                    </ActionButton>
                )}
                {page === 'for-venues' && (
                    <ActionButton href="/plans" variant="secondary" size="sm">
                        {tW('navPlans')}
                    </ActionButton>
                )}
                {page === 'calculator' && (
                    <ActionButton href="/for-venues" variant="outline" size="sm">
                        {tC('navBack')}
                    </ActionButton>
                )}
                <ActionButton href="/dashboard" variant="purple" size="sm">
                    {tS("dashboard")}
                </ActionButton>
            </div>
        );
    }

    if (page === 'home') {
        return (
            <div className="flex items-center gap-4">
                <ActionButton href="/for-venues" variant="secondary" size="sm">
                    {tL("whyLink")}
                </ActionButton>
                <ActionButton href="/login" variant="purple" size="sm">
                    {tH("login")}
                </ActionButton>
            </div>
        );
    }

    if (page === 'for-venues') {
        return (
            <div className="flex items-center gap-4">
                <ActionButton href="/plans" variant="secondary" size="sm">
                    {tW('navPlans')}
                </ActionButton>
                <ActionButton href="/login" variant="purple" size="sm">
                    {tW('startFree')}
                </ActionButton>
            </div>
        );
    }

    // Default / Calculator
    return (
        <div className="flex items-center gap-4">
            <ActionButton href="/for-venues" variant="outline" size="sm">
                {tC('navBack')}
            </ActionButton>
            <ActionButton href="/login" variant="pink" size="sm">
                {tC('navStart')}
            </ActionButton>
        </div>
    );
}

// --- Helper: Modal Link ---
interface ModalLinkProps {
    href: string;
    children: React.ReactNode;
    onClick: () => void;
    isMail?: boolean;
}

function ModalLink({ href, children, onClick, isMail = false }: ModalLinkProps) {
    const baseClass = "text-2xl font-black text-custom-dark dark:text-custom-cream uppercase tracking-tighter hover:text-custom-purple dark:hover:text-custom-cyan transition-colors text-center";



    return (
        <Link href={isMail ? `mailto:${href}` : href as any} onClick={onClick} className={baseClass}>
            {children}
        </Link>
    );
}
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
    page?: 'home' | 'for-venues' | 'calculator' | 'cookies' | 'privacy' | 'terms' | 'work-with-us' | 'about' | 'contact' | 'plans'
}

export default function Navbar({ variant = 'absolute', page = 'home' }: NavbarProps) {
    const [isOpen, setIsOpen] = useState(false);
    const tL = useTranslations("Links");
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
                    <DesktopNavLinks page={page} tL={tL} session={session} />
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
                                {tL('product')}
                            </p>
                            <ModalLink href="/for-venues" onClick={closeMenu}>{tL('forVenues')}</ModalLink>
                            <ModalLink href="/plans" onClick={closeMenu}>{tL('plans')}</ModalLink>
                            <ModalLink href="/calculator" onClick={closeMenu}>{tL('calculator')}</ModalLink>
                        </div>

                        <div className="flex flex-col gap-4 text-center">
                            <p className="text-[10px] font-black uppercase tracking-[0.2em] text-custom-purple dark:text-custom-cyan opacity-60">
                                {tL('company')}
                            </p>
                            <ModalLink href="/about" onClick={closeMenu}>{tL('about')}</ModalLink>
                            <ModalLink href="hello@ziqu.com" onClick={closeMenu} isMail={true}>{tL('contact')}</ModalLink>
                            <ModalLink href="/work-with-us" onClick={closeMenu}>{tL('workWithUs')}</ModalLink>
                        </div>

                        <div className="flex flex-col gap-4 text-center">
                            <p className="text-[10px] font-black uppercase tracking-[0.2em] text-custom-purple dark:text-custom-cyan opacity-60">
                                {tL('legal')}
                            </p>
                            <ModalLink href="/privacy" onClick={closeMenu}>{tL('privacy')}</ModalLink>
                            <ModalLink href="/terms" onClick={closeMenu}>{tL('terms')}</ModalLink>
                            <ModalLink href="/cookie-policy" onClick={closeMenu}>{tL('cookies')}</ModalLink>
                        </div>

                        <div className="pt-6 flex flex-col items-center">
                            {session ? (
                                <ActionButton href="/dashboard" variant="primary" size="lg" fullWidth onClick={closeMenu}>
                                    {tL("dashboard")}
                                </ActionButton>
                            ) : (
                                <ActionButton href="/sign-in" variant="primary" size="lg" fullWidth onClick={closeMenu}>
                                    {tL("signIn")}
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

// --- Helper: Desktop Nav Links Ottimizzato ---
function DesktopNavLinks({ page, tL, session }: any) {
    // 1. Recupero l'email dai placeholder/env
    const contactEmail = process.env.NEXT_PUBLIC_COMPANY_CONTACT_CONTACT_EMAIL || "info@ziqu.it";

    // 2. Configurazione Unica (Guest come base)
    const navConfigs: Record<string, any[]> = {
        'home': [
            { href: '/for-venues', variant: 'secondary', label: tL("forVenues") },
            { href: '/sign-in', variant: 'purple', label: tL("signIn") }
        ],
        'for-venues': [
            { href: '/plans', variant: 'secondary', label: tL('plans') },
            { href: '/sign-in', variant: 'purple', label: tL('startFree') }
        ],
        'plans': [
            { href: '/calculator', variant: 'outline', label: tL('calculator') },
            { href: '/sign-in', variant: 'pink', label: tL('startFree') }
        ],
        'calculator': [
            { href: '/for-venues', variant: 'outline', label: tL('forVenues') },
            { href: '/sign-in', variant: 'pink', label: tL('startFree') }
        ],
        'about': [
            { href: '/for-venues', variant: 'outline', label: tL('forVenues') },
            { href: '/sign-in', variant: 'pink', label: tL('startFree') }
        ],
        'contact': [
            { href: contactEmail, variant: 'outline', label: tL('forVenues'), isMail: true },
            { href: '/sign-in', variant: 'pink', label: tL('startFree') }
        ],
        'work-with-us': [
            { href: '/for-venues', variant: 'outline', label: tL('forVenues') },
            { href: '/sign-in', variant: 'pink', label: tL('startFree') }
        ],
        'terms': [
            { href: '/privacy', variant: 'outline', label: tL('privacy') },
            { href: '/sign-in', variant: 'pink', label: tL('startFree') }
        ],
        'privacy': [
            { href: '/cookies', variant: 'outline', label: tL('cookies') },
            { href: '/sign-in', variant: 'pink', label: tL('startFree') }
        ],
        'cookies': [
            { href: '/privacy', variant: 'outline', label: tL('privacy') },
            { href: '/sign-in', variant: 'pink', label: tL('startFree') }
        ]
    };

    // 3. Selezione link con fallback Home/Login
    let linksToRender = navConfigs[page as string] || [
        { href: '/', variant: 'outline', label: tL("home") },
        { href: '/sign-in', variant: 'purple', label: tL("signIn") }
    ];

    // 4. Se loggato, sovrascriviamo il secondo bottone con Dashboard
    if (session) {
        linksToRender = [
            linksToRender[0],
            { href: "/dashboard", variant: "purple", label: tL("dashboard") }
        ];
    }

    return (
        <div className="flex items-center gap-4">
            {linksToRender.map((link, idx) => {
                // Gestione dinamica dell'href per email
                const finalHref = link.isMail ? `mailto:${link.href}` : link.href;

                return (
                    <ActionButton
                        key={`${finalHref}-${idx}`}
                        href={finalHref}
                        variant={link.variant}
                        size="sm"
                    >
                        {link.label}
                    </ActionButton>
                );
            })}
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
    const contactEmail = process.env.NEXT_PUBLIC_COMPANY_CONTACT_CONTACT_EMAIL || "info@ziqu.it";
    return (
        <Link href={isMail ? `mailto:${contactEmail}` : href as any} onClick={onClick} className={baseClass}>
            {children}
        </Link>
    );
}
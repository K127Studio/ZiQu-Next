'use client';

import React, { useEffect, useState } from 'react';
import { signOut, useSession } from 'next-auth/react';
import { useTranslations } from 'next-intl';
import { Link, usePathname, useRouter } from '@/lib/navigation';
import {
    LayoutDashboard,
    PlusCircle,
    Library,
    Settings,
    LogOut,
    Percent,
    User,
    Megaphone,
    BrushCleaning,
    Tag
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { Palette, CreditCard } from 'lucide-react';
import Switch from './dark-mode-switch/switch';
import { Button } from './button';

export function Sidebar({ children }: { children?: React.ReactNode }) {
    const { data: session, update } = useSession();
    const pathname = usePathname();
    const router = useRouter();
    const [mounted, setMounted] = React.useState(false);
    const [isReverting, setIsReverting] = React.useState(false);
    const t = useTranslations('Sidebar');

    // Avoid hydration mismatch
    React.useEffect(() => {
        setMounted(true);
    }, []);

    const user = session?.user as any;

    let navItems = [
        { name: t('dashboard'), href: '/dashboard', icon: LayoutDashboard },
        { name: t('create'), href: '/dashboard/create', icon: PlusCircle },
        { name: t('quizzes'), href: '/dashboard/quizzes', icon: Library },
        { name: t('discounts'), href: '/dashboard/discounts', icon: Percent },
        { name: t('settings'), href: '/dashboard/settings', icon: Settings },
    ];

    if (user?.role === 'SUPERUSER' && !user?.originalSuperuserId) {
        navItems = [
            { name: t('dashboard'), href: '/dashboard', icon: LayoutDashboard },
            { name: t('hosts'), href: '/dashboard/hosts', icon: User },
            { name: t('partnerDiscounts'), href: '/dashboard/partner-discounts', icon: Percent },
            { name: t('promoters'), href: '/dashboard/promoters', icon: Megaphone },
            { name: t('promotions'), href: '/dashboard/promotions', icon: Tag },
            { name: t('themes'), href: '/dashboard/themes', icon: Palette },
            { name: t('subscriptions'), href: '/dashboard/subscriptions', icon: CreditCard },
            { name: t('cleanUp'), href: '/dashboard/clean-up', icon: BrushCleaning },
        ];
    }

    return (
        <div className="w-72 bg-custom-cream dark:bg-custom-dark border-r border-custom-dark/10 dark:border-custom-cream/10 flex flex-col h-screen sticky top-0 transition-colors duration-300">
            <div className="flex justify-center items-center p-8">
                <Link href="/" className="flex items-center gap-3 group">
                    <span className="text-4xl font-black text-custom-pink font-view dark:text-custom-pink text-stroke-2 text-stroke-custom-dark dark:text-stroke-custom-cream uppercase tracking-tighter transition-transform group-hover:scale-105 active:scale-95">
                        ZiQu
                    </span>
                </Link>
            </div>

            <nav className="flex flex-col flex-1 px-4 space-y-2">
                {navItems.map((item) => {
                    const Icon = item.icon;
                    const isActive = pathname === item.href;
                    return (
                        <Link
                            key={item.href}
                            href={item.href as any}
                            className={cn(
                                "flex items-center gap-3 px-4 py-3 rounded-lg font-bold transition-all",
                                isActive
                                    ? "bg-custom-purple/10 dark:bg-custom-purple/20 text-custom-purple dark:text-custom-cyan"
                                    : "text-custom-dark/60 dark:text-custom-cream/60 hover:bg-custom-dark/5 dark:hover:bg-custom-cream/5 hover:text-custom-dark dark:hover:text-white"
                            )}
                        >
                            <Icon size={20} />
                            <span>{item.name}</span>
                        </Link>
                    );
                })}
                 {children}
                <div className="mt-auto flex items-center justify-between px-4 py-3 mb-4 bg-custom-dark/5 dark:bg-custom-cream/5 rounded-2xl transition-colors border border-custom-dark/5 dark:border-custom-cream/5 group">
                    <span className="text-[10px] font-black uppercase text-custom-dark/40 dark:text-custom-cream/40 tracking-widest leading-none translate-y-0.5">{t('theme')}</span>
                    <Switch
                        className="text-custom-dark/60 dark:text-custom-cream/60 hover:text-custom-purple dark:hover:text-custom-cyan transition-colors"
                        duration={750}
                    />
                </div>
            </nav>

            <div className="p-4 mt-auto border-t border-custom-dark/10 dark:border-custom-cream/10">
                {/* Dark Mode Toggle (Placeholder/UI only) */}

                {user?.role !== 'SUPERUSER' && (
                    <div className="flex items-center gap-3 px-4 py-4 mb-2">
                        <div className="w-10 h-10 rounded-full bg-custom-purple/10 dark:bg-custom-purple/20 border border-custom-purple/30 flex items-center justify-center text-custom-purple dark:text-custom-cyan overflow-hidden transition-colors">
                            {user?.role === 'QUIZ_HOST' ? (
                                <img
                                    src={`/api/host/image?type=logo&userId=${user.id}&t=${mounted ? Date.now() : ''}`}
                                    alt={user.name}
                                    className="w-full h-full object-cover"
                                    onError={(e) => {
                                        (e.target as HTMLImageElement).style.display = 'none';
                                        const parent = (e.target as HTMLImageElement).parentElement;
                                        if (parent) {
                                            parent.innerHTML = '<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-user"><path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>';
                                        }
                                    }}
                                />
                            ) : user?.image ? (
                                <img src={user.image} alt={user.name} className="w-full h-full object-cover" />
                            ) : (
                                <User size={20} />
                            )}
                        </div>
                        <div className="flex-1 min-w-0">
                            <p className="text-sm font-black text-custom-dark dark:text-custom-cream truncate uppercase tracking-tight transition-colors">
                                {user?.name || t('quizHost')}
                            </p>
                        </div>
                    </div>
                )}
                {/* User Profile Info */}


                {/* Return to Admin Button (if impersonating) */}
                {user?.originalSuperuserId && (
                    <Button
                        onClick={async () => {
                            setIsReverting(true);
                            await update({ revertImpersonation: true });
                            router.push('/dashboard/hosts');
                            router.refresh();
                        }}
                        disabled={isReverting}
                        variant="primary"
                        size="md"
                        icon={<User size={16} />}
                        fullWidth
                    >
                        <span>{isReverting ? '...' : t('returnAdmin', { fallback: 'Return to Admin' })}</span>
                    </Button>
                )}

                {/* Logout Button */}
                <button
                    onClick={() => signOut({ callbackUrl: '/sign-in' })}
                    className="w-full flex items-center gap-3 px-4 py-3 text-red-500 dark:text-red-400 font-bold hover:bg-red-500/10 dark:hover:bg-red-500/20 rounded-2xl transition-all"
                >
                    <LogOut size={20} />
                    <span>{t('logout')}</span>
                </button>
            </div>
        </div>
    );
}

'use client';

import React, { useEffect, useState } from 'react';
import { signOut, useSession } from 'next-auth/react';
import Image from 'next/image';
import { useTranslations } from 'next-intl';
import { Link, usePathname } from '@/lib/navigation';
import {
    LayoutDashboard,
    PlusCircle,
    Library,
    Settings,
    LogOut,
    User,
    Moon,
    Sun
} from 'lucide-react';
import { useTheme } from 'next-themes';
import { cn } from '@/lib/utils';

export function Sidebar() {
    const { data: session } = useSession();
    const pathname = usePathname();
    const { theme, setTheme } = useTheme();
    const [mounted, setMounted] = React.useState(false);
    const t = useTranslations('Sidebar');

    // Avoid hydration mismatch
    React.useEffect(() => {
        setMounted(true);
    }, []);

    const user = session?.user as any;

    const navItems = [
        { name: t('dashboard'), href: '/dashboard', icon: LayoutDashboard },
        { name: t('create'), href: '/dashboard/create', icon: PlusCircle },
        { name: t('quizzes'), href: '/dashboard/quizzes', icon: Library },
        { name: t('settings'), href: '/dashboard/settings', icon: Settings },
    ];

    return (
        <div className="w-72 bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 flex flex-col h-screen sticky top-0 transition-colors duration-300">
            <div className="flex justify-center items-center p-8">
                <Link href="/">
                    <div className="flex items-center">
                        <Image src="/logo.png" alt="ZiQu Logo" width={50} height={50} />
                        <h1 className="ps-2 text-4xl font-black text-indigo-600y tracking-tighter">
                            ZiQu
                        </h1>
                    </div>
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
                                "flex items-center gap-3 px-4 py-3 rounded-2xl font-bold transition-all",
                                isActive
                                    ? "bg-indigo-50 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-400"
                                    : "text-slate-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white"
                            )}
                        >
                            <Icon size={20} />
                            <span>{item.name}</span>
                        </Link>
                    );
                })}
                <div className="mt-auto flex items-center justify-between ps-4 py-3 mb-4 bg-slate-50 dark:bg-slate-900 rounded-2xl transition-colors">
                    <span className="text-xs font-black uppercase text-slate-400 tracking-widest">{t('theme')}</span>
                    <div className="flex bg-white dark:bg-slate-800 p-1 rounded-xl shadow-inner border border-slate-100 dark:border-slate-700">
                        <button
                            onClick={() => setTheme('light')}
                            className={cn(
                                "p-1.5 rounded-lg transition-all",
                                mounted && theme === 'light'
                                    ? "text-indigo-600 bg-indigo-50 shadow-sm"
                                    : "text-slate-400 hover:text-slate-600"
                            )}
                        >
                            <Sun size={16} />
                        </button>
                        <button
                            onClick={() => setTheme('dark')}
                            className={cn(
                                "p-1.5 rounded-lg transition-all",
                                mounted && theme === 'dark'
                                    ? "text-indigo-600 bg-indigo-50 shadow-sm"
                                    : "text-slate-400 hover:text-slate-600"
                            )}
                        >
                            <Moon size={16} />
                        </button>
                    </div>
                </div>
            </nav>

            <div className="p-4 mt-auto border-t border-slate-100 dark:border-slate-800">
                {/* Dark Mode Toggle (Placeholder/UI only) */}


                {/* User Profile Info */}
                <div className="flex items-center gap-3 px-4 py-4 mb-2">
                    <div className="w-10 h-10 rounded-full bg-indigo-100 dark:bg-indigo-900/50 border border-indigo-200 dark:border-indigo-800 flex items-center justify-center text-indigo-600 dark:text-indigo-400 overflow-hidden transition-colors">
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
                        <p className="text-sm font-black text-slate-900 dark:text-white truncate uppercase tracking-tight transition-colors">
                            {user?.name || t('quizHost')}
                        </p>
                    </div>
                </div>

                {/* Logout Button */}
                <button
                    onClick={() => signOut({ callbackUrl: '/login' })}
                    className="w-full flex items-center gap-3 px-4 py-3 text-red-500 dark:text-red-400 font-bold hover:bg-red-50 dark:hover:bg-red-900/20 rounded-2xl transition-all"
                >
                    <LogOut size={20} />
                    <span>{t('logout')}</span>
                </button>
            </div>
        </div>
    );
}

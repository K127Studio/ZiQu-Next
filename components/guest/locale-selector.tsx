'use client';

import React, { useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { usePathname, useRouter } from '@/lib/navigation';
import { locales } from '@/i18n/request';
import { Globe, ChevronDown, Check } from 'lucide-react';
import { BaseModal, BaseModalHeader, BaseModalBody } from '@/components/common/base-modal';
import Icon from '@/components/common/icon';

interface LocaleSelectorProps {
    variant?: 'list' | 'select' | 'buttons' | 'minimal' | 'flags';
    showFullName?: boolean;
    showLabel?: boolean;
    className?: string;
}

const localeNames: Record<string, string> = {
    en: 'English',
    it: 'Italiano',
    es: 'Español',
    fr: 'Français',
    de: 'Deutsch',
    ja: '日本語',
    zh: '中文',
    ko: '한국어',
};

const flagMapping: Record<string, string> = {
    en: 'flag-en',
    it: 'flag-it',
    es: 'flag-es',
    fr: 'flag-fr',
    de: 'flag-de',
    ja: 'flag-ja',
    zh: 'flag-zh',
    ko: 'flag-ko',
};

export default function LocaleSelector({
    variant = 'list',
    showFullName = false,
    showLabel = false,
    className = '',
}: LocaleSelectorProps) {
    const currentLocale = useLocale();
    const t = useTranslations('Common');
    const pathname = usePathname();
    const router = useRouter();
    const [isOpen, setIsOpen] = useState(false);
    const [isModalOpen, setIsModalOpen] = useState(false);

    const handleLocaleChange = (newLocale: string) => {
        if (newLocale === currentLocale) return;
        router.replace(pathname, { locale: newLocale });
        setIsOpen(false);
        setIsModalOpen(false);
    };

    const label = (loc: string) => showFullName ? localeNames[loc] || loc.toUpperCase() : loc.toUpperCase();

    // Mapping per i codici brevi (usato nella variante 'list')
    const shortLabel = (loc: string) => {
        if (loc === 'ja') return '日本語';
        if (loc === 'zh') return '中文';
        if (loc === 'ko') return '한국어';
        return loc.toUpperCase();
    };

    // --- VARIANT: FLAGS ---
    if (variant === 'flags') {
        return (
            <>
                <button
                    onClick={() => setIsModalOpen(true)}
                    className={`flex items-center gap-2 rounded-2xl bg-custom-dark/5 dark:bg-custom-cream/5 border border-custom-dark/10 dark:border-custom-cream/10 hover:border-custom-purple/30 transition-all duration-300 group ${className}`}
                >
                    <span className={`text-xs font-black uppercase tracking-widest text-custom-dark/60 dark:text-custom-cream/60 group-hover:text-custom-purple transition-colors ${showLabel ? 'block' : 'hidden'}`}>
                        {t('language')}:            
                    </span>
                    <div className="rounded-sm overflow-hidden shadow-sm border border-custom-dark/10 dark:border-custom-cream/10">
                        <Icon 
                            name={flagMapping[currentLocale]} 
                            size={24} 
                            viewBox="0 0 512 512" 
                            className="w-full h-full object-cover" 
                        />
                    </div>
                </button>

                <BaseModal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} maxWidth="max-w-lg">
                    <BaseModalHeader 
                        title={t('language')}  
                        className="text-center pr-8"
                    />
                    <BaseModalBody className="px-4 pb-6 mt-2">
                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-1 lg:gap-4">
                            {locales.map((loc) => (
                                <button
                                    key={loc}
                                    onClick={() => handleLocaleChange(loc)}
                                    className={`flex items-center gap-4 w-full p-3 rounded-2xl transition-all duration-200 group ${
                                        currentLocale === loc
                                            ? 'bg-custom-purple/10 border border-custom-purple/20'
                                            : 'hover:bg-custom-dark/5 dark:hover:bg-custom-cream/5 border border-transparent'
                                    }`}
                                >
                                    <div className="w-8 h-6 rounded-md overflow-hidden shadow-md border border-custom-dark/10 dark:border-custom-cream/10 shrink-0">
                                        <Icon 
                                            name={flagMapping[loc]} 
                                            size={32} 
                                            viewBox="0 0 512 512" 
                                            className="w-full h-full object-cover shrink-0" 
                                        />
                                    </div>
                                    <span className={`text-sm font-bold tracking-wide flex-1 text-left ${
                                        currentLocale === loc 
                                            ? 'text-custom-purple' 
                                            : 'text-custom-dark/70 dark:text-custom-cream/70 group-hover:text-custom-dark dark:group-hover:text-white'
                                    }`}>
                                        {localeNames[loc]}
                                    </span>
                                    {currentLocale === loc && (
                                        <div className="w-6 h-6 rounded-full bg-custom-purple/20 flex items-center justify-center">
                                            <Check size={14} className="text-custom-purple" />
                                        </div>
                                    )}
                                </button>
                            ))}
                        </div>
                    </BaseModalBody>
                </BaseModal>
            </>
        );
    }

    // --- VARIANT: LIST ---
    if (variant === 'list') {
        return (
            <div className={`flex items-center gap-2 text-[10px] font-bold ${className}`}>
                {locales.map((loc, index) => (
                    <React.Fragment key={loc}>
                        <button
                            onClick={() => handleLocaleChange(loc)}
                            className={`transition-colors uppercase ${
                                currentLocale === loc 
                                ? 'text-custom-purple' 
                                : 'text-custom-dark/40 dark:text-custom-cream/40 hover:text-custom-purple dark:hover:text-custom-cyan'
                            }`}
                        >
                            {shortLabel(loc)}
                        </button>
                        {index < locales.length - 1 && (
                            <span className="w-1 h-1 rounded-full bg-custom-dark/20 dark:bg-custom-cream/20" />
                        )}
                    </React.Fragment>
                ))}
            </div>
        );
    }

    // --- VARIANT: BUTTONS ---
    if (variant === 'buttons') {
        return (
            <div className={`flex flex-wrap gap-2 ${className}`}>
                {locales.map((loc) => (
                    <button
                        key={loc}
                        onClick={() => handleLocaleChange(loc)}
                        className={`px-3 py-1.5 rounded-full text-[10px] font-black uppercase tracking-wider transition-all duration-300 ${
                            currentLocale === loc
                                ? 'bg-custom-purple text-white shadow-lg shadow-custom-purple/20 scale-105'
                                : 'bg-custom-dark/5 dark:bg-custom-cream/5 text-custom-dark/60 dark:text-custom-cream/60 hover:bg-custom-purple/10 hover:text-custom-purple'
                        }`}
                    >
                        {label(loc)}
                    </button>
                ))}
            </div>
        );
    }

    // --- VARIANT: MINIMAL (DROPDOWN) ---
    return (
        <div className={`relative ${className}`}>
            <button
                onClick={() => setIsOpen(!isOpen)}
                className={`flex items-center gap-2 px-3 py-2 rounded-xl transition-all duration-300 group ${
                    variant === 'select' 
                    ? 'bg-custom-dark/5 dark:bg-custom-cream/5 border-2 border-transparent hover:border-custom-purple/30' 
                    : 'hover:bg-custom-purple/10'
                }`}
            >
                <Globe size={14} className={isOpen ? 'text-custom-purple' : 'text-custom-dark/60 dark:text-custom-cream/60 group-hover:text-custom-purple transition-colors'} />
                <span className="text-xs font-black uppercase tracking-widest text-custom-dark dark:text-custom-cream">
                    {label(currentLocale)}
                </span>
                <ChevronDown 
                    size={12} 
                    className={`transition-transform duration-300 ${isOpen ? 'rotate-180 text-custom-purple' : 'text-custom-dark/40 dark:text-custom-cream/40'}`} 
                />
            </button>

            {/* Dropdown Menu */}
            {isOpen && (
                <>
                    <div 
                        className="fixed inset-0 z-40" 
                        onClick={() => setIsOpen(false)} 
                    />
                    <div className="absolute bottom-full mb-2 right-0 min-w-[160px] bg-white dark:bg-custom-dark border-2 border-custom-purple/20 dark:border-custom-cream/10 rounded-2xl shadow-2xl shadow-custom-purple/10 overflow-hidden z-50 animate-in fade-in slide-in-from-bottom-2 duration-300">
                        <div className="p-2 grid grid-cols-1 gap-1">
                            {locales.map((loc) => (
                                <button
                                    key={loc}
                                    onClick={() => handleLocaleChange(loc)}
                                    className={`flex items-center justify-between w-full px-4 py-2.5 rounded-xl text-left transition-all duration-200 group ${
                                        currentLocale === loc
                                            ? 'bg-custom-purple/10 text-custom-purple'
                                            : 'hover:bg-custom-purple/5 text-custom-dark/70 dark:text-custom-cream/70 hover:text-custom-purple'
                                    }`}
                                >
                                    <span className="text-xs font-bold uppercase tracking-wide">
                                        {localeNames[loc]}
                                    </span>
                                    {currentLocale === loc && <Check size={14} />}
                                </button>
                            ))}
                        </div>
                    </div>
                </>
            )}
        </div>
    );
}


'use client';

import React from 'react';
import { useTranslations } from 'next-intl';
import { useRouter } from '@/lib/navigation';
import { AlertTriangle, ArrowUpCircle } from 'lucide-react';
import { BaseModal } from './BaseModal';

interface SessionLimitModalProps {
    isOpen: boolean;
    onClose: () => void;
    currentCount: number;
    maxCount: number;
}

export function SessionLimitModal({ isOpen, onClose, currentCount, maxCount }: SessionLimitModalProps) {
    const t = useTranslations('SessionLimitModal');
    const router = useRouter();

    if (!isOpen) return null;

    return (
        <BaseModal
            isOpen={isOpen}
            onClose={onClose}
            title={t('title')}
            subtitle={t('subtitle')}
            maxWidth="max-w-md"
        >
            <div className="flex flex-col items-center text-center space-y-6 py-4">
                <div className="w-20 h-20 rounded-full bg-amber-50 dark:bg-amber-900/20 flex items-center justify-center text-amber-500 border border-amber-100 dark:border-amber-900/50">
                    <AlertTriangle size={40} />
                </div>
                
                <p className="text-custom-dark/70 dark:text-custom-cream/70 font-medium leading-relaxed">
                    {t('message', { count: currentCount, max: maxCount })}
                </p>

                <div className="flex flex-col w-full gap-3 mt-4">
                    <button
                        onClick={() => router.push('/plans')}
                        className="w-full bg-custom-purple text-white px-8 py-4 rounded-2xl font-black uppercase text-sm tracking-widest hover:bg-custom-cyan transition-all shadow-lg active:scale-95 flex items-center justify-center gap-2"
                    >
                        <ArrowUpCircle size={20} />
                        {t('upgradeBtn')}
                    </button>
                    <button
                        onClick={onClose}
                        className="w-full bg-custom-dark/5 dark:bg-custom-cream/5 text-custom-dark/40 dark:text-custom-cream/40 px-8 py-4 rounded-2xl font-black uppercase text-xs tracking-widest hover:bg-custom-dark/10 dark:hover:bg-custom-cream/10 transition-all flex items-center justify-center gap-2"
                    >
                        {t('cancel')}
                    </button>
                </div>
            </div>
        </BaseModal>
    );
}

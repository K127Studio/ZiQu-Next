'use client';

import React from 'react';
import { useTranslations } from 'next-intl';
import { AlertCircle, XCircle } from 'lucide-react';
import { BaseModal } from './BaseModal';

interface PlayerLimitModalProps {
    isOpen: boolean;
    onClose: () => void;
}

export function PlayerLimitModal({ isOpen, onClose }: PlayerLimitModalProps) {
    const t = useTranslations('PlayerLimitModal');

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
                <div className="w-20 h-20 rounded-full bg-red-50 dark:bg-red-900/20 flex items-center justify-center text-red-500 border border-red-100 dark:border-red-900/50">
                    <XCircle size={40} />
                </div>
                
                <p className="text-custom-dark/70 dark:text-custom-cream/70 font-medium leading-relaxed">
                    {t('message')}
                </p>

                <div className="flex flex-col w-full gap-3 mt-4">
                    <button
                        onClick={onClose}
                        className="w-full bg-custom-purple text-white px-8 py-4 rounded-2xl font-black uppercase text-sm tracking-widest hover:bg-custom-cyan transition-all shadow-lg active:scale-95 flex items-center justify-center gap-2"
                    >
                        {t('close')}
                    </button>
                </div>
            </div>
        </BaseModal>
    );
}

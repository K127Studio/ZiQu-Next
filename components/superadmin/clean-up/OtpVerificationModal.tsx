'use client';

import { useState, useEffect } from 'react';
import { useTranslations } from 'next-intl';
import { 
    ShieldCheck, 
    X, 
    Loader2, 
    SquareAsterisk,
    AlertCircle
} from 'lucide-react';
import { BaseModal, BaseModalBody } from '@/components/common/base-modal';
import { AuraCard } from '@/components/special-effects/aura-card';
import ActionButton from '@/components/guest/action-button';

interface OtpVerificationModalProps {
    isOpen: boolean;
    onClose: () => void;
    onVerified: (otpCode: string) => Promise<void>;
    isExecuting: boolean;
}

export function OtpVerificationModal({ 
    isOpen, 
    onClose, 
    onVerified,
    isExecuting 
}: OtpVerificationModalProps) {
    const t = useTranslations('SuperAdminSignIn');
    const tClean = useTranslations('CleanUp');
    const [otpCode, setOtpCode] = useState('');
    const [error, setError] = useState('');

    const executeFinal = async () => {
        if (isExecuting) return;
        setError('');
        try {
            await onVerified(otpCode);
        } catch (err: any) {
            setError(err.message || 'Verification failed');
            setOtpCode(''); // reset on failure to allow immediate retry
        }
    };

    useEffect(() => {
        if (otpCode.length === 6) {
            executeFinal();
        }
    }, [otpCode, isExecuting]);
    return (
        <BaseModal 
            isOpen={isOpen} 
            onClose={onClose} 
            maxWidth="max-w-md"
            showCloseButton={false}
        >
            <BaseModalBody className="p-0 overflow-hidden rounded-3xl">
                <AuraCard
                    className="p-8 bg-slate-950/95 backdrop-blur-3xl border border-white/5 shadow-2xl"
                    colors={['var(--color-custom-pink)', '#000000', 'var(--color-custom-pink)']}
                >
                    <button 
                        onClick={onClose}
                        className="absolute top-4 right-4 text-white/20 hover:text-white transition-colors"
                    >
                        <X size={24} />
                    </button>

                    <div className="text-center mb-8">
                        <div className="inline-flex items-center justify-center w-16 h-16 rounded-full mb-4 border bg-custom-pink/10 border-custom-pink/20 text-custom-pink">
                            <ShieldCheck size={32} />
                        </div>
                        <h2 className="text-xl font-black uppercase tracking-tighter text-white mb-1">
                            {t('titleMfa')}
                        </h2>
                        <p className="text-[10px] text-white/40 uppercase tracking-[0.2em] font-bold">
                            {t('subtitleMfa')}
                        </p>
                    </div>

                    <form onSubmit={(e) => e.preventDefault()} className="flex flex-col gap-6">
                        <div className="relative overflow-hidden rounded-xl animate-in zoom-in-95 duration-500">
                            {/* Overlay Scuro di Caricamento - Appare sopra l'input quando loading è true */}
                            {isExecuting && (
                                <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-slate-950/90 backdrop-blur-sm animate-in fade-in duration-300">
                                    <Loader2 className="animate-spin text-custom-pink mb-4" size={48} />
                                    <span className="text-sm font-black text-custom-pink uppercase tracking-[0.3em] animate-pulse">
                                        Verifying
                                    </span>
                                </div>
                            )}

                            <div className="relative group">
                                <SquareAsterisk
                                    className="absolute left-5 top-1/2 -translate-y-1/2 text-custom-pink"
                                    size={24}
                                />
                                <input
                                    type="text"
                                    maxLength={6}
                                    autoFocus
                                    value={otpCode}
                                    placeholder={t('mfaPlaceholder')}
                                    className="w-full bg-white/5 border border-custom-pink/20 rounded-xl py-8 pl-16 text-4xl tracking-[0.8em] font-mono font-black text-custom-pink focus:outline-none focus:ring-4 focus:ring-custom-pink/40 transition-all text-left"
                                    onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, ''))}
                                    disabled={isExecuting}
                                />
                            </div>
                        </div>

                        {error && (
                            <div className="bg-red-500/10 border border-red-500/20 py-3 px-4 rounded-lg flex items-center gap-2">
                                <AlertCircle size={14} className="text-red-500 shrink-0" />
                                <p className="text-red-500 text-[10px] font-bold uppercase tracking-widest leading-tight">{error}</p>
                            </div>
                        )}
                        
                        <p className="text-[9px] text-center text-white/20 uppercase font-black tracking-widest italic px-4">
                            {tClean('criticalAction')}
                        </p>
                    </form>
                </AuraCard>
            </BaseModalBody>
        </BaseModal>
    );
}

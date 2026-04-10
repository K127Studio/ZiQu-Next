'use client';

import { useState } from 'react';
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
    const t = useTranslations('SuperAdminLogin');
    const tClean = useTranslations('CleanUp');
    const [otpCode, setOtpCode] = useState('');
    const [error, setError] = useState('');

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError('');
        if (otpCode.length !== 6) {
            setError(tClean('otpError'));
            return;
        }
        try {
            await onVerified(otpCode);
        } catch (err: any) {
            setError(err.message || 'Verification failed');
        }
    };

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

                    <form onSubmit={handleSubmit} className="flex flex-col gap-6">
                        <div className="relative group animate-in zoom-in-95">
                            <SquareAsterisk className="absolute left-4 top-1/2 -translate-y-1/2 text-custom-pink" size={20} />
                            <input
                                type="text"
                                maxLength={6}
                                autoFocus
                                placeholder={t('mfaPlaceholder')}
                                className="w-full bg-white/5 border border-custom-pink/20 rounded-xl py-4 pl-12 text-3xl tracking-[0.6em] font-mono font-black text-custom-pink focus:outline-none focus:ring-4 focus:ring-custom-pink/40 transition-all text-center"
                                value={otpCode}
                                onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, ''))}
                                disabled={isExecuting}
                            />
                        </div>

                        {error && (
                            <div className="bg-red-500/10 border border-red-500/20 py-3 px-4 rounded-lg flex items-center gap-2">
                                <AlertCircle size={14} className="text-red-500 shrink-0" />
                                <p className="text-red-500 text-[10px] font-bold uppercase tracking-widest leading-tight">{error}</p>
                            </div>
                        )}

                        <ActionButton 
                            variant="pink" 
                            fullWidth 
                            type="submit" 
                            disabled={isExecuting || otpCode.length !== 6}
                            className="h-14 text-sm shadow-[0_0_20px_rgba(255,0,122,0.3)] transition-all font-black"
                        >
                            {isExecuting ? <Loader2 className="animate-spin" /> : t('buttonAuthorize')}
                        </ActionButton>
                        
                        <p className="text-[9px] text-center text-white/20 uppercase font-black tracking-widest italic px-4">
                            {tClean('criticalAction')}
                        </p>
                    </form>
                </AuraCard>
            </BaseModalBody>
        </BaseModal>
    );
}

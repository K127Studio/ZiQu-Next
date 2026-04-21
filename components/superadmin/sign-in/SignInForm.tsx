'use client';

import { useState, useEffect } from 'react';
import { signIn } from 'next-auth/react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useTranslations } from 'next-intl';
import {
    Mail, Lock, SquareAsterisk,
    Loader2, Eye, EyeOff, ArrowLeft, ShieldCheck
} from 'lucide-react';
import { AuraCard } from '@/components/special-effects/aura-card';
import ActionButton from '@/components/guest/action-button';
import { UserRole } from '@/types'; // Importiamo l'enum globale

// Raffiniamo il tipo per il tema internamente
type ThemeConfig = {
    aura: string[];
    icon: string;
    iconBg: string;
    ring: string;
    btnClass: string;
    btnVariant: 'secondary' | 'pink';
};

export default function SuperSignInForm() {
    const t = useTranslations('SuperAdminSignIn');
    const router = useRouter();
    const searchParams = useSearchParams();
    const callbackUrl = searchParams.get('callbackUrl');

    const [step, setStep] = useState<'creds' | 'mfa'>('creds');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [showPassword, setShowPassword] = useState(false);

    const [formData, setFormData] = useState({
        email: '',
        password: '',
        mfaCode: ''
    });

    const isCreds = step === 'creds';

    // --- CONFIGURAZIONE LOOK DINAMICO ---
    const theme: ThemeConfig = isCreds ? {
        aura: ['#FAE500', '#000000', '#FAE500'],
        icon: 'text-[#FAE500]',
        iconBg: 'bg-[#FAE500]/10 border-[#FAE500]/20',
        ring: 'focus:ring-[#FAE500]/40 focus:border-[#FAE500]/50',
        btnClass: 'bg-[#FAE500] hover:bg-[#FAE500]/90 text-black border-none shadow-[0_0_20px_rgba(250,229,0,0.4)]',
        btnVariant: 'secondary'
    } : {
        aura: ['var(--color-custom-pink)', '#000000', 'var(--color-custom-pink)'],
        icon: 'text-custom-pink',
        iconBg: 'bg-custom-pink/10 border-custom-pink/20',
        ring: 'focus:ring-custom-pink/40 focus:border-custom-pink/50',
        btnClass: 'shadow-[0_0_20px_rgba(255,0,122,0.4)]',
        btnVariant: 'pink'
    };

    const handleCheckAdmin = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        setError('');

        try {
            const res = await fetch('/api/admin-precheck', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    email: formData.email.trim().toLowerCase(),
                    password: formData.password
                }),
            });

            // Tipizziamo la risposta usando l'interfaccia coerente con l'altra pagina
            const data: { isSuperAdmin: boolean; role?: UserRole } = await res.json();

            if (res.ok && data.isSuperAdmin && data.role === UserRole.SUPERUSER) {
                setError('');
                setStep('mfa');
            } else {
                setError(t('errorDenied'));
            }
        } catch (err) {
            setError(t('errorServer'));
        } finally {
            setLoading(false);
        }
    };

    const executeFinalSignIn = async (codeToUse: string) => {
        setLoading(true);
        setError('');

        const result = await signIn('credentials', {
            email: formData.email.trim().toLowerCase(),
            password: formData.password,
            mfaCode: codeToUse,
            role: 'superadmin',
            redirect: false,
        });

        if (result?.error) {
            setError(t('errorMfa'));
            setLoading(false);
            setFormData(prev => ({ ...prev, mfaCode: '' }));
        } else {
            // Sanitizzazione callbackUrl
            let finalUrl = callbackUrl || '/dashboard';
            if (finalUrl.startsWith('http')) {
                try {
                    const urlObj = new URL(finalUrl);
                    finalUrl = urlObj.pathname + urlObj.search + urlObj.hash;
                } catch (e) {}
            }
            // Rimuoviamo eventuali prefissi locale esistenti per evitare conflitti con router.push
            const localesSupported = ['en', 'it', 'es', 'fr', 'de', 'ja', 'zh', 'ko'];
            const localePattern = new RegExp(`^/(${localesSupported.join('|')})(?=/|$)`, 'i');
            finalUrl = finalUrl.replace(localePattern, '');
            if (!finalUrl.startsWith('/')) finalUrl = '/' + finalUrl;

            router.push(finalUrl);
        }
    };

    useEffect(() => {
        if (step === 'mfa' && formData.mfaCode.length === 6) {
            executeFinalSignIn(formData.mfaCode);
        }
    }, [formData.mfaCode, step]);

    return (
        <div className="w-full max-w-lg relative z-10">
            <AuraCard
                className="p-10 bg-slate-950/95 backdrop-blur-3xl border border-white/5 shadow-2xl transition-all duration-700"
                colors={theme.aura}
            >
                <div className="text-center mb-10">
                    <div className={`inline-flex items-center justify-center w-20 h-20 rounded-full mb-6 border transition-all duration-700 ${theme.iconBg}`}>
                        {isCreds ? (
                            <Lock className={`${theme.icon} transition-colors duration-700`} size={36} />
                        ) : (
                            <ShieldCheck className={`${theme.icon} transition-colors duration-700`} size={36} />
                        )}
                    </div>
                    <h1 className="text-3xl font-black uppercase tracking-tighter text-white mb-2">
                        {isCreds ? t('titleCreds') : t('titleMfa')}
                    </h1>
                    <p className="text-[10px] text-white/40 uppercase tracking-[0.3em] font-bold">
                        {isCreds ? t('subtitleCreds') : t('subtitleMfa')}
                    </p>
                </div>

                <form onSubmit={isCreds ? handleCheckAdmin : (e) => e.preventDefault()} className="flex flex-col gap-6">

                    {isCreds ? (
                        <div className="space-y-4 animate-in fade-in slide-in-from-bottom-4">
                            <div className="relative group">
                                <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-white/20 group-focus-within:text-[#FAE500] transition-colors" size={18} />
                                <input
                                    type="email"
                                    required
                                    placeholder={t('emailPlaceholder')}
                                    className={`w-full bg-white/5 border border-white/10 rounded-xl py-4 pl-12 pr-4 text-sm text-white focus:outline-none focus:ring-2 transition-all ${theme.ring}`}
                                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                                />
                            </div>
                            <div className="relative group">
                                <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-white/20 group-focus-within:text-[#FAE500] transition-colors" size={18} />
                                <input
                                    type={showPassword ? 'text' : 'password'}
                                    required
                                    placeholder={t('passwordPlaceholder')}
                                    className={`w-full bg-white/5 border border-white/10 rounded-xl py-4 pl-12 pr-12 text-sm text-white focus:outline-none focus:ring-2 transition-all ${theme.ring}`}
                                    onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                                />
                                <button
                                    type="button"
                                    className="absolute right-4 top-1/2 -translate-y-1/2 text-white/20 hover:text-white transition-colors"
                                    onClick={() => setShowPassword(!showPassword)}
                                >
                                    {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                                </button>
                            </div>
                        </div>
                    ) : (
                        <div className="relative overflow-hidden rounded-xl animate-in zoom-in-95 duration-500">
                            {/* Overlay Scuro di Caricamento - Appare sopra l'input quando loading è true */}
                            {loading && (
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
                                    value={formData.mfaCode}
                                    placeholder={t('mfaPlaceholder')}
                                    className={`w-full bg-white/5 border border-custom-pink/20 rounded-xl py-8 pl-16 text-4xl tracking-[0.8em] font-mono font-black text-custom-pink focus:outline-none focus:ring-4 transition-all ${theme.ring}`}
                                    onChange={(e) => setFormData({ ...formData, mfaCode: e.target.value.replace(/\D/g, '') })}
                                    disabled={loading}
                                />
                            </div>
                        </div>
                    )}

                    {error && (
                        <div className="bg-red-500/10 border border-red-500/20 py-3 px-4 rounded-lg text-center">
                            <p className="text-red-500 text-[11px] font-bold uppercase tracking-widest">{error}</p>
                        </div>
                    )}

                    {isCreds && (
                        <div className="pt-2">
                            <ActionButton
                                variant={theme.btnVariant}
                                fullWidth
                                type="submit"
                                disabled={loading}
                                className={`h-16 text-lg transition-all duration-700 ${theme.btnClass}`}
                            >
                                {loading ? <Loader2 className="animate-spin" /> : t('buttonContinue')}
                            </ActionButton>
                        </div>
                    )}

                    {!isCreds && (
                        <button
                            type="button"
                            disabled={loading}
                            onClick={() => {
                                setStep('creds');
                                setFormData(prev => ({ ...prev, mfaCode: '' }));
                            }}
                            className="group text-[10px] text-white/20 hover:text-custom-pink flex items-center justify-center gap-2 uppercase font-bold transition-all py-2"
                        >
                            <ArrowLeft size={14} className="group-hover:-translate-x-1 transition-transform" />
                            {t('backButton')}
                        </button>
                    )}
                </form>
            </AuraCard>
        </div>
    );
}
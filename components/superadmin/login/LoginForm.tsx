'use client';

import { useState } from 'react';
import { signIn } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { 
    Mail, Lock, SquareAsterisk, 
    Loader2, Eye, EyeOff, ArrowLeft, ShieldCheck 
} from 'lucide-react';
import { AuraCard } from '@/components/special-effects/aura-card';
import ActionButton from '@/components/guest/action-button';

// Definiamo il tipo per il tema internamente per sicurezza
type ThemeConfig = {
    aura: string[];
    icon: string;
    iconBg: string;
    ring: string;
    btnClass: string;
    // Castiamo esplicitamente a 'pink' | 'secondary' ecc. per evitare l'errore TS
    btnVariant: 'secondary' | 'pink'; 
};

export default function SuperAdminLoginForm() {
    const t = useTranslations('SuperAdminLogin');
    const router = useRouter();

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
        // Inietto il giallo via className
        btnClass: 'bg-[#FAE500] hover:bg-[#FAE500]/90 text-black border-none shadow-[0_0_20px_rgba(250,229,0,0.4)]',
        btnVariant: 'secondary' // Usiamo secondary come base per non conflittare con i gradienti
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
                body: JSON.stringify({ email: formData.email, password: formData.password }),
            });
            const data = await res.json();
            if (res.ok && data.isSuperAdmin) setStep('mfa');
            else setError(t('errorDenied'));
        } catch (err) { setError(t('errorServer')); }
        finally { setLoading(false); }
    };

    const handleFinalLogin = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        setError('');
        const result = await signIn('credentials', {
            email: formData.email,
            password: formData.password,
            mfaCode: formData.mfaCode,
            role: 'superadmin',
            redirect: false,
        });

        if (result?.error) {
            setError(t('errorMfa'));
            setLoading(false);
        } else {
            router.push('/dashboard');
        }
    };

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

                <form onSubmit={isCreds ? handleCheckAdmin : handleFinalLogin} className="flex flex-col gap-6">
                    {isCreds ? (
                        <div className="space-y-4 animate-in fade-in slide-in-from-bottom-4">
                            <div className="relative group">
                                <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-white/20 group-focus-within:text-[#FAE500] transition-colors" size={18} />
                                <input
                                    type="email"
                                    required
                                    placeholder={t('emailPlaceholder')}
                                    className={`w-full bg-white/5 border border-white/10 rounded-xl py-4 pl-12 pr-4 text-sm text-white focus:outline-none focus:ring-2 transition-all ${theme.ring}`}
                                    onChange={(e) => setFormData({...formData, email: e.target.value})}
                                />
                            </div>
                            <div className="relative group">
                                <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-white/20 group-focus-within:text-[#FAE500] transition-colors" size={18} />
                                <input
                                    type={showPassword ? 'text' : 'password'}
                                    required
                                    placeholder={t('passwordPlaceholder')}
                                    className={`w-full bg-white/5 border border-white/10 rounded-xl py-4 pl-12 pr-12 text-sm text-white focus:outline-none focus:ring-2 transition-all ${theme.ring}`}
                                    onChange={(e) => setFormData({...formData, password: e.target.value})}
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
                        <div className="relative group animate-in zoom-in-95">
                            <SquareAsterisk className="absolute left-5 top-1/2 -translate-y-1/2 text-custom-pink" size={24} />
                            <input
                                type="text"
                                maxLength={6}
                                autoFocus
                                placeholder={t('mfaPlaceholder')}
                                className={`w-full bg-white/5 border border-custom-pink/20 rounded-xl py-6 pl-16 text-4xl tracking-[0.8em] font-mono font-black text-custom-pink focus:outline-none focus:ring-4 transition-all ${theme.ring}`}
                                onChange={(e) => setFormData({...formData, mfaCode: e.target.value.replace(/\D/g, '')})}
                            />
                        </div>
                    )}

                    {error && (
                        <div className="bg-red-500/10 border border-red-500/20 py-3 px-4 rounded-lg text-center">
                            <p className="text-red-500 text-[11px] font-bold uppercase tracking-widest">{error}</p>
                        </div>
                    )}

                    <div className="pt-2">
                        {/* TS FIX: Passiamo theme.btnVariant che è tipizzato correttamente 
                            e iniettiamo il giallo tramite theme.btnClass
                        */}
                        <ActionButton 
                            variant={theme.btnVariant} 
                            fullWidth 
                            type="submit" 
                            disabled={loading}
                            className={`h-16 text-lg transition-all duration-700 ${theme.btnClass}`}
                        >
                            {loading ? <Loader2 className="animate-spin" /> : (isCreds ? t('buttonContinue') : t('buttonAuthorize'))}
                        </ActionButton>
                    </div>
                    
                    {!isCreds && (
                        <button 
                            type="button" 
                            onClick={() => setStep('creds')}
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
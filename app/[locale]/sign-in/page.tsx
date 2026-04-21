'use client';

import { useState } from 'react';
import { signIn } from 'next-auth/react';
import { useTranslations } from 'next-intl';
import { useRouter, Link } from '@/lib/navigation';
import { useSearchParams } from 'next/navigation';
import {
    Mail,
    ArrowLeft,
    Loader2,
    Lock,
    Shield,
    Eye,
    EyeOff
} from 'lucide-react';
import ActionButton from '@/components/guest/action-button';
import { AuraCard } from '@/components/special-effects/aura-card';
import Navbar from '@/components/layout/Navbar';
import Icon from '@/components/common/icon';
import { validateForm, buildLoginSchema } from '@/lib/validator';
import { countryToLocale } from '@/lib/currencies';
import { QuizHost, UserRole } from '@/types';

// Tipizzazione esplicita dello stato di loading per i provider supportati
type LoadingState = 'email' | 'google' | 'apple' | null;

export default function SignInPage() {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [error, setError] = useState('');
    const [loading, setLoading] = useState<LoadingState>(null);
    const t = useTranslations('SignIn');
    const c = useTranslations('Common');
    const router = useRouter();
    const searchParams = useSearchParams();
    const callbackUrl = searchParams.get('callbackUrl');

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError('');

        // 1. Validazione Frontend (Zod/Validator)
        const schema = buildLoginSchema(t);
        const result = validateForm(schema, { email, password }, c);
        
        if (!result.isValid) {
            setError(result.errors[0]);
            return;
        }

        setLoading('email');

        try {
            // --- PRE-CHECK PER SUPERADMIN ---
            const preCheckRes = await fetch('/api/admin-precheck', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    email: email.trim().toLowerCase(),
                    password
                }),
            });

            // Tipizzazione della risposta del pre-check
            const preCheckData: { isSuperAdmin: boolean; role?: UserRole } = await preCheckRes.json();

            // Se l'utente è un SuperAdmin, blocchiamo con l'errore esplicito
            if (preCheckRes.ok && preCheckData.isSuperAdmin) {
                setError(t('superAdminError'));
                setLoading(null);
                return;
            }

            // --- SE NON È ADMIN, PROCEDIAMO CON IL LOGIN STANDARD ---
            const res = await signIn('credentials', {
                email: email.trim().toLowerCase(),
                password,
                redirect: false,
            });

            if (res?.error) {
                // Mappa dei codici errore backend esistenti
                switch (res.error) {
                    case 'MISSING_EMAIL':
                    case 'INVALID_EMAIL':
                    case 'MISSING_PASSWORD':
                    case 'INVALID_CREDENTIALS':
                        setError(t('invalidCredentials'));
                        break;
                    default:
                        setError(t('invalidCredentials'));
                }
            } else {
                // --- LOGIN SUCCESSFUL ---
                
                // 1. Sanitizzazione callbackUrl: Estraiamo solo il path relativo e rimuoviamo il locale
                let finalUrl = callbackUrl || '/dashboard';
                if (finalUrl.startsWith('http')) {
                    try {
                        const urlObj = new URL(finalUrl);
                        finalUrl = urlObj.pathname + urlObj.search + urlObj.hash;
                    } catch (e) {}
                }
                
                // Rimuoviamo eventuali prefissi locale esistenti (es: /en/...) per evitare raddoppi nel router localizzato
                const localesSupported = ['en', 'it', 'es', 'fr', 'de', 'ja', 'zh', 'ko'];
                const localePattern = new RegExp(`^/(${localesSupported.join('|')})(?=/|$)`, 'i');
                finalUrl = finalUrl.replace(localePattern, '');
                if (!finalUrl.startsWith('/')) finalUrl = '/' + finalUrl;

                try {
                    const profileRes = await fetch('/api/host/profile');
                    if (profileRes.ok) {
                        const profileData: QuizHost = await profileRes.json();
                        
                        if (profileData.country) {
                            const countryKey = profileData.country.toUpperCase() as keyof typeof countryToLocale;
                            const targetLocale = countryToLocale[countryKey];
                            
                            if (targetLocale) {
                                document.cookie = `NEXT_LOCALE=${targetLocale}; path=/; max-age=31536000`;
                                router.push(finalUrl, { locale: targetLocale });
                                return;
                            }
                        }
                    }
                } catch (e) {
                    console.error("Failed to fetch host profile for locale detection", e);
                }
                
                // Fallback: usa l'URL sanitizzato con il locale corrente
                router.push(finalUrl);
            }
        } catch (err) {
            setError(t('errorOccurred'));
        } finally {
            setLoading(null);
        }
    };

    const handleSocialLogin = async (provider: 'google' | 'apple') => {
        setLoading(provider);
        await signIn(provider, { callbackUrl: callbackUrl || '/dashboard' });
    };

    return (
        <div className="min-h-screen bg-custom-dark text-white selection:bg-custom-purple relative flex flex-col items-center justify-center p-6 overflow-hidden">

            {/* BACKGROUND GLOWS */}
            <div className="fixed inset-0 overflow-hidden opacity-30 pointer-events-none z-0">
                <div className="absolute top-[-10%] left-[-20%] w-[80%] h-[50%] bg-custom-purple rounded-full blur-[120px] animate-pulse" />
                <div className="absolute bottom-[-10%] right-[-20%] w-[80%] h-[50%] bg-custom-cyan rounded-full blur-[120px] opacity-50" />
            </div>

            <Navbar variant="absolute" page="home" />

            <div className="w-full relative z-10 mt-20">

                {/* Back button — aligned to card width */}
                <div className="w-full max-w-lg px-2 mx-auto relative z-10">
                    <button
                        onClick={() => router.back()}
                        className="inline-flex items-center gap-2 text-custom-cream/40 hover:text-custom-purple transition-all mb-6 font-black uppercase tracking-widest group text-xs"
                    >
                        <ArrowLeft size={14} className="group-hover:-translate-x-1 transition-transform" />
                        {c('back')}
                    </button>
                </div>

                <form onSubmit={handleSubmit} className="w-full max-w-lg mx-auto relative z-10">
                    <AuraCard
                        containerClassName="w-full"
                        className="p-8 sm:p-10 bg-slate-500/20 dark:bg-slate-900/40 backdrop-blur-xl backdrop-saturate-50"
                        colors={['var(--color-custom-baby)', 'var(--color-custom-pink)', 'var(--color-custom-purple)']}
                        spinSpeed={20}
                        pulseSpeed={10}
                        waveIntensity={80}
                        waveSpeed={20}
                        randomness={0.8}
                    >

                        {/* Header — compact logo + text */}
                        <div className="text-center mb-6">
                            <div className="inline-flex mb-4">
                                <span className="text-3xl md:text-4xl font-black text-custom-pink font-view text-stroke-2 text-stroke-custom-dark dark:text-stroke-custom-cream uppercase tracking-tighter">
                                    {t('title')}
                                </span>
                            </div>
                            {error && (
                                <div className="mt-3 bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 p-2 rounded-lg text-xs font-bold border border-red-100 dark:border-red-900/30 italic animate-shake">
                                    {error}
                                </div>
                            )}
                        </div>


                        {/* Social Buttons */}
                        <div className="flex flex-col gap-3 mb-5">
                            <ActionButton
                                onClick={() => handleSocialLogin('google')}
                                disabled={!!loading}
                                variant="secondary"
                                size="md"
                                fullWidth
                            >
                                <div className="flex items-center gap-2">
                                    {loading === 'google' ? <Loader2 className="animate-spin" size={16} /> : (
                                        <Icon name="google" size={16} />
                                    )}
                                    {t('googleLogin')}
                                </div>
                            </ActionButton>

                            <ActionButton
                                onClick={() => handleSocialLogin('apple')}
                                disabled={!!loading}
                                variant="secondary"
                                size="md"
                                fullWidth
                            >
                                <div className="flex items-center gap-2">
                                    {loading === 'apple' ? <Loader2 className="animate-spin" size={16} /> : (
                                        <Icon name="apple" size={16} />
                                    )}
                                    {t('appleLogin')}
                                </div>
                            </ActionButton>
                        </div>

                        {/* Divider */}
                        <div className="relative mb-5">
                            <div className="absolute inset-0 flex items-center">
                                <div className="w-full border-t border-white/10"></div>
                            </div>
                            <div className="relative flex justify-center text-[9px] font-black uppercase tracking-[0.3em]">
                                <span className="px-4 text-custom-cream/30">{t('orWithEmail')}</span>
                            </div>
                        </div>

                        {/* Email & Password Form */}
                        <div className="flex flex-col gap-3">
                            <div className="relative group">
                                <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-custom-cream/40 group-focus-within:text-custom-purple transition-colors" size={16} />
                                <input
                                    type="email"
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                    placeholder={t('emailPlaceholder')}
                                    className="w-full bg-white/5 border border-white/10 rounded-2xl py-3.5 pl-11 pr-4 text-sm font-bold focus:outline-none text-custom-cream/80 focus:border-custom-purple/50 focus:ring-4 focus:ring-custom-purple/10 transition-all placeholder:text-white/30"
                                />
                            </div>

                            <div className="relative group">
                                <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-custom-cream/40 group-focus-within:text-custom-purple transition-colors" size={16} />
                                <input
                                    type={showPassword ? 'text' : 'password'}
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    placeholder={t('passwordPlaceholder')}
                                    className="w-full bg-white/5 border border-white/10 rounded-2xl py-3.5 pl-11 pr-12 text-sm font-bold focus:outline-none text-custom-cream/80 focus:border-custom-purple/50 focus:ring-4 focus:ring-custom-purple/10 transition-all placeholder:text-white/30"
                                />
                                <button
                                    type="button"
                                    onClick={() => setShowPassword(!showPassword)}
                                    className="absolute right-4 top-1/2 -translate-y-1/2 text-custom-cream/30 hover:text-custom-cream/60 transition-colors"
                                >
                                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                                </button>
                            </div>

                            {/* Forgot Password Link */}
                            <div className="text-right -mt-1">
                                <Link
                                    href="/forgot-password"
                                    className="text-[10px] font-bold text-custom-cream/40 hover:text-custom-purple uppercase tracking-widest transition-colors"
                                >
                                    {t('forgotPassword')}
                                </Link>
                            </div>

                            <ActionButton
                                variant="gradient"
                                fullWidth
                                size="md"
                                disabled={!!loading}
                                type="submit"
                            >
                                <span className="flex items-center justify-center gap-2">
                                    {loading === 'email' ? <Loader2 className="animate-spin" size={16} /> : t('signInBtn')}
                                </span>
                            </ActionButton>
                        </div>

                        {/* Footer */}
                        <p className="mt-5 text-center text-[10px] font-bold text-custom-cream/30 uppercase tracking-widest leading-relaxed">
                            {t('notRegistered')}{' '}
                            <Link href="/sign-up" className="text-custom-cream/60 hover:text-white underline transition-all">
                                {t('signUpNow')}
                            </Link>
                        </p>
                    </AuraCard>
                </form>

                {/* Trust Badges */}
                <div className="mt-6 flex justify-center items-center gap-6 opacity-40 pointer-events-none">
                    <div className="flex items-center gap-2 text-[9px] font-black tracking-[0.2em] uppercase italic">
                        <Shield size={12} /> {t('encrypted')}
                    </div>
                    <div className="flex items-center gap-2 text-[9px] font-black tracking-[0.2em] uppercase italic">
                        <Lock size={12} /> {t('secure')}
                    </div>
                </div>
            </div>
        </div>
    );
}
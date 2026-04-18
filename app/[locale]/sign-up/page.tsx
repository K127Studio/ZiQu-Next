'use client';

import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { signIn } from 'next-auth/react';
import { useRouter, Link } from '@/lib/navigation';
import { countries, getEmojiFlag, TCountryCode } from 'countries-list';
import { getCountryCallingCode } from 'libphonenumber-js';
import {
    Mail, Lock, Phone, MapPin, Building2, Globe,
    CheckCircle2, ArrowLeft, Eye, EyeOff, Loader2, AlertCircle
} from 'lucide-react';
import { cn } from '@/lib/utils';
import ActionButton from '@/components/guest/action-button';
import { AuraCard } from '@/components/special-effects/aura-card';
import Navbar from '@/components/layout/Navbar';
import { validateForm, buildRegisterSchema } from '@/lib/validator';
import { countryToLocale } from '@/lib/currencies';

export default function SignUpPage() {
    const t = useTranslations('SignUp');
    const tCommon = useTranslations('Common');
    const tSignin = useTranslations('SignIn');
    const router = useRouter();

    const [formData, setFormData] = useState({
        email: '',
        name: '',
        phone: '',
        street: '',
        city: '',
        zipCode: '',
        country: '',
        password: '',
        confirmPassword: ''
    });

    const [loading, setLoading] = useState(false);
    const [errors, setErrors] = useState<string[]>([]); // Ora è un array per mostrare tutti gli errori
    const [success, setSuccess] = useState(false);
    const [showPassword, setShowPassword] = useState(false);

    const countryList = Object.entries(countries).map(([code, country]) => ({
        code,
        name: country.name,
        emoji: getEmojiFlag(code as TCountryCode)
    })).sort((a, b) => a.name.localeCompare(b.name));

    const handleCountryChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
        const countryCode = e.target.value;
        setFormData(prev => {
            const newData = { ...prev, country: countryCode };
            try {
                if (countryCode) {
                    const callingCode = getCountryCallingCode(countryCode as any);
                    if (!prev.phone || prev.phone.startsWith('+')) {
                        newData.phone = `+${callingCode} `;
                    }
                }
            } catch (err) {}
            return newData;
        });
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setErrors([]);
        console.log(formData);

        // 1. Validazione Centralizzata
        const schema = buildRegisterSchema(t);
        const result = validateForm(schema, formData, tCommon);

        let currentErrors = [...result.errors];


        if (currentErrors.length > 0) {
            setErrors(currentErrors);
            window.scrollTo({ top: 0, behavior: 'smooth' });
            return;
        }

        setLoading(true);

        try {
            const res = await fetch('/api/register', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(formData),
            });

            const data = await res.json();

            if (!res.ok) {
                setErrors([data.error || t('errorOccurred')]);
            } else {
                setSuccess(true);
                await signIn('credentials', {
                    email: formData.email,
                    password: formData.password,
                    redirect: false,
                });
                
                const targetLocale = countryToLocale[formData.country.toUpperCase()];
                if (targetLocale) {
                    document.cookie = `NEXT_LOCALE=${targetLocale}; path=/; max-age=31536000`;
                    setTimeout(() => router.push('/dashboard', { locale: targetLocale }), 2000);
                } else {
                    setTimeout(() => router.push('/dashboard'), 2000);
                }
            }
        } catch (err) {
            setErrors([t('errorOccurred')]);
        } finally {
            setLoading(false);
        }
    };

    // Helper per le Label con asterisco
    const FieldLabel = ({ label, required }: { label: string; required?: boolean }) => (
        <label className="text-[10px] font-black uppercase tracking-widest text-custom-cream/40 ml-2 mb-1.5 flex items-center gap-1">
            {label} {required && <span className="text-custom-pink text-xs">*</span>}
        </label>
    );

    return (
        <div className="min-h-screen bg-custom-dark text-white selection:bg-custom-purple relative flex flex-col items-center justify-center p-6 overflow-x-hidden py-24">
            
            <div className="fixed inset-0 overflow-hidden opacity-30 pointer-events-none z-0">
                <div className="absolute top-[-10%] left-[-20%] w-[80%] h-[50%] bg-custom-purple rounded-full blur-[120px] animate-pulse" />
                <div className="absolute bottom-[-10%] right-[-20%] w-[80%] h-[50%] bg-custom-cyan rounded-full blur-[120px] opacity-50" />
            </div>

            <Navbar variant="absolute" page="home" />

            <div className="w-full relative z-10">
                <div className="w-full max-w-2xl px-2 mx-auto">
                    <button
                        onClick={() => router.back()}
                        className="inline-flex items-center gap-2 text-custom-cream/40 hover:text-custom-purple transition-all mb-6 font-black uppercase tracking-widest group text-xs"
                    >
                        <ArrowLeft size={14} className="group-hover:-translate-x-1 transition-transform" />
                        {tCommon('back')}
                    </button>
                </div>

                <form onSubmit={handleSubmit} className="w-full max-w-2xl mx-auto">
                    <AuraCard
                        containerClassName="w-full"
                        className="p-8 sm:p-10 bg-slate-500/20 dark:bg-slate-900/40 backdrop-blur-xl backdrop-saturate-50"
                        colors={['var(--color-custom-baby)', 'var(--color-custom-pink)', 'var(--color-custom-purple)']}
                    >
                        <div className="text-center mb-10">
                            <h1 className="text-3xl md:text-4xl font-black text-custom-pink font-view text-stroke-1 dark:text-stroke-custom-cream uppercase tracking-tighter mb-2">
                                {t('title')}
                            </h1>
                            
                            {/* Alert Box per tutti gli errori */}
                            {errors.length > 0 && (
                                <div className="mt-4 bg-red-900/20 text-red-400 p-4 rounded-2xl text-xs font-bold border border-red-900/30 italic animate-shake flex flex-col gap-2 text-left">
                                    {errors.map((err, i) => (
                                        <div key={i} className="flex items-center gap-2">
                                            <AlertCircle size={14} className="shrink-0" />
                                            <span>{err}</span>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>

                        {success ? (
                            <div className="flex flex-col items-center justify-center py-12 space-y-6 animate-in zoom-in duration-500">
                                <div className="w-20 h-20 bg-emerald-500/20 rounded-full flex items-center justify-center border border-emerald-500/50">
                                    <CheckCircle2 className="text-emerald-500" size={40} />
                                </div>
                                <p className="text-xl font-black text-emerald-500 uppercase tracking-widest">{t('success')}</p>
                            </div>
                        ) : (
                            <div className="space-y-6">
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-x-4 gap-y-6">
                                    
                                    {/* Host Name */}
                                    <div className="flex flex-col">
                                        <FieldLabel label={t('name')} required />
                                        <div className="relative group">
                                            <Building2 className="absolute left-4 top-1/2 -translate-y-1/2 text-custom-cream/40 group-focus-within:text-custom-purple transition-colors" size={16} />
                                            <input
                                                type="text"
                                                placeholder={t('namePlaceholder')}
                                                value={formData.name}
                                                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                                                className="w-full bg-white/5 border border-white/10 rounded-2xl py-3.5 pl-11 pr-4 text-sm font-bold focus:outline-none text-custom-cream/80 focus:border-custom-purple/50 focus:ring-4 focus:ring-custom-purple/10 transition-all"
                                            />
                                        </div>
                                    </div>

                                    {/* Email */}
                                    <div className="flex flex-col">
                                        <FieldLabel label={t('email')} required />
                                        <div className="relative group">
                                            <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-custom-cream/40 group-focus-within:text-custom-cyan transition-colors" size={16} />
                                            <input
                                                type="email"
                                                placeholder={t('emailPlaceholder')}
                                                value={formData.email}
                                                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                                                className="w-full bg-white/5 border border-white/10 rounded-2xl py-3.5 pl-11 pr-4 text-sm font-bold focus:outline-none text-custom-cream/80 focus:border-custom-cyan/50 focus:ring-4 focus:ring-custom-cyan/10 transition-all"
                                            />
                                        </div>
                                    </div>

                                    {/* Country */}
                                    <div className="flex flex-col">
                                        <FieldLabel label={t('country')} required />
                                        <div className="relative group">
                                            <Globe className="absolute left-4 top-1/2 -translate-y-1/2 text-custom-cream/40 group-focus-within:text-custom-pink transition-colors" size={16} />
                                            <select
                                                value={formData.country}
                                                onChange={handleCountryChange}
                                                className="w-full bg-white/5 border border-white/10 rounded-2xl py-3.5 pl-11 pr-4 text-sm font-bold focus:outline-none text-custom-cream/80 focus:border-custom-pink/50 focus:ring-4 focus:ring-custom-pink/10 transition-all appearance-none"
                                            >
                                                <option value="" className="bg-slate-900">{t('selectCountry')}</option>
                                                {countryList.map(c => (
                                                    <option key={c.code} value={c.code} className="bg-slate-900">
                                                        {c.emoji} {c.name}
                                                    </option>
                                                ))}
                                            </select>
                                        </div>
                                    </div>

                                    {/* Phone */}
                                    <div className="flex flex-col">
                                        <FieldLabel label={t('phone')} />
                                        <div className="relative group">
                                            <Phone className="absolute left-4 top-1/2 -translate-y-1/2 text-custom-cream/40 group-focus-within:text-custom-purple transition-colors" size={16} />
                                            <input
                                                type="tel"
                                                placeholder={t('phonePlaceholder')}
                                                value={formData.phone}
                                                onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                                                className="w-full bg-white/5 border border-white/10 rounded-2xl py-3.5 pl-11 pr-4 text-sm font-bold focus:outline-none text-custom-cream/80 focus:border-custom-purple/50 focus:ring-4 focus:ring-custom-purple/10 transition-all"
                                            />
                                        </div>
                                    </div>

                                    {/* Street */}
                                    <div className="flex flex-col md:col-span-2">
                                        <FieldLabel label={t('street')} required />
                                        <div className="relative group">
                                            <MapPin className="absolute left-4 top-1/2 -translate-y-1/2 text-custom-cream/40 group-focus-within:text-custom-cyan transition-colors" size={16} />
                                            <input
                                                type="text"
                                                placeholder={t('streetPlaceholder')}
                                                value={formData.street}
                                                onChange={(e) => setFormData({ ...formData, street: e.target.value })}
                                                className="w-full bg-white/5 border border-white/10 rounded-2xl py-3.5 pl-11 pr-4 text-sm font-bold focus:outline-none text-custom-cream/80 focus:border-custom-cyan/50 focus:ring-4 focus:ring-custom-cyan/10 transition-all"
                                            />
                                        </div>
                                    </div>

                                    {/* City */}
                                    <div className="flex flex-col">
                                        <FieldLabel label={t('city')} required />
                                        <input
                                            type="text"
                                            placeholder={t('cityPlaceholder')}
                                            value={formData.city}
                                            onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                                            className="w-full bg-white/5 border border-white/10 rounded-2xl py-3.5 px-6 text-sm font-bold focus:outline-none text-custom-cream/80 focus:border-custom-purple/50 focus:ring-4 focus:ring-custom-purple/10 transition-all"
                                        />
                                    </div>

                                    {/* ZIP */}
                                    <div className="flex flex-col">
                                        <FieldLabel label={t('zipCode')} required />
                                        <input
                                            type="text"
                                            placeholder={t('zipCodePlaceholder')}
                                            value={formData.zipCode}
                                            onChange={(e) => setFormData({ ...formData, zipCode: e.target.value })}
                                            className="w-full bg-white/5 border border-white/10 rounded-2xl py-3.5 px-6 text-sm font-bold focus:outline-none text-custom-cream/80 focus:border-custom-purple/50 focus:ring-4 focus:ring-custom-purple/10 transition-all"
                                        />
                                    </div>

                                    {/* Password */}
                                    <div className="flex flex-col">
                                        <FieldLabel label={t('password')} required />
                                        <div className="relative group">
                                            <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-custom-cream/40 group-focus-within:text-custom-purple transition-colors" size={16} />
                                            <input
                                                type={showPassword ? 'text' : 'password'}
                                                placeholder={t('passwordPlaceholder')}
                                                value={formData.password}
                                                onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                                                className="w-full bg-white/5 border border-white/10 rounded-2xl py-3.5 pl-11 pr-12 text-sm font-bold focus:outline-none text-custom-cream/80 focus:border-custom-purple/50 focus:ring-4 focus:ring-custom-purple/10 transition-all"
                                            />
                                            <button
                                                type="button"
                                                onClick={() => setShowPassword(!showPassword)}
                                                className="absolute right-4 top-1/2 -translate-y-1/2 text-custom-cream/30 hover:text-custom-cream/60 transition-colors"
                                            >
                                                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                                            </button>
                                        </div>
                                    </div>

                                    {/* Confirm Password */}
                                    <div className="flex flex-col">
                                        <FieldLabel label={t('confirmPassword')} required />
                                        <div className="relative group">
                                            <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-custom-cream/40 group-focus-within:text-custom-purple transition-colors" size={16} />
                                            <input
                                                type={showPassword ? 'text' : 'password'}
                                                placeholder={t('confirmPassword')}
                                                value={formData.confirmPassword}
                                                onChange={(e) => setFormData({ ...formData, confirmPassword: e.target.value })}
                                                className="w-full bg-white/5 border border-white/10 rounded-2xl py-3.5 pl-11 pr-4 text-sm font-bold focus:outline-none text-custom-cream/80 focus:border-custom-purple/50 focus:ring-4 focus:ring-custom-purple/10 transition-all"
                                            />
                                        </div>
                                    </div>
                                </div>

                                <ActionButton
                                    variant="gradient"
                                    fullWidth
                                    size="md"
                                    disabled={loading}
                                    type="submit"
                                    className="mt-6"
                                >
                                    <span className="flex items-center justify-center gap-2">
                                        {loading ? <Loader2 className="animate-spin" size={16} /> : t('signUpBtn')}
                                    </span>
                                </ActionButton>

                                <p className="mt-6 text-center text-[10px] font-bold text-custom-cream/30 uppercase tracking-widest leading-relaxed">
                                    {t('alreadyHaveAccount')}{' '}
                                    <Link href="/sign-in" className="text-custom-cream/60 hover:text-white underline transition-all">
                                        {tSignin('signInBtn')}
                                    </Link>
                                </p>
                            </div>
                        )}
                    </AuraCard>
                </form>
            </div>
        </div>
    );
}
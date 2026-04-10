'use client';

import { useState, useEffect } from 'react';
import { useTranslations } from 'next-intl';
import { signIn } from 'next-auth/react';
import { useRouter, Link } from '@/lib/navigation';
import { countries, ICountry, getEmojiFlag, TCountryCode } from 'countries-list';
import { getCountryCallingCode } from 'libphonenumber-js';
import {
    Mail,
    Lock,
    User as UserIcon,
    Phone,
    MapPin,
    Building2,
    Flag,
    Globe,
    CheckCircle2,
    AlertCircle,
    ArrowLeft,
    Eye,
    EyeOff
} from 'lucide-react';
import { cn } from '@/lib/utils';

export default function RegisterPage() {
    const t = useTranslations('Register');
    const tLogin = useTranslations('Login');
    const router = useRouter();

    const [formData, setFormData] = useState({
        email: '',
        hostName: '',
        phone: '',
        street: '',
        city: '',
        zipCode: '',
        country: '',
        password: '',
        confirmPassword: ''
    });

    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [success, setSuccess] = useState(false);
    const [validationErrors, setValidationErrors] = useState<Record<string, string>>({});
    const [showPassword, setShowPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);

    const validateField = (name: string, value: string) => {
        let errorMsg = '';
        if (!value && name !== 'phone') {
            errorMsg = t('fieldRequired');
        } else if (name === 'email') {
            const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
            if (!emailRegex.test(value)) errorMsg = t('invalidEmail');
        } else if (name === 'phone' && value) {
            const phoneRegex = /^[0-9+\s\(\)\-]+$/;
            if (!phoneRegex.test(value)) errorMsg = t('invalidPhone');
        } else if (name === 'password') {
            const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*[0-9])(?=.*[!@#$%^&*(),.?":{}|<> \-_]).{8,}$/;
            if (!passwordRegex.test(value)) errorMsg = t('passwordTooWeak');
        } else if (name === 'confirmPassword' && value !== formData.password) {
            errorMsg = t('passwordsDoNotMatch');
        }

        setValidationErrors(prev => ({
            ...prev,
            [name]: errorMsg
        }));

        return !errorMsg;
    };

    const handleBlur = (e: React.FocusEvent<HTMLInputElement | HTMLSelectElement>) => {
        validateField(e.target.name || e.target.id, e.target.value);
    };

    // Prepare country list for select
    const countryList = Object.entries(countries).map(([code, country]) => ({
        code,
        name: country.name,
        emoji: getEmojiFlag(code as TCountryCode)
    })).sort((a, b) => a.name.localeCompare(b.name));

    const handleCountryChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
        const countryCode = e.target.value;
        setFormData(prev => {
            const newData = { ...prev, country: countryCode };

            // Try to get calling code for the selected country
            try {
                if (countryCode) {
                    const callingCode = getCountryCallingCode(countryCode as any);
                    // Only prefill if the phone field is empty or just has a prefix
                    if (!prev.phone || prev.phone.startsWith('+')) {
                        newData.phone = `+${callingCode} `;
                    }
                }
            } catch (err) {
                console.warn('Could not find calling code for', countryCode);
            }

            return newData;
        });
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();

        // Final validation check
        let isFormValid = true;
        const requiredFields = ['hostName', 'email', 'country', 'city', 'zipCode', 'street', 'password', 'confirmPassword'];

        const newErrors: Record<string, string> = {};
        requiredFields.forEach(field => {
            if (!(formData as any)[field]) {
                newErrors[field] = t('fieldRequired');
                isFormValid = false;
            }
        });

        if (formData.email) {
            const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
            if (!emailRegex.test(formData.email)) {
                newErrors.email = t('invalidEmail');
                isFormValid = false;
            }
        }

        if (formData.phone) {
            const phoneRegex = /^[0-9+\s\(\)\-]+$/;
            if (!phoneRegex.test(formData.phone)) {
                newErrors.phone = t('invalidPhone');
                isFormValid = false;
            }
        }

        if (formData.password) {
            const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*[0-9])(?=.*[!@#$%^&*(),.?":{}|<> \-_]).{8,}$/;
            if (!passwordRegex.test(formData.password)) {
                newErrors.password = t('passwordTooWeak');
                isFormValid = false;
            }
        }

        if (formData.password !== formData.confirmPassword) {
            newErrors.confirmPassword = t('passwordsDoNotMatch');
            isFormValid = false;
        }

        if (!isFormValid) {
            setValidationErrors(newErrors);
            return;
        }

        setLoading(true);
        setError('');

        try {
            const res = await fetch('/api/register', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(formData),
            });

            const data = await res.json();

            if (!res.ok) {
                setError(data.error || t('errorOccurred'));
            } else {
                setSuccess(true);
                // Automatically sign in the user
                await signIn('credentials', {
                    email: formData.email,
                    password: formData.password,
                    redirect: false,
                });

                setTimeout(() => {
                    router.push('/dashboard');
                }, 2000);
            }
        } catch (err) {
            setError(t('errorOccurred'));
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen bg-custom-dark flex flex-col items-center justify-center p-4 md:p-8 transition-colors font-sans py-12">

            <div className="w-full max-w-2xl bg-custom-cream dark:bg-custom-dark/80 backdrop-blur-md rounded-[3rem] p-8 md:p-12 shadow-2xl border border-custom-dark/10 dark:border-custom-cream/10 transition-colors relative overflow-hidden">
                {/* Background Decor */}
                <div className="absolute top-0 right-0 w-64 h-64 bg-custom-purple/10 rounded-full blur-3xl -mr-32 -mt-32 pointer-events-none" />
                <div className="absolute bottom-0 left-0 w-64 h-64 bg-custom-cyan/10 rounded-full blur-3xl -ml-32 -mb-32 pointer-events-none" />

                <div className="text-center mb-12 relative z-10">
                    <h1 className="text-4xl md:text-5xl font-black text-custom-dark dark:text-custom-cream uppercase tracking-tighter mb-2 transition-colors">
                        {t('title')}
                    </h1>
                    <p className="text-custom-dark/60 dark:text-custom-cream/60 font-medium italic transition-colors">
                        {t('subtitle')}
                    </p>
                </div>

                {success ? (
                    <div className="flex flex-col items-center justify-center py-12 space-y-6 animate-in zoom-in duration-500">
                        <div className="w-24 h-24 bg-emerald-500/20 rounded-full flex items-center justify-center border border-emerald-500/50">
                            <CheckCircle2 className="text-emerald-500" size={48} />
                        </div>
                        <p className="text-2xl font-black text-emerald-500 uppercase tracking-tight">
                            {t('success')}
                        </p>
                    </div>
                ) : (
                    <form onSubmit={handleSubmit} className="space-y-8 relative z-10">
                        {error && (
                            <div className="bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 p-6 rounded-2xl text-sm font-bold border border-red-100 dark:border-red-900/30 italic animate-shake flex items-center gap-3">
                                <AlertCircle size={20} />
                                {error}
                            </div>
                        )}

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            {/* Host ID / Name */}
                            <div className="space-y-2">
                                <label className="text-[10px] font-black uppercase tracking-widest text-custom-dark/40 dark:text-custom-cream/40 ml-2">
                                    {t('hostName')}
                                </label>
                                <div className="relative group">
                                    <div className="absolute left-5 top-1/2 -translate-y-1/2 text-custom-dark/30 dark:text-custom-cream/30 group-focus-within:text-custom-purple transition-colors">
                                        <Building2 size={18} />
                                    </div>
                                    <input
                                        type="text"
                                        name="hostName"
                                        value={formData.hostName}
                                        onChange={(e) => setFormData({ ...formData, hostName: e.target.value })}
                                        onBlur={handleBlur}
                                        placeholder={t('hostNamePlaceholder')}
                                        className={cn(
                                            "w-full bg-white dark:bg-custom-dark border-none rounded-2xl pl-12 pr-6 py-4 font-bold text-custom-dark dark:text-custom-cream focus:ring-4 transition-all outline-none",
                                            validationErrors.hostName ? "ring-2 ring-red-500/50" : "focus:ring-custom-purple/20"
                                        )}
                                        required
                                    />
                                </div>
                                {validationErrors.hostName && (
                                    <p className="text-[10px] text-red-500 font-bold ml-2 animate-in fade-in slide-in-from-top-1">{validationErrors.hostName}</p>
                                )}
                            </div>

                            {/* Email */}
                            <div className="space-y-2">
                                <label className="text-[10px] font-black uppercase tracking-widest text-custom-dark/40 dark:text-custom-cream/40 ml-2">
                                    {t('email')}
                                </label>
                                <div className="relative group">
                                    <div className="absolute left-5 top-1/2 -translate-y-1/2 text-custom-dark/30 dark:text-custom-cream/30 group-focus-within:text-custom-cyan transition-colors">
                                        <Mail size={18} />
                                    </div>
                                    <input
                                        type="email"
                                        name="email"
                                        value={formData.email}
                                        onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                                        onBlur={handleBlur}
                                        placeholder={t('emailPlaceholder')}
                                        className={cn(
                                            "w-full bg-white dark:bg-custom-dark border-none rounded-2xl pl-12 pr-6 py-4 font-bold text-custom-dark dark:text-custom-cream focus:ring-4 transition-all outline-none",
                                            validationErrors.email ? "ring-2 ring-red-500/50" : "focus:ring-custom-cyan/20"
                                        )}
                                        required
                                    />
                                </div>
                                {validationErrors.email && (
                                    <p className="text-[10px] text-red-500 font-bold ml-2 animate-in fade-in slide-in-from-top-1">{validationErrors.email}</p>
                                )}
                            </div>

                            {/* Country */}
                            <div className="space-y-2">
                                <label className="text-[10px] font-black uppercase tracking-widest text-custom-dark/40 dark:text-custom-cream/40 ml-2">
                                    {t('country')}
                                </label>
                                <div className="relative group">
                                    <div className="absolute left-5 top-1/2 -translate-y-1/2 text-custom-dark/30 dark:text-custom-cream/30 group-focus-within:text-custom-yellow transition-colors">
                                        <Globe size={18} />
                                    </div>
                                    <select
                                        name="country"
                                        id="country"
                                        value={formData.country}
                                        onChange={handleCountryChange}
                                        onBlur={handleBlur}
                                        className={cn(
                                            "w-full bg-white dark:bg-custom-dark border-none rounded-2xl pl-12 pr-6 py-4 font-bold text-custom-dark dark:text-custom-cream focus:ring-4 transition-all outline-none appearance-none",
                                            validationErrors.country ? "ring-2 ring-red-500/50" : "focus:ring-custom-yellow/20"
                                        )}
                                        required
                                    >
                                        <option value="">{t('selectCountry')}</option>
                                        {countryList.map(c => (
                                            <option key={c.code} value={c.code}>
                                                {c.emoji} {c.name}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                                {validationErrors.country && (
                                    <p className="text-[10px] text-red-500 font-bold ml-2 animate-in fade-in slide-in-from-top-1">{validationErrors.country}</p>
                                )}
                            </div>

                            {/* Phone */}
                            <div className="space-y-2">
                                <label className="text-[10px] font-black uppercase tracking-widest text-custom-dark/40 dark:text-custom-cream/40 ml-2">
                                    {t('phone')}
                                </label>
                                <div className="relative group">
                                    <div className="absolute left-5 top-1/2 -translate-y-1/2 text-custom-dark/30 dark:text-custom-cream/30 group-focus-within:text-custom-pink transition-colors">
                                        <Phone size={18} />
                                    </div>
                                    <input
                                        type="tel"
                                        name="phone"
                                        value={formData.phone}
                                        onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                                        onBlur={handleBlur}
                                        placeholder={t('phonePlaceholder')}
                                        className={cn(
                                            "w-full bg-white dark:bg-custom-dark border-none rounded-2xl pl-12 pr-6 py-4 font-bold text-custom-dark dark:text-custom-cream focus:ring-4 transition-all outline-none",
                                            validationErrors.phone ? "ring-2 ring-red-500/50" : "focus:ring-custom-pink/20"
                                        )}
                                    />
                                </div>
                                {validationErrors.phone && (
                                    <p className="text-[10px] text-red-500 font-bold ml-2 animate-in fade-in slide-in-from-top-1">{validationErrors.phone}</p>
                                )}
                            </div>

                            {/* Street */}
                            <div className="md:col-span-2 space-y-2">
                                <label className="text-[10px] font-black uppercase tracking-widest text-custom-dark/40 dark:text-custom-cream/40 ml-2">
                                    {t('street')}
                                </label>
                                <div className="relative group">
                                    <div className="absolute left-5 top-1/2 -translate-y-1/2 text-custom-dark/30 dark:text-custom-cream/30 group-focus-within:text-custom-purple transition-colors">
                                        <MapPin size={18} />
                                    </div>
                                    <input
                                        type="text"
                                        name="street"
                                        value={formData.street}
                                        onChange={(e) => setFormData({ ...formData, street: e.target.value })}
                                        onBlur={handleBlur}
                                        placeholder={t('streetPlaceholder')}
                                        className={cn(
                                            "w-full bg-white dark:bg-custom-dark border-none rounded-2xl pl-12 pr-6 py-4 font-bold text-custom-dark dark:text-custom-cream focus:ring-4 transition-all outline-none",
                                            validationErrors.street ? "ring-2 ring-red-500/50" : "focus:ring-custom-purple/20"
                                        )}
                                        required
                                    />
                                </div>
                                {validationErrors.street && (
                                    <p className="text-[10px] text-red-500 font-bold ml-2 animate-in fade-in slide-in-from-top-1">{validationErrors.street}</p>
                                )}
                            </div>

                            {/* City */}
                            <div className="space-y-2">
                                <label className="text-[10px] font-black uppercase tracking-widest text-custom-dark/40 dark:text-custom-cream/40 ml-2">
                                    {t('city')}
                                </label>
                                <input
                                    type="text"
                                    name="city"
                                    value={formData.city}
                                    onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                                    onBlur={handleBlur}
                                    placeholder={t('cityPlaceholder')}
                                    className={cn(
                                        "w-full bg-white dark:bg-custom-dark border-none rounded-2xl px-6 py-4 font-bold text-custom-dark dark:text-custom-cream focus:ring-4 transition-all outline-none",
                                        validationErrors.city ? "ring-2 ring-red-500/50" : "focus:ring-custom-cyan/20"
                                    )}
                                    required
                                />
                                {validationErrors.city && (
                                    <p className="text-[10px] text-red-500 font-bold ml-2 animate-in fade-in slide-in-from-top-1">{validationErrors.city}</p>
                                )}
                            </div>

                            {/* ZIP Code */}
                            <div className="space-y-2">
                                <label className="text-[10px] font-black uppercase tracking-widest text-custom-dark/40 dark:text-custom-cream/40 ml-2">
                                    {t('zipCode')}
                                </label>
                                <input
                                    type="text"
                                    name="zipCode"
                                    value={formData.zipCode}
                                    onChange={(e) => setFormData({ ...formData, zipCode: e.target.value })}
                                    onBlur={handleBlur}
                                    placeholder={t('zipCodePlaceholder')}
                                    className={cn(
                                        "w-full bg-white dark:bg-custom-dark border-none rounded-2xl px-6 py-4 font-bold text-custom-dark dark:text-custom-cream focus:ring-4 transition-all outline-none",
                                        validationErrors.zipCode ? "ring-2 ring-red-500/50" : "focus:ring-custom-cyan/20"
                                    )}
                                    required
                                />
                                {validationErrors.zipCode && (
                                    <p className="text-[10px] text-red-500 font-bold ml-2 animate-in fade-in slide-in-from-top-1">{validationErrors.zipCode}</p>
                                )}
                            </div>

                            {/* Password */}
                            <div className="space-y-2">
                                <label className="text-[10px] font-black uppercase tracking-widest text-custom-dark/40 dark:text-custom-cream/40 ml-2">
                                    {t('password')}
                                </label>
                                <div className="relative group">
                                    <div className="absolute left-5 top-1/2 -translate-y-1/2 text-custom-dark/30 dark:text-custom-cream/30 group-focus-within:text-custom-purple transition-colors">
                                        <Lock size={18} />
                                    </div>
                                    <input
                                        type={showPassword ? "text" : "password"}
                                        name="password"
                                        value={formData.password}
                                        onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                                        onBlur={handleBlur}
                                        className={cn(
                                            "w-full bg-white dark:bg-custom-dark border-none rounded-2xl pl-12 pr-14 py-4 font-bold text-custom-dark dark:text-custom-cream focus:ring-4 transition-all outline-none",
                                            validationErrors.password ? "ring-2 ring-red-500/50" : "focus:ring-custom-purple/20"
                                        )}
                                        required
                                    />
                                    <button
                                        type="button"
                                        onClick={() => setShowPassword(!showPassword)}
                                        className="absolute right-4 top-1/2 -translate-y-1/2 text-custom-dark/20 dark:text-custom-cream/20 hover:text-custom-purple transition-colors p-2"
                                    >
                                        {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                                    </button>
                                </div>
                                {validationErrors.password && (
                                    <p className="text-[10px] text-red-500 font-bold ml-2 animate-in fade-in slide-in-from-top-1 max-w-[280px]">{validationErrors.password}</p>
                                )}
                            </div>

                            {/* Confirm Password */}
                            <div className="space-y-2">
                                <label className="text-[10px] font-black uppercase tracking-widest text-custom-dark/40 dark:text-custom-cream/40 ml-2">
                                    {t('confirmPassword')}
                                </label>
                                <div className="relative group">
                                    <div className="absolute left-5 top-1/2 -translate-y-1/2 text-custom-dark/30 dark:text-custom-cream/30 group-focus-within:text-custom-purple transition-colors">
                                        <Lock size={18} />
                                    </div>
                                    <input
                                        type={showConfirmPassword ? "text" : "password"}
                                        name="confirmPassword"
                                        value={formData.confirmPassword}
                                        onChange={(e) => setFormData({ ...formData, confirmPassword: e.target.value })}
                                        onBlur={handleBlur}
                                        className={cn(
                                            "w-full bg-white dark:bg-custom-dark border-none rounded-2xl pl-12 pr-14 py-4 font-bold text-custom-dark dark:text-custom-cream focus:ring-4 transition-all outline-none",
                                            validationErrors.confirmPassword ? "ring-2 ring-red-500/50" : "focus:ring-custom-purple/20"
                                        )}
                                        required
                                    />
                                    <button
                                        type="button"
                                        onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                                        className="absolute right-4 top-1/2 -translate-y-1/2 text-custom-dark/20 dark:text-custom-cream/20 hover:text-custom-purple transition-colors p-2"
                                    >
                                        {showConfirmPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                                    </button>
                                </div>
                                {validationErrors.confirmPassword && (
                                    <p className="text-[10px] text-red-500 font-bold ml-2 animate-in fade-in slide-in-from-top-1">{validationErrors.confirmPassword}</p>
                                )}
                            </div>
                        </div>

                        <button
                            type="submit"
                            disabled={loading}
                            className="w-full bg-linear-to-r from-custom-purple to-custom-pink text-white py-6 rounded-4xl font-black text-xl uppercase tracking-[0.2em] enabled:hover:scale-[1.02] enabled:active:scale-[0.98] transition-all disabled:opacity-30 shadow-2xl shadow-custom-purple/20 mt-8"
                        >
                            {loading ? t('registering') : t('registerBtn')}
                        </button>

                        <p className="text-center text-custom-dark/60 dark:text-custom-cream/60 font-bold uppercase text-[10px] tracking-widest">
                            <Link href="/login" className="hover:text-custom-purple transition-colors">
                                {t('alreadyHaveAccount')}
                            </Link>
                        </p>
                    </form>
                )}
            </div>
        </div>
    );
}

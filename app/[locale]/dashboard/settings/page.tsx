'use client';

import { useState, useEffect } from 'react';
import { useSession } from 'next-auth/react';
import {
    User,
    Phone,
    Image as ImageIcon,
    Globe,
    Save,
    Loader2,
    CheckCircle2,
    Trash2,
    Pencil,
    MapPin,
    ExternalLink
} from 'lucide-react';
import { countries, ICountry, getEmojiFlag, TCountryCode } from 'countries-list';
import { getCountryCallingCode } from 'libphonenumber-js';
import { cn } from '@/lib/utils';
import { useTranslations, useLocale } from 'next-intl';
import { useRouter, usePathname } from '@/lib/navigation';

const LANGUAGES = [
    { code: 'en', name: 'English', flag: '🇺🇸' },
    { code: 'it', name: 'Italiano', flag: '🇮🇹' },
    { code: 'es', name: 'Español', flag: '🇪🇸' },
    { code: 'fr', name: 'Français', flag: '🇫🇷' },
    { code: 'de', name: 'Deutsch', flag: '🇩🇪' },
    { code: 'ja', name: '日本語', flag: '🇯🇵' },
    { code: 'zh', name: '中文', flag: '🇨🇳' },
    { code: 'ko', name: '한국어', flag: '🇰🇷' },
];

export default function SettingsPage() {
    const { data: session, update } = useSession();
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [success, setSuccess] = useState(false);
    const t = useTranslations('Settings');
    const commonT = useTranslations('Common');
    const locale = useLocale();
    const router = useRouter();
    const pathname = usePathname();

    const [selectedLanguage, setSelectedLanguage] = useState(locale);

    const [formData, setFormData] = useState<{
        logo: File | string | null;
        banner: File | string | null;
        name: string;
        phone: string;
        country: string;
        city: string;
        zipCode: string;
        street: string;
    }>({
        logo: null,
        banner: null,
        name: '',
        phone: '',
        country: '',
        city: '',
        zipCode: '',
        street: '',
    });
    const [deleteBanner, setDeleteBanner] = useState(false);
    const [deleteLogo, setDeleteLogo] = useState(false);
    const [activePlan, setActivePlan] = useState<any>(null);
    const [quizCount, setQuizCount] = useState(0);
    const [validationErrors, setValidationErrors] = useState<Record<string, string>>({});

    const validateField = (name: string, value: string) => {
        let errorMsg = '';
        if (!value && name !== 'phone') {
            errorMsg = t('fieldRequired');
        } else if (name === 'phone' && value) {
            const phoneRegex = /^[0-9+\s\(\)\-]+$/;
            if (!phoneRegex.test(value)) errorMsg = t('invalidPhone');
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

    const countryList = Object.entries(countries).map(([code, country]) => ({
        code,
        name: country.name,
        emoji: getEmojiFlag(code as TCountryCode)
    })).sort((a, b) => a.name.localeCompare(b.name));

    const handleCountryChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
        const countryCode = e.target.value;
        setFormData(prev => {
            const newData = { ...prev, country: countryCode };
            // Try to get calling code
            try {
                if (countryCode) {
                    const callingCode = getCountryCallingCode(countryCode as any);
                    if (!prev.phone || prev.phone.startsWith('+')) {
                        newData.phone = `+${callingCode} `;
                    }
                }
            } catch (err) { }
            return newData;
        });
        validateField('country', countryCode);
    };

    useEffect(() => {
        const fetchProfile = async () => {
            try {
                const res = await fetch('/api/host/profile');
                const data = await res.json();
                if (data && !data.error) {
                    setFormData({
                        logo: data.logo ? `/api/host/image?type=logo&t=${Date.now()}` : null,
                        banner: data.banner ? `/api/host/image?type=banner&t=${Date.now()}` : null,
                        name: data.user?.name || '',
                        phone: data.phone || '',
                        country: data.country || '',
                        city: data.city || '',
                        zipCode: data.zipCode || '',
                        street: data.street || '',
                    });
                    if (data.subscriptionPlans && data.subscriptionPlans.length > 0) {
                        setActivePlan(data.subscriptionPlans[0]);
                    }
                    setQuizCount(data._count?.quizzes || 0);
                }
            } catch (err) {
                console.error(err);
            } finally {
                setLoading(false);
            }
        };
        fetchProfile();
    }, []);

    const handleSave = async (e: React.FormEvent) => {
        e.preventDefault();
        setSaving(true);
        setSuccess(false);

        // Validate all required fields
        let isFormValid = true;
        const requiredFields = ['name', 'country', 'city', 'zipCode', 'street'];
        const newErrors: Record<string, string> = {};

        requiredFields.forEach(field => {
            if (!(formData as any)[field]) {
                newErrors[field] = t('fieldRequired');
                isFormValid = false;
            }
        });

        if (formData.phone) {
            const phoneRegex = /^[0-9+\s\(\)\-]+$/;
            if (!phoneRegex.test(formData.phone)) {
                newErrors.phone = t('invalidPhone');
                isFormValid = false;
            }
        }

        if (!isFormValid) {
            setValidationErrors(newErrors);
            setSaving(false);
            return;
        }

        const sendData = new FormData();
        sendData.append('name', formData.name);
        sendData.append('phone', formData.phone);
        sendData.append('country', formData.country);
        sendData.append('city', formData.city);
        sendData.append('zipCode', formData.zipCode);
        sendData.append('street', formData.street);
        if (formData.logo instanceof File) sendData.append('logo', formData.logo);
        if (formData.banner instanceof File) sendData.append('banner', formData.banner);
        sendData.append('deleteBanner', deleteBanner.toString());
        sendData.append('deleteLogo', deleteLogo.toString());

        try {
            const res = await fetch('/api/host/profile', {
                method: 'PATCH',
                body: sendData,
            });
            if (res.ok) {
                setSuccess(true);
                const data = await res.json();

                // Update session
                await update({ name: data.name });

                setFormData(prev => ({
                    ...prev,
                    name: data.name || prev.name,
                    phone: data.phone || prev.phone,
                    country: data.country || prev.country,
                    city: data.city || prev.city,
                    zipCode: data.zipCode || prev.zipCode,
                    street: data.street || prev.street,
                    logo: data.hasLogo ? `/api/host/image?type=logo&t=${Date.now()}` : (data.hasLogo === false ? null : prev.logo),
                    banner: data.hasBanner ? `/api/host/image?type=banner&t=${Date.now()}` : (data.hasBanner === false ? null : prev.banner),
                }));
                setDeleteBanner(false);
                
                // Trigger language change if selected language is different from current locale
                if (selectedLanguage !== locale) {
                    router.replace(pathname, { locale: selectedLanguage });
                }

                setTimeout(() => setSuccess(false), 3000);
            }
        } catch (err) {
            console.error(err);
        } finally {
            setSaving(false);
        }
    };

    const handleLanguageChange = (code: string) => {
        setSelectedLanguage(code);
    };

    if (loading) {
        return (
            <div className="flex items-center justify-center p-24">
                <Loader2 className="animate-spin text-custom-purple" size={48} />
            </div>
        );
    }

    return (
        <form id="settings-form" onSubmit={handleSave} className="space-y-10 pb-20">
            <div className="flex justify-between">
                <div>
                    <h1 className="text-4xl font-black text-custom-dark dark:text-white uppercase tracking-tight transition-colors">{t('title')}</h1>
                    <p className="text-custom-dark/60 dark:text-custom-cream/60 font-medium italic transition-colors">{t('subtitle')}</p>
                </div>
                <div className="flex gap-4">
                    {success && (
                        <div className="flex items-center gap-2 text-emerald-500 font-bold animate-in fade-in slide-in-from-right-4">
                            <CheckCircle2 size={16} />
                            <span className="text-xs uppercase tracking-widest">{t('saved')}</span>
                        </div>
                    )}
                    <button
                        type="submit"
                        disabled={saving}
                        className="bg-custom-purple text-white px-8 py-3 rounded-2xl font-black uppercase text-xs tracking-widest hover:bg-custom-cyan transition-all flex items-center gap-2 shadow-lg active:scale-95"
                    >
                        {saving ? <Loader2 className="animate-spin" size={16} /> : <Save size={16} />}
                        {t('saveBtn')}
                    </button>
                </div>
            </div>

            <div className="space-y-8">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                    {/* Public Profile Info */}
                    <div className="bg-white dark:bg-custom-dark p-8 rounded-4xl shadow-sm border border-custom-dark/10 dark:border-custom-cream/10 space-y-6 transition-colors">
                        <div className="flex items-center gap-3 mb-2">
                            <Globe className="text-custom-purple" size={20} />
                            <h2 className="text-xs font-black uppercase tracking-widest text-custom-dark/40 dark:text-custom-cream/40">{t('publicProfile')}</h2>
                        </div>

                        <div className="space-y-4">
                            <div className="space-y-2">
                                <label className="text-[10px] font-black uppercase text-custom-dark/40 dark:text-custom-cream/40 tracking-widest ml-1">{t('businessName')}</label>
                                <div className="relative group">
                                    <User className="absolute left-6 top-1/2 -translate-y-1/2 text-custom-dark/20 dark:text-custom-cream/20 group-focus-within:text-custom-purple transition-colors" size={18} />
                                    <input
                                        type="text"
                                        name="name"
                                        value={formData.name}
                                        onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                                        onBlur={handleBlur}
                                        className={cn(
                                            "w-full bg-custom-dark/5 dark:bg-custom-cream/5 border-none rounded-2xl pl-14 pr-6 py-4 font-bold text-custom-dark dark:text-white focus:ring-4 transition-all outline-none",
                                            validationErrors.name ? "ring-2 ring-red-500/50" : "focus:ring-custom-purple/20"
                                        )}
                                        placeholder={t('businessName')}
                                        required
                                    />
                                </div>
                                {validationErrors.name && (
                                    <p className="text-[10px] text-red-500 font-bold ml-2 animate-in fade-in slide-in-from-top-1">{validationErrors.name}</p>
                                )}
                            </div>

                            <div className="space-y-2">
                                <label className="text-[10px] font-black uppercase text-custom-dark/40 dark:text-custom-cream/40 tracking-widest ml-1">{t('country')}</label>
                                <div className="relative group">
                                    <Globe className="absolute left-6 top-1/2 -translate-y-1/2 text-custom-dark/20 dark:text-custom-cream/20 group-focus-within:text-custom-purple transition-colors" size={18} />
                                    <select
                                        name="country"
                                        value={formData.country}
                                        onChange={handleCountryChange}
                                        onBlur={handleBlur}
                                        className={cn(
                                            "w-full bg-custom-dark/5 dark:bg-custom-cream/5 border-none rounded-2xl pl-14 pr-10 py-4 font-bold text-custom-dark dark:text-white focus:ring-4 transition-all outline-none appearance-none cursor-pointer",
                                            validationErrors.country ? "ring-2 ring-red-500/50" : "focus:ring-custom-purple/20"
                                        )}
                                        required
                                    >
                                        <option value="" className="text-custom-dark">{t('selectCountry')}</option>
                                        {countryList.map(c => (
                                            <option key={c.code} value={c.code} className="text-custom-dark">
                                                {c.emoji} {c.name}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                                {validationErrors.country && (
                                    <p className="text-[10px] text-red-500 font-bold ml-2 animate-in fade-in slide-in-from-top-1">{validationErrors.country}</p>
                                )}
                            </div>

                            <div className="space-y-2">
                                <label className="text-[10px] font-black uppercase text-custom-dark/40 dark:text-custom-cream/40 tracking-widest ml-1">{t('contactPhone')}</label>
                                <div className="relative group">
                                    <Phone className="absolute left-6 top-1/2 -translate-y-1/2 text-custom-dark/20 dark:text-custom-cream/20 group-focus-within:text-custom-purple transition-colors" size={18} />
                                    <input
                                        type="tel"
                                        name="phone"
                                        value={formData.phone}
                                        onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                                        onBlur={handleBlur}
                                        className={cn(
                                            "w-full bg-custom-dark/5 dark:bg-custom-cream/5 border-none rounded-2xl pl-14 pr-6 py-4 font-bold text-custom-dark dark:text-white focus:ring-4 transition-all outline-none",
                                            validationErrors.phone ? "ring-2 ring-red-500/50" : "focus:ring-custom-purple/20"
                                        )}
                                        placeholder={t('phonePlaceholder')}
                                    />
                                </div>
                                {validationErrors.phone && (
                                    <p className="text-[10px] text-red-500 font-bold ml-2 animate-in fade-in slide-in-from-top-1">{validationErrors.phone}</p>
                                )}
                            </div>

                            <div className="space-y-2">
                                <label className="text-[10px] font-black uppercase text-custom-dark/40 dark:text-custom-cream/40 tracking-widest ml-1">{t('street')}</label>
                                <div className="relative group">
                                    <MapPin className="absolute left-6 top-1/2 -translate-y-1/2 text-custom-dark/20 dark:text-custom-cream/20 group-focus-within:text-custom-purple transition-colors" size={18} />
                                    <input
                                        type="text"
                                        name="street"
                                        value={formData.street}
                                        onChange={(e) => setFormData({ ...formData, street: e.target.value })}
                                        onBlur={handleBlur}
                                        className={cn(
                                            "w-full bg-custom-dark/5 dark:bg-custom-cream/5 border-none rounded-2xl pl-14 pr-6 py-4 font-bold text-custom-dark dark:text-white focus:ring-4 transition-all outline-none",
                                            validationErrors.street ? "ring-2 ring-red-500/50" : "focus:ring-custom-purple/20"
                                        )}
                                        placeholder={t('streetPlaceholder')}
                                        required
                                    />
                                </div>
                                {validationErrors.street && (
                                    <p className="text-[10px] text-red-500 font-bold ml-2 animate-in fade-in slide-in-from-top-1">{validationErrors.street}</p>
                                )}
                            </div>

                            <div className="grid grid-cols-2 gap-4">
                                <div className="space-y-2">
                                    <label className="text-[10px] font-black uppercase text-custom-dark/40 dark:text-custom-cream/40 tracking-widest ml-1">{t('city')}</label>
                                    <input
                                        type="text"
                                        name="city"
                                        value={formData.city}
                                        onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                                        onBlur={handleBlur}
                                        className={cn(
                                            "w-full bg-custom-dark/5 dark:bg-custom-cream/5 border-none rounded-2xl px-6 py-4 font-bold text-custom-dark dark:text-white focus:ring-4 transition-all outline-none",
                                            validationErrors.city ? "ring-2 ring-red-500/50" : "focus:ring-custom-purple/20"
                                        )}
                                        placeholder={t('cityPlaceholder')}
                                        required
                                    />
                                    {validationErrors.city && (
                                        <p className="text-[10px] text-red-500 font-bold ml-2 animate-in fade-in slide-in-from-top-1">{validationErrors.city}</p>
                                    )}
                                </div>

                                <div className="space-y-2">
                                    <label className="text-[10px] font-black uppercase text-custom-dark/40 dark:text-custom-cream/40 tracking-widest ml-1">{t('zipCode')}</label>
                                    <input
                                        type="text"
                                        name="zipCode"
                                        value={formData.zipCode}
                                        onChange={(e) => setFormData({ ...formData, zipCode: e.target.value })}
                                        onBlur={handleBlur}
                                        className={cn(
                                            "w-full bg-custom-dark/5 dark:bg-custom-cream/5 border-none rounded-2xl px-6 py-4 font-bold text-custom-dark dark:text-white focus:ring-4 transition-all outline-none",
                                            validationErrors.zipCode ? "ring-2 ring-red-500/50" : "focus:ring-custom-purple/20"
                                        )}
                                        placeholder={t('zipCodePlaceholder')}
                                        required
                                    />
                                    {validationErrors.zipCode && (
                                        <p className="text-[10px] text-red-500 font-bold ml-2 animate-in fade-in slide-in-from-top-1">{validationErrors.zipCode}</p>
                                    )}
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* App Language Selection & Subscription */}
                    <div className="flex flex-col h-full space-y-8">
                        <div className="bg-white dark:bg-custom-dark p-8 rounded-4xl shadow-sm border border-custom-dark/10 dark:border-custom-cream/10 space-y-6 transition-colors h-auto">
                            <div className="flex items-center gap-3 mb-2">
                                <div className="p-2 bg-custom-purple/10 dark:bg-custom-purple/20 rounded-xl">
                                    <Globe className="text-custom-purple" size={20} />
                                </div>
                                <div>
                                    <h2 className="text-xs font-black uppercase tracking-widest text-custom-dark/40 dark:text-custom-cream/40">{t('language.title')}</h2>
                                    <p className="text-[10px] text-custom-dark/40 dark:text-custom-cream/40 font-medium">{t('language.subtitle')}</p>
                                </div>
                            </div>

                            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                                {LANGUAGES.map((lang) => {
                                    const isActive = selectedLanguage === lang.code;
                                    return (
                                        <button
                                            key={lang.code}
                                            type="button"
                                            onClick={() => handleLanguageChange(lang.code)}
                                            className={cn(
                                                "flex flex-col items-center gap-2 p-4 rounded-2xl border transition-all active:scale-95",
                                                isActive
                                                    ? "bg-custom-purple/10 dark:bg-custom-purple/30 border-custom-purple/20 dark:border-custom-purple/80 text-custom-purple dark:text-custom-cyan ring-2 ring-custom-purple/10 dark:ring-custom-purple/30"
                                                    : "bg-custom-dark/5 dark:bg-custom-cream/5 border-transparent text-custom-dark/40 dark:text-custom-cream/40 hover:bg-white dark:hover:bg-custom-dark/80 hover:border-custom-dark/10 dark:hover:border-custom-cream/10"
                                            )}
                                        >
                                            <span className="text-2xl">{lang.flag}</span>
                                            <span className="text-[10px] font-black uppercase tracking-tighter">{lang.name}</span>
                                        </button>
                                    );
                                })}
                            </div>
                        </div>


                        <div className="bg-custom-purple/10 dark:bg-custom-purple/20 border border-custom-purple/10 dark:border-custom-purple/30 p-8 rounded-4xl transition-colors flex-1 flex flex-col justify-center">
                            <h3 className="text-custom-purple dark:text-custom-cyan font-black uppercase text-xs tracking-widest mb-2 flex items-center gap-2 transition-colors">
                                {t('subscription')} <ExternalLink size={14} />
                            </h3>
                            {activePlan ? (
                                <>
                                    <p className="text-custom-purple dark:text-custom-cyan/80 font-bold transition-colors text-lg">
                                        {activePlan.subscription?.name || t('standardPlan')}
                                    </p>
                                    <p className="text-[10px] text-custom-purple/60 dark:text-custom-cyan/40 font-bold uppercase mt-1 transition-colors">
                                        {activePlan.status === 'EXPIRED' ? 'Expired' : t('renewal')}: {new Date(activePlan.endDate).toLocaleDateString()}
                                    </p>

                                    <div className="mt-4 space-y-2 border-t border-custom-purple/10 pt-4">
                                        <div className="flex justify-between items-center text-[10px] font-black uppercase tracking-widest text-custom-purple/60 dark:text-custom-cyan/40">
                                            <span>{t('sessionsLeft')}</span>
                                            <span className="text-custom-purple dark:text-custom-cyan">
                                                {activePlan.sessionsLeft} / {activePlan.subscription?.maxSessionsPerMonth ?? '∞'}
                                            </span>
                                        </div>
                                        <div className="flex justify-between items-center text-[10px] font-black uppercase tracking-widest text-custom-purple/60 dark:text-custom-cyan/40">
                                            <span>{t('activeQuiz')}</span>
                                            <span className="text-custom-purple dark:text-custom-cyan">
                                                {quizCount} / {activePlan.subscription?.maxQuizzes ?? '∞'}
                                            </span>
                                        </div>
                                    </div>
                                </>
                            ) : (
                                <button 
                                    type="button"
                                    onClick={() => router.push('/plans')}
                                    className="text-custom-purple dark:text-custom-cyan/80 font-bold transition-colors text-lg text-left hover:text-custom-pink"
                                >
                                    {t('viewPlans') || 'View Plans & Upgrade'} →
                                </button>
                            )}
                        </div>

                    </div>

                    <div className="bg-white dark:bg-custom-dark p-8 rounded-4xl shadow-sm border border-custom-dark/10 dark:border-custom-cream/10 space-y-6 transition-colors md:col-span-2">
                        <div className="flex items-center gap-3">
                            <div className="p-2 bg-custom-pink/10 dark:bg-custom-pink/20 rounded-xl">
                                <ImageIcon className="text-custom-pink" size={20} />
                            </div>
                            <div>
                                <h2 className="text-xs font-black uppercase tracking-widest text-custom-dark/40 dark:text-custom-cream/40">{t('branding.title')}</h2>
                                <p className="text-[10px] text-custom-dark/40 dark:text-custom-cream/40 font-medium">{t('branding.subtitle')}</p>
                            </div>
                        </div>

                        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                            {/* Logo Upload */}
                            <div className="lg:col-span-1 flex flex-col gap-4">
                                <label className="text-[10px] font-black uppercase text-custom-dark dark:text-white tracking-widest ml-1">{t('branding.logo')}</label>
                                <p className="text-[10px] text-custom-dark/40 dark:text-custom-cream/40 ml-1 -mt-2">{t('branding.logoHint')}</p>
                                <div className="relative group h-52 bg-custom-dark/5 dark:bg-custom-cream/5 rounded-3xl border-2 border-dashed border-custom-dark/10 dark:border-custom-cream/10 flex items-center justify-center overflow-hidden transition-all hover:border-custom-pink/30">
                                    {formData.logo && !deleteLogo ? (
                                        <>
                                            <img src={typeof formData.logo === 'string' ? formData.logo : URL.createObjectURL(formData.logo)} className="w-full h-full object-cover" alt="Logo" />
                                            <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-3">
                                                <label htmlFor="logo-edit" className="p-3 bg-white text-custom-dark rounded-xl cursor-pointer hover:bg-custom-pink hover:text-white transition-all transform hover:scale-110 active:scale-95">
                                                    <Pencil size={18} />
                                                </label>
                                                <button 
                                                    type="button" 
                                                    onClick={() => { setFormData({ ...formData, logo: null }); setDeleteLogo(true); }}
                                                    className="p-3 bg-red-500 text-white rounded-xl hover:bg-red-600 transition-all transform hover:scale-110 active:scale-95"
                                                >
                                                    <Trash2 size={18} />
                                                </button>
                                            </div>
                                        </>
                                    ) : (
                                        <label htmlFor="logo-edit" className="flex flex-col items-center gap-3 cursor-pointer group-hover:scale-105 transition-transform">
                                            <div className="p-4 bg-white dark:bg-custom-dark rounded-2xl shadow-sm border border-custom-dark/5 dark:border-custom-cream/5">
                                                <ImageIcon size={32} className="text-custom-dark/20 dark:text-custom-cream/20" />
                                            </div>
                                            <span className="text-[10px] font-black uppercase tracking-widest text-custom-dark/40 dark:text-custom-cream/40">{t('branding.upload')}</span>
                                        </label>
                                    )}
                                    <input
                                        id="logo-edit"
                                        type="file"
                                        accept="image/*"
                                        onChange={(e) => {
                                            const file = e.target.files?.[0];
                                            if (file) {
                                                setFormData({ ...formData, logo: file });
                                                setDeleteLogo(false);
                                            }
                                        }}
                                        className="hidden"
                                    />
                                </div>
                            </div>

                            {/* Banner Upload */}
                            <div className="lg:col-span-2 flex flex-col gap-4">
                                <label className="text-[10px] font-black uppercase text-custom-dark dark:text-white tracking-widest ml-1">{t('branding.banner')}</label>
                                <p className="text-[10px] text-custom-dark/40 dark:text-custom-cream/40 ml-1 -mt-2">{t('branding.bannerHint')}</p>
                                <div className="relative group h-52 bg-custom-dark/5 dark:bg-custom-cream/5 rounded-3xl border-2 border-dashed border-custom-dark/10 dark:border-custom-cream/10 flex items-center justify-center overflow-hidden transition-all hover:border-custom-pink/30">
                                    {formData.banner && !deleteBanner ? (
                                        <>
                                            <img src={typeof formData.banner === 'string' ? formData.banner : URL.createObjectURL(formData.banner)} className="w-full h-full object-cover" alt="Banner" />
                                            <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-3">
                                                <label htmlFor="banner-edit" className="p-3 bg-white text-custom-dark rounded-xl cursor-pointer hover:bg-custom-pink hover:text-white transition-all transform hover:scale-110 active:scale-95">
                                                    <Pencil size={18} />
                                                </label>
                                                <button 
                                                    type="button" 
                                                    onClick={() => { setFormData({ ...formData, banner: null }); setDeleteBanner(true); }}
                                                    className="p-3 bg-red-500 text-white rounded-xl hover:bg-red-600 transition-all transform hover:scale-110 active:scale-95"
                                                >
                                                    <Trash2 size={18} />
                                                </button>
                                            </div>
                                        </>
                                    ) : (
                                        <label htmlFor="banner-edit" className="flex flex-col items-center gap-3 cursor-pointer group-hover:scale-105 transition-transform">
                                            <div className="p-4 bg-white dark:bg-custom-dark rounded-2xl shadow-sm border border-custom-dark/5 dark:border-custom-cream/5">
                                                <ImageIcon size={32} className="text-custom-dark/20 dark:text-custom-cream/20" />
                                            </div>
                                            <span className="text-[10px] font-black uppercase tracking-widest text-custom-dark/40 dark:text-custom-cream/40">{t('branding.upload')}</span>
                                        </label>
                                    )}
                                    <input
                                        id="banner-edit"
                                        type="file"
                                        accept="image/*"
                                        onChange={(e) => {
                                            const file = e.target.files?.[0];
                                            if (file) {
                                                setFormData({ ...formData, banner: file });
                                                setDeleteBanner(false);
                                            }
                                        }}
                                        className="hidden"
                                    />
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </form>
    );
}

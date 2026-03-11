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
                            <p className="text-custom-purple dark:text-custom-cyan/80 font-bold transition-colors text-lg">{t('standardPlan')}</p>
                            <p className="text-[10px] text-custom-purple/60 dark:text-custom-cyan/40 font-bold uppercase mt-1 transition-colors">{t('renewal')}: 04/01/2026</p>
                        </div>

                    </div>

                    {/* Branding */}
                    <div className="bg-white dark:bg-custom-dark p-8 rounded-4xl shadow-sm border border-custom-dark/10 dark:border-custom-cream/10 space-y-8 transition-colors md:col-span-2">
                        <div className="flex items-center justify-between">
                            <div className="flex items-center gap-3">
                                <div className="p-2 bg-custom-pink/10 dark:bg-custom-pink/20 rounded-xl">
                                    <ImageIcon className="text-custom-pink" size={20} />
                                </div>
                                <div>
                                    <h2 className="text-xs font-black uppercase tracking-widest text-custom-dark/40 dark:text-custom-cream/40">{t('branding.title')}</h2>
                                    <p className="text-[10px] text-custom-dark/40 dark:text-custom-cream/40 font-medium">{t('branding.subtitle')}</p>
                                </div>
                            </div>
                        </div>

                        <div className="grid grid-cols-1 lg:grid-cols-3 gap-12">
                            {/* Logo Upload */}
                            <div className="lg:col-span-1 flex flex-col gap-4">
                                <div className="space-y-1">
                                    <label className="text-[10px] font-black uppercase text-custom-dark dark:text-white tracking-widest ml-1">{t('branding.logo')}</label>
                                    <p className="text-[10px] text-custom-dark/40 dark:text-custom-cream/40 ml-1">{t('branding.logoHint')}</p>
                                </div>

                                <div className="flex-1 flex flex-col gap-6 p-6 bg-custom-dark/5 dark:bg-custom-cream/5 rounded-2xl border-2 border-dashed border-custom-dark/10 dark:border-custom-cream/10 hover:border-custom-pink/30 dark:hover:border-custom-pink/30 transition-all group">
                                    <div className="flex-1 flex items-center justify-center">
                                        <div className="relative w-32 h-32 rounded-3xl overflow-hidden shadow-xl border-4 border-white dark:border-custom-dark bg-white dark:bg-custom-dark flex items-center justify-center transition-transform group-hover:scale-105 duration-300">
                                            {formData.logo ? (
                                                <img
                                                    src={typeof formData.logo === 'string' ? formData.logo : URL.createObjectURL(formData.logo)}
                                                    alt="Logo Preview"
                                                    className="w-full h-full object-cover"
                                                />
                                            ) : (
                                                <ImageIcon size={40} className="text-custom-dark/20 dark:text-custom-cream/20" />
                                            )}
                                        </div>
                                    </div>

                                    <div className="w-full">
                                        <input
                                            id="logo-upload"
                                            type="file"
                                            accept="image/*"
                                            onChange={(e) => {
                                                const file = e.target.files?.[0];
                                                if (file) setFormData({ ...formData, logo: file });
                                            }}
                                            className="hidden"
                                        />
                                        <label
                                            htmlFor="logo-upload"
                                            className="block w-full text-center py-3 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 rounded-xl text-[10px] font-black uppercase tracking-widest shadow-sm hover:bg-slate-50 dark:hover:bg-slate-800 border border-slate-100 dark:border-slate-800 cursor-pointer transition-all"
                                        >
                                            {formData.logo ? t('branding.change') : t('branding.upload')}
                                        </label>
                                    </div>
                                </div>
                            </div>

                            {/* Banner Upload */}
                            <div className="lg:col-span-2 flex flex-col gap-4">
                                <div className="space-y-1">
                                    <label className="text-[10px] font-black uppercase text-custom-dark dark:text-white tracking-widest ml-1">{t('branding.banner')}</label>
                                    <p className="text-[10px] text-custom-dark/40 dark:text-custom-cream/40 ml-1">{t('branding.bannerHint')}</p>
                                </div>

                                <div className="flex-1 flex flex-col gap-6 p-6 bg-custom-dark/5 dark:bg-custom-cream/5 rounded-2xl border-2 border-dashed border-custom-dark/10 dark:border-custom-cream/10 hover:border-custom-pink/30 dark:hover:border-custom-pink/30 transition-all group">
                                    <div className="flex-1 flex items-center justify-center">
                                        <div className="relative w-full h-44 rounded-3xl overflow-hidden shadow-xl border-4 border-white dark:border-custom-dark bg-white dark:bg-custom-dark flex items-center justify-center transition-transform group-hover:scale-[1.01] duration-300">
                                            {formData.banner ? (
                                                <img
                                                    src={typeof formData.banner === 'string' ? formData.banner : URL.createObjectURL(formData.banner)}
                                                    alt="Banner Preview"
                                                    className="w-full h-full object-cover"
                                                />
                                            ) : (
                                                <ImageIcon size={48} className="text-custom-dark/20 dark:text-custom-cream/20" />
                                            )}
                                            <div className="absolute inset-0 bg-black/0 group-hover:bg-black/5 transition-colors pointer-events-none" />
                                        </div>
                                    </div>

                                    <div className="flex justify-end">
                                        <input
                                            id="banner-upload"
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
                                        <div className="flex gap-2">
                                            {formData.banner && !deleteBanner && (
                                                <button
                                                    type="button"
                                                    onClick={() => {
                                                        setFormData({ ...formData, banner: null });
                                                        setDeleteBanner(true);
                                                    }}
                                                    className="p-3 bg-red-500/10 hover:bg-red-500/20 text-red-500 rounded-xl transition-all"
                                                    title={t('branding.deleteBanner') || 'Delete Banner'}
                                                >
                                                    <Trash2 size={16} />
                                                </button>
                                            )}
                                            <label
                                                htmlFor="banner-upload"
                                                className="flex-1 px-8 py-3 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 rounded-xl text-[10px] font-black uppercase tracking-widest shadow-sm hover:bg-slate-50 dark:hover:bg-slate-800 border border-slate-100 dark:border-slate-800 cursor-pointer transition-all inline-flex items-center justify-center gap-2"
                                            >
                                                <ImageIcon size={14} />
                                                {formData.banner ? t('branding.change') : t('branding.upload')}
                                            </label>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </form>
    );
}

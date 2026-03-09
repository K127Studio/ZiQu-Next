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
    CheckCircle2
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useTranslations } from 'next-intl';
import { useRouter, usePathname } from '@/lib/navigation';

const LANGUAGES = [
    { code: 'en', name: 'English', flag: '🇺🇸' },
    { code: 'it', name: 'Italiano', flag: '🇮🇹' },
    { code: 'es', name: 'Español', flag: '🇪🇸' },
    { code: 'fr', name: 'Français', flag: '🇫🇷' },
    { code: 'de', name: 'Deutsch', flag: '🇩🇪' },
    { code: 'ja', name: '日本語', flag: '🇯🇵' },
    { code: 'zh', name: '中文', flag: '🇨🇳' },
];

export default function SettingsPage() {
    const { data: session, update } = useSession();
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [success, setSuccess] = useState(false);
    const t = useTranslations('Settings');
    const commonT = useTranslations('Common');
    const router = useRouter();
    const pathname = usePathname();

    const [formData, setFormData] = useState<{
        logo: File | string | null;
        banner: File | string | null;
        name: string;
        phone: string;
    }>({
        logo: null,
        banner: null,
        name: '',
        phone: '',
    });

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

        const sendData = new FormData();
        sendData.append('name', formData.name);
        sendData.append('phone', formData.phone);
        if (formData.logo instanceof File) sendData.append('logo', formData.logo);
        if (formData.banner instanceof File) sendData.append('banner', formData.banner);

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
                    logo: data.hasLogo ? `/api/host/image?type=logo&t=${Date.now()}` : prev.logo,
                    banner: data.hasBanner ? `/api/host/image?type=banner&t=${Date.now()}` : prev.banner,
                }));

                setTimeout(() => setSuccess(false), 3000);
            }
        } catch (err) {
            console.error(err);
        } finally {
            setSaving(false);
        }
    };

    const handleLanguageChange = (code: string) => {
        router.replace(pathname, { locale: code });
    };

    if (loading) {
        return (
            <div className="flex items-center justify-center p-24">
                <Loader2 className="animate-spin text-indigo-600" size={48} />
            </div>
        );
    }

    return (
        <form id="settings-form" onSubmit={handleSave} className="space-y-10 pb-20">
            <div className="flex justify-between">
                <div>
                    <h1 className="text-4xl font-black text-slate-900 dark:text-white uppercase tracking-tight transition-colors">{t('title')}</h1>
                    <p className="text-slate-500 dark:text-slate-400 font-medium italic transition-colors">{t('subtitle')}</p>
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
                        className="bg-indigo-600 text-white px-8 py-3 rounded-2xl font-black uppercase text-xs tracking-widest hover:bg-indigo-700 transition-all flex items-center gap-2 shadow-lg active:scale-95"
                    >
                        {saving ? <Loader2 className="animate-spin" size={16} /> : <Save size={16} />}
                        {t('saveBtn')}
                    </button>
                </div>
            </div>

            <div className="space-y-8">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                    {/* Public Profile Info */}
                    <div className="bg-white dark:bg-slate-900 p-8 rounded-[2.5rem] shadow-sm border border-slate-100 dark:border-slate-800 space-y-6 transition-colors">
                        <div className="flex items-center gap-3 mb-2">
                            <Globe className="text-indigo-600" size={20} />
                            <h2 className="text-xs font-black uppercase tracking-widest text-slate-400">{t('publicProfile')}</h2>
                        </div>

                        <div className="space-y-4">
                            <div className="space-y-2">
                                <label className="text-[10px] font-black uppercase text-slate-400 tracking-widest ml-1">{t('businessName')}</label>
                                <div className="relative">
                                    <User className="absolute left-6 top-1/2 -translate-y-1/2 text-slate-300" size={18} />
                                    <input
                                        type="text"
                                        value={formData.name}
                                        onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                                        className="w-full bg-slate-50 dark:bg-slate-800 border-none rounded-2xl pl-14 pr-6 py-4 font-bold text-slate-900 dark:text-white focus:ring-4 focus:ring-indigo-100 dark:focus:ring-indigo-900/30 transition-all outline-none"
                                        placeholder={t('businessName')}
                                    />
                                </div>
                            </div>

                            <div className="space-y-2">
                                <label className="text-[10px] font-black uppercase text-slate-400 tracking-widest ml-1">{t('contactPhone')}</label>
                                <div className="relative">
                                    <Phone className="absolute left-6 top-1/2 -translate-y-1/2 text-slate-300" size={18} />
                                    <input
                                        type="text"
                                        value={formData.phone}
                                        onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                                        className="w-full bg-slate-50 dark:bg-slate-800 border-none rounded-2xl pl-14 pr-6 py-4 font-bold text-slate-900 dark:text-white focus:ring-4 focus:ring-indigo-100 dark:focus:ring-indigo-900/30 transition-all outline-none"
                                        placeholder={t('phonePlaceholder')}
                                    />
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* App Language Selection */}
                    <div className="bg-white dark:bg-slate-900 p-8 rounded-[2.5rem] shadow-sm border border-slate-100 dark:border-slate-800 space-y-6 transition-colors">
                        <div className="flex items-center gap-3 mb-2">
                            <div className="p-2 bg-indigo-50 dark:bg-indigo-900/20 rounded-xl">
                                <Globe className="text-indigo-600" size={20} />
                            </div>
                            <div>
                                <h2 className="text-xs font-black uppercase tracking-widest text-slate-400">{t('language.title')}</h2>
                                <p className="text-[10px] text-slate-400 dark:text-slate-500 font-medium">{t('language.subtitle')}</p>
                            </div>
                        </div>

                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                            {LANGUAGES.map((lang) => {
                                const isActive = pathname.split('/')[1] === lang.code || (lang.code === 'en' && pathname.split('/')[1] === '');
                                return (
                                    <button
                                        key={lang.code}
                                        type="button"
                                        onClick={() => handleLanguageChange(lang.code)}
                                        className={cn(
                                            "flex flex-col items-center gap-2 p-4 rounded-3xl border transition-all active:scale-95",
                                            isActive
                                                ? "bg-indigo-50 dark:bg-indigo-900/30 border-indigo-200 dark:border-indigo-800 text-indigo-600 dark:text-indigo-400 ring-2 ring-indigo-100 dark:ring-indigo-900/20"
                                                : "bg-slate-50 dark:bg-slate-800 border-transparent text-slate-500 dark:text-slate-400 hover:bg-white dark:hover:bg-slate-700 hover:border-slate-200 dark:hover:border-slate-600"
                                        )}
                                    >
                                        <span className="text-2xl">{lang.flag}</span>
                                        <span className="text-[10px] font-black uppercase tracking-tighter">{lang.name}</span>
                                    </button>
                                );
                            })}
                        </div>
                    </div>

                    {/* Branding */}
                    <div className="bg-white dark:bg-slate-900 p-8 rounded-[2.5rem] shadow-sm border border-slate-100 dark:border-slate-800 space-y-8 transition-colors md:col-span-2">
                        <div className="flex items-center justify-between">
                            <div className="flex items-center gap-3">
                                <div className="p-2 bg-pink-50 dark:bg-pink-900/20 rounded-xl">
                                    <ImageIcon className="text-pink-500" size={20} />
                                </div>
                                <div>
                                    <h2 className="text-xs font-black uppercase tracking-widest text-slate-400">{t('branding.title')}</h2>
                                    <p className="text-[10px] text-slate-400 dark:text-slate-500 font-medium">{t('branding.subtitle')}</p>
                                </div>
                            </div>
                        </div>

                        <div className="grid grid-cols-1 lg:grid-cols-3 gap-12">
                            {/* Logo Upload */}
                            <div className="lg:col-span-1 space-y-4">
                                <div className="space-y-1">
                                    <label className="text-[10px] font-black uppercase text-slate-900 dark:text-white tracking-widest ml-1">{t('branding.logo')}</label>
                                    <p className="text-[10px] text-slate-400 dark:text-slate-500 ml-1">{t('branding.logoHint')}</p>
                                </div>

                                <div className="flex flex-col items-center gap-6 p-6 bg-slate-50/50 dark:bg-slate-800/50 rounded-[2rem] border-2 border-dashed border-slate-200 dark:border-slate-700/50 hover:border-pink-200 dark:hover:border-pink-900/30 transition-all group">
                                    <div className="relative w-32 h-32 rounded-3xl overflow-hidden shadow-xl border-4 border-white dark:border-slate-900 bg-white dark:bg-slate-900 flex items-center justify-center transition-transform group-hover:scale-105 duration-300">
                                        {formData.logo ? (
                                            <img
                                                src={typeof formData.logo === 'string' ? formData.logo : URL.createObjectURL(formData.logo)}
                                                alt="Logo Preview"
                                                className="w-full h-full object-cover"
                                            />
                                        ) : (
                                            <ImageIcon size={40} className="text-slate-200 dark:text-slate-700" />
                                        )}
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
                            <div className="lg:col-span-2 space-y-4">
                                <div className="space-y-1">
                                    <label className="text-[10px] font-black uppercase text-slate-900 dark:text-white tracking-widest ml-1">{t('branding.banner')}</label>
                                    <p className="text-[10px] text-slate-400 dark:text-slate-500 ml-1">{t('branding.bannerHint')}</p>
                                </div>

                                <div className="flex flex-col gap-6 p-6 bg-slate-50/50 dark:bg-slate-800/50 rounded-[2rem] border-2 border-dashed border-slate-200 dark:border-slate-700/50 hover:border-pink-200 dark:hover:border-pink-900/30 transition-all group">
                                    <div className="relative w-full h-44 rounded-[1.5rem] overflow-hidden shadow-xl border-4 border-white dark:border-slate-900 bg-white dark:bg-slate-900 flex items-center justify-center transition-transform group-hover:scale-[1.01] duration-300">
                                        {formData.banner ? (
                                            <img
                                                src={typeof formData.banner === 'string' ? formData.banner : URL.createObjectURL(formData.banner)}
                                                alt="Banner Preview"
                                                className="w-full h-full object-cover"
                                            />
                                        ) : (
                                            <ImageIcon size={48} className="text-slate-200 dark:text-slate-700" />
                                        )}
                                        <div className="absolute inset-0 bg-black/0 group-hover:bg-black/5 transition-colors pointer-events-none" />
                                    </div>

                                    <div className="flex justify-end">
                                        <input
                                            id="banner-upload"
                                            type="file"
                                            accept="image/*"
                                            onChange={(e) => {
                                                const file = e.target.files?.[0];
                                                if (file) setFormData({ ...formData, banner: file });
                                            }}
                                            className="hidden"
                                        />
                                        <label
                                            htmlFor="banner-upload"
                                            className="px-8 py-3 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 rounded-xl text-[10px] font-black uppercase tracking-widest shadow-sm hover:bg-slate-50 dark:hover:bg-slate-800 border border-slate-100 dark:border-slate-800 cursor-pointer transition-all inline-flex items-center gap-2"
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
        </form>
    );
}

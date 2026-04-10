'use client';

import { useState, useEffect } from 'react';
import {
    User,
    User2Icon,
    Mail,
    Phone,
    Image as ImageIcon,
    Globe,
    Save,
    Loader2,
    CheckCircle2,
    Trash2,
    Pencil,
    Lock,
    Eye,
    EyeOff,
    Building2,
    AlertCircle
} from 'lucide-react';
import { countries, getEmojiFlag, TCountryCode } from 'countries-list';
import { getCountryCallingCode } from 'libphonenumber-js';
import { cn } from '@/lib/utils';
import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { Button } from '@/components/common/button';

interface HostEditFormProps {
    hostId: string;
    onSuccess: () => void;
    onCancel: () => void;
}

export function HostEditForm({ hostId, onSuccess, onCancel }: HostEditFormProps) {
    const router = useRouter();
    const t = useTranslations('HostEditForm');
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [success, setSuccess] = useState(false);
    const [error, setError] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);

    const [formData, setFormData] = useState({
        name: '',
        email: '',
        phone: '',
        country: '',
        city: '',
        zipCode: '',
        street: '',
        password: '',
        confirmPassword: '',
        logo: null as File | string | null,
        banner: null as File | string | null,
    });

    useEffect(() => {
        const fetchHostData = async () => {
            try {
                const res = await fetch(`/api/host/${hostId}`);
                if (!res.ok) throw new Error('Failed to fetch host data');
                const data = await res.json();

                setFormData(prev => ({
                    ...prev,
                    name: data.user?.name || '',
                    email: data.user?.email || '',
                    phone: data.phone || '',
                    country: data.country || '',
                    city: data.city || '',
                    zipCode: data.zipCode || '',
                    street: data.street || '',
                    logo: data.hasLogo ? `/api/host/image?type=logo&userId=${data.userId}&t=${Date.now()}` : null,
                    banner: data.hasBanner ? `/api/host/image?type=banner&userId=${data.userId}&t=${Date.now()}` : null,
                }));
            } catch (err: any) {
                setError(err.message);
            } finally {
                setLoading(false);
            }
        };

        fetchHostData();
    }, [hostId]);

    const [deleteBanner, setDeleteBanner] = useState(false);
    const [deleteLogo, setDeleteLogo] = useState(false);
    const [validationErrors, setValidationErrors] = useState<Record<string, string>>({});

    const countryList = Object.entries(countries).map(([code, country]) => ({
        code,
        name: country.name,
        emoji: getEmojiFlag(code as TCountryCode)
    })).sort((a, b) => a.name.localeCompare(b.name));

    const validateField = (name: string, value: string) => {
        let errorMsg = '';
        if (!value && !['phone', 'password', 'confirmPassword'].includes(name)) {
            errorMsg = 'This field is required';
        } else if (name === 'email') {
            const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
            if (!emailRegex.test(value)) errorMsg = 'Invalid email address';
        } else if (name === 'phone' && value) {
            const phoneRegex = /^[0-9+\s\(\)\-]+$/;
            if (!phoneRegex.test(value)) errorMsg = 'Invalid phone format';
        } else if (name === 'password' && value) {
            const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*[0-9])(?=.*[!@#$%^&*(),.?":{}|<>]).{8,}$/;
            if (!passwordRegex.test(value)) errorMsg = 'Password too weak (8+ chars, upper, lower, number, special)';
        } else if (name === 'confirmPassword' && value !== formData.password) {
            errorMsg = 'Passwords do not match';
        }

        setValidationErrors(prev => ({ ...prev, [name]: errorMsg }));
        return !errorMsg;
    };

    const handleBlur = (e: React.FocusEvent<HTMLInputElement | HTMLSelectElement>) => {
        validateField(e.target.name, e.target.value);
    };

    const handleSave = async (e: React.FormEvent) => {
        e.preventDefault();
        setSaving(true);
        setError('');
        setSuccess(false);

        // Validate
        let isFormValid = true;
        const requiredFields = ['name', 'email', 'city', 'zipCode', 'street'];
        const newErrors: Record<string, string> = {};

        requiredFields.forEach(field => {
            if (!(formData as any)[field]) {
                newErrors[field] = 'Required';
                isFormValid = false;
            }
        });

        if (formData.password && !formData.confirmPassword) {
            newErrors.confirmPassword = 'Please confirm password';
            isFormValid = false;
        }

        if (formData.password !== formData.confirmPassword) {
            newErrors.confirmPassword = 'Passwords do not match';
            isFormValid = false;
        }

        if (!isFormValid) {
            setValidationErrors(newErrors);
            setSaving(false);
            return;
        }

        const sendData = new FormData();
        Object.entries(formData).forEach(([key, value]) => {
            if (value instanceof File) {
                sendData.append(key, value);
            } else if (value !== null && key !== 'logo' && key !== 'banner') {
                sendData.append(key, value as string);
            }
        });
        sendData.append('deleteBanner', deleteBanner.toString());
        sendData.append('deleteLogo', deleteLogo.toString());

        try {
            const res = await fetch(`/api/host/${hostId}`, {
                method: 'PATCH',
                body: sendData,
            });

            if (res.ok) {
                setSuccess(true);
                setTimeout(() => {
                    onSuccess();
                }, 1500);
            } else {
                const data = await res.json();
                setError(data.error || 'Failed to update host');
            }
        } catch (err) {
            setError('An error occurred while saving');
        } finally {
            setSaving(false);
        }
    };

    if (loading) {
        return (
            <div className="flex items-center justify-center p-12 bg-white dark:bg-custom-dark/40 rounded-3xl border border-custom-dark/10 dark:border-custom-cream/10 mt-6">
                <Loader2 className="animate-spin text-custom-purple" size={32} />
                <span className="ml-3 text-xs font-black uppercase tracking-widest text-custom-dark/40 dark:text-custom-cream/40">{t('loading')}</span>
            </div>
        );
    }

    return (
        <form onSubmit={handleSave} className="bg-white dark:bg-custom-dark/40 p-8 rounded-3xl border border-custom-dark/10 dark:border-custom-cream/10 space-y-8 animate-in slide-in-from-top-4 duration-300 mt-6">
            <div className="flex items-center justify-between border-b border-custom-dark/5 dark:border-custom-cream/5 pb-6">
                <div className="flex items-center gap-3">
                    <div className="p-2 bg-custom-purple/10 dark:bg-custom-purple/20 rounded-xl">
                        <Building2 className="text-custom-purple" size={20} />
                    </div>
                    <h3 className="text-sm font-black uppercase tracking-widest text-custom-dark dark:text-custom-cream">{t('title')}</h3>
                </div>
                <div className="flex gap-3">
                    <Button
                        type="button"
                        onClick={onCancel}
                        variant="ghost"
                        size="sm"
                    >
                        {t('cancel')}
                    </Button>
                    <Button
                        type="submit"
                        disabled={saving}
                        variant="primary"
                        size="sm"
                        icon={saving ? <Loader2 className="animate-spin" size={14} /> : <Save size={14} />}
                    >

                        {t('saveChanges')}
                    </Button>
                </div>
            </div>

            {error && (
                <div className="bg-red-50 dark:bg-red-900/20 text-red-500 p-4 rounded-xl flex items-center gap-3 text-xs font-bold border border-red-100 dark:border-red-900/50">
                    <AlertCircle size={16} />
                    {error}
                </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                {/* Profile Fields */}
                <div className="space-y-4">
                    <div className="space-y-2 text-custom-purple font-black uppercase text-[10px] tracking-widest flex items-center gap-2 mb-2">
                        <User2Icon size={14} /> {t('profile')}
                    </div>
                    <div className="space-y-2">
                        <label className="text-[10px] font-black uppercase text-custom-dark/40 dark:text-custom-cream/40 tracking-widest ml-1">{t('fullName')}</label>
                        <div className="relative group">
                            <User className="absolute left-6 top-1/2 -translate-y-1/2 text-custom-dark/20 dark:text-custom-cream/20 group-focus-within:text-custom-purple transition-colors" size={18} />
                            <input
                                type="text"
                                name="name"
                                value={formData.name}
                                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                                onBlur={handleBlur}
                                className={cn(
                                    "w-full bg-custom-dark/5 dark:bg-custom-cream/5 border-none rounded-2xl pl-14 pr-6 py-4 font-bold text-custom-dark dark:text-custom-cream focus:ring-4 transition-all outline-none",
                                    validationErrors.name ? "ring-2 ring-red-500/50" : "focus:ring-custom-purple/20"
                                )}
                                required
                            />
                        </div>
                    </div>

                    <div className="space-y-2">
                        <label className="text-[10px] font-black uppercase text-custom-dark/40 dark:text-custom-cream/40 tracking-widest ml-1">{t('emailAddress')}</label>
                        <div className="relative group">
                            <Mail className="absolute left-6 top-1/2 -translate-y-1/2 text-custom-dark/20 dark:text-custom-cream/20 group-focus-within:text-custom-purple transition-colors" size={18} />
                            <input
                                type="email"
                                name="email"
                                value={formData.email}
                                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                                onBlur={handleBlur}
                                className={cn(
                                    "w-full bg-custom-dark/5 dark:bg-custom-cream/5 border-none rounded-2xl pl-14 pr-6 py-4 font-bold text-custom-dark dark:text-custom-cream focus:ring-4 transition-all outline-none",
                                    validationErrors.email ? "ring-2 ring-red-500/50" : "focus:ring-custom-purple/20"
                                )}
                                required
                            />
                        </div>
                    </div>

                    <div className="space-y-2">
                        <label className="text-[10px] font-black uppercase text-custom-dark/40 dark:text-custom-cream/40 tracking-widest ml-1">{t('phoneNumber')}</label>
                        <div className="relative group">
                            <Phone className="absolute left-6 top-1/2 -translate-y-1/2 text-custom-dark/20 dark:text-custom-cream/20 group-focus-within:text-custom-purple transition-colors" size={18} />
                            <input
                                type="tel"
                                name="phone"
                                value={formData.phone}
                                onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                                onBlur={handleBlur}
                                className={cn(
                                    "w-full bg-custom-dark/5 dark:bg-custom-cream/5 border-none rounded-2xl pl-14 pr-6 py-4 font-bold text-custom-dark dark:text-custom-cream focus:ring-4 transition-all outline-none",
                                    validationErrors.phone ? "ring-2 ring-red-500/50" : "focus:ring-custom-purple/20"
                                )}
                            />
                        </div>
                    </div>
                </div>

                {/* Password Fields */}
                <div className="space-y-4">
                    <div className="space-y-2 text-custom-purple font-black uppercase text-[10px] tracking-widest flex items-center gap-2 mb-2">
                        <Lock size={14} /> {t('passwordOverride')}
                    </div>
                    <div className="space-y-4">
                        <div className="space-y-2">
                            <label className="text-[10px] font-black uppercase text-custom-dark/40 dark:text-custom-cream/40 tracking-widest ml-1">{t('newPassword')}</label>
                            <div className="relative group">
                                <Lock className="absolute left-6 top-1/2 -translate-y-1/2 text-custom-dark/20 dark:text-custom-cream/20 group-focus-within:text-custom-purple transition-colors" size={18} />
                                <input
                                    type={showPassword ? "text" : "password"}
                                    name="password"
                                    value={formData.password}
                                    onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                                    onBlur={handleBlur}
                                    className={cn(
                                        "w-full bg-custom-dark/5 dark:bg-custom-cream/5 border-none rounded-2xl pl-14 pr-14 py-4 font-bold text-custom-dark dark:text-custom-cream focus:ring-4 transition-all outline-none",
                                        validationErrors.password ? "ring-2 ring-red-500/50" : "focus:ring-custom-purple/20"
                                    )}
                                    placeholder={t('passwordPlaceholder')}
                                />
                                <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 p-2">
                                    {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                                </button>
                            </div>
                            {validationErrors.password && <p className="text-[10px] text-red-500 font-bold ml-2">{validationErrors.password}</p>}
                        </div>

                        <div className="space-y-2">
                            <label className="text-[10px] font-black uppercase text-custom-dark/40 dark:text-custom-cream/40 tracking-widest ml-1">{t('confirmPassword')}</label>
                            <div className="relative group">
                                <Lock className="absolute left-6 top-1/2 -translate-y-1/2 text-custom-dark/20 dark:text-custom-cream/20 group-focus-within:text-custom-purple transition-colors" size={18} />
                                <input
                                    type={showConfirmPassword ? "text" : "password"}
                                    name="confirmPassword"
                                    value={formData.confirmPassword}
                                    onChange={(e) => setFormData({ ...formData, confirmPassword: e.target.value })}
                                    onBlur={handleBlur}
                                    className={cn(
                                        "w-full bg-custom-dark/5 dark:bg-custom-cream/5 border-none rounded-2xl pl-14 pr-14 py-4 font-bold text-custom-dark dark:text-custom-cream focus:ring-4 transition-all outline-none",
                                        validationErrors.confirmPassword ? "ring-2 ring-red-500/50" : "focus:ring-custom-purple/20"
                                    )}
                                />
                                <button type="button" onClick={() => setShowConfirmPassword(!showConfirmPassword)} className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 p-2">
                                    {showConfirmPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                                </button>
                            </div>
                            {validationErrors.confirmPassword && <p className="text-[10px] text-red-500 font-bold ml-2">{validationErrors.confirmPassword}</p>}
                        </div>
                    </div>
                </div>

                {/* Address Fields */}
                <div className="md:col-span-2 pt-4 border-t border-custom-dark/5 dark:border-custom-cream/5 space-y-2">

                    {/* TITOLO SEZIONE (Fuori dalla griglia, così usa space-y-2 per distanziarsi dai campi) */}
                    <div className="text-custom-purple font-black uppercase text-[10px] tracking-widest flex items-center gap-2 ml-1">
                        <Globe size={14} /> {t('address')}
                    </div>

                    {/* GRIGLIA INPUT */}
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">

                        {/* City */}
                        <div className="space-y-2">
                            <label className="text-[10px] font-black uppercase text-custom-dark/40 dark:text-custom-cream/40 tracking-widest ml-1">{t('city')}</label>
                            <div className="relative group">
                                <input
                                    type="text"
                                    name="city"
                                    value={formData.city}
                                    onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                                    onBlur={handleBlur}
                                    className={cn(
                                        "w-full bg-custom-dark/5 dark:bg-custom-cream/5 border-none rounded-2xl px-6 py-4 font-bold text-custom-dark dark:text-custom-cream focus:ring-4 transition-all outline-none",
                                        validationErrors?.city ? "ring-2 ring-red-500/50" : "focus:ring-custom-purple/20"
                                    )}
                                />
                            </div>
                            {validationErrors?.city && <p className="text-[10px] text-red-500 font-bold ml-2">{validationErrors.city}</p>}
                        </div>

                        {/* Zip Code */}
                        <div className="space-y-2">
                            <label className="text-[10px] font-black uppercase text-custom-dark/40 dark:text-custom-cream/40 tracking-widest ml-1">{t('zipCode')}</label>
                            <div className="relative group">
                                <input
                                    type="text"
                                    name="zipCode"
                                    value={formData.zipCode}
                                    onChange={(e) => setFormData({ ...formData, zipCode: e.target.value })}
                                    onBlur={handleBlur}
                                    className={cn(
                                        "w-full bg-custom-dark/5 dark:bg-custom-cream/5 border-none rounded-2xl px-6 py-4 font-bold text-custom-dark dark:text-custom-cream focus:ring-4 transition-all outline-none",
                                        validationErrors?.zipCode ? "ring-2 ring-red-500/50" : "focus:ring-custom-purple/20"
                                    )}
                                />
                            </div>
                            {validationErrors?.zipCode && <p className="text-[10px] text-red-500 font-bold ml-2">{validationErrors.zipCode}</p>}
                        </div>

                        {/* Street Address */}
                        <div className="col-span-full space-y-2">
                            <label className="text-[10px] font-black uppercase text-custom-dark/40 dark:text-custom-cream/40 tracking-widest ml-1">{t('streetAddress')}</label>
                            <div className="relative group">
                                <input
                                    type="text"
                                    name="street"
                                    value={formData.street}
                                    onChange={(e) => setFormData({ ...formData, street: e.target.value })}
                                    onBlur={handleBlur}
                                    className={cn(
                                        "w-full bg-custom-dark/5 dark:bg-custom-cream/5 border-none rounded-2xl px-6 py-4 font-bold text-custom-dark dark:text-custom-cream focus:ring-4 transition-all outline-none",
                                        validationErrors?.street ? "ring-2 ring-red-500/50" : "focus:ring-custom-purple/20"
                                    )}
                                />
                            </div>
                            {validationErrors?.street && <p className="text-[10px] text-red-500 font-bold ml-2">{validationErrors.street}</p>}
                        </div>

                    </div>
                </div>

                {/* Branding */}
                <div className="md:col-span-2 space-y-6 pt-8 border-t border-custom-dark/5 dark:border-custom-cream/5">
                    <div className="flex items-center gap-3">
                        <div className="p-2 bg-custom-pink/10 dark:bg-custom-pink/20 rounded-xl">
                            <ImageIcon className="text-custom-pink" size={20} />
                        </div>
                        <div>
                            <h2 className="text-xs font-black uppercase tracking-widest text-custom-dark/40 dark:text-custom-cream/40">{t('branding')}</h2>
                            <p className="text-[10px] text-custom-dark/40 dark:text-custom-cream/40 font-medium">{t('brandingSubtitle')}</p>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                        {/* Logo Upload */}
                        <div className="lg:col-span-1 flex flex-col gap-4">
                            <label className="text-[10px] font-black uppercase text-custom-dark dark:text-custom-cream tracking-widest ml-1">{t('hostLogo')}</label>
                            <p className="text-[10px] text-custom-dark/40 dark:text-custom-cream/40 ml-1 -mt-2">{t('logoHint')}</p>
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
                                        <span className="text-[10px] font-black uppercase tracking-widest text-custom-dark/40 dark:text-custom-cream/40">{t('uploadLogo')}</span>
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
                            <label className="text-[10px] font-black uppercase text-custom-dark dark:text-custom-cream tracking-widest ml-1">{t('hostBanner')}</label>
                            <p className="text-[10px] text-custom-dark/40 dark:text-custom-cream/40 ml-1 -mt-2">{t('bannerHint')}</p>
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
                                        <span className="text-[10px] font-black uppercase tracking-widest text-custom-dark/40 dark:text-custom-cream/40">{t('uploadBanner')}</span>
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

            {success && (
                <div className="flex items-center justify-center gap-3 text-emerald-500 font-black uppercase text-sm animate-bounce">
                    <CheckCircle2 size={24} />
                    {t('savedSuccess')}
                </div>
            )}
        </form>
    );
}

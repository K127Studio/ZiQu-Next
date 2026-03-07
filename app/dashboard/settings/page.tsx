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

export default function SettingsPage() {
    const { data: session, update } = useSession();
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [success, setSuccess] = useState(false);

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
                    <h1 className="text-4xl font-black text-slate-900 dark:text-white uppercase tracking-tight transition-colors">Settings</h1>
                    <p className="text-slate-500 dark:text-slate-400 font-medium italic transition-colors">Manage your host profile and business information</p>
                </div>
                <div className="flex gap-4">
                    {success && (
                        <div className="flex items-center gap-2 text-emerald-500 font-bold animate-in fade-in slide-in-from-right-4">
                            <CheckCircle2 size={16} />
                            <span className="text-xs uppercase tracking-widest">Saved!</span>
                        </div>
                    )}
                    <button
                        type="submit"
                        disabled={saving}
                        className="bg-indigo-600 text-white px-8 py-3 rounded-2xl font-black uppercase text-xs tracking-widest hover:bg-indigo-700 transition-all flex items-center gap-2"
                    >
                        {saving ? <Loader2 className="animate-spin" size={16} /> : <Save size={16} />}
                        Save Changes
                    </button>
                </div>
            </div>

            <div className="space-y-8">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                    {/* Public Profile Info */}
                    <div className="bg-white dark:bg-slate-900 p-8 rounded-[2.5rem] shadow-sm border border-slate-100 dark:border-slate-800 space-y-6 transition-colors">
                        <div className="flex items-center gap-3 mb-2">
                            <Globe className="text-indigo-600" size={20} />
                            <h2 className="text-xs font-black uppercase tracking-widest text-slate-400">Public Profile</h2>
                        </div>

                        <div className="space-y-4">
                            <div className="space-y-2">
                                <label className="text-[10px] font-black uppercase text-slate-400 tracking-widest ml-1">Business Name</label>
                                <div className="relative">
                                    <User className="absolute left-6 top-1/2 -translate-y-1/2 text-slate-300" size={18} />
                                    <input
                                        type="text"
                                        value={formData.name}
                                        onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                                        className="w-full bg-slate-50 dark:bg-slate-800 border-none rounded-2xl pl-14 pr-6 py-4 font-bold text-slate-900 dark:text-white focus:ring-4 focus:ring-indigo-100 dark:focus:ring-indigo-900/30 transition-all outline-none"
                                        placeholder="Your Business Name"
                                    />
                                </div>
                            </div>

                            <div className="space-y-2">
                                <label className="text-[10px] font-black uppercase text-slate-400 tracking-widest ml-1">Contact Phone</label>
                                <div className="relative">
                                    <Phone className="absolute left-6 top-1/2 -translate-y-1/2 text-slate-300" size={18} />
                                    <input
                                        type="text"
                                        value={formData.phone}
                                        onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                                        className="w-full bg-slate-50 dark:bg-slate-800 border-none rounded-2xl pl-14 pr-6 py-4 font-bold text-slate-900 dark:text-white focus:ring-4 focus:ring-indigo-100 dark:focus:ring-indigo-900/30 transition-all outline-none"
                                        placeholder="+39 123 456 7890"
                                    />
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Branding */}
                    <div className="bg-white dark:bg-slate-900 p-8 rounded-[2.5rem] shadow-sm border border-slate-100 dark:border-slate-800 space-y-6 transition-colors">
                        <div className="flex items-center gap-3 mb-2">
                            <ImageIcon className="text-pink-500" size={20} />
                            <h2 className="text-xs font-black uppercase tracking-widest text-slate-400">Branding Assets</h2>
                        </div>

                        <div className="space-y-4">
                            <div className="space-y-2">
                                <label className="text-[10px] font-black uppercase text-slate-400 tracking-widest ml-1">Business Logo</label>
                                <div className="flex flex-col gap-4">
                                    <div className="w-24 h-24 rounded-3xl overflow-hidden border-2 border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-800 flex items-center justify-center transition-colors">
                                        {formData.logo ? (
                                            <img
                                                src={typeof formData.logo === 'string' ? formData.logo : URL.createObjectURL(formData.logo)}
                                                alt="Logo Preview"
                                                className="w-full h-full object-cover"
                                            />
                                        ) : (
                                            <ImageIcon size={32} className="text-slate-300" />
                                        )}
                                    </div>
                                    <input
                                        type="file"
                                        accept="image/*"
                                        onChange={(e) => {
                                            const file = e.target.files?.[0];
                                            if (file) setFormData({ ...formData, logo: file });
                                        }}
                                        className="text-xs text-slate-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-xs file:font-black file:bg-indigo-50 file:text-indigo-600 hover:file:bg-indigo-100 transition-all cursor-pointer"
                                    />
                                </div>
                            </div>

                            <div className="space-y-2">
                                <label className="text-[10px] font-black uppercase text-slate-400 tracking-widest ml-1">Profile Banner</label>
                                <div className="flex flex-col gap-4">
                                    <div className="w-full h-32 rounded-3xl overflow-hidden border-2 border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-800 flex items-center justify-center transition-colors">
                                        {formData.banner ? (
                                            <img
                                                src={typeof formData.banner === 'string' ? formData.banner : URL.createObjectURL(formData.banner)}
                                                alt="Banner Preview"
                                                className="w-full h-full object-cover"
                                            />
                                        ) : (
                                            <ImageIcon size={32} className="text-slate-300" />
                                        )}
                                    </div>
                                    <input
                                        type="file"
                                        accept="image/*"
                                        onChange={(e) => {
                                            const file = e.target.files?.[0];
                                            if (file) setFormData({ ...formData, banner: file });
                                        }}
                                        className="text-xs text-slate-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-xs file:font-black file:bg-pink-50 file:text-pink-600 hover:file:bg-pink-100 transition-all cursor-pointer"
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

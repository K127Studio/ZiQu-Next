'use client';

import React, { useState, useEffect } from 'react';
import { useTranslations } from 'next-intl';
import { 
    X, 
    Save, 
    Loader2, 
    AlertCircle,
    Calendar,
    Hash,
    Zap,
    CheckCircle2
} from 'lucide-react';
import { cn } from '@/lib/utils';

interface PromoCode {
    id: string;
    code: string;
    active: boolean;
    expiresAt?: string;
    maxRedemptions?: number;
    firstTimeTransaction: boolean;
}

interface PromoCodeEditModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSave: () => void;
    promo: PromoCode | null;
}

export function PromoCodeEditModal({ isOpen, onClose, onSave, promo }: PromoCodeEditModalProps) {
    const t = useTranslations('Promotions');
    const tCommon = useTranslations('Common');
    const tRules = useTranslations('DiscountRules');
    
    const [formData, setFormData] = useState({
        code: '',
        maxRedemptions: '',
        expiresAt: '',
        firstTimeTransaction: false,
        active: true
    });
    const [isSaving, setIsSaving] = useState(false);
    const [error, setError] = useState('');

    useEffect(() => {
        if (promo) {
            setFormData({
                code: promo.code,
                maxRedemptions: promo.maxRedemptions?.toString() || '',
                expiresAt: promo.expiresAt ? new Date(promo.expiresAt).toISOString().split('T')[0] : '',
                firstTimeTransaction: promo.firstTimeTransaction,
                active: promo.active
            });
        }
    }, [promo]);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!promo) return;

        setIsSaving(true);
        setError('');

        try {
            const res = await fetch('/api/superuser/promo-codes', {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    id: promo.id,
                    ...formData
                })
            });

            if (res.ok) {
                onSave();
                onClose();
            } else {
                const data = await res.json();
                setError(data.error || 'Failed to update');
            }
        } catch (err) {
            setError('Connection error');
        } finally {
            setIsSaving(false);
        }
    };

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 z-60 flex items-center justify-center p-4 bg-custom-dark/20 backdrop-blur-md animate-in fade-in duration-300">
            <div className="bg-white dark:bg-custom-dark p-6 rounded-4xl border border-white/20 shadow-2xl w-full max-w-md space-y-6 relative overflow-hidden">
                {/* Header */}
                <div className="flex items-center justify-between border-b border-custom-dark/5 dark:border-custom-cream/5 pb-4">
                    <div className="flex items-center gap-2 text-custom-purple">
                        <Zap size={20} />
                        <h3 className="text-xl font-black uppercase tracking-tight">{t('form.titleEdit') || 'Edit Promo Code'}</h3>
                    </div>
                    <button onClick={onClose} className="p-2 hover:bg-red-500/10 text-red-500 rounded-full transition-all">
                        <X size={20} />
                    </button>
                </div>

                <form onSubmit={handleSubmit} className="space-y-5 mb-0">
                    {/* Code Name */}
                    <div className="space-y-1.5">
                        <label className="text-[10px] font-black uppercase tracking-widest text-custom-dark/40 dark:text-custom-cream/40 flex items-center gap-2">
                            <Hash size={12} /> {t('form.codeLabel')}
                        </label>
                        <input
                            type="text"
                            required
                            value={formData.code}
                            onChange={e => setFormData({ ...formData, code: e.target.value.toUpperCase() })}
                            className="w-full bg-custom-dark/5 dark:bg-custom-cream/5 border border-custom-dark/10 dark:border-custom-cream/10 rounded-xl px-4 py-3 font-bold text-sm outline-none focus:ring-2 focus:ring-custom-purple transition-all"
                        />
                    </div>

                    {/* Max Redemptions */}
                    <div className="space-y-1.5">
                        <label className="text-[10px] font-black uppercase tracking-widest text-custom-dark/40 dark:text-custom-cream/40 flex items-center gap-2">
                            <CheckCircle2 size={12} /> {t('form.maxRedemptions')}
                        </label>
                        <input
                            type="number"
                            placeholder="Unlimited"
                            value={formData.maxRedemptions}
                            onChange={e => setFormData({ ...formData, maxRedemptions: e.target.value })}
                            className="w-full bg-custom-dark/5 dark:bg-custom-cream/5 border border-custom-dark/10 dark:border-custom-cream/10 rounded-xl px-4 py-3 font-bold text-sm outline-none focus:ring-2 focus:ring-custom-purple transition-all"
                        />
                    </div>

                    {/* Expiry Date */}
                    <div className="space-y-1.5">
                        <label className="text-[10px] font-black uppercase tracking-widest text-custom-dark/40 dark:text-custom-cream/40 flex items-center gap-2">
                            <Calendar size={12} /> {t('form.expiresLabel')}
                        </label>
                        <input
                            type="date"
                            value={formData.expiresAt}
                            onChange={e => setFormData({ ...formData, expiresAt: e.target.value })}
                            className="w-full bg-custom-dark/5 dark:bg-custom-cream/5 border border-custom-dark/10 dark:border-custom-cream/10 rounded-xl px-4 py-3 font-bold text-sm outline-none focus:ring-2 focus:ring-custom-purple transition-all"
                        />
                    </div>

                    {/* Toggles */}
                    <div className="grid grid-cols-1 gap-3 pt-2">
                        <label className="flex items-center justify-between p-4  rounded-2xl cursor-pointer group hover:bg-custom-purple/5 transition-all">
                            <div className="flex flex-col">
                                <span className="text-xs font-black uppercase tracking-widest text-custom-dark dark:text-white">{t('form.firstTimeOnly')}</span>
                            </div>
                            <input
                                type="checkbox"
                                checked={formData.firstTimeTransaction}
                                onChange={e => setFormData({ ...formData, firstTimeTransaction: e.target.checked })}
                                className="w-5 h-5 rounded border-custom-dark/20 text-custom-purple focus:ring-custom-purple transition-all"
                            />
                        </label>

                        <label className="flex items-center justify-between p-4  rounded-2xl cursor-pointer group hover:bg-custom-purple/5 transition-all">
                            <div className="flex flex-col">
                                <span className="text-xs font-black uppercase tracking-widest text-custom-dark dark:text-white">{t('form.active')}</span>
                            </div>
                            <input
                                type="checkbox"
                                checked={formData.active}
                                onChange={e => setFormData({ ...formData, active: e.target.checked })}
                                className="w-5 h-5 rounded border-custom-dark/20 text-custom-purple focus:ring-custom-purple transition-all"
                            />
                        </label>
                    </div>

                    {error && (
                        <div className="p-4 bg-red-500/10 text-red-500 rounded-xl flex items-start gap-3 border border-red-500/20 animate-in shake duration-300">
                            <AlertCircle size={18} className="shrink-0 mt-0.5" />
                            <p className="text-xs font-bold">{error}</p>
                        </div>
                    )}

                    <div className="flex gap-4 pt-4">
                        <button
                            type="button"
                            onClick={onClose}
                            className="flex-1 py-4 rounded-2xl font-black uppercase tracking-widest text-xs text-custom-dark/60 dark:text-custom-cream/60 bg-custom-dark/5 dark:bg-custom-cream/5 hover:bg-custom-dark/10 transition-all"
                        >
                            {tCommon('cancel')}
                        </button>
                        <button
                            type="submit"
                            disabled={isSaving}
                            className="flex-1 py-4 bg-custom-purple text-white rounded-2xl font-black uppercase tracking-widest text-xs shadow-xl shadow-custom-purple/20 hover:bg-custom-purple/90 active:scale-95 transition-all flex items-center justify-center gap-2"
                        >
                            {isSaving ? <Loader2 size={18} className="animate-spin" /> : <Save size={18} />}
                            {isSaving ? tCommon('saving') : tCommon('save')}
                        </button>
                    </div>
                </form>

                {/* Decorative background circle */}
                <div className="absolute -bottom-20 -right-20 w-40 h-40 bg-custom-purple/5 rounded-full blur-3xl -z-10" />
            </div>
        </div>
    );
}

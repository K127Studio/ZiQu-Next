'use client';

import React, { useState, useEffect } from 'react';
import { useTranslations } from 'next-intl';
import { Save, Loader2, AlertCircle, Handshake, Trash2, Upload } from 'lucide-react';
import { Button } from '@/components/common/button';
import { BaseModal, BaseModalHeader, BaseModalBody } from '@/components/common/base-modal';

interface PartnerDiscount {
    id: string;
    title: string;
    description: string | null;
    discountCode: string | null;
    affiliateUrl: string;
    logo: boolean | string | null;
    requiredMonths: number;
    isActive: boolean;
}

interface PartnerDiscountFormModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSave: () => void;
    initialData?: PartnerDiscount | null;
}

export function PartnerDiscountFormModal({ isOpen, onClose, onSave, initialData }: PartnerDiscountFormModalProps) {
    const t = useTranslations('PartnerDiscountForm');
    const tAdmin = useTranslations('SuperAdmin');
    const tCommon = useTranslations('Common');

    const [isSaving, setIsSaving] = useState(false);
    const [error, setError] = useState('');

    // Form States
    const [title, setTitle] = useState('');
    const [description, setDescription] = useState('');
    const [discountCode, setDiscountCode] = useState('');
    const [affiliateUrl, setAffiliateUrl] = useState('');
    const [requiredMonths, setRequiredMonths] = useState(0);
    const [isActive, setIsActive] = useState(true);
    
    // Image Handling
    const [logoPreview, setLogoPreview] = useState<string | null>(null);
    const [logoFile, setLogoFile] = useState<File | null>(null);
    const [logoAction, setLogoAction] = useState<'keep' | 'upload' | 'delete'>('keep');

    useEffect(() => {
        if (initialData && isOpen) {
            setTitle(initialData.title);
            setDescription(initialData.description || '');
            setDiscountCode(initialData.discountCode || '');
            setAffiliateUrl(initialData.affiliateUrl);
            setRequiredMonths(initialData.requiredMonths);
            setIsActive(initialData.isActive);
            setLogoPreview(initialData.logo ? `/api/partner-discount/image?id=${initialData.id}&t=${Date.now()}` : null);
            setLogoFile(null);
            setLogoAction('keep');
        } else if (isOpen) {
            setTitle('');
            setDescription('');
            setDiscountCode('');
            setAffiliateUrl('');
            setRequiredMonths(0);
            setIsActive(true);
            setLogoPreview(null);
            setLogoFile(null);
            setLogoAction('keep');
        }
        setError('');
    }, [initialData, isOpen]);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsSaving(true);
        setError('');

        // Strict Validation
        if (!title || !description || !affiliateUrl) {
            setError(t('errorRequired'));
            setIsSaving(false);
            return;
        }

        // Check logo: required
        if (logoAction === 'delete' || (!logoPreview && logoAction !== 'upload')) {
            setError(t('errorLogoRequired'));
            setIsSaving(false);
            return;
        }

        try {
            const url = initialData ? `/api/partner-discounts/${initialData.id}` : '/api/partner-discounts';
            const method = initialData ? 'PATCH' : 'POST';
            
            const formData = new FormData();
            formData.append('title', title);
            formData.append('description', description);
            formData.append('discountCode', discountCode);
            formData.append('affiliateUrl', affiliateUrl);
            formData.append('requiredMonths', requiredMonths.toString());
            formData.append('isActive', isActive.toString());
            formData.append('logoAction', logoAction);

            if (logoAction === 'upload' && logoFile) {
                formData.append('logo', logoFile);
            }

            const res = await fetch(url, {
                method,
                body: formData
            });

            if (!res.ok) {
                const data = await res.json();
                throw new Error(data.error || 'Failed to save');
            }

            onSave();
            onClose();
        } catch (err: any) {
            setError(err.message);
        } finally {
            setIsSaving(false);
        }
    };

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) {
            setLogoFile(file);
            setLogoPreview(URL.createObjectURL(file));
            setLogoAction('upload');
        }
    };

    return (
        <BaseModal
            isOpen={isOpen}
            onClose={onClose}
            maxWidth="max-w-2xl"
        >
            <BaseModalHeader>
                <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-custom-purple/10 flex items-center justify-center text-custom-purple shadow-inner">
                        <Handshake size={20} />
                    </div>
                    <div className="flex flex-col">
                        <h3 className="text-xl font-black uppercase tracking-tight text-custom-dark dark:text-custom-cream">
                            {initialData ? t('editTitle') : t('createTitle')}
                        </h3>
                        <span className="text-[10px] font-bold text-custom-dark/40 dark:text-custom-cream/40 uppercase tracking-widest leading-none">
                            {initialData ? t('editSubtitle') : t('createSubtitle')}
                        </span>
                    </div>
                </div>
            </BaseModalHeader>
            <BaseModalBody>
                <form onSubmit={handleSubmit} className="space-y-6">
                    {error && (
                        <div className="bg-red-500/10 text-red-500 p-4 rounded-xl flex items-center gap-3 text-xs font-black uppercase tracking-wide border-2 border-red-500/20 animate-in fade-in slide-in-from-top-2">
                            <AlertCircle size={16} />
                            {error}
                        </div>
                    )}

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                        {/* Title */}
                        <div className="space-y-1.5 md:col-span-2">
                            <label className="text-[10px] font-bold uppercase tracking-widest text-custom-dark/60 dark:text-custom-cream/60">
                                {t('titleLabel')} <span className="text-red-500">*</span>
                            </label>
                            <input
                                type="text"
                                value={title}
                                onChange={e => setTitle(e.target.value)}
                                placeholder={t('titlePlaceholder')}
                                className="w-full bg-white dark:bg-custom-dark border border-custom-dark/10 dark:border-custom-cream/10 rounded-xl px-4 py-2.5 font-bold text-custom-dark dark:text-custom-cream outline-none focus:ring-2 focus:ring-custom-purple transition-all text-sm"
                            />
                        </div>

                        {/* Description */}
                        <div className="space-y-1.5 md:col-span-2">
                            <label className="text-[10px] font-bold uppercase tracking-widest text-custom-dark/60 dark:text-custom-cream/60">
                                {t('descriptionLabel')} <span className="text-red-500">*</span>
                            </label>
                            <textarea
                                value={description}
                                onChange={e => setDescription(e.target.value)}
                                placeholder={t('descriptionPlaceholder')}
                                rows={3}
                                className="w-full bg-white dark:bg-custom-dark border border-custom-dark/10 dark:border-custom-cream/10 rounded-xl px-4 py-2.5 font-bold text-custom-dark dark:text-custom-cream outline-none focus:ring-2 focus:ring-custom-purple transition-all text-sm resize-none"
                            />
                        </div>

                        {/* Affiliate URL */}
                        <div className="space-y-1.5">
                            <label className="text-[10px] font-bold uppercase tracking-widest text-custom-dark/60 dark:text-custom-cream/60">
                                {t('affiliateUrlLabel')} <span className="text-red-500">*</span>
                            </label>
                            <input
                                type="text"
                                value={affiliateUrl}
                                onChange={e => setAffiliateUrl(e.target.value)}
                                placeholder={t('affiliateUrlPlaceholder')}
                                className="w-full bg-white dark:bg-custom-dark border border-custom-dark/10 dark:border-custom-cream/10 rounded-xl px-4 py-2.5 font-bold text-custom-dark dark:text-custom-cream outline-none focus:ring-2 focus:ring-custom-purple transition-all text-sm"
                            />
                        </div>

                        {/* Discount Code */}
                        <div className="space-y-1.5">
                            <label className="text-[10px] font-bold uppercase tracking-widest text-custom-dark/60 dark:text-custom-cream/60">
                                {t('discountCodeLabel')}
                            </label>
                            <input
                                type="text"
                                value={discountCode}
                                onChange={e => setDiscountCode(e.target.value)}
                                placeholder={t('discountCodePlaceholder')}
                                className="w-full bg-white dark:bg-custom-dark border border-custom-dark/10 dark:border-custom-cream/10 rounded-xl px-4 py-2.5 font-bold text-custom-dark dark:text-custom-cream outline-none focus:ring-2 focus:ring-custom-purple transition-all text-sm"
                            />
                        </div>

                        {/* Required Months */}
                        <div className="space-y-1.5">
                            <label className="text-[10px] font-bold uppercase tracking-widest text-custom-dark/60 dark:text-custom-cream/60">
                                {t('requiredMonthsLabel')} <span className="text-red-500">*</span>
                            </label>
                            <input
                                type="number"
                                min="0"
                                value={requiredMonths}
                                onChange={e => setRequiredMonths(parseInt(e.target.value || '0'))}
                                className="w-full bg-white dark:bg-custom-dark border border-custom-dark/10 dark:border-custom-cream/10 rounded-xl px-4 py-2.5 font-bold text-custom-dark dark:text-custom-cream outline-none focus:ring-2 focus:ring-custom-purple transition-all text-sm"
                            />
                        </div>

                        {/* Status Switch */}
                        <div className="space-y-1.5">
                            <label className="text-[10px] font-bold uppercase tracking-widest text-custom-dark/60 dark:text-custom-cream/60">
                                {t('statusLabel')}
                            </label>
                            <div 
                                onClick={() => setIsActive(!isActive)}
                                className={`flex items-center gap-3 px-4 py-2.5 rounded-xl border-2 cursor-pointer transition-all active:scale-95 ${isActive ? 'bg-emerald-500/5 text-emerald-500 border-emerald-500/10 hover:bg-emerald-500/10' : 'bg-red-500/5 text-red-500 border-red-500/10 hover:bg-red-500/10'}`}
                            >
                                <div className={`w-2 h-2 rounded-full ${isActive ? 'bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.5)]' : 'bg-red-500 shadow-[0_0_8px_rgba(239,68,68,0.5)]'}`} />
                                <span className="text-xs font-black uppercase tracking-widest">
                                    {isActive ? t('isActive') : t('isInactive')}
                                </span>
                            </div>
                        </div>

                        {/* Logo Upload */}
                        <div className="space-y-1.5 md:col-span-2">
                            <label className="text-[10px] font-bold uppercase tracking-widest text-custom-dark/60 dark:text-custom-cream/60">
                                {t('logoLabel')} <span className="text-red-500">*</span>
                            </label>
                            
                            {logoPreview ? (
                                <div className="relative aspect-video rounded-2xl overflow-hidden bg-custom-dark/5 dark:bg-white/5 border border-custom-dark/10 dark:border-custom-cream/10 group">
                                    <img 
                                        src={logoPreview} 
                                        alt="Logo Preview" 
                                        className="w-full h-full object-contain p-6"
                                    />
                                    <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-3">
                                        <label className="p-2 bg-white rounded-xl text-custom-dark cursor-pointer hover:bg-custom-purple hover:text-white transition-all shadow-xl">
                                            <Upload size={18} />
                                            <input type="file" accept="image/*" className="hidden" onChange={handleFileChange} />
                                        </label>
                                        <button 
                                            type="button"
                                            onClick={() => { setLogoPreview(null); setLogoAction('delete'); }}
                                            className="p-2 bg-white rounded-xl text-red-500 hover:bg-red-500 hover:text-white transition-all shadow-xl"
                                        >
                                            <Trash2 size={18} />
                                        </button>
                                    </div>
                                </div>
                            ) : (
                                <label className="flex flex-col items-center justify-center aspect-video border-2 border-dashed border-custom-dark/10 dark:border-custom-cream/10 rounded-2xl cursor-pointer hover:bg-custom-purple/5 hover:border-custom-purple/20 transition-all group relative overflow-hidden">
                                    <div className="absolute inset-0 bg-custom-purple/5 opacity-0 group-hover:opacity-100 transition-opacity" />
                                    <Upload className="text-custom-dark/20 dark:text-custom-cream/20 group-hover:text-custom-purple mb-2 transition-transform group-hover:-translate-y-1" />
                                    <span className="text-[10px] font-black uppercase tracking-widest text-custom-dark/40 dark:text-custom-cream/40 group-hover:text-custom-purple transition-colors relative z-10">
                                        {t('uploadLogo')}
                                    </span>
                                    <input type="file" accept="image/*" className="hidden" onChange={handleFileChange} />
                                </label>
                            )}
                        </div>
                    </div>

                    <div className="pt-4 flex gap-4">
                        <Button
                            type="button"
                            onClick={onClose}
                            variant="outline"
                            size="lg"
                            fullWidth
                            className="rounded-xl font-black text-xs uppercase tracking-widest py-4 border-2"
                        >
                            {tCommon('cancel')}
                        </Button>
                        <Button
                            type="submit"
                            disabled={isSaving}
                            variant="primary"
                            size="lg"
                            fullWidth
                            className="rounded-xl font-black text-xs uppercase tracking-widest py-4 border-2 shadow-lg shadow-custom-purple/20"
                            icon={isSaving ? <Loader2 size={18} className="animate-spin" /> : <Save size={18} />}
                        >
                            {isSaving ? tAdmin('saving') : tCommon('save')}
                        </Button>
                    </div>
                </form>
            </BaseModalBody>
        </BaseModal>
    );
}

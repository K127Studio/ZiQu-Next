'use client';

import React, { useState, useEffect } from 'react';
import { useTranslations } from 'next-intl';
import { Save, Loader2, AlertCircle, Megaphone } from 'lucide-react';
import { Button } from '@/components/common/button';
import { BaseModal, BaseModalHeader, BaseModalBody } from '@/components/common/base-modal';

interface Promoter {
    id?: string;
    name: string;
    type: string;
    email?: string;
    commissionRate?: number;
    active: boolean;
}

interface PromoterFormModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSave: () => void;
    promoter?: Promoter | null;
}

const PROMOTER_TYPES = [
    'INTERNAL',
    'INFLUENCER',
    'SALES_AGENT',
    'PARTNER',
    'EMPLOYEE',
    'VIP_CUSTOMER'
];

export function PromoterFormModal({ isOpen, onClose, onSave, promoter }: PromoterFormModalProps) {
    const t = useTranslations('Promoters');
    const tCommon = useTranslations('Common');
    const [name, setName] = useState('');
    const [type, setType] = useState('INTERNAL');
    const [email, setEmail] = useState('');
    const [commissionRate, setCommissionRate] = useState(0);
    const [active, setActive] = useState(true);
    const [isSaving, setIsSaving] = useState(false);
    const [error, setError] = useState('');

    useEffect(() => {
        if (promoter) {
            setName(promoter.name);
            setType(promoter.type);
            setEmail(promoter.email || '');
            setCommissionRate(promoter.commissionRate || 0);
            setActive(promoter.active);
        } else {
            setName('');
            setType('INTERNAL');
            setEmail('');
            setCommissionRate(0);
            setActive(true);
        }
    }, [promoter, isOpen]);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsSaving(true);
        setError('');

        try {
            const method = promoter?.id ? 'PUT' : 'POST';
            const res = await fetch('/api/superadmin/promoters', {
                method,
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    id: promoter?.id,
                    name,
                    type,
                    email,
                    commissionRate: Number(commissionRate),
                    active
                })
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

    return (
        <BaseModal
            isOpen={isOpen}
            onClose={onClose}
            maxWidth="max-w-md"
        >
            <BaseModalHeader>
                <div className="flex items-center gap-2 text-custom-purple">
                    <Megaphone size={20} />
                    <h3 className="text-xl font-black uppercase tracking-tight">{promoter ? t('form.editTitle') : t('form.addTitle')}</h3>
                </div>
            </BaseModalHeader>
            <BaseModalBody>

                <form onSubmit={handleSubmit} className="space-y-5">
                    {error && (
                        <div className="bg-red-50 dark:bg-red-900/20 text-red-500 p-3 rounded-xl flex items-center gap-2 text-xs font-bold border border-red-100 dark:border-red-900/50">
                            <AlertCircle size={14} />
                            {error}
                        </div>
                    )}

                    <div className="space-y-1.5">
                        <label className="text-[10px] font-bold uppercase tracking-widest text-custom-dark/60 dark:text-custom-cream/60">{t('form.name')}</label>
                        <input
                            type="text"
                            required
                            value={name}
                            onChange={e => setName(e.target.value)}
                            className="w-full bg-white dark:bg-custom-dark border border-custom-dark/10 dark:border-custom-cream/10 rounded-xl px-4 py-2.5 font-bold text-custom-dark dark:text-custom-cream outline-none focus:ring-2 focus:ring-custom-purple transition-all text-sm"
                        />
                    </div>

                    <div className="space-y-1.5">
                        <label className="text-[10px] font-bold uppercase tracking-widest text-custom-dark/60 dark:text-custom-cream/60">{t('form.type')}</label>
                        <select
                            value={type}
                            onChange={e => setType(e.target.value)}
                            className="w-full bg-white dark:bg-custom-dark border border-custom-dark/10 dark:border-custom-cream/10 rounded-xl px-4 py-2.5 font-bold text-custom-dark dark:text-custom-cream outline-none focus:ring-2 focus:ring-custom-purple transition-all text-sm"
                        >
                            {PROMOTER_TYPES.map(pt => (
                                <option key={pt} value={pt}>{t(`types.${pt}`)}</option>
                            ))}
                        </select>
                    </div>

                    <div className="space-y-1.5">
                        <label className="text-[10px] font-bold uppercase tracking-widest text-custom-dark/60 dark:text-custom-cream/60">{t('form.email')}</label>
                        <input
                            type="email"
                            value={email}
                            onChange={e => setEmail(e.target.value)}
                            className="w-full bg-white dark:bg-custom-dark border border-custom-dark/10 dark:border-custom-cream/10 rounded-xl px-4 py-2.5 font-bold text-custom-dark dark:text-custom-cream outline-none focus:ring-2 focus:ring-custom-purple transition-all text-sm"
                        />
                    </div>

                    <div className="space-y-1.5">
                        <label className="text-[10px] font-bold uppercase tracking-widest text-custom-dark/60 dark:text-custom-cream/60">{t('form.commission')}</label>
                        <input
                            type="number"
                            step="0.1"
                            min="0"
                            max="100"
                            value={commissionRate}
                            onChange={e => setCommissionRate(Number(e.target.value))}
                            className="w-full bg-white dark:bg-custom-dark border border-custom-dark/10 dark:border-custom-cream/10 rounded-xl px-4 py-2.5 font-bold text-custom-dark dark:text-custom-cream outline-none focus:ring-2 focus:ring-custom-purple transition-all text-sm"
                        />
                    </div>

                    <div className="flex items-center gap-3 bg-custom-dark/5 dark:bg-custom-cream/5 p-3 rounded-xl border border-custom-dark/10 dark:border-custom-cream/10">
                        <input
                            type="checkbox"
                            id="active"
                            checked={active}
                            onChange={e => setActive(e.target.checked)}
                            className="w-4 h-4 rounded border-custom-dark/10 text-custom-purple focus:ring-custom-purple"
                        />
                        <label htmlFor="active" className="text-xs font-bold text-custom-dark dark:text-custom-cream cursor-pointer select-none">{t('form.active')}</label>
                    </div>

                    <div className="pt-2 flex gap-3">
                        <Button
                            type="button"
                            onClick={onClose}
                            variant="outline"
                            size="lg"
                            fullWidth

                        >
                            {tCommon('cancel')}
                        </Button>
                        <Button
                            type="submit"
                            disabled={isSaving}
                            variant="primary"
                            size="lg"
                            fullWidth
                            icon={isSaving ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}
                        >
                            {isSaving ? t('form.saving') : t('form.save')}
                        </Button>
                    </div>
                </form>
            </BaseModalBody>
        </BaseModal>
    );
}

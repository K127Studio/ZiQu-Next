'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { useTranslations } from 'next-intl';
import { 
    Save, 
    Loader2, 
    AlertCircle, 
    ChevronRight, 
    ChevronLeft, 
    Plus, 
    Search, 
    Check,
    CheckCircle2
} from 'lucide-react';
import { BaseModal } from './BaseModal';
import { cn } from '@/lib/utils';

interface DiscountRule {
    id: string;
    name: string;
    percentOff: number;
    duration: string;
}

interface Promoter {
    id: string;
    name: string;
    email: string;
}

interface PromotionFormModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSave: () => void;
}

export function PromotionFormModal({ isOpen, onClose, onSave }: PromotionFormModalProps) {
    const t = useTranslations('Promotions');
    const tRules = useTranslations('DiscountRules');
    const tCommon = useTranslations('Common');

    const [step, setStep] = useState(0);
    const [isSaving, setIsSaving] = useState(false);
    const [error, setError] = useState('');

    // Step 1 Data: Rules
    const [rules, setRules] = useState<DiscountRule[]>([]);
    const [selectedRuleId, setSelectedRuleId] = useState('');
    const [isCreatingRule, setIsCreatingRule] = useState(false);
    const [ruleForm, setRuleForm] = useState({
        name: '',
        percentOff: '',
        duration: 'ONCE',
        durationInMonths: ''
    });

    // Step 2 Data: Promoters
    const [promoters, setPromoters] = useState<Promoter[]>([]);
    const [selectedPromoterId, setSelectedPromoterId] = useState('');
    const [promoterSearch, setPromoterSearch] = useState('');

    // Step 3 Data: Promo Code
    const [code, setCode] = useState('');
    const [expiresAt, setExpiresAt] = useState('');
    const [maxRedemptions, setMaxRedemptions] = useState('');
    const [firstTimeOnly, setFirstTimeOnly] = useState(false);

    useEffect(() => {
        if (isOpen) {
            setStep(0);
            fetchRules();
            fetchPromoters();
            setError('');
            // Reset fields
            setSelectedRuleId('');
            setSelectedPromoterId('');
            setCode('');
            setExpiresAt('');
            setMaxRedemptions('');
            setFirstTimeOnly(false);
        }
    }, [isOpen]);

    const fetchRules = async () => {
        try {
            const res = await fetch('/api/superuser/discount-rules');
            if (res.ok) setRules(await res.json());
        } catch (e) {
            console.error(e);
        }
    };

    const fetchPromoters = async () => {
        try {
            const res = await fetch('/api/superuser/promoters');
            if (res.ok) setPromoters(await res.json());
        } catch (e) {
            console.error(e);
        }
    };

    const handleCreateRule = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsSaving(true);
        setError('');
        try {
            const res = await fetch('/api/superuser/discount-rules', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(ruleForm)
            });
            if (res.ok) {
                const newRule = await res.json();
                setRules([newRule, ...rules]);
                setSelectedRuleId(newRule.id);
                setIsCreatingRule(false);
                setStep(1); // Auto move to next step
            } else {
                const data = await res.json();
                setError(data.error || 'Failed to create rule');
            }
        } catch (err) {
            setError('Connection error');
        } finally {
            setIsSaving(false);
        }
    };

    const handleCreatePromotion = async () => {
        setIsSaving(true);
        setError('');
        try {
            const res = await fetch('/api/superuser/promo-codes', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    code,
                    promoterId: selectedPromoterId,
                    discountRuleId: selectedRuleId,
                    expiresAt: expiresAt || null,
                    maxRedemptions: maxRedemptions || null,
                    firstTimeTransaction: firstTimeOnly
                })
            });

            if (res.ok) {
                onSave();
                onClose();
            } else {
                const data = await res.json();
                setError(data.error || 'Failed to create promotion');
            }
        } catch (err) {
            setError('Connection error');
        } finally {
            setIsSaving(false);
        }
    };

    const filteredPromoters = useMemo(() => {
        if (!promoterSearch) return promoters;
        return promoters.filter(p => 
            p.name.toLowerCase().includes(promoterSearch.toLowerCase()) ||
            p.email?.toLowerCase().includes(promoterSearch.toLowerCase())
        );
    }, [promoters, promoterSearch]);

    return (
        <BaseModal
            isOpen={isOpen}
            onClose={onClose}
            title={t('form.title')}
            maxWidth="max-w-xl"
        >
            <div className="space-y-6">
                {/* Progression Bar */}
                <div className="flex items-center gap-2">
                    {[0, 1, 2].map((i) => (
                        <React.Fragment key={i}>
                            <div className={cn(
                                "flex items-center justify-center w-8 h-8 rounded-full text-xs font-black transition-all",
                                step === i ? "bg-custom-purple text-white shadow-lg shadow-custom-purple/20" : 
                                step > i ? "bg-green-500 text-white" : "bg-custom-dark/5 dark:bg-custom-cream/5 text-custom-dark/40 dark:text-custom-cream/40"
                            )}>
                                {step > i ? <Check size={14} /> : i + 1}
                            </div>
                            {i < 2 && <div className={cn("flex-1 h-0.5 rounded-full transition-all", step > i ? "bg-green-500" : "bg-custom-dark/5 dark:bg-custom-cream/5")} />}
                        </React.Fragment>
                    ))}
                </div>

                <div className="min-h-[300px]">
                    {/* Error Alert */}
                    {error && (
                        <div className="bg-red-50 dark:bg-red-900/20 text-red-500 p-3 rounded-xl flex items-center gap-2 text-xs font-bold border border-red-100 dark:border-red-900/50 mb-4">
                            <AlertCircle size={14} />
                            {error}
                        </div>
                    )}

                    {/* STEP 1: DISCOUNT RULE */}
                    {step === 0 && (
                        <div className="space-y-4 animate-in slide-in-from-right-2 duration-300">
                            <div className="flex items-center justify-between">
                                <h3 className="text-sm font-black uppercase tracking-tight text-custom-dark/60 dark:text-custom-cream/60">{t('form.step1Title')}</h3>
                                <button 
                                    onClick={() => setIsCreatingRule(!isCreatingRule)}
                                    className="flex items-center gap-1.5 text-[10px] font-black uppercase tracking-widest text-custom-purple hover:underline"
                                >
                                    {isCreatingRule ? tCommon('cancel') : <><Plus size={12}/> {tRules('createBtn')}</>}
                                </button>
                            </div>

                            {isCreatingRule ? (
                                <form onSubmit={handleCreateRule} className="space-y-4 p-4 rounded-3xl bg-custom-dark/5 dark:bg-custom-cream/5 border border-custom-dark/10 dark:border-custom-cream/10">
                                    <h4 className="text-xs font-black uppercase tracking-widest text-custom-dark/40">{tRules('form.title')}</h4>
                                    
                                    <div className="space-y-1">
                                        <label className="text-[10px] font-black uppercase tracking-widest text-custom-dark/40">{tRules('form.name')}</label>
                                        <input 
                                            type="text" required value={ruleForm.name} 
                                            onChange={e => setRuleForm({...ruleForm, name: e.target.value})}
                                            className="w-full bg-white dark:bg-custom-dark border border-custom-dark/10 dark:border-custom-cream/10 rounded-xl px-4 py-2 font-bold text-sm outline-none focus:ring-2 focus:ring-custom-purple transition-all"
                                        />
                                    </div>

                                    <div className="grid grid-cols-2 gap-4">
                                        <div className="space-y-1">
                                            <label className="text-[10px] font-black uppercase tracking-widest text-custom-dark/40">{tRules('form.percent')}</label>
                                            <input 
                                                type="number" required value={ruleForm.percentOff} 
                                                onChange={e => setRuleForm({...ruleForm, percentOff: e.target.value})}
                                                className="w-full bg-white dark:bg-custom-dark border border-custom-dark/10 dark:border-custom-cream/10 rounded-xl px-4 py-2 font-bold text-sm outline-none focus:ring-2 focus:ring-custom-purple transition-all"
                                            />
                                        </div>
                                        <div className="space-y-1">
                                            <label className="text-[10px] font-black uppercase tracking-widest text-custom-dark/40">{tRules('form.duration')}</label>
                                            <select 
                                                value={ruleForm.duration} 
                                                onChange={e => setRuleForm({...ruleForm, duration: e.target.value})}
                                                className="w-full bg-white dark:bg-custom-dark border border-custom-dark/10 dark:border-custom-cream/10 rounded-xl px-4 py-2 font-bold text-sm outline-none focus:ring-2 focus:ring-custom-purple transition-all"
                                            >
                                                {['ONCE', 'FOREVER', 'REPEATING'].map(d => (
                                                    <option key={d} value={d}>{tRules(`durations.${d}`)}</option>
                                                ))}
                                            </select>
                                        </div>
                                    </div>

                                    {ruleForm.duration === 'REPEATING' && (
                                        <div className="space-y-1">
                                            <label className="text-[10px] font-black uppercase tracking-widest text-custom-dark/40">{tRules('form.months')}</label>
                                            <input 
                                                type="number" required value={ruleForm.durationInMonths} 
                                                onChange={e => setRuleForm({...ruleForm, durationInMonths: e.target.value})}
                                                className="w-full bg-white dark:bg-custom-dark border border-custom-dark/10 dark:border-custom-cream/10 rounded-xl px-4 py-2 font-bold text-sm outline-none focus:ring-2 focus:ring-custom-purple transition-all"
                                            />
                                        </div>
                                    )}

                                    <button 
                                        type="submit" disabled={isSaving}
                                        className="w-full flex justify-center items-center gap-2 bg-custom-purple text-white px-4 py-2.5 rounded-xl font-bold uppercase tracking-widest text-[10px] hover:bg-custom-purple/90 transition-all shadow-lg shadow-custom-purple/20"
                                    >
                                        {isSaving ? <Loader2 size={12} className="animate-spin" /> : <Save size={12} />}
                                        {isSaving ? tRules('form.saving') : tRules('form.save')}
                                    </button>
                                </form>
                            ) : (
                                <div className="grid grid-cols-1 gap-2 max-h-[300px] overflow-y-auto pr-2 custom-scrollbar">
                                    {rules.map((rule) => (
                                        <button
                                            key={rule.id}
                                            onClick={() => setSelectedRuleId(rule.id)}
                                            className={cn(
                                                "w-full flex items-center justify-between p-4 rounded-2xl border transition-all text-left group",
                                                selectedRuleId === rule.id 
                                                    ? "bg-custom-purple border-custom-purple text-white shadow-lg" 
                                                    : "bg-white dark:bg-custom-dark border-custom-dark/10 dark:border-custom-cream/10 hover:border-custom-purple"
                                            )}
                                        >
                                            <div className="flex flex-col">
                                                <span className="font-bold text-sm">{rule.name}</span>
                                                <span className={cn("text-[10px] font-bold uppercase tracking-widest", selectedRuleId === rule.id ? "text-white/60" : "text-custom-dark/40")}>
                                                    {rule.percentOff}% - {tRules(`durations.${rule.duration}`)}
                                                </span>
                                            </div>
                                            {selectedRuleId === rule.id && <CheckCircle2 size={20} />}
                                        </button>
                                    ))}
                                </div>
                            )}
                        </div>
                    )}

                    {/* STEP 2: PROMOTER */}
                    {step === 1 && (
                        <div className="space-y-4 animate-in slide-in-from-right-2 duration-300">
                            <h3 className="text-sm font-black uppercase tracking-tight text-custom-dark/60 dark:text-custom-cream/60">{t('form.step2Title')}</h3>
                            
                            <div className="relative group">
                                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-custom-dark/40 group-focus-within:text-custom-purple transition-colors" size={16}/>
                                <input 
                                    type="text" 
                                    placeholder={tCommon('search')}
                                    value={promoterSearch}
                                    onChange={e => setPromoterSearch(e.target.value)}
                                    className="w-full bg-custom-dark/5 dark:bg-custom-cream/5 border border-custom-dark/10 dark:border-custom-cream/10 rounded-2xl pl-10 pr-4 py-2.5 font-bold text-sm outline-none focus:ring-2 focus:ring-custom-purple transition-all"
                                />
                            </div>

                            <div className="grid grid-cols-1 gap-2 max-h-[300px] overflow-y-auto pr-2 custom-scrollbar">
                                {filteredPromoters.map((p) => (
                                    <button
                                        key={p.id}
                                        onClick={() => setSelectedPromoterId(p.id)}
                                        className={cn(
                                            "w-full flex items-center justify-between p-4 rounded-2xl border transition-all text-left group",
                                            selectedPromoterId === p.id 
                                                ? "bg-custom-purple border-custom-purple text-white shadow-lg" 
                                                : "bg-white dark:bg-custom-dark border-custom-dark/10 dark:border-custom-cream/10 hover:border-custom-purple"
                                        )}
                                    >
                                        <div className="flex flex-col">
                                            <span className="font-bold text-sm">{p.name}</span>
                                            <span className={cn("text-[10px] font-bold", selectedPromoterId === p.id ? "text-white/60" : "text-custom-dark/40")}>{p.email}</span>
                                        </div>
                                        {selectedPromoterId === p.id && <CheckCircle2 size={20} />}
                                    </button>
                                ))}
                            </div>
                        </div>
                    )}

                    {/* STEP 3: CODE DETAILS */}
                    {step === 2 && (
                        <div className="space-y-5 animate-in slide-in-from-right-2 duration-300">
                            <h3 className="text-sm font-black uppercase tracking-tight text-custom-dark/60 dark:text-custom-cream/60">{t('form.step3Title')}</h3>
                            
                            <div className="space-y-1.5">
                                <label className="text-[10px] font-black uppercase tracking-widest text-custom-dark/40">{t('form.codeLabel')}</label>
                                <input 
                                    type="text" required value={code} 
                                    onChange={e => setCode(e.target.value.toUpperCase())}
                                    placeholder="e.g. SUMMER25"
                                    className="w-full bg-white dark:bg-custom-dark border border-custom-dark/10 dark:border-custom-cream/10 rounded-xl px-4 py-3 font-black text-lg outline-none focus:ring-2 focus:ring-custom-purple transition-all"
                                />
                            </div>

                            <div className="grid grid-cols-2 gap-4">
                                <div className="space-y-1.5">
                                    <label className="text-[10px] font-black uppercase tracking-widest text-custom-dark/40">{t('form.expiresLabel')}</label>
                                    <input 
                                        type="date" value={expiresAt} 
                                        onChange={e => setExpiresAt(e.target.value)}
                                        className="w-full bg-white dark:bg-custom-dark border border-custom-dark/10 dark:border-custom-cream/10 rounded-xl px-4 py-2.5 font-bold text-sm outline-none focus:ring-2 focus:ring-custom-purple transition-all"
                                    />
                                </div>
                                <div className="space-y-1.5">
                                    <label className="text-[10px] font-black uppercase tracking-widest text-custom-dark/40">{t('form.maxRedemptions')}</label>
                                    <input 
                                        type="number" value={maxRedemptions} 
                                        onChange={e => setMaxRedemptions(e.target.value)}
                                        className="w-full bg-white dark:bg-custom-dark border border-custom-dark/10 dark:border-custom-cream/10 rounded-xl px-4 py-2.5 font-bold text-sm outline-none focus:ring-2 focus:ring-custom-purple transition-all"
                                    />
                                </div>
                            </div>

                            <div className="flex items-center gap-3 bg-custom-dark/5 dark:bg-custom-cream/5 p-4 rounded-2xl border border-custom-dark/10 dark:border-custom-cream/10">
                                <input 
                                    type="checkbox" id="firstTimeOnly" checked={firstTimeOnly} 
                                    onChange={e => setFirstTimeOnly(e.target.checked)}
                                    className="w-4 h-4 rounded text-custom-purple focus:ring-custom-purple"
                                />
                                <label htmlFor="firstTimeOnly" className="text-xs font-bold text-custom-dark dark:text-white cursor-pointer select-none">
                                    {t('form.firstTimeOnly')}
                                </label>
                            </div>
                        </div>
                    )}
                </div>

                {/* Footer Controls */}
                {!isCreatingRule && (
                    <div className="flex justify-between gap-3 pt-6 border-t border-custom-dark/10 dark:border-custom-cream/10">
                        {step > 0 ? (
                            <button 
                                onClick={() => setStep(step - 1)}
                                className="flex items-center gap-2 px-6 py-3 rounded-2xl font-bold uppercase tracking-widest text-xs border border-custom-dark/10 dark:border-custom-cream/10 hover:bg-custom-dark/5 transition-all"
                            >
                                <ChevronLeft size={16} />
                                {t('form.prev')}
                            </button>
                        ) : (
                            <button onClick={onClose} className="px-6 py-3 rounded-2xl font-bold uppercase tracking-widest text-xs text-custom-dark/40">{tCommon('cancel')}</button>
                        )}

                        <button 
                            disabled={isSaving || (step === 0 && !selectedRuleId) || (step === 1 && !selectedPromoterId)}
                            onClick={() => {
                                if (step < 2) setStep(step + 1);
                                else handleCreatePromotion();
                            }}
                            className={cn(
                                "flex items-center gap-2 px-8 py-3 rounded-2xl font-bold uppercase tracking-widest text-xs transition-all shadow-lg",
                                (step === 2) ? "bg-green-500 text-white shadow-green-500/20" : "bg-custom-purple text-white shadow-custom-purple/20",
                                (isSaving || (step === 0 && !selectedRuleId) || (step === 1 && !selectedPromoterId)) && "opacity-50 grayscale pointer-events-none"
                            )}
                        >
                            {isSaving ? <Loader2 size={16} className="animate-spin" /> : step === 2 ? <CheckCircle2 size={18}/> : <ChevronRight size={16} />}
                            {isSaving ? t('form.creating') : step === 2 ? t('form.finish') : t('form.next')}
                        </button>
                    </div>
                )}
            </div>
        </BaseModal>
    );
}

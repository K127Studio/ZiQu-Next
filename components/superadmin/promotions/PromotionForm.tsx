'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { useTranslations } from 'next-intl';
import { useRouter } from 'next/navigation';
import {
    Save,
    Loader2,
    AlertCircle,
    ChevronRight,
    ChevronLeft,
    Plus,
    Search,
    Check,
    CheckCircle2,
    ArrowLeft,
    Ticket,
    Tag,
    Calendar,
    Target,
    Zap,
    Users
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/common/button';
import { validateForm } from '@/lib/validator';

interface DiscountRule {
    id: string;
    name: string;
    percentOff: number;
    duration: string;
    durationInMonths?: number;
}

interface Promoter {
    id: string;
    name: string;
    email: string;
    type: string;
}

export function PromotionForm({ locale }: { locale: string }) {
    const t = useTranslations('Promotions');
    const tRules = useTranslations('DiscountRules');
    const tCommon = useTranslations('Common');
    const router = useRouter();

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
        fetchRules();
        fetchPromoters();
    }, []);

    const fetchRules = async () => {
        try {
            const res = await fetch('/api/superadmin/discount-rules');
            if (res.ok) setRules(await res.json());
        } catch (e) {
            console.error(e);
        }
    };

    const fetchPromoters = async () => {
        try {
            // Aumentiamo il limite per permettere la selezione tra più promoter in fase di creazione promo
            const res = await fetch('/api/superadmin/promoters?limit=100');
            if (res.ok) {
                const data = await res.json();
                setPromoters(Array.isArray(data) ? data : (data.promoters || []));
            }
        } catch (e) {
            console.error(e);
        }
    };

    const handleCreateRule = async (e: React.FormEvent) => {
        e.preventDefault();
        setError('');

        // --- INIZIO VALIDAZIONE ---
        const validationSchema: any = {
            name: { label: tRules('form.name'), required: true },
            percentOff: { label: tRules('form.percent'), required: true, isNumber: true },
            duration: { label: tRules('form.duration'), required: true }
        };

        // Regola condizionale: se è REPEATING, i mesi sono obbligatori e numerici
        if (ruleForm.duration === 'REPEATING') {
            validationSchema.durationInMonths = {
                label: tRules('form.months'),
                required: true,
                isNumber: true
            };
        }

        const validation = validateForm(validationSchema, ruleForm, tCommon);

        if (!validation.isValid) {
            setError(validation.errors.join(', '));
            return;
        }
        // --- FINE VALIDAZIONE ---

        setIsSaving(true);
        try {
            const res = await fetch('/api/superadmin/discount-rules', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(ruleForm)
            });

            if (res.ok) {
                const newRule = await res.json();
                setRules([newRule, ...rules]);
                setSelectedRuleId(newRule.id);
                setIsCreatingRule(false);
                setRuleForm({ name: '', percentOff: '', duration: 'ONCE', durationInMonths: '' }); // Reset form
                setStep(1);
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
            const res = await fetch('/api/superadmin/promo-codes', {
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
                router.push(`/${locale}/dashboard/promotions`);
                router.refresh();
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
        const list = Array.isArray(promoters) ? promoters : [];
        if (!promoterSearch) return list;
        return list.filter(p =>
            p.name.toLowerCase().includes(promoterSearch.toLowerCase()) ||
            p.email?.toLowerCase().includes(promoterSearch.toLowerCase())
        );
    }, [promoters, promoterSearch]);

    const steps = [
        { title: t('form.step1Title'), icon: <Tag size={18} /> },
        { title: t('form.step2Title'), icon: <Users size={18} /> },
        { title: t('form.step3Title'), icon: <Zap size={18} /> }
    ];

    return (
        <div className="min-h-[80vh] flex flex-col gap-8 pb-32">
            {/* Header / Navigation */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                <div className="flex flex-col gap-2">
                    <button
                        onClick={() => router.push(`/${locale}/dashboard/promotions`)}
                        className="flex items-center gap-2 text-[10px] font-black uppercase tracking-widest text-custom-dark/40 dark:text-custom-cream/80 hover:text-custom-purple transition-colors mb-2 w-fit group"
                    >
                        <ArrowLeft size={14} className="group-hover:-translate-x-1 transition-transform" />
                        {t('backToList')}
                    </button>
                    <h1 className="text-4xl font-black text-custom-dark dark:text-custom-cream uppercase tracking-tight">
                        {t('form.title')}
                    </h1>
                </div>

                {/* Vertical Step Indicator for Desktop */}
                <div className="flex items-center gap-4 bg-white/50 dark:bg-custom-dark/50 backdrop-blur-xl px-2 rounded-2xl border border-custom-dark/5 dark:border-custom-cream/5 shadow-xl shadow-custom-dark/5">
                    {steps.map((s, i) => (
                        <div key={i} className="flex items-center">
                            <div className={cn(
                                "flex items-center gap-3 px-4 py-2 rounded-xl transition-all duration-500",
                                step === i ? "bg-custom-purple text-white shadow-lg shadow-custom-purple/20" :
                                    step > i ? "text-green-500" : "text-custom-dark/30 dark:text-custom-cream/30"
                            )}>
                                {step > i ? <CheckCircle2 size={18} /> : s.icon}
                                <span className={cn("text-[10px] font-black uppercase tracking-widest hidden lg:block", step === i ? "block" : "opacity-0 invisible w-0")}>
                                    {s.title}
                                </span>
                            </div>
                            {i < 2 && <div className="mx-2 w-4 h-0.5 bg-custom-dark/5 dark:bg-custom-cream/5 rounded-full" />}
                        </div>
                    ))}
                </div>
            </div>

            {/* Main Action Area */}
            <div className="relative flex-1 max-w-4xl mx-auto w-full">
                {error && (
                    <div className="bg-red-500/10 text-red-500 p-4 rounded-2xl flex items-center gap-3 text-sm font-bold border border-red-500/20 mb-6 animate-in slide-in-from-top-4 duration-300">
                        <AlertCircle size={18} />
                        {error}
                    </div>
                )}

                <div className="bg-white/70 dark:bg-custom-dark/70 backdrop-blur-3xl rounded-4xl border border-white/20 dark:border-custom-cream/10 p-8 md:p-12 shadow-2xl shadow-custom-dark/5 min-h-[500px] flex flex-col">

                    <div className="flex-1">
                        {/* STEP 1: DISCOUNT RULE */}
                        {step === 0 && (
                            <div className="space-y-8 animate-in fade-in slide-in-from-right-8 duration-500">
                                <div className="flex flex-col gap-2">
                                    <h2 className="text-2xl font-black text-custom-dark dark:text-custom-cream uppercase tracking-tight">{t('form.step1Title')}</h2>
                                    <p className="text-sm font-medium text-custom-dark/50 dark:text-custom-cream/50">
                                        {t('form.step1Desc')}
                                    </p>
                                </div>

                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    {/* Create New Trigger */}
                                    <button
                                        onClick={() => setIsCreatingRule(!isCreatingRule)}
                                        className={cn(
                                            "flex flex-col items-center justify-center gap-4 p-8 rounded-2xl border-2 border-dashed transition-all group",
                                            isCreatingRule
                                                ? "border-custom-purple bg-custom-purple/5 text-custom-purple"
                                                : "border-custom-dark/10 dark:border-custom-cream/10 hover:border-custom-purple/50 text-custom-dark/40 dark:text-custom-cream/40"
                                        )}
                                    >
                                        <div className={cn("w-12 h-12 rounded-full flex items-center justify-center transition-all", isCreatingRule ? "bg-custom-purple text-white rotate-45" : "bg-custom-dark/5 dark:bg-custom-cream/5 group-hover:scale-110")}>
                                            <Plus size={24} />
                                        </div>
                                        <span className="text-xs font-black uppercase tracking-widest">{tRules('createBtn')}</span>
                                    </button>

                                    {/* Existing Rules List */}
                                    {rules.map((rule) => (
                                        <button
                                            key={rule.id}
                                            disabled={isCreatingRule}
                                            onClick={() => setSelectedRuleId(rule.id)}
                                            className={cn(
                                                "relative flex flex-col items-start gap-4 p-8 rounded-2xl border-2 transition-all group text-left",
                                                selectedRuleId === rule.id
                                                    ? "border-custom-purple bg-custom-purple/5 ring-4 ring-custom-purple/10"
                                                    : "border-custom-dark/5 dark:border-custom-cream/5 bg-white/40 dark:bg-custom-dark/40 hover:border-custom-purple/30",
                                                isCreatingRule && "opacity-20 grayscale pointer-events-none"
                                            )}
                                        >
                                            <div className="flex items-center justify-between w-full">
                                                <div className={cn("w-10 h-10 rounded-xl flex items-center justify-center transition-all", selectedRuleId === rule.id ? "bg-custom-purple text-white" : "bg-custom-dark/5 dark:bg-custom-cream/5")}>
                                                    <Tag size={18} />
                                                </div>
                                                {selectedRuleId === rule.id && <CheckCircle2 size={24} className="text-custom-purple" />}
                                            </div>
                                            <div>
                                                <h4 className="font-black text-lg text-custom-dark dark:text-custom-cream uppercase leading-tight">{rule.name}</h4>
                                                <p className="text-xs font-black uppercase tracking-widest text-custom-purple mt-1">
                                                    {rule.percentOff}% - {rule.duration === 'REPEATING' ? tRules('durations.REPEATING', { months: rule.durationInMonths || 0 }) : tRules(`durations.${rule.duration}`)}
                                                </p>
                                            </div>
                                        </button>
                                    ))}
                                </div>

                                {/* Rule Creation Form (Inline Overlay) */}
                                {isCreatingRule && (
                                    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-custom-dark/20 backdrop-blur-md animate-in fade-in duration-300">
                                        <div className="bg-white dark:bg-custom-dark p-8 rounded-[2.5rem] border border-white/20 shadow-2xl w-full max-w-md space-y-6">
                                            <div className="flex items-center justify-between">
                                                <h3 className="text-xl font-black text-custom-dark dark:text-custom-cream uppercase tracking-tight">{tRules('form.title')}</h3>
                                                <Button
                                                    onClick={() => {
                                                        setIsCreatingRule(false);
                                                        setError(''); // Puliamo gli errori se l'utente chiude
                                                    }}
                                                    variant="danger"
                                                    size="xs"
                                                    icon={<Plus size={20} className="rotate-45" />}
                                                />
                                            </div>

                                            {/* ERROR BANNER INTERNO AL MODALE */}
                                            {error && (
                                                <div className="bg-red-500/10 border border-red-500/20 p-4 rounded-2xl flex items-center gap-3">
                                                    <AlertCircle size={16} className="text-red-500 shrink-0" />
                                                    <p className="text-red-500/90 font-bold text-xs">{error}</p>
                                                </div>
                                            )}

                                            <form onSubmit={handleCreateRule} className="space-y-4">
                                                <div className="space-y-1.5">
                                                    <label className="text-[10px] font-black uppercase tracking-widest text-custom-dark/80 dark:text-custom-cream/80">
                                                        {tRules('form.name')} <span className="text-red-500 ml-1">*</span>
                                                    </label>
                                                    <input
                                                        type="text"
                                                        value={ruleForm.name}
                                                        onChange={e => setRuleForm({ ...ruleForm, name: e.target.value })}
                                                        placeholder={tRules('form.namePlaceholder')}
                                                        className="w-full bg-custom-dark/5 dark:bg-custom-cream/5 border border-custom-dark/10 dark:border-custom-cream/40 rounded-xl px-4 py-3 font-bold text-sm outline-none focus:ring-2 focus:ring-custom-purple transition-all"
                                                    />
                                                </div>

                                                <div className="grid grid-cols-2 gap-4">
                                                    <div className="space-y-1.5">
                                                        <label className="text-[10px] font-black uppercase tracking-widest text-custom-dark/80 dark:text-custom-cream/80">
                                                            {tRules('form.percent')} <span className="text-red-500 ml-1">*</span>
                                                        </label>
                                                        <input
                                                            type="number"
                                                            value={ruleForm.percentOff}
                                                            onChange={e => setRuleForm({ ...ruleForm, percentOff: e.target.value })}
                                                            className="w-full bg-custom-dark/5 dark:bg-custom-cream/5 border border-custom-dark/10 dark:border-custom-cream/40 rounded-xl px-4 py-3 font-bold text-sm outline-none focus:ring-2 focus:ring-custom-purple transition-all"
                                                        />
                                                    </div>
                                                    <div className="space-y-1.5">
                                                        <label className="text-[10px] font-black uppercase tracking-widest text-custom-dark/80 dark:text-custom-cream/80">
                                                            {tRules('form.duration')} <span className="text-red-500 ml-1">*</span>
                                                        </label>
                                                        <select
                                                            value={ruleForm.duration}
                                                            onChange={e => setRuleForm({ ...ruleForm, duration: e.target.value })}
                                                            className="w-full bg-white dark:bg-custom-dark border border-custom-dark/10 dark:border-custom-cream/40 rounded-xl px-4 py-3 font-bold text-sm outline-none focus:ring-2 focus:ring-custom-purple transition-all text-custom-dark dark:text-custom-cream appearance-none"
                                                        >
                                                            {['ONCE', 'FOREVER', 'REPEATING'].map(d => (
                                                                <option key={d} value={d} className="bg-white dark:bg-custom-dark text-custom-dark dark:text-custom-cream">
                                                                    {tRules(`durations.${d}`)}
                                                                </option>
                                                            ))}
                                                        </select>
                                                    </div>
                                                </div>

                                                {ruleForm.duration === 'REPEATING' && (
                                                    <div className="space-y-1.5 animate-in fade-in slide-in-from-top-2 duration-300">
                                                        <label className="text-[10px] font-black uppercase tracking-widest text-custom-dark/80 dark:text-custom-cream/80">
                                                            {tRules('form.months')} <span className="text-red-500 ml-1">*</span>
                                                        </label>
                                                        <input
                                                            type="number"
                                                            value={ruleForm.durationInMonths}
                                                            onChange={e => setRuleForm({ ...ruleForm, durationInMonths: e.target.value })}
                                                            className="w-full bg-custom-dark/5 dark:bg-custom-cream/5 border border-custom-dark/10 dark:border-custom-cream/40 rounded-xl px-4 py-3 font-bold text-sm outline-none focus:ring-2 focus:ring-custom-purple transition-all text-custom-dark dark:text-custom-cream"
                                                        />
                                                    </div>
                                                )}

                                                <Button
                                                    type="submit"
                                                    disabled={isSaving}
                                                    variant="primary"
                                                    size="lg"
                                                    fullWidth
                                                    icon={isSaving ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}
                                                >
                                                    {isSaving ? tRules('form.saving') : tRules('form.save')}
                                                </Button>
                                            </form>
                                        </div>
                                    </div>
                                )}
                            </div>
                        )}

                        {/* STEP 2: PROMOTER */}
                        {step === 1 && (
                            <div className="space-y-8 animate-in fade-in slide-in-from-right-8 duration-500">
                                <div className="flex flex-col gap-2">
                                    <h2 className="text-2xl font-black text-custom-dark dark:text-custom-cream uppercase tracking-tight">{t('form.step2Title')}</h2>
                                    <p className="text-sm font-medium text-custom-dark/50 dark:text-custom-cream/50">
                                        {t('form.step2Desc')}
                                    </p>
                                </div>

                                <div className="relative group">
                                    <Search className="absolute left-6 top-1/2 -translate-y-1/2 text-custom-dark/40 group-focus-within:text-custom-purple transition-transform group-focus-within:scale-110 duration-300" size={20} />
                                    <input
                                        type="text"
                                        placeholder={tCommon('search')}
                                        value={promoterSearch}
                                        onChange={e => setPromoterSearch(e.target.value)}
                                        className="w-full bg-custom-dark/5 dark:bg-custom-cream/5 border border-custom-dark/10 dark:border-custom-cream/10 rounded-2xl pl-16 pr-8 py-4 font-bold text-base outline-none focus:ring-4 focus:ring-custom-purple/10 transition-all"
                                    />
                                </div>

                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 max-h-[400px] overflow-y-auto pr-2 custom-scrollbar">
                                    {filteredPromoters.map((p) => (
                                        <button
                                            key={p.id}
                                            onClick={() => setSelectedPromoterId(p.id)}
                                            className={cn(
                                                "w-full flex items-center justify-between p-6 rounded-2xl border-2 transition-all text-left group",
                                                selectedPromoterId === p.id
                                                    ? "bg-custom-purple border-custom-purple text-white shadow-xl shadow-custom-purple/20"
                                                    : "bg-white/40 dark:bg-custom-dark/40 border-custom-dark/5 dark:border-custom-cream/5 hover:border-custom-purple/30"
                                            )}
                                        >
                                            <div className="flex items-center gap-4">
                                                <div className={cn("w-12 h-12 rounded-2xl flex items-center justify-center transition-all", selectedPromoterId === p.id ? "bg-white/20" : "bg-custom-dark/5 dark:bg-custom-cream/5")}>
                                                    <Users size={20} />
                                                </div>
                                                <div className="flex flex-col">
                                                    <span className="font-black text-sm uppercase tracking-tight">{p.name}</span>
                                                    <span className={cn("text-[10px] font-bold", selectedPromoterId === p.id ? "text-white/60" : "text-custom-dark/40")}>{p.email}</span>
                                                </div>
                                            </div>
                                            {selectedPromoterId === p.id && <CheckCircle2 size={24} />}
                                        </button>
                                    ))}
                                </div>
                            </div>
                        )}

                        {/* STEP 3: CODE DETAILS */}
                        {step === 2 && (
                            <div className="space-y-10 animate-in fade-in slide-in-from-right-8 duration-500">
                                <div className="flex flex-col gap-2">
                                    <h2 className="text-2xl font-black text-custom-dark dark:text-custom-cream uppercase tracking-tight">{t('form.step3Title')}</h2>
                                    <p className="text-sm font-medium text-custom-dark/50 dark:text-custom-cream/50">
                                        {t('form.step3Desc')}
                                    </p>
                                </div>

                                <div className="space-y-4">
                                    <label className="text-[10px] font-black uppercase tracking-widest text-custom-dark/80 dark:text-custom-cream/80">{t('form.codeLabel')} <span className="text-red-500 ml-1">*</span></label>
                                    <div className="relative">
                                        <Ticket className="absolute left-6 top-1/2 -translate-y-1/2 text-custom-purple" size={32} />
                                        <input
                                            type="text" required value={code}
                                            onChange={e => setCode(e.target.value.toUpperCase())}
                                            placeholder={t('form.codePlaceholder')}
                                            className="w-full bg-custom-dark/5 dark:bg-custom-cream/5 border border-custom-dark/10 dark:border-custom-cream/10 rounded-2xl pl-20 pr-8 py-8 font-black text-4xl text-custom-dark dark:text-custom-cream placeholder:text-custom-dark/10 dark:placeholder:text-custom-cream/5 outline-none focus:ring-8 focus:ring-custom-purple/5 transition-all tracking-[0.2em]"
                                        />
                                    </div>
                                </div>

                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                    <div className="space-y-2">
                                        <label className="flex items-center gap-2 text-[10px] font-black uppercase tracking-widest text-custom-dark/80 dark:text-custom-cream/80">
                                            <Calendar size={14} />
                                            {t('form.expiresLabel')}
                                        </label>
                                        <input
                                            type="date" value={expiresAt}
                                            onChange={e => setExpiresAt(e.target.value)}
                                            className="w-full bg-custom-dark/5 dark:bg-custom-cream/5 border border-custom-dark/10 dark:border-custom-cream/10 rounded-2xl px-6 py-4 font-bold text-base outline-none focus:ring-4 focus:ring-custom-purple/10 transition-all"
                                        />
                                    </div>
                                    <div className="space-y-2">
                                        <label className="flex items-center gap-2 text-[10px] font-black uppercase tracking-widest text-custom-dark/80 dark:text-custom-cream/80">
                                            <Target size={14} />
                                            {t('form.maxRedemptions')}
                                        </label>
                                        <input
                                            type="number" value={maxRedemptions}
                                            onChange={e => setMaxRedemptions(e.target.value)}
                                            placeholder={t('form.maxRedemptionsPlaceholder')}
                                            className="w-full bg-custom-dark/5 dark:bg-custom-cream/5 border border-custom-dark/10 dark:border-custom-cream/10 rounded-2xl px-6 py-4 font-bold text-base outline-none focus:ring-4 focus:ring-custom-purple/10 transition-all"
                                        />
                                    </div>
                                </div>

                                <div className={cn(
                                    "flex items-center gap-4 p-8 rounded-3xl border-2 transition-all cursor-pointer group",
                                    firstTimeOnly ? "bg-custom-purple/5 border-custom-purple" : "bg-white/40 dark:bg-custom-dark/40 border-custom-dark/5 dark:border-custom-cream/5 hover:border-custom-purple/30"
                                )} onClick={() => setFirstTimeOnly(!firstTimeOnly)}>
                                    <div className={cn("w-6 h-6 rounded-lg flex items-center justify-center border-2 transition-all", firstTimeOnly ? "bg-custom-purple border-custom-purple text-white scale-110" : "bg-white dark:bg-custom-dark border-custom-dark/10 dark:border-custom-cream/10")}>
                                        {firstTimeOnly && <Check size={14} />}
                                    </div>
                                    <div className="flex flex-col">
                                        <span className="font-black text-sm uppercase tracking-tight">{t('form.firstTimeOnly')}</span>
                                        <span className="text-[10px] font-bold text-custom-dark/40 dark:text-custom-cream/40">{t('form.firstTimeOnlyDesc')}</span>
                                    </div>
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            </div>

            {/* Bottom Floating Controls */}
            <div className="fixed bottom-12 left-1/2 -translate-x-1/2 w-full max-w-md px-4 pointer-events-none">
                <div className="bg-white/90 dark:bg-custom-dark/90 backdrop-blur-2xl p-2 rounded-2xl border border-white/20 dark:border-custom-cream/10 shadow-2xl flex gap-4 pointer-events-auto items-center">
                    {step > 0 && (
                        <button
                            onClick={() => setStep(step - 1)}
                            className="p-4 rounded-2xl bg-custom-dark/5 dark:bg-custom-cream/5 text-custom-dark/60 dark:text-custom-cream/60 hover:bg-custom-purple hover:text-white transition-all shadow-sm"
                        >
                            <ChevronLeft size={24} />
                        </button>
                    )}

                    <button
                        disabled={isSaving || (step === 0 && !selectedRuleId) || (step === 1 && !selectedPromoterId) || (step === 2 && !code)}
                        onClick={() => {
                            if (step < 2) setStep(step + 1);
                            else handleCreatePromotion();
                        }}
                        className={cn(
                            "flex-1 flex items-center justify-center gap-3 py-4 rounded-lg font-black uppercase tracking-widest text-xs transition-all shadow-xl",
                            (step === 2) ? "bg-green-500 text-white shadow-green-500/30" : "bg-custom-purple text-white shadow-custom-purple/30",
                            (isSaving || (step === 0 && !selectedRuleId) || (step === 1 && !selectedPromoterId) || (step === 2 && !code)) && "opacity-50 grayscale pointer-events-none"
                        )}
                    >
                        {isSaving ? <Loader2 size={18} className="animate-spin" /> : step === 2 ? <Save size={18} /> : <div className="flex items-center gap-2">{t('form.next')} <ChevronRight size={18} /></div>}
                        {isSaving ? t('form.creating') : step === 2 ? t('form.finish') : ""}
                    </button>
                </div>
            </div>
        </div>
    );
}

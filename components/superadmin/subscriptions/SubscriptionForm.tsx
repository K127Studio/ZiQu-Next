'use client';

import { useState } from 'react';
import { useRouter } from '@/lib/navigation';
import { Save, X, Bot, Infinity, Loader2 } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { Button } from '@/components/common/button';
import { validateForm } from '@/lib/validator';

interface SubscriptionFormProps {
    initialData?: {
        id?: string;
        name: string;
        stripePriceIdMonthly: string | null;
        stripePriceIdSemestral: string | null;
        stripePriceIdAnnual: string | null;
        maxQuizzes: number | null;
        maxSessionsPerMonth: number | null;
        hasAiAssistant: boolean;
        themeIds?: string[];
    };
    mode?: 'CREATE' | 'EDIT';
    themes?: {
        id: string;
        name: string;
        primaryColor: string | null;
        secondaryColor: string | null;
    }[];
}

export function SubscriptionForm({ initialData, mode = 'CREATE', themes = [] }: SubscriptionFormProps) {
    const router = useRouter();
    const t = useTranslations('SubscriptionForm');
    const tCommon = useTranslations('Common');

    const [name, setName] = useState(initialData?.name || '');
    const [stripePriceIdMonthly, setStripePriceIdMonthly] = useState(initialData?.stripePriceIdMonthly || '');
    const [stripePriceIdSemestral, setStripePriceIdSemestral] = useState(initialData?.stripePriceIdSemestral || '');
    const [stripePriceIdAnnual, setStripePriceIdAnnual] = useState(initialData?.stripePriceIdAnnual || '');

    // Use empty string to represent unlimited in the UI inputs
    const [maxQuizzes, setMaxQuizzes] = useState(
        initialData?.maxQuizzes === null ? '' : (initialData?.maxQuizzes?.toString() || '')
    );
    const [maxSessionsPerMonth, setMaxSessionsPerMonth] = useState(
        initialData?.maxSessionsPerMonth === null ? '' : (initialData?.maxSessionsPerMonth?.toString() || '')
    );

    const [hasAiAssistant, setHasAiAssistant] = useState(initialData?.hasAiAssistant || false);

    // New state for selected themes
    const [themeIds, setThemeIds] = useState<string[]>(initialData?.themeIds || []);

    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const toggleTheme = (id: string) => {
        setThemeIds(prev =>
            prev.includes(id)
                ? prev.filter(tId => tId !== id)
                : [...prev, id]
        );
    };

    const handleSave = async () => {
        setError(null);

        const validationSchema = {
            name: { label: t('planName'), required: true },
            maxQuizzes: { label: t('maxQuizzes'), required: true, isNumber: true },
            maxSessionsPerMonth: { label: t('maxSessionsPerMonth'), required: true, isNumber: true }
        };

        const validation = validateForm(
            validationSchema,
            { name, maxQuizzes, maxSessionsPerMonth },
            tCommon
        );

        if (!validation.isValid) {
            setError(validation.errors.join(', '));
            return;
        }

        setLoading(true);
        try {
            const url = mode === 'CREATE' ? '/api/subscription' : `/api/subscription/${initialData?.id}`;
            const method = mode === 'CREATE' ? 'POST' : 'PATCH';

            const payload = {
                name,
                stripePriceIdMonthly: stripePriceIdMonthly || null,
                stripePriceIdSemestral: stripePriceIdSemestral || null,
                stripePriceIdAnnual: stripePriceIdAnnual || null,
                maxQuizzes: maxQuizzes === '' ? null : parseInt(maxQuizzes, 10),
                maxSessionsPerMonth: maxSessionsPerMonth === '' ? null : parseInt(maxSessionsPerMonth, 10),
                hasAiAssistant,
                themeIds
            };

            const res = await fetch(url, {
                method,
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });

            if (res.ok) {
                router.push('/dashboard/subscriptions');
                router.refresh();
            } else {
                const data = await res.json();
                if (data.error === 'validationError' && data.errors) {
                    const mappedErrors = data.errors.map((f: string) => {
                        const labelKey = f === 'name' ? 'planName' : f;
                        return `${t(labelKey)} ${tCommon('isMissing')}`;
                        // NOTE: Backend only returns 'isMissing' fields in most cases, 
                        // but if we add more complex backend checks, we'd expand this mapping.
                    });
                    setError(mappedErrors.join(', '));
                } else {
                    setError(data.error || t('errors.saveError'));
                }
            }
        } catch (err) {
            console.error(err);
            setError(tCommon('errorConnection'));
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="mx-auto space-y-12 pb-24">
            <div className="flex justify-between items-center sticky top-0 z-10 backdrop-blur-md py-4 border-b border-custom-dark/10 dark:border-custom-cream/10 transition-all duration-300">
                <div>
                    <h1 className="text-4xl font-black text-custom-dark dark:text-custom-cream uppercase tracking-tight transition-colors">
                        {mode === 'CREATE' ? t('createTitle') : t('editTitle')}
                    </h1>
                    <p className="text-custom-dark/60 dark:text-custom-cream/60 font-medium italic transition-colors text-sm">
                        {t('subtitle')}
                    </p>
                </div>
                <div className="flex gap-3">
                    <Button
                        onClick={() => router.back()}
                        variant="secondary"
                        size="md"
                        icon={<X size={16} />}
                    >
                        {tCommon('cancel')}
                    </Button>
                    <Button
                        onClick={handleSave}
                        disabled={loading}
                        variant="primary"
                        size="md"
                        icon={loading ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}
                    >
                        {loading ? tCommon('saving') : tCommon('save')}
                    </Button>
                </div>
            </div>
            {error && (
                <div className="bg-red-500/10 border border-red-500/20 p-6 rounded-3xl flex items-center gap-4 animate-in fade-in slide-in-from-top-4 duration-300">
                    <div className="w-10 h-10 rounded-xl bg-red-500/20 flex items-center justify-center text-red-500 shrink-0">
                        <Save size={20} className="rotate-180" />
                    </div>
                    <div>
                        <p className="text-red-500 font-bold uppercase text-xs tracking-widest">{tCommon('error')}</p>
                        <p className="text-red-500/80 font-medium text-sm mt-1">{error}</p>
                    </div>
                </div>
            )}

            <section className="bg-white dark:bg-custom-dark p-8 rounded-4xl shadow-sm border border-custom-dark/10 dark:border-custom-cream/10 space-y-8 transition-colors">
                <h2 className="text-xs font-black uppercase tracking-widest text-custom-dark/40 dark:text-custom-cream/40">{t('generalDetails')}</h2>

                <div className="space-y-2">
                    <label className="text-xs font-black uppercase tracking-widest text-custom-dark/40 dark:text-custom-cream/40 ml-2">
                        {t('planName')} <span className="text-red-500 ml-1">*</span>
                    </label>
                    <input
                        type="text"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder={t('namePlaceholder')}
                        className="w-full bg-custom-cream dark:bg-custom-dark/50 border-none rounded-2xl px-6 py-4 font-bold text-custom-dark dark:text-custom-cream focus:ring-4 focus:ring-custom-cyan/20 transition-all outline-none"
                    />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-4">
                    <div className="space-y-2">
                        <label className="text-xs font-black uppercase tracking-widest text-custom-dark/40 dark:text-custom-cream/40 ml-2">Monthly Price ID</label>
                        <input
                            type="text"
                            value={stripePriceIdMonthly}
                            onChange={(e) => setStripePriceIdMonthly(e.target.value)}
                            placeholder="price_..."
                            className="w-full bg-custom-cream dark:bg-custom-dark/50 border-none rounded-2xl px-6 py-4 font-bold text-custom-dark dark:text-custom-cream focus:ring-4 focus:ring-custom-cyan/20 transition-all outline-none"
                        />
                    </div>

                    <div className="space-y-2">
                        <label className="text-xs font-black uppercase tracking-widest text-custom-dark/40 dark:text-custom-cream/40 ml-2">Semestral Price ID</label>
                        <input
                            type="text"
                            value={stripePriceIdSemestral}
                            onChange={(e) => setStripePriceIdSemestral(e.target.value)}
                            placeholder="price_..."
                            className="w-full bg-custom-cream dark:bg-custom-dark/50 border-none rounded-2xl px-6 py-4 font-bold text-custom-dark dark:text-custom-cream focus:ring-4 focus:ring-custom-cyan/20 transition-all outline-none"
                        />
                    </div>

                    <div className="space-y-2">
                        <label className="text-xs font-black uppercase tracking-widest text-custom-dark/40 dark:text-custom-cream/40 ml-2">Annual Price ID</label>
                        <input
                            type="text"
                            value={stripePriceIdAnnual}
                            onChange={(e) => setStripePriceIdAnnual(e.target.value)}
                            placeholder="price_..."
                            className="w-full bg-custom-cream dark:bg-custom-dark/50 border-none rounded-2xl px-6 py-4 font-bold text-custom-dark dark:text-custom-cream focus:ring-4 focus:ring-custom-cyan/20 transition-all outline-none"
                        />
                    </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4">
                    <div className="space-y-2">
                        <label className="text-xs font-black uppercase tracking-widest text-custom-dark/40 dark:text-custom-cream/40 ml-2">
                            {t('maxQuizzes')} <span className="text-red-500 ml-1">*</span>
                        </label>
                        <p className="text-xs text-custom-dark/40 dark:text-custom-cream/40 ml-2 mb-2 italic">{t('leaveEmptyForUnlimited')}</p>
                        <div className="relative">
                            <input
                                type="number"
                                min="1"
                                value={maxQuizzes}
                                onChange={(e) => setMaxQuizzes(e.target.value)}
                                placeholder="e.g. 3"
                                className="w-full bg-custom-cream dark:bg-custom-dark/50 border-none rounded-2xl px-6 py-4 font-bold text-custom-dark dark:text-custom-cream focus:ring-4 focus:ring-custom-cyan/20 transition-all outline-none"
                            />
                            {maxQuizzes === '' && (
                                <Infinity className="absolute right-6 top-1/2 -translate-y-1/2 text-custom-dark/30 dark:text-custom-cream/30" />
                            )}
                        </div>
                    </div>

                    <div className="space-y-2">
                        <label className="text-xs font-black uppercase tracking-widest text-custom-dark/40 dark:text-custom-cream/40 ml-2">
                            {t('maxSessionsPerMonth')} <span className="text-red-500 ml-1">*</span>
                        </label>
                        <p className="text-xs text-custom-dark/40 dark:text-custom-cream/40 ml-2 mb-2 italic">{t('leaveEmptyForUnlimited')}</p>
                        <div className="relative">
                            <input
                                type="number"
                                min="1"
                                value={maxSessionsPerMonth}
                                onChange={(e) => setMaxSessionsPerMonth(e.target.value)}
                                placeholder="e.g. 10"
                                className="w-full bg-custom-cream dark:bg-custom-dark/50 border-none rounded-2xl px-6 py-4 font-bold text-custom-dark dark:text-custom-cream focus:ring-4 focus:ring-custom-cyan/20 transition-all outline-none"
                            />
                            {maxSessionsPerMonth === '' && (
                                <Infinity className="absolute right-6 top-1/2 -translate-y-1/2 text-custom-dark/30 dark:text-custom-cream/30" />
                            )}
                        </div>
                    </div>
                </div>

                <div className="pt-6">
                    <label className="flex items-center gap-4 cursor-pointer bg-custom-cream dark:bg-custom-dark/50 p-6 rounded-2xl hover:bg-custom-cyan/10 transition-colors group">
                        <div className="relative flex items-center justify-center p-3 rounded-xl bg-custom-dark/5 dark:bg-custom-cream/5 group-hover:bg-custom-cyan/20 group-hover:text-custom-cyan transition-colors">
                            <Bot size={24} />
                        </div>
                        <div className="flex-1">
                            <div className="font-black uppercase tracking-widest text-sm text-custom-dark dark:text-custom-cream">
                                {t('hasAiAssistant')} <span className="text-red-500 ml-1">*</span>
                            </div>
                            <div className="text-sm font-medium text-custom-dark/60 dark:text-custom-cream/60 italic mt-1 pb-1">{t('hasAiAssistantDesc')}</div>
                        </div>
                        <div className="relative inline-block w-12 h-6 rounded-full bg-custom-dark/10 dark:bg-custom-cream/10 transition-colors">
                            <input
                                type="checkbox"
                                className="sr-only peer"
                                checked={hasAiAssistant}
                                onChange={(e) => setHasAiAssistant(e.target.checked)}
                            />
                            <div className="w-12 h-6 bg-custom-dark/20 dark:bg-custom-cream/20 rounded-full peer peer-checked:bg-emerald-500 transition-colors"></div>
                            <div className="absolute left-1 top-1 bg-white w-4 h-4 rounded-full transition-transform peer-checked:translate-x-6"></div>
                        </div>
                    </label>
                </div>
            </section>

            {/* Themes Section */}
            {themes && themes.length > 0 && (
                <section className="bg-white dark:bg-custom-dark p-8 rounded-4xl shadow-sm border border-custom-dark/10 dark:border-custom-cream/10 space-y-8 transition-colors">
                    <div className="space-y-2">
                        <h2 className="text-xs font-black uppercase tracking-widest text-custom-dark/40 dark:text-custom-cream/40">Available Themes</h2>
                        <p className="text-sm font-medium text-custom-dark/60 dark:text-custom-cream/60 italic pb-2">Select which themes users on this subscription can access.</p>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                        {themes.map(theme => (
                            <label
                                key={theme.id}
                                className={`flex items-center gap-4 cursor-pointer p-4 rounded-2xl border-2 transition-all ${themeIds.includes(theme.id) ? 'border-custom-purple bg-custom-purple/5' : 'border-custom-dark/10 dark:border-custom-cream/10 hover:border-custom-purple/50 bg-custom-cream dark:bg-custom-dark/50'}`}
                            >
                                <div className="flex-1 space-y-1">
                                    <div className="font-bold text-custom-dark dark:text-custom-cream">{theme.name}</div>
                                    <div className="flex gap-2">
                                        {theme.primaryColor && <div className="w-4 h-4 rounded-full shadow-inner" style={{ backgroundColor: theme.primaryColor }}></div>}
                                        {theme.secondaryColor && <div className="w-4 h-4 rounded-full shadow-inner" style={{ backgroundColor: theme.secondaryColor }}></div>}
                                    </div>
                                </div>
                                <div className="relative flex items-center justify-center">
                                    <input
                                        type="checkbox"
                                        className="sr-only"
                                        checked={themeIds.includes(theme.id)}
                                        onChange={() => toggleTheme(theme.id)}
                                    />
                                    <div className={`w-6 h-6 rounded-lg transition-colors flex items-center justify-center ${themeIds.includes(theme.id) ? 'bg-custom-purple text-white' : 'bg-custom-dark/10 dark:bg-custom-cream/10'}`}>
                                        {themeIds.includes(theme.id) && <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" /></svg>}
                                    </div>
                                </div>
                            </label>
                        ))}
                    </div>
                </section>
            )}
        </div>
    );
}

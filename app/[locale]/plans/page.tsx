'use client';

import { useState, useEffect } from 'react';
import { useTranslations, useLocale } from 'next-intl';
import { useRouter } from '@/lib/navigation';
import {
    Check,
    ArrowLeft,
    Zap,
    Shield,
    Rocket,
    Crown,
    Loader2,
    Sparkles,
    CheckCircle2
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useSession } from 'next-auth/react';
import { getCurrencyFromLocale, getCurrencySymbol, getCurrencyForHost } from '@/lib/currencies';

// Interfaccia aggiornata con i riferimenti a Stripe
interface Subscription {
    id: string;
    name: string;
    priceMonthly: number;
    priceSemestral: number;
    priceAnnual: number;
    // ID dei prezzi di Stripe recuperati dal DB
    stripePriceIdMonthly: string;
    stripePriceIdSemestral: string;
    stripePriceIdAnnual: string;
    maxQuizzes: number | null;
    maxSessionsPerMonth: number | null;
    hasAiAssistant: boolean;
}

import Navbar from '@/components/marketing/Navbar';

export default function PlansPage() {
    const t = useTranslations('Plans');
    const locale = useLocale();
    const router = useRouter();
    const { data: session } = useSession();

    // Aggiornato per supportare 'semestral'
    const [billingCycle, setBillingCycle] = useState<'monthly' | 'semestral' | 'annual'>('monthly');
    const [subscriptions, setSubscriptions] = useState<Subscription[]>([]);
    const [loading, setLoading] = useState(true);
    const [activePlanId, setActivePlanId] = useState<string | null>(null);

    useEffect(() => {
        const fetchData = async () => {
            try {
                let currency = getCurrencyFromLocale(locale);

                if (session) {
                    const profileRes = await fetch('/api/host/profile');
                    const profileData = await profileRes.json();
                    
                    if (profileData.country) {
                        currency = getCurrencyForHost(profileData.country, locale);
                    }

                    if (profileData.subscriptionPlans && profileData.subscriptionPlans.length > 0) {
                        setActivePlanId(profileData.subscriptionPlans[0].subscriptionId);
                    }
                }

                const subRes = await fetch(`/api/subscription?currency=${currency}`);
                const subData = await subRes.json();
                setSubscriptions(subData);
            } catch (err) {
                console.error('Failed to fetch plans', err);
            } finally {
                setLoading(false);
            }
        };
        fetchData();
    }, [session]);

    if (loading) {
        return (
            <div className="min-h-screen bg-slate-50 dark:bg-custom-dark flex items-center justify-center">
                <div className="text-center space-y-4">
                    <Loader2 className="animate-spin text-custom-purple mx-auto" size={48} />
                    <p className="text-sm font-black uppercase tracking-widest text-custom-dark/40 dark:text-custom-cream/40">Loading Amazing Plans...</p>
                </div>
            </div>
        );
    }

    const getIcon = (name: string) => {
        const lowerName = name.toLowerCase();
        if (lowerName.includes('free') || lowerName.includes('basic')) return <Zap className="text-custom-cyan" />;
        if (lowerName.includes('pro') || lowerName.includes('premium')) return <Rocket className="text-custom-purple" />;
        if (lowerName.includes('ultimate')) return <Crown className="text-custom-pink" />;
        return <Sparkles className="text-custom-cyan" />;
    };

    const getBgColor = (name: string) => {
        const lowerName = name.toLowerCase();
        if (lowerName.includes('free') || lowerName.includes('basic')) return 'bg-custom-cyan/10 border-custom-cyan/20';
        if (lowerName.includes('pro') || lowerName.includes('premium')) return 'bg-custom-purple/10 border-custom-purple/20';
        if (lowerName.includes('ultimate')) return 'bg-custom-pink/10 border-custom-pink/20';
        return 'bg-slate-100 dark:bg-white/5 border-slate-200 dark:border-white/10';
    };

    // Funzione per gestire il click sul pulsante di acquisto
    const handleSubscribe = async (plan: Subscription) => {
        if (!session) {
            router.push('/login?callbackUrl=/plans');
            return;
        }

        // Qui andrà la chiamata al backend per creare la Checkout Session di Stripe
        // Useremo l'ID del prezzo basato sul billingCycle attuale
        let selectedPriceId = plan.stripePriceIdMonthly;
        if (billingCycle === 'semestral') selectedPriceId = plan.stripePriceIdSemestral;
        if (billingCycle === 'annual') selectedPriceId = plan.stripePriceIdAnnual;

        console.log("Inizia checkout per:", plan.name, "Prezzo ID:", selectedPriceId);
        router.push(`/checkout?priceId=${selectedPriceId}`);
    };

    return (
        <div className="min-h-screen bg-slate-50 dark:bg-custom-dark transition-colors pb-20 relative">
            {!session && <Navbar variant="absolute" page="home" />}

            <div className={cn("relative overflow-hidden bg-custom-dark px-6 text-center", !session ? "pt-40 md:pt-48 pb-24" : "py-24")}>
                <div className="absolute top-0 left-0 w-full h-full opacity-10 pointer-events-none">
                    <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-custom-purple rounded-full blur-[120px]" />
                    <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-custom-cyan rounded-full blur-[120px]" />
                </div>

                <div className="max-w-4xl mx-auto relative z-10">
                    {session && (
                        <button
                            onClick={() => router.back()}
                            className="inline-flex items-center gap-2 text-custom-cream/60 hover:text-white transition-colors mb-8 text-xs font-black uppercase tracking-widest group"
                        >
                            <ArrowLeft size={16} className="group-hover:-translate-x-1 transition-transform" />
                            {t('back')}
                        </button>
                    )}

                    <h1 className="text-4xl md:text-6xl font-black text-white uppercase tracking-tighter mb-6">
                        {t('title')}
                    </h1>
                    <p className="text-lg md:text-xl text-custom-cream/60 font-medium max-w-2xl mx-auto">
                        {t('subtitle')}
                    </p>

                    {/* Billing Toggle aggiornato a 3 opzioni */}
                    <div className="mt-12 inline-flex items-center p-1 bg-white/5 backdrop-blur-xl rounded-2xl border border-white/10">
                        {(['monthly', 'semestral', 'annual'] as const).map((cycle) => (
                            <button
                                key={cycle}
                                onClick={() => setBillingCycle(cycle)}
                                className={cn(
                                    "px-6 md:px-8 py-3 rounded-xl text-[10px] md:text-xs font-black uppercase tracking-widest transition-all relative",
                                    billingCycle === cycle
                                        ? "bg-white text-custom-dark shadow-xl"
                                        : "text-white/60 hover:text-white"
                                )}
                            >
                                {t(cycle)}
                                {cycle !== 'monthly' && (
                                    <span className="absolute -top-3 -right-2 bg-custom-pink text-white text-[7px] px-2 py-0.5 rounded-full">
                                        -{cycle === 'semestral' ? '10%' : '20%'}
                                    </span>
                                )}
                            </button>
                        ))}
                    </div>
                </div>
            </div>

            <div className="max-w-7xl mx-auto px-6 -mt-16 relative z-20">
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                    {subscriptions.map((plan) => {
                        const isCurrent = plan.id === activePlanId;

                        // Calcolo del prezzo mostrato in base al ciclo
                        let displayPrice = plan.priceMonthly;
                        let totalPeriodPrice = plan.priceMonthly;

                        if (billingCycle === 'semestral') {
                            displayPrice = plan.priceSemestral / 6;
                            totalPeriodPrice = plan.priceSemestral;
                        } else if (billingCycle === 'annual') {
                            displayPrice = plan.priceAnnual / 12;
                            totalPeriodPrice = plan.priceAnnual;
                        }

                        const currency = getCurrencyFromLocale(locale);
                        const symbol = getCurrencySymbol(currency);

                        return (
                            <div
                                key={plan.id}
                                className={cn(
                                    "flex flex-col bg-white dark:bg-custom-dark p-10 rounded-[40px] shadow-2xl transition-all hover:scale-[1.02] duration-500 border-2",
                                    isCurrent ? "border-custom-purple ring-4 ring-custom-purple/10" : "border-transparent"
                                )}
                            >
                                <div className="mb-8">
                                    <div className={cn("w-14 h-14 rounded-2xl flex items-center justify-center mb-6", getBgColor(plan.name))}>
                                        {getIcon(plan.name)}
                                    </div>
                                    <h3 className="text-2xl font-black uppercase tracking-tight text-custom-dark dark:text-white flex items-center gap-3">
                                        {plan.name}
                                        {isCurrent && (
                                            <span className="text-[10px] bg-custom-purple/10 text-custom-purple px-2 py-1 rounded-lg">
                                                {t('currentPlan')}
                                            </span>
                                        )}
                                    </h3>
                                    <div className="mt-4 flex items-baseline gap-1">
                                        <span className="text-5xl font-black text-custom-dark dark:text-white">{symbol}{displayPrice.toFixed(2)}</span>
                                        <span className="text-sm font-bold text-custom-dark/40 dark:text-custom-cream/40 uppercase tracking-widest">/mo</span>
                                    </div>
                                    {billingCycle !== 'monthly' && (
                                        <p className="text-[10px] font-bold text-emerald-500 uppercase tracking-widest mt-2">
                                            Billed every {billingCycle === 'semestral' ? '6' : '12'} months ({symbol}{totalPeriodPrice.toFixed(2)})
                                        </p>
                                    )}
                                </div>

                                <div className="space-y-4 flex-1 mb-8">
                                    <PlanFeature
                                        included={true}
                                        text={plan.maxQuizzes === null
                                            ? t('features.unlimitedQuizzes')
                                            : t('features.maxQuizzes', { count: plan.maxQuizzes })}
                                    />
                                    <PlanFeature
                                        included={true}
                                        text={plan.maxSessionsPerMonth === null
                                            ? t('features.unlimitedSessions')
                                            : t('features.maxSessions', { count: plan.maxSessionsPerMonth })}
                                    />
                                    <PlanFeature included={true} text="Real-time Analytics" />
                                    <PlanFeature
                                        included={plan.hasAiAssistant}
                                        text={t('features.aiAssistant')}
                                    />
                                    <PlanFeature included={plan.name === 'Ultimate'} text="Custom Branding" />
                                    <PlanFeature included={plan.name === 'Ultimate'} text="Priority Support" />
                                </div>

                                <button
                                    onClick={() => handleSubscribe(plan)}
                                    className={cn(
                                        "w-full py-4 rounded-2xl font-black uppercase text-xs tracking-[0.2em] transition-all active:scale-95 shadow-lg",
                                        isCurrent
                                            ? "bg-slate-100 dark:bg-white/5 text-custom-dark/40 dark:text-custom-cream/40 cursor-default"
                                            : !session
                                                ? "bg-custom-cyan text-custom-dark hover:bg-custom-purple hover:text-white hover:shadow-custom-purple/30"
                                                : "bg-custom-purple text-white hover:bg-custom-cyan hover:shadow-custom-cyan/30"
                                    )}
                                    disabled={isCurrent}
                                >
                                    {isCurrent ? t('currentPlan') : !session ? "LOGIN" : t('getStarted')}
                                </button>
                            </div>
                        );
                    })}
                </div>

                <div className="mt-20 flex flex-wrap justify-center items-center gap-12 grayscale opacity-40">
                    <div className="flex items-center gap-2 font-black text-xl italic"><Shield size={24} /> SECURE</div>
                    <div className="flex items-center gap-2 font-black text-xl italic"><CheckCircle2 size={24} /> TRUSTED</div>
                    <div className="flex items-center gap-2 font-black text-xl italic"><Zap size={24} /> INSTANT</div>
                </div>
            </div>
        </div>
    );
}

function PlanFeature({ included, text }: { included: boolean, text: string }) {
    return (
        <div className={cn(
            "flex items-center gap-3 text-sm font-bold transition-opacity",
            included ? "text-custom-dark/80 dark:text-custom-cream/80" : "text-custom-dark/20 dark:text-custom-cream/20"
        )}>
            <div className={cn(
                "w-5 h-5 rounded-full flex items-center justify-center shrink-0",
                included ? "bg-emerald-500 text-white" : "bg-slate-200 dark:bg-white/10 text-transparent"
            )}>
                <Check size={12} />
            </div>
            {text}
        </div>
    );
}
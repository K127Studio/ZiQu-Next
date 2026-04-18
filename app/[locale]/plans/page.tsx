'use client';

import { useState, useEffect } from 'react';
import { useTranslations, useLocale } from 'next-intl';
import { useRouter } from '@/lib/navigation';
import {
    Check,
    ArrowLeft,
    Zap,
    Shield,
    Loader2,
    CheckCircle2,
    ArrowRight
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useSession } from 'next-auth/react';
import { Link } from '@/lib/navigation';
import { getCurrencyFromLocale, getCurrencyForHost, formatPrice } from '@/lib/currencies';
import {Card, CardHeader, CardBody, CardFooter } from '@/components/common/card';

import ActionButton from '@/components/guest/action-button';
import Navbar from '@/components/layout/Navbar';
import Footer from '@/components/layout/Foooter';

interface Subscription {
    id: string;
    name: string;
    priceMonthly: number;
    priceSemestral: number;
    priceAnnual: number;
    stripePriceIdMonthly: string;
    stripePriceIdSemestral: string;
    stripePriceIdAnnual: string;
    maxQuizzes: number | null;
    maxSessionsPerMonth: number | null;
    hasAiAssistant: boolean;
}

export default function PlansPage() {
    const t = useTranslations('Plans');
    const locale = useLocale();
    const router = useRouter();
    const { data: session } = useSession();

    const [billingCycle, setBillingCycle] = useState<'monthly' | 'semestral' | 'annual'>('monthly');
    const [subscriptions, setSubscriptions] = useState<Subscription[]>([]);
    const [loading, setLoading] = useState(true);
    const [activePlanId, setActivePlanId] = useState<string | null>(null);
    const [resolvedCurrency, setResolvedCurrency] = useState<string>('usd');



    let currency = getCurrencyFromLocale(locale);
    console.log("Valuta richiesta:", currency);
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
                setResolvedCurrency(currency);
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
                    <Loader2 className="animate-spin text-custom-purple mx-auto" size={40} />
                    <p className="text-[10px] font-black uppercase tracking-[0.2em] text-custom-dark/40 dark:text-custom-cream/40">Loading Plans...</p>
                </div>
            </div>
        );
    }

    const handleSubscribe = async (plan: Subscription) => {
        if (!session) {
            router.push('/sign-in?callbackUrl=/plans');
            return;
        }
        let selectedPriceId = plan.stripePriceIdMonthly;
        if (billingCycle === 'semestral') selectedPriceId = plan.stripePriceIdSemestral;
        if (billingCycle === 'annual') selectedPriceId = plan.stripePriceIdAnnual;
        router.push(`/checkout?priceId=${selectedPriceId}`);
    };

    return (
        <div className="min-h-screen bg-slate-50 dark:bg-custom-dark transition-colors pb-20 relative">
            <div className="fixed inset-0 overflow-hidden opacity-25 pointer-events-none z-0">
                <div className="absolute top-[-10%] left-[-10%] w-[70%] h-[50%] bg-custom-purple rounded-full blur-[120px]" />
                <div className="absolute bottom-[-10%] right-[-10%] w-[70%] h-[50%] bg-custom-cyan rounded-full blur-[120px]" />
            </div>
            {!session && <Navbar variant="absolute" page="plans" />}

            {/* Hero Section - Padding ottimizzato per mobile */}
            <div className={cn(
                "relative overflow-hidden px-4 text-center transition-all",
                !session ? "pt-32 pb-24 md:pt-48 md:pb-32" : "pt-12 pb-24 md:py-24"
            )}>


                <div className="max-w-4xl mx-auto relative z-10">
                    {session && (
                        <Link
                            href="/dashboard"
                            className="inline-flex items-center gap-2 text-custom-dark/60 dark:text-custom-cream/60 hover:text-custom-dark dark:hover:text-custom-cream transition-colors mb-6 text-[10px] font-black uppercase tracking-widest group"
                        >
                            <ArrowLeft size={14} className="group-hover:-translate-x-1 transition-transform" />
                            {t('back')}
                        </Link>
                    )}

                    <h1 className="text-4xl md:text-7xl font-black text-custom-dark dark:text-custom-cream uppercase tracking-tighter mb-6 leading-[0.95]">
                        {t('title')}
                    </h1>
                    <p className="text-base md:text-xl text-custom-dark/70 dark:text-white/60 font-medium max-w-2xl mx-auto px-4 leading-relaxed">
                        {t('subtitle')}
                    </p>

                    <div className="mt-12 inline-flex w-full md:w-auto items-center p-1.5 bg-custom-dark/5 dark:bg-white/5 backdrop-blur-2xl rounded-2xl border border-custom-dark/10 dark:border-white/10 shadow-inner">
                        {(['monthly', 'semestral', 'annual'] as const).map((cycle) => (
                            <button
                                key={cycle}
                                onClick={() => setBillingCycle(cycle)}
                                className={cn(
                                    "flex-1 md:flex-none px-4 md:px-10 py-3.5 rounded-xl text-xs font-black uppercase tracking-widest transition-all duration-300 relative",
                                    billingCycle === cycle
                                        ? "bg-white text-custom-dark shadow-[0_8px_20px_rgba(0,0,0,0.12)] scale-[1.02] dark:shadow-[0_8px_20px_rgba(255,255,255,0.05)]"
                                        : "text-custom-dark/50 dark:text-white/40 hover:text-custom-dark dark:hover:text-white"
                                )}
                            >
                                {t(cycle)}
                                {cycle !== 'monthly' && (
                                    <span className="absolute -top-2.5 -right-1 bg-custom-pink text-white text-[8px] px-2 py-0.5 rounded-full font-black shadow-lg animate-bounce-subtle">
                                        -{cycle === 'semestral' ? '10%' : '20%'}
                                    </span>
                                )}
                            </button>
                        ))}
                    </div>
                </div>
            </div>

            {/* Grid dei Piani */}
            <div className="max-w-7xl mx-auto px-4 md:px-6 -mt-12 relative z-20">
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 md:gap-8">
                    {subscriptions.map((plan) => {
                        const isCurrent = plan.id === activePlanId;
                        const isPopular = plan.name === 'Premium';

                        let displayPrice = plan.priceMonthly;
                        let totalPeriodPrice = plan.priceMonthly;

                        if (billingCycle === 'semestral') {
                            displayPrice = plan.priceSemestral / 6;
                            totalPeriodPrice = plan.priceSemestral;
                        } else if (billingCycle === 'annual') {
                            displayPrice = plan.priceAnnual / 12;
                            totalPeriodPrice = plan.priceAnnual;
                        }

                        return (
                            <Card
                                key={plan.id}
                                hoverable={!isCurrent}
                                className={cn(
                                    "flex flex-col h-full rounded-[40px] border-2 transition-all duration-500",
                                    isCurrent
                                        ? "border-custom-purple ring-4 ring-custom-purple/10 scale-[1.01] md:scale-105 z-10"
                                        : "border-transparent"
                                )}
                            >
                                {/* CARD HEADER: Titolo e Badge */}
                                <CardHeader className="bg-transparent border-none pt-10 pb-2 px-8 md:px-10 relative">
                                    <div className="flex items-center justify-between w-full mb-2">

                                        <div className="absolute top-4 right-4 flex flex-col items-end gap-1">
                                            <div className="flex flex-col items-end gap-1 shrink-0">
                                                {isCurrent && (
                                                    <span className="text-[8px] bg-custom-purple text-white px-2 py-0.5 rounded-full font-black uppercase tracking-tighter whitespace-nowrap">
                                                        {t('currentPlan')}
                                                    </span>
                                                )}
                                                {isPopular && (
                                                    <span className="text-[8px] bg-custom-pink text-white px-2 py-0.5 rounded-full font-black uppercase tracking-tighter whitespace-nowrap shadow-md shadow-custom-pink/10">
                                                        {t('mostPopular')}
                                                    </span>
                                                )}
                                            </div>
                                        </div>
                                        <h3 className="text-3xl md:text-2xl font-black uppercase tracking-tight text-custom-dark dark:text-custom-cream">
                                            {plan.name}
                                        </h3>
                                    </div>

                                    {/* PREZZO */}
                                    <div className="mt-4">
                                        <div className="flex items-baseline gap-1">
                                            <span className="text-5xl md:text-6xl font-black text-custom-dark dark:text-custom-cream tabular-nums">
                                                {formatPrice(displayPrice, resolvedCurrency)}
                                            </span>
                                            <span className="text-sm font-bold text-custom-dark/40 dark:text-custom-cream/40 uppercase tracking-widest">/mo</span>
                                        </div>
                                        {billingCycle !== 'monthly' && (
                                            <p className="text-[10px] font-black text-emerald-500 uppercase tracking-widest mt-2">
                                                Billed every {billingCycle === 'semestral' ? '6' : '12'} months
                                            </p>
                                        )}
                                    </div>
                                </CardHeader>

                                {/* CARD BODY: Features */}
                                <CardBody className="px-8 md:px-10 py-6 flex-1">
                                    <div className="space-y-4">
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
                                </CardBody>

                                {/* CARD FOOTER: Bottone */}
                                <CardFooter className="bg-transparent border-none pb-10 pt-2 px-8 md:px-10">
                                    <ActionButton
                                        onClick={() => handleSubscribe(plan)}
                                        disabled={isCurrent}
                                        variant={!session ? 'cyan' : (isPopular ? 'purple' : 'purple')}
                                        fullWidth
                                        className={cn(
                                            "py-4 md:py-6 rounded-2xl",
                                            isPopular && "shadow-xl shadow-custom-purple/20"
                                        )}
                                    >
                                        <span className="flex items-center justify-center gap-2">
                                            {isCurrent ? t('currentPlan') : !session ? t('signIn') : t('getStarted')}
                                            {!isCurrent && <ArrowRight size={16} />}
                                        </span>
                                    </ActionButton>
                                </CardFooter>
                            </Card>
                        );
                    })}
                </div>

                {/* Trust Section - Responsive gap e size */}
                <div className="mt-16 md:mt-24 flex flex-wrap justify-center items-center gap-6 md:gap-12 grayscale opacity-30">
                    <TrustItem icon={Shield} text="SECURE" />
                    <TrustItem icon={CheckCircle2} text="TRUSTED" />
                    <TrustItem icon={Zap} text="INSTANT" />
                </div>
            </div>
            {!session && <Footer />}
        </div>
    );
}

function PlanFeature({ included, text }: { included: boolean, text: string }) {
    return (
        <div className={cn(
            "flex items-center gap-3 text-xs md:text-sm font-bold transition-opacity",
            included ? "text-custom-dark/80 dark:text-custom-cream/80" : "text-custom-dark/20 dark:text-custom-cream/20"
        )}>
            <div className={cn(
                "w-5 h-5 rounded-full flex items-center justify-center shrink-0 mt-0.5",
                included ? "bg-emerald-500 text-white" : "bg-slate-200 dark:bg-white/10 text-transparent"
            )}>
                <Check size={10} strokeWidth={3} />
            </div>
            <span className="leading-tight">{text}</span>
        </div>
    );
}

function TrustItem({ icon: Icon, text }: { icon: any, text: string }) {
    return (
        <div className="flex items-center gap-2 font-black text-sm md:text-xl italic tracking-widest">
            <Icon size={18} className="md:w-6 md:h-6" />
            {text}
        </div>
    );
}
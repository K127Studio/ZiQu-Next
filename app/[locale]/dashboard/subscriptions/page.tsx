import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { stripe } from "@/lib/stripe";
import { getTranslations } from "next-intl/server";
import { Plus, Edit2, CheckCircle2, XCircle } from "lucide-react";
import Link from "next/link";
import DeleteSubscriptionButton from "@/components/DeleteSubscriptionButton";
import { getCurrencySymbol } from "@/lib/currencies";

export const dynamic = "force-dynamic";

export default async function SubscriptionsPage({ params }: { params: Promise<{ locale: string }> }) {
    const { locale } = await params;
    const session = await getServerSession(authOptions);
    const t = await getTranslations('SuperAdmin');

    if (!session || (session.user as any).role !== "SUPERUSER") {
        redirect(`/${locale}/dashboard`);
    }

    const subscriptions = await prisma.subscription.findMany({
        orderBy: {
            priceMonthly: 'asc'
        }
    });

    // Fetch real prices from Stripe only for plans that have price IDs set
    const plansWithPrices = await Promise.all(subscriptions.map(async (plan) => {
        const prices: { label: string; amount: number; currency: string }[] = [];
        try {
            if (plan.stripePriceIdMonthly) {
                const p = await stripe.prices.retrieve(plan.stripePriceIdMonthly);
                if (p.unit_amount) prices.push({ label: 'Monthly', amount: p.unit_amount / 100, currency: p.currency.toUpperCase() });
            }
            if (plan.stripePriceIdSemestral) {
                const p = await stripe.prices.retrieve(plan.stripePriceIdSemestral);
                if (p.unit_amount) prices.push({ label: '6 Months', amount: p.unit_amount / 100, currency: p.currency.toUpperCase() });
            }
            if (plan.stripePriceIdAnnual) {
                const p = await stripe.prices.retrieve(plan.stripePriceIdAnnual);
                if (p.unit_amount) prices.push({ label: 'Annual', amount: p.unit_amount / 100, currency: p.currency.toUpperCase() });
            }
        } catch (e: any) {
            console.error(`[Subscriptions page] Stripe error for plan ${plan.name}:`, e.message);
        }
        return { ...plan, stripePrices: prices };
    }));

    return (
        <div className="space-y-8">
            <div className="flex justify-between items-end">
                <div>
                    <h1 className="text-3xl font-black text-custom-dark dark:text-white uppercase transition-colors">
                        {t('subscriptionsTitle')}
                    </h1>
                    <p className="text-custom-dark/60 dark:text-custom-cream/60 font-medium italic transition-colors">
                        {t('subscriptionsSubtitle')}
                    </p>
                </div>
                <Link
                    href={`/${locale}/dashboard/subscriptions/create`}
                    className="bg-custom-purple text-white px-6 py-3 rounded-2xl font-black uppercase text-xs tracking-widest hover:bg-custom-cyan transition-all shadow-lg active:scale-95 flex items-center gap-2"
                >
                    <Plus size={16} /> {t('createPlan')}
                </Link>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {plansWithPrices.map((plan) => {
                    const hasStripe = plan.stripePrices.length > 0;
                    return (
                        <div key={plan.id} className="bg-white dark:bg-custom-dark p-4 rounded-4xl shadow-sm border border-custom-dark/10 dark:border-custom-cream/10 transition-all hover:shadow-xl hover:shadow-custom-purple/10 flex flex-col gap-6">
                            <div className="flex justify-between items-start">
                                <div>
                                    <h3 className="text-2xl font-black uppercase tracking-tight text-custom-dark dark:text-white mb-2">{plan.name}</h3>
                                    {hasStripe && (
                                        <p className="text-[10px] font-bold text-emerald-500 uppercase tracking-widest">
                                            {t('activeInStripe')}
                                        </p>
                                    )}
                                </div>
                                <div className="flex items-center gap-2">
                                    <Link 
                                        href={`/${locale}/dashboard/subscriptions/edit/${plan.id}`}
                                        className="p-3 bg-custom-dark/5 dark:bg-custom-cream/5 text-custom-dark/60 dark:text-custom-cream/60 hover:text-custom-purple rounded-2xl transition-all hover:bg-custom-purple/10 block"
                                    >
                                        <Edit2 size={18} />
                                    </Link>
                                    <DeleteSubscriptionButton id={plan.id} />
                                </div>
                            </div>

                            {/* Prices — only shown when Stripe IDs are configured and prices are fetched */}
                            {hasStripe && (
                                <div className="grid grid-cols-1 gap-2">
                                    {plan.stripePrices.map((price) => (
                                        <div
                                            key={price.label}
                                            className="flex flex-col items-center bg-custom-purple/5 dark:bg-custom-purple/10 border border-custom-purple/20 rounded-2xl py-3 px-2 text-center"
                                        >
                                            <span className="text-[10px] font-bold uppercase tracking-widest text-custom-dark/50 dark:text-custom-cream/50 mb-1">{price.label}</span>
                                            <span className="text-lg font-black text-custom-purple">
                                                {getCurrencySymbol(price.currency)}{price.amount.toFixed(2)}
                                            </span>
                                        </div>
                                    ))}
                                </div>
                            )}
                            
                            <div className="space-y-4 flex-1">
                                <FeatureRow 
                                    label={t('maxQuizzes')} 
                                    value={plan.maxQuizzes === null ? t('unlimited') : plan.maxQuizzes.toString()} 
                                />
                                <FeatureRow 
                                    label={t('maxSessions')} 
                                    value={plan.maxSessionsPerMonth === null ? t('unlimited') : plan.maxSessionsPerMonth.toString()} 
                                />
                                <div className="flex items-center gap-3 text-sm font-bold text-custom-dark/80 dark:text-custom-cream/80">
                                    {plan.hasAiAssistant ? 
                                        <CheckCircle2 size={18} className="text-emerald-500" /> : 
                                        <XCircle size={18} className="text-slate-300 dark:text-slate-600" />
                                    }
                                    {t('aiAssistant')}
                                </div>
                            </div>
                        </div>
                    );
                })}
            </div>

            {subscriptions.length === 0 && (
                <div className="text-center py-20 bg-white/50 dark:bg-custom-dark/50 rounded-4xl border border-dashed border-custom-dark/20 dark:border-custom-cream/20 font-medium">
                    {t('noPlans')}
                </div>
            )}
        </div>
    );
}

function FeatureRow({ label, value }: { label: string, value: string }) {
    return (
        <div className="flex items-center justify-between text-sm">
            <span className="font-bold text-custom-dark/60 dark:text-custom-cream/60">{label}</span>
            <span className="font-black text-custom-dark dark:text-white bg-custom-dark/5 dark:bg-custom-cream/5 px-3 py-1 rounded-lg text-xs uppercase tracking-widest">
                {value}
            </span>
        </div>
    );
}

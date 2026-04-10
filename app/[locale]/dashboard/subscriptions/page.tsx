import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { stripe } from "@/lib/stripe";
import { getTranslations } from "next-intl/server";
import { Plus, Edit2, CheckCircle2, XCircle } from "lucide-react";
import DeleteSubscriptionButton from "@/components/superadmin/subscriptions/DeleteSubscriptionButton";
import { getCurrencySymbol } from "@/lib/currencies";
import { Card, CardHeader, CardBody, CardFooter } from "@/components/common/card";
import { Button } from "@/components/common/button";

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
                    <h1 className="text-3xl font-black text-custom-dark dark:text-custom-cream uppercase transition-colors">
                        {t('subscriptionsTitle')}
                    </h1>
                    <p className="text-custom-dark/60 dark:text-custom-cream/60 font-medium italic transition-colors">
                        {t('subscriptionsSubtitle')}
                    </p>
                </div>
                <Button
                    href={`/dashboard/subscriptions/create`}
                    icon={<Plus size={16} />}
                    variant="primary"
                    size="md"
                >
                    {t('createPlan')}
                </Button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {plansWithPrices.map((plan) => {
                    const hasStripe = plan.stripePrices.length > 0;
                    return (
                        <Card key={plan.id}>
                            <CardHeader>
                                <div className="flex justify-between items-start">
                                    <div>
                                        <h3 className="text-2xl font-black uppercase tracking-tight text-custom-dark dark:text-custom-cream mb-2">{plan.name}</h3>
                                        {hasStripe && (
                                            <p className="text-[10px] font-bold text-emerald-500 uppercase tracking-widest">
                                                {t('activeInStripe')}
                                            </p>
                                        )}
                                    </div>
                                    <div className="flex items-center gap-2">
                                        <Button
                                            href={`/${locale}/dashboard/subscriptions/edit/${plan.id}`}
                                            icon={<Edit2 size={16} />}
                                            variant="outline"
                                            size="xs"
                                        ></Button>
                                        <DeleteSubscriptionButton id={plan.id} />
                                    </div>
                                </div>
                            </CardHeader>

                            <CardBody>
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
                            </CardBody>
                            <CardFooter>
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
                            </CardFooter>
                        </Card>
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
            <span className="font-black text-custom-dark dark:text-custom-cream bg-custom-dark/5 dark:bg-custom-cream/5 px-3 py-1 rounded-lg text-xs uppercase tracking-widest">
                {value}
            </span>
        </div>
    );
}

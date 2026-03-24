import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getTranslations } from "next-intl/server";
import { Plus, Edit2, CheckCircle2, XCircle } from "lucide-react";
import Link from "next/link";
import DeleteSubscriptionButton from "@/components/DeleteSubscriptionButton";

export const dynamic = "force-dynamic";

export default async function SubscriptionsPage({ params }: { params: Promise<{ locale: string }> }) {
    const { locale } = await params;
    const session = await getServerSession(authOptions);
    const t = await getTranslations('Dashboard');

    if (!session || (session.user as any).role !== "SUPERUSER") {
        redirect(`/${locale}/dashboard`);
    }

    const subscriptions = await prisma.subscription.findMany({
        orderBy: {
            priceMonthly: 'asc'
        }
    });

    return (
        <div className="space-y-8">
            <div className="flex justify-between items-end">
                <div>
                    <h1 className="text-3xl font-black text-custom-dark dark:text-white uppercase transition-colors">
                        Subscriptions
                    </h1>
                    <p className="text-custom-dark/60 dark:text-custom-cream/60 font-medium italic transition-colors">
                        Manage subscription plans and features
                    </p>
                </div>
                <Link
                    href={`/${locale}/dashboard/subscriptions/create`}
                    className="bg-custom-purple text-white px-6 py-3 rounded-2xl font-black uppercase text-xs tracking-widest hover:bg-custom-cyan transition-all shadow-lg active:scale-95 flex items-center gap-2"
                >
                    <Plus size={16} /> Create Plan
                </Link>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {subscriptions.map((plan) => (
                    <div key={plan.id} className="bg-white dark:bg-custom-dark p-8 rounded-4xl shadow-sm border border-custom-dark/10 dark:border-custom-cream/10 transition-all hover:shadow-xl hover:shadow-custom-purple/10 flex flex-col">
                        <div className="flex justify-between items-start mb-6">
                            <div>
                                <h3 className="text-2xl font-black uppercase tracking-tight text-custom-dark dark:text-white mb-2">{plan.name}</h3>
                                {plan.stripePriceIdMonthly && (
                                    <p className="text-[10px] font-bold text-emerald-500 uppercase tracking-widest">
                                        Active in Stripe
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
                        
                        <div className="space-y-4 flex-1">
                            <FeatureRow 
                                label="Max Saved Quizzes" 
                                value={plan.maxQuizzes === null ? "Unlimited" : plan.maxQuizzes.toString()} 
                            />
                            <FeatureRow 
                                label="MaxSessions / Month" 
                                value={plan.maxSessionsPerMonth === null ? "Unlimited" : plan.maxSessionsPerMonth.toString()} 
                            />
                            <div className="flex items-center gap-3 text-sm font-bold text-custom-dark/80 dark:text-custom-cream/80">
                                {plan.hasAiAssistant ? 
                                    <CheckCircle2 size={18} className="text-emerald-500" /> : 
                                    <XCircle size={18} className="text-slate-300 dark:text-slate-600" />
                                }
                                AI Assistant
                            </div>
                        </div>
                    </div>
                ))}
            </div>

            {subscriptions.length === 0 && (
                <div className="text-center py-20 bg-white/50 dark:bg-custom-dark/50 rounded-4xl border border-dashed border-custom-dark/20 dark:border-custom-cream/20 font-medium">
                    No subscription plans found. Click "Create Plan" to get started.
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

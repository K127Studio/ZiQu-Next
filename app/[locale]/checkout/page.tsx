import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getPriceDetails } from "@/lib/stripe";
import { StripeWrapper } from "@/components/StripeWrapper";
import { CheckoutForm } from "@/components/CheckoutForm";
import { ArrowLeft } from "lucide-react";
import { Link } from '@/lib/navigation';
import { getTranslations } from "next-intl/server";
import { getCurrencyForHost } from "@/lib/currencies";

export default async function CheckoutPage({
    params,
    searchParams
}: {
    params: Promise<{ locale: string }>,
    searchParams: Promise<{ priceId?: string }>
}) {
    const { locale } = await params;
    const { priceId } = await searchParams;
    const session = await getServerSession(authOptions);
    const t = await getTranslations('Checkout');

    if (!session) {
        redirect(`/${locale}/register?callbackUrl=/${locale}/checkout?priceId=${priceId}`);
    }

    if (!priceId) {
        redirect(`/${locale}/plans`);
    }

    // Fetch user profile
    const hostProfile = await (prisma.quizHost as any).findUnique({
        where: { userId: (session.user as any).id },
        include: {
            user: {
                select: {
                    name: true,
                    email: true
                }
            }
        }
    });

    if (!hostProfile) {
        // This shouldn't happen for a logged in user in this app, but handle it
        redirect(`/${locale}/register`);
    }

    // Fetch plan details from Stripe
    let plan;
    try {
        const targetCurrency = getCurrencyForHost(hostProfile.country, locale);
        plan = await getPriceDetails(priceId, targetCurrency);
    } catch (err) {
        console.error("Failed to fetch plan details:", err);
        redirect(`/${locale}/plans`);
    }

    const initialProfile = {
        name: hostProfile.user.name || '',
        email: hostProfile.user.email || '',
        phone: hostProfile.phone || '',
        country: hostProfile.country || '',
        city: hostProfile.city || '',
        street: hostProfile.street || '',
        zipCode: hostProfile.zipCode || ''
    };

    return (
        <div className="min-h-screen bg-slate-50 dark:bg-custom-dark transition-colors">
            {/* Header */}
            <header className="bg-white dark:bg-custom-dark border-b border-slate-100 dark:border-white/5 py-4 px-6 sticky top-0 z-50">
                <div className="max-w-7xl mx-auto flex items-center justify-between">
                    <Link
                        href={`/${locale}/plans`}
                        className="flex items-center gap-2 text-custom-dark/60 dark:text-custom-cream/60 hover:text-custom-purple transition-colors text-xs font-black uppercase tracking-widest group"
                    >
                        <ArrowLeft size={16} className="group-hover:-translate-x-1 transition-transform" />
                        {t('backToPlans')}
                    </Link>

                    <Link href="/" className="flex items-center gap-3 group">
                        <span className="text-4xl font-black text-custom-pink font-view dark:text-custom-pink text-stroke-2 text-stroke-custom-dark dark:text-stroke-custom-cream uppercase tracking-tighter transition-transform group-hover:scale-105 active:scale-95">
                            ZiQu
                        </span>
                    </Link>

                    <div className="w-20" /> {/* Spacer */}
                </div>
            </header>

            <main className="pb-20">
                <StripeWrapper>
                    <CheckoutForm
                        initialProfile={initialProfile}
                        plan={plan}
                    />
                </StripeWrapper>
            </main>
        </div>
    );
}

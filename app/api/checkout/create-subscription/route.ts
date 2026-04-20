import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { stripe } from "@/lib/stripe";
import { NextResponse } from "next/server";
import { getCurrencyForHost, normalizeStripeAmount } from "@/lib/currencies";
import Stripe from "stripe";
import { AuthenticatedUser } from "@/types";


export async function POST(req: Request) {
    try {
        const session = await getServerSession(authOptions);
        const user = session?.user as AuthenticatedUser | undefined;

        if (!user?.id) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
        }

        const body = await req.json();
        const { priceId, locale, promoCodeId } = body;

        if (!priceId) {
            return NextResponse.json({ error: "Price ID is required" }, { status: 400 });
        }

        // 1. Get host profile
        const hostProfile = await prisma.quizHost.findUnique({
            where: { userId: user.id },
            include: {
                user: {
                    select: {
                        email: true,
                        name: true,
                    }
                }
            }
        });

        if (!hostProfile) {
            return NextResponse.json({ error: "Host profile not found" }, { status: 404 });
        }

        const currency = getCurrencyForHost(hostProfile.country, locale || "en");

        // 2. Get or create Stripe Customer
        let customerId: string;
        const lastPlan = await prisma.subscriptionPlan.findFirst({
            where: { hostId: hostProfile.id },
            orderBy: { createdAt: 'desc' }
        });

        // FIX: Stripe non accetta null, trasformiamo i valori mancanti in undefined
        const customerAddress: Stripe.AddressParam = {
            line1: hostProfile.street ?? undefined,
            city: hostProfile.city ?? undefined,
            postal_code: hostProfile.zipCode ?? undefined,
            country: hostProfile.country ?? undefined,
        };

        if (!lastPlan?.stripeCustomerId) {
            const customer = await stripe.customers.create({
                email: hostProfile.user.email ?? undefined,
                name: hostProfile.user.name ?? undefined,
                address: customerAddress,
                metadata: {
                    userId: user.id,
                    hostId: hostProfile.id,
                }
            });
            customerId = customer.id;
        } else {
            customerId = lastPlan.stripeCustomerId;
            await stripe.customers.update(customerId, {
                address: customerAddress,
            });
        }

        // 3. Create Subscription in Stripe
        const subscriptionOptions: Stripe.SubscriptionCreateParams = {
            customer: customerId,
            items: [{ price: priceId }],
            currency: currency,
            payment_behavior: 'default_incomplete',
            payment_settings: { save_default_payment_method: 'on_subscription' },
            expand: ['latest_invoice.payment_intent'],
            metadata: {
                userId: user.id,
                hostId: hostProfile.id,
            },
            discounts: promoCodeId ? [{ promotion_code: promoCodeId }] : undefined,
        };

        const subscription = await stripe.subscriptions.create(subscriptionOptions);

        // FIX: Cast esplicito dell'Invoice e del PaymentIntent espanso
        const invoice = subscription.latest_invoice as Stripe.Invoice & {
            payment_intent: Stripe.PaymentIntent
        };
        const paymentIntent = invoice.payment_intent as Stripe.PaymentIntent;

        if (!paymentIntent || !paymentIntent.client_secret) {
            throw new Error("Failed to create payment intent for subscription");
        }

        // 4. Create PENDING plan in DB
        const subTemplate = await prisma.subscription.findFirst({
            where: {
                OR: [
                    { stripePriceIdMonthly: priceId },
                    { stripePriceIdSemestral: priceId },
                    { stripePriceIdAnnual: priceId }
                ]
            }
        });

        if (!subTemplate) throw new Error("Subscription template not found");

        await prisma.subscriptionPlan.deleteMany({
            where: {
                hostId: hostProfile.id,
                status: "PENDING"
            }
        });

        let usedPromoCode: string | null = null;
        if (promoCodeId) {
            // Casting a any solo qui per Prisma se il modello non è perfettamente generato
            const pc = await prisma.promoCode.findUnique({
                where: { stripePromotionCodeId: promoCodeId }
            });
            usedPromoCode = pc?.code || null;
        }

        const cleanPaidAmount = normalizeStripeAmount(paymentIntent.amount, paymentIntent.currency);

        await prisma.subscriptionPlan.create({
            data: {
                hostId: hostProfile.id,
                subscriptionId: subTemplate.id,
                stripeSubscriptionId: subscription.id,
                stripeCustomerId: customerId,
                stripeCheckoutSessionId: paymentIntent.id,
                startDate: new Date(),
                endDate: new Date(new Date().setMonth(new Date().getMonth() + 1)),
                status: "PENDING",
                sessionsLeft: subTemplate.maxSessionsPerMonth || 0,
                currency: paymentIntent.currency.toUpperCase(),
                paidAmount: cleanPaidAmount,
                discountCode: usedPromoCode,
            }
        });

        return NextResponse.json({
            subscriptionId: subscription.id,
            clientSecret: paymentIntent.client_secret,
        });

    } catch (error: any) {
        console.error("[Create Subscription Error]:", error);
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}
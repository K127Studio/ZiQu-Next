import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { stripe } from "@/lib/stripe";
import { NextResponse } from "next/server";
import { getCurrencyForHost, normalizeStripeAmount } from "@/lib/currencies";



export async function POST(req: Request) {
    try {
        const session = await getServerSession(authOptions);
        if (!session) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
        }

        const body = await req.json();
        const { priceId, locale, promoCodeId } = body;

        if (!priceId) {
            return NextResponse.json({ error: "Price ID is required" }, { status: 400 });
        }

        // 1. Get host profile
        const hostProfile = await (prisma.quizHost as any).findUnique({
            where: { userId: (session.user as any).id },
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
        let customerId;
        const lastPlan = await (prisma as any).subscriptionPlan.findFirst({
            where: { hostId: hostProfile.id },
            orderBy: { createdAt: 'desc' }
        });

        customerId = lastPlan?.stripeCustomerId;
        const customerAddress = {
            line1: hostProfile.street || "",
            city: hostProfile.city || "",
            postal_code: hostProfile.zipCode || "",
            country: hostProfile.country,
        };

        if (!customerId) {
            const customer = await stripe.customers.create({
                email: hostProfile.user.email,
                name: hostProfile.user.name,
                address: customerAddress,
                metadata: {
                    userId: (session.user as any).id,
                    hostId: hostProfile.id,
                }
            });
            customerId = customer.id;
        }else {
            await stripe.customers.update(customerId, {
                address: customerAddress,
            });
        }

        // 3. Create Subscription in Stripe
        const subscriptionOptions: any = {
            customer: customerId,
            items: [{ price: priceId }],
            currency: currency,
            payment_behavior: 'default_incomplete',
            payment_settings: { save_default_payment_method: 'on_subscription' },
            expand: ['latest_invoice.payment_intent'],
            metadata: {
                userId: (session.user as any).id,
                hostId: hostProfile.id,
            }
        };

        if (promoCodeId) {
            subscriptionOptions.promotion_code = promoCodeId;
        }

        const subscription = await stripe.subscriptions.create(subscriptionOptions);

        const invoice = subscription.latest_invoice as any;
        const paymentIntent = invoice.payment_intent;

        if (!paymentIntent) {
            throw new Error("Failed to create payment intent for subscription");
        }

        // 4. Create PENDING plan in DB
        // Fetch subscription details to know max sessions etc.
        const subDetails = await (prisma as any).subscription.findUnique({
            where: { id: (await (prisma as any).subscription.findFirst({ where: { OR: [{ stripePriceIdMonthly: priceId }, { stripePriceIdSemestral: priceId }, { stripePriceIdAnnual: priceId }] } }))?.id }
        });

        if (!subDetails) throw new Error("Subscription template not found");

        // CLEANUP: Delete any existing PENDING plans for this host from previous failed attempts
        await (prisma as any).subscriptionPlan.deleteMany({
            where: {
                hostId: hostProfile.id,
                status: "PENDING"
            }
        });

        // Fetch code string for DB record if promoCodeId was used
        let usedPromoCode = null;
        if (promoCodeId) {
            const pc = await (prisma as any).promoCode.findUnique({
                where: { stripePromotionCodeId: promoCodeId }
            });
            usedPromoCode = pc?.code;
        }



        // Sostituisci la riga incriminata con questa:
        const cleanPaidAmount = normalizeStripeAmount(paymentIntent.amount, paymentIntent.currency);

        await (prisma.subscriptionPlan as any).create({
            data: {
                hostId: hostProfile.id,
                subscriptionId: subDetails.id,
                stripeSubscriptionId: subscription.id,
                stripeCustomerId: customerId,
                stripeCheckoutSessionId: paymentIntent.id, // Linking with PaymentIntent ID for now
                startDate: new Date(),
                endDate: new Date(new Date().setMonth(new Date().getMonth() + 1)), // Default to 1 month, will be refined in 'complete'
                status: "PENDING",
                sessionsLeft: subDetails.maxSessionsPerMonth || 0,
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

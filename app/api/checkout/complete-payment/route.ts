import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { stripe } from "@/lib/stripe";
import { NextResponse } from "next/server";

export async function POST(req: Request) {
    try {
        const session = await getServerSession(authOptions);
        if (!session) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
        }

        const body = await req.json();
        const { subscriptionId } = body;

        if (!subscriptionId) {
            return NextResponse.json({ error: "Subscription ID is required" }, { status: 400 });
        }

        // 1. Check Stripe Subscription status
        const subscription = await stripe.subscriptions.retrieve(subscriptionId);
        
        if (subscription.status !== 'active' && subscription.status !== 'trialing') {
             return NextResponse.json({ error: `Subscription is not active (status: ${subscription.status})` }, { status: 400 });
        }

        // 2. Update DB
        // Determine interval to set endDate
        const interval = subscription.items.data[0].price.recurring?.interval;
        const endDate = new Date();
        if (interval === 'month') endDate.setMonth(endDate.getMonth() + 1);
        else if (interval === 'year') endDate.setFullYear(endDate.getFullYear() + 1);
        // Semestral? Usually Stripe API returns interval: month, interval_count: 6
        const intervalCount = subscription.items.data[0].price.recurring?.interval_count;
        if (intervalCount === 6) endDate.setMonth(endDate.getMonth() + 6);

        const updatedPlan = await (prisma.subscriptionPlan as any).update({
            where: { stripeSubscriptionId: subscriptionId },
            data: {
                status: "ACTIVE",
                endDate: endDate,
            }
        });

        // 3. Update the legacy subscriptionId on QuizHost and expire older plans
        const hostProfile = await (prisma.quizHost as any).findFirst({
            where: { userId: (session.user as any).id }
        });

        if (hostProfile) {
            // Expire all previous ACTIVE plans for this host (excluding the newly activated one)
            await (prisma.subscriptionPlan as any).updateMany({
                where: {
                    hostId: hostProfile.id,
                    status: 'ACTIVE',
                    stripeSubscriptionId: { not: subscriptionId }
                },
                data: {
                    status: 'EXPIRED'
                }
            });

            // Update host pointer
            await (prisma.quizHost as any).update({
                where: { id: hostProfile.id },
                data: { subscriptionId: updatedPlan.subscriptionId }
            });
        }

        return NextResponse.json({ success: true });

    } catch (error: any) {
        console.error("[Complete Payment Error]:", error);
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}

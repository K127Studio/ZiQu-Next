import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { stripe } from "@/lib/stripe";
import { NextResponse } from "next/server";
import { AuthenticatedUser } from "@/types";

export async function POST(req: Request) {
    try {
        const session = await getServerSession(authOptions);
        const user = session?.user as AuthenticatedUser | undefined;

        if (!user?.id) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
        }

        const body = await req.json();
        const { subscriptionId }: { subscriptionId: string } = body;

        if (!subscriptionId) {
            return NextResponse.json({ error: "Subscription ID is required" }, { status: 400 });
        }

        // 1. Check Stripe Subscription status
        const subscription = await stripe.subscriptions.retrieve(subscriptionId);

        if (subscription.status !== 'active' && subscription.status !== 'trialing') {
            return NextResponse.json({ 
                error: `Subscription is not active (status: ${subscription.status})` 
            }, { status: 400 });
        }

        // 2. Update DB - Determine interval to set endDate
        const price = subscription.items.data[0].price;
        const interval = price.recurring?.interval;
        const intervalCount = price.recurring?.interval_count;
        
        const endDate = new Date();

        if (interval === 'month') {
            if (intervalCount === 6) {
                endDate.setMonth(endDate.getMonth() + 6); // Semestrale
            } else {
                endDate.setMonth(endDate.getMonth() + 1); // Mensile
            }
        } else if (interval === 'year') {
            endDate.setFullYear(endDate.getFullYear() + 1); // Annuale
        }

        // Aggiornamento piano a ACTIVE
        const updatedPlan = await prisma.subscriptionPlan.update({
            where: { stripeSubscriptionId: subscriptionId },
            data: {
                status: "ACTIVE",
                endDate: endDate,
            }
        });

        // 3. Update QuizHost profile and expire older plans
        const hostProfile = await prisma.quizHost.findUnique({
            where: { userId: user.id }
        });

        if (hostProfile) {
            // Expire all previous ACTIVE plans for this host
            await prisma.subscriptionPlan.updateMany({
                where: {
                    hostId: hostProfile.id,
                    status: 'ACTIVE',
                    stripeSubscriptionId: { not: subscriptionId }
                },
                data: {
                    status: 'EXPIRED'
                }
            });

            // Update host current subscription pointer
            await prisma.quizHost.update({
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
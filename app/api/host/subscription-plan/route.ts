import { AuthenticatedUser, UserRole } from "@/types";
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { stripe } from "@/lib/stripe";

export async function GET(req: NextRequest) {
    try {
        const session = await getServerSession(authOptions);
        if (!session || (session.user as AuthenticatedUser).role !== UserRole.SUPERUSER) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
        }

        const { searchParams } = new URL(req.url);
        const hostId = searchParams.get("hostId");

        if (!hostId) {
            return NextResponse.json({ error: "No hostId provided" }, { status: 400 });
        }

        const plan = await prisma.subscriptionPlan.findFirst({
            where: {
                hostId,
                status: "ACTIVE"
            },
            orderBy: { createdAt: "desc" }
        });

        return NextResponse.json(plan || null);
    } catch (error) {
        console.error("[SubscriptionPlan GET Error]", error);
        return NextResponse.json({ error: "Internal error" }, { status: 500 });
    }
}

export async function POST(req: NextRequest) {
    try {
        const session = await getServerSession(authOptions);
        if (!session || (session.user as AuthenticatedUser).role !== UserRole.SUPERUSER) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
        }

        const body = await req.json();
        const {
            hostId,
            planId,
            subscriptionId,
            startDate,
            endDate,
            duration,
            transactionId,
            invoiceSent,
            paidAmount,
            discountCode,
            stripeSubscriptionId,
            stripeCustomerId,
            stripeCheckoutSessionId,
            currency,
            status,
            sessionsLeft // Explicitly passed from UI or null
        } = body;

        if (!hostId || !subscriptionId) {
            return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
        }

        // Fetch subscription to get default max sessions if not provided
        const subDetails = await prisma.subscription.findUnique({
            where: { id: subscriptionId }
        });

        const isFreePlan = subDetails?.name.toLowerCase() === 'free';
        const defaultSessions = isFreePlan ? 99 : (subDetails?.maxSessionsPerMonth || 0);

        const planData: any = {
            subscriptionId,
            startDate: startDate ? new Date(startDate) : new Date(),
            endDate: endDate ? new Date(endDate) : new Date(new Date().setFullYear(new Date().getFullYear() + 1)),
            duration,
            invoiceSent,
            status,
            sessionsLeft: sessionsLeft !== undefined ? sessionsLeft : defaultSessions
        };

        if (planId) {
            // Update existing plan - strictly exclude immutable fields
            await prisma.subscriptionPlan.update({
                where: { id: planId },
                data: planData
            });
        } else {
            // Create new plan - allow setting all fields for initial record
            await prisma.subscriptionPlan.create({
                data: {
                    hostId,
                    ...planData,
                    paidAmount,
                    currency,
                    discountCode,
                    transactionId,
                    stripeSubscriptionId,
                    stripeCustomerId,
                    stripeCheckoutSessionId
                }
            });
        }

        // Also update the legacy subscriptionId on the QuizHost
        await prisma.quizHost.update({
            where: { id: hostId },
            data: { subscriptionId }
        });

        return NextResponse.json({ success: true });
    } catch (error) {
        console.error("[SubscriptionPlan Update Error]", error);
        return NextResponse.json({ error: "Internal error" }, { status: 500 });
    }
}

export async function DELETE(req: NextRequest) {
    try {
        const session = await getServerSession(authOptions);
        if (!session || (session.user as AuthenticatedUser).role !== UserRole.SUPERUSER) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
        }

        const { searchParams } = new URL(req.url);
        const hostId = searchParams.get("hostId");

        if (!hostId) {
            return NextResponse.json({ error: "No hostId provided" }, { status: 400 });
        }

        const plan = await prisma.subscriptionPlan.findFirst({
            where: {
                hostId,
                status: "ACTIVE"
            },
            orderBy: { createdAt: "desc" }
        });

        if (!plan) {
            return NextResponse.json({ error: "No active plan found" }, { status: 404 });
        }

        // Cancel in Stripe if applicable
        if (plan.stripeSubscriptionId) {
            try {
                await stripe.subscriptions.cancel(plan.stripeSubscriptionId);
                console.log(`Cancelled Stripe subscription ${plan.stripeSubscriptionId}`);
            } catch (stripeErr: any) {
                console.error("Failed to cancel Stripe subscription:", stripeErr.message);
                // Continue with DB deletion even if Stripe fails, or maybe just log it
            }
        }

        // Delete the subscription plan record
        await prisma.subscriptionPlan.delete({
            where: { id: plan.id }
        });

        // Reset the host's legacy subscription status
        await prisma.quizHost.update({
            where: { id: hostId },
            data: { subscriptionId: null }
        });

        return NextResponse.json({ success: true });
    } catch (error) {
        console.error("[SubscriptionPlan Delete Error]", error);
        return NextResponse.json({ error: "Internal error" }, { status: 500 });
    }
}

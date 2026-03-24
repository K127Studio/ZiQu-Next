import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";

export async function GET(req: NextRequest) {
    try {
        const session = await getServerSession(authOptions);
        if (!session || (session.user as any).role !== "SUPERUSER") {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
        }

        const { searchParams } = new URL(req.url);
        const hostId = searchParams.get("hostId");

        if (!hostId) {
            return NextResponse.json({ error: "No hostId provided" }, { status: 400 });
        }

        const plan = await (prisma as any).subscriptionPlan.findFirst({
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
        if (!session || (session.user as any).role !== "SUPERUSER") {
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

        const planData = {
            subscriptionId,
            startDate: startDate ? new Date(startDate) : new Date(),
            endDate: endDate ? new Date(endDate) : new Date(new Date().setFullYear(new Date().getFullYear() + 1)),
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
            sessionsLeft: sessionsLeft !== undefined ? sessionsLeft : defaultSessions
        };

        if (planId) {
            // Update existing plan
            await (prisma as any).subscriptionPlan.update({
                where: { id: planId },
                data: planData
            });
        } else {
            // Create new plan
            await (prisma as any).subscriptionPlan.create({
                data: {
                    hostId,
                    ...planData
                }
            });
        }

        // Also update the legacy subscriptionId on the QuizHost
        await (prisma.quizHost as any).update({
            where: { id: hostId },
            data: { subscriptionId }
        });

        return NextResponse.json({ success: true });
    } catch (error) {
        console.error("[SubscriptionPlan Update Error]", error);
        return NextResponse.json({ error: "Internal error" }, { status: 500 });
    }
}

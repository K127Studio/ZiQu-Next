import { AuthenticatedUser, UserRole } from "@/types";
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { convertToUsd, cleanAmount } from "@/lib/currencies";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";

export async function GET(
    req: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const { id } = await params;
        const session = await getServerSession(authOptions);
        if (!session || (session.user as AuthenticatedUser).role !== UserRole.SUPERUSER) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
        }

        // 1. Get Promoter and their PromoCodes
        const promoter = await prisma.promoter.findUnique({
            where: { id },
            include: {
                promoCodes: {
                    include: {
                        discountRule: true
                    }
                }
            }
        });

        if (!promoter) {
            return NextResponse.json({ error: "Promoter not found" }, { status: 404 });
        }

        // 2. Get SubscriptionPlans that used any of this promoter's codes
        const promoCodeStrings = promoter.promoCodes.map((pc: any) => pc.code);

        const plans = await prisma.subscriptionPlan.findMany({
            where: {
                discountCode: { in: promoCodeStrings },
                status: { in: ["ACTIVE", "PAID"] } // Only consider successful transactions
            },
            select: {
                paidAmount: true,
                currency: true
            }
        });

        // 3. Calculate earnings
        // We assume commission is based on the paidAmount of the subscription plan
        const commissionRate = promoter.commissionRate || 0;
        let totalOwed = 0;

        plans.forEach((plan: any) => {
            const usdAmount = convertToUsd(plan.paidAmount, plan.currency || 'USD');
            const singleCommission = (usdAmount * commissionRate) / 100;
            totalOwed += cleanAmount(singleCommission, 'usd');
        });

        return NextResponse.json({
            promoCodes: promoter.promoCodes,
            totalOwed: totalOwed,
            plansCount: plans.length,
            createdAt: promoter.createdAt
        });

    } catch (error) {
        console.error("[Promoter Details GET Error]", error);
        return NextResponse.json({ error: "Internal error" }, { status: 500 });
    }
}

import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";

export async function GET(
    req: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const { id } = await params;
        const session = await getServerSession(authOptions);
        if (!session || (session.user as any).role !== "SUPERUSER") {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
        }

        // 1. Get Promoter and their PromoCodes
        const promoter = await (prisma.promoter as any).findUnique({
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
        
        const plans = await (prisma.subscriptionPlan as any).findMany({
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
            totalOwed += (plan.paidAmount * commissionRate) / 100;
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

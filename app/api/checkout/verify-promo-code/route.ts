import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";
import { PromoVerifyResponse } from "@/types/templates/checkout"; // Importiamo il contratto condiviso
import { AuthenticatedUser } from "@/types";

export async function POST(req: Request) {
    try {
        const session = await getServerSession(authOptions);
        
        // Tipizziamo l'errore per coerenza
        if (!session?.user) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
        }

        const user = session?.user as AuthenticatedUser | undefined;
        const userId = user?.id;

        if (!userId) {
            return NextResponse.json({ error: "User ID not found in session" }, { status: 400 });
        }

        const body = await req.json();
        const { code }: { code: string } = body;

        if (!code) {
            return NextResponse.json({ error: "Code is required" }, { status: 400 });
        }

        // 1. Find PromoCode in DB (Rimosso 'as any')
        const promoCode = await prisma.promoCode.findUnique({
            where: { 
                code: code.toUpperCase()
            },
            include: {
                discountRule: true
            }
        });

        // Check se esiste, se è attivo e se la regola è attiva
        if (!promoCode || !promoCode.active || !promoCode.discountRule.active) {
            return NextResponse.json({ error: "invalidCoupon" }, { status: 404 });
        }

        const now = new Date();

        // 2. Check PromoCode Expiry
        if (promoCode.expiresAt && new Date(promoCode.expiresAt) < now) {
            return NextResponse.json({ error: "invalidCoupon" }, { status: 400 });
        }

        // 3. Check DiscountRule Validity Window (durationInMonths)
        if (promoCode.discountRule.durationInMonths) {
            const ruleCreatedAt = new Date(promoCode.discountRule.createdAt);
            const ruleExpiryDate = new Date(ruleCreatedAt);
            ruleExpiryDate.setMonth(ruleExpiryDate.getMonth() + promoCode.discountRule.durationInMonths);

            if (now > ruleExpiryDate) {
                return NextResponse.json({ error: "invalidCoupon" }, { status: 400 });
            }
        }

        // 4. Check Max Redemptions (Successful transactions)
        if (promoCode.maxRedemptions) {
            const usageCount = await prisma.subscriptionPlan.count({
                where: {
                    discountCode: promoCode.code,
                    status: { not: "PENDING" }
                }
            });
            if (usageCount >= promoCode.maxRedemptions) {
                return NextResponse.json({ error: "invalidCoupon" }, { status: 400 });
            }
        }

        // 5. Check First Time Transaction
        if (promoCode.firstTimeTransaction) {
            const hostProfile = await prisma.quizHost.findUnique({
                where: { userId: userId }
            });

            if (!hostProfile) {
                return NextResponse.json({ error: "Host profile not found" }, { status: 404 });
            }

            const previousPlans = await prisma.subscriptionPlan.count({
                where: {
                    hostId: hostProfile.id,
                    status: { not: "PENDING" }
                }
            });

            if (previousPlans > 0) {
                return NextResponse.json({ error: "firstTimeOnlyError" }, { status: 400 });
            }
        }

        // 6. Success (Risposta mappata su PromoVerifyResponse)
        const responseData: PromoVerifyResponse = {
            stripePromotionCodeId: promoCode.stripePromotionCodeId,
            percentOff: promoCode.discountRule.percentOff,
            name: promoCode.discountRule.name
        };

        return NextResponse.json(responseData);

    } catch (error: any) {
        console.error("[Verify Promo Code Error]:", error);
        return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
    }
}
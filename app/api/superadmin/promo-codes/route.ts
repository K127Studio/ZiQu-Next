import { AuthenticatedUser, UserRole } from "@/types";
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { stripe } from "@/lib/stripe";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";

export async function GET(req: NextRequest) {
    try {
        const session = await getServerSession(authOptions);
        if (!session || (session.user as AuthenticatedUser).role !== UserRole.SUPERUSER) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
        }

        const { searchParams } = new URL(req.url);
        const q = searchParams.get("q") || "";

        const codes = await prisma.promoCode.findMany({
            where: q ? {
                OR: [
                    { code: { contains: q, mode: 'insensitive' } },
                    { promoter: { name: { contains: q, mode: 'insensitive' } } }
                ]
            } : {},
            include: {
                promoter: true,
                discountRule: true
            },
            orderBy: { createdAt: "desc" }
        });

        return NextResponse.json(codes);
    } catch (error) {
        console.error("[PromoCodes GET Error]", error);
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
        const { code, promoterId, discountRuleId, expiresAt, maxRedemptions, firstTimeTransaction } = body;

        if (!code || !promoterId || !discountRuleId) {
            return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
        }

        // 1. Get the Stripe Coupon ID from the DiscountRule
        const rule = await prisma.discountRule.findUnique({
            where: { id: discountRuleId }
        });

        if (!rule) {
            return NextResponse.json({ error: "Discount Rule not found" }, { status: 404 });
        }

        // 2. Create Stripe Promotion Code
        // Optional parameters for restrictions
        const restrictions: any = {};
        if (firstTimeTransaction) restrictions.first_time_transaction = true;

        const stripePromoCode = await stripe.promotionCodes.create({
            promotion: {
                type: 'coupon',
                coupon: rule.stripeCouponId,
            },
            code: code,
            expires_at: expiresAt ? Math.floor(new Date(expiresAt).getTime() / 1000) : undefined,
            max_redemptions: maxRedemptions ? parseInt(maxRedemptions) : undefined,
            restrictions: Object.keys(restrictions).length > 0 ? restrictions : undefined,
            metadata: {
                db_promoter_id: promoterId,
                db_discount_rule_id: discountRuleId
            }
        });

        // 3. Save to DB
        const promoCode = await prisma.promoCode.create({
            data: {
                stripePromotionCodeId: stripePromoCode.id,
                code,
                promoterId,
                discountRuleId,
                expiresAt: expiresAt ? new Date(expiresAt) : null,
                maxRedemptions: maxRedemptions ? parseInt(maxRedemptions) : null,
                firstTimeTransaction: !!firstTimeTransaction,
                active: true
            }
        });

        return NextResponse.json(promoCode);
    } catch (error: any) {
        console.error("[PromoCodes POST Error]", error);
        return NextResponse.json({ error: error.message || "Internal error" }, { status: 500 });
    }
}

export async function PUT(req: NextRequest) {
    try {
        const session = await getServerSession(authOptions);
        if (!session || (session.user as AuthenticatedUser).role !== UserRole.SUPERUSER) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
        }

        const body = await req.json();
        const { id, code, expiresAt, maxRedemptions, firstTimeTransaction, active } = body;

        if (!id) {
            return NextResponse.json({ error: "Missing promo code ID" }, { status: 400 });
        }

        // 1. Fetch current promo code
        const currentPromo = await prisma.promoCode.findUnique({
            where: { id },
            include: { discountRule: true }
        });

        if (!currentPromo) {
            return NextResponse.json({ error: "Promo code not found" }, { status: 404 });
        }

        // 2. Check if restricted fields changed (Stripe promotion codes are mostly immutable)
        const codeChanged = code !== currentPromo.code;
        const expiresChanged = (expiresAt ? new Date(expiresAt).getTime() : null) !== (currentPromo.expiresAt ? new Date(currentPromo.expiresAt).getTime() : null);
        const maxRedemptionsChanged = (maxRedemptions ? parseInt(maxRedemptions) : null) !== currentPromo.maxRedemptions;
        const firstTimeChanged = !!firstTimeTransaction !== currentPromo.firstTimeTransaction;

        let newStripeId = currentPromo.stripePromotionCodeId;

        if (codeChanged || expiresChanged || maxRedemptionsChanged || firstTimeChanged) {
            // Must recreate in Stripe
            // a. Deactivate old one
            try {
                await stripe.promotionCodes.update(currentPromo.stripePromotionCodeId, { active: false });
            } catch (err) {
                console.error("[Stripe Deactivate Old Code Error]", err);
            }

            // b. Create new one
            const restrictions: any = {};
            if (firstTimeTransaction) restrictions.first_time_transaction = true;

            const stripePromoCode = await stripe.promotionCodes.create({
                promotion: {
                    type: 'coupon',
                    coupon: currentPromo.discountRule.stripeCouponId,
                },
                code: code,
                expires_at: expiresAt ? Math.floor(new Date(expiresAt).getTime() / 1000) : undefined,
                max_redemptions: maxRedemptions ? parseInt(maxRedemptions) : undefined,
                restrictions: Object.keys(restrictions).length > 0 ? restrictions : undefined,
                metadata: {
                    db_promoter_id: currentPromo.promoterId,
                    db_discount_rule_id: currentPromo.discountRuleId,
                    recreated_from: currentPromo.stripePromotionCodeId
                }
            });
            newStripeId = stripePromoCode.id;
        } else if (active !== currentPromo.active) {
            // Only active status changed, just update Stripe
            await stripe.promotionCodes.update(currentPromo.stripePromotionCodeId, { active: !!active });
        }

        // 3. Update DB
        const updatedPromo = await prisma.promoCode.update({
            where: { id },
            data: {
                stripePromotionCodeId: newStripeId,
                code,
                expiresAt: expiresAt ? new Date(expiresAt) : null,
                maxRedemptions: maxRedemptions ? parseInt(maxRedemptions) : null,
                firstTimeTransaction: !!firstTimeTransaction,
                active: !!active
            }
        });

        return NextResponse.json(updatedPromo);
    } catch (error: any) {
        console.error("[PromoCodes PUT Error]", error);
        return NextResponse.json({ error: error.message || "Internal error" }, { status: 500 });
    }
}

export async function DELETE(req: NextRequest) {
    try {
        const session = await getServerSession(authOptions);
        if (!session || (session.user as AuthenticatedUser).role !== UserRole.SUPERUSER) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
        }

        const { searchParams } = new URL(req.url);
        const id = searchParams.get("id");

        if (!id) {
            return NextResponse.json({ error: "Missing promo code ID" }, { status: 400 });
        }

        const promoCode = await prisma.promoCode.findUnique({
            where: { id }
        });

        if (promoCode) {
            // Deactivate in Stripe
            try {
                await stripe.promotionCodes.update(promoCode.stripePromotionCodeId, {
                    active: false
                });
            } catch (error) {
                console.error("[Stripe Deactivate PromoCode Error]", error);
            }

            // Delete from DB
            await prisma.promoCode.delete({
                where: { id }
            });
        }

        return NextResponse.json({ success: true });
    } catch (error) {
        console.error("[PromoCodes DELETE Error]", error);
        return NextResponse.json({ error: "Internal error" }, { status: 500 });
    }
}

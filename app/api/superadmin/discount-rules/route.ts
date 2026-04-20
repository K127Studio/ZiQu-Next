import { AuthenticatedUser, UserRole, DiscountDuration } from "@/types";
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

        const rules = await prisma.discountRule.findMany({
            orderBy: { createdAt: "desc" }
        });

        return NextResponse.json(rules);
    } catch (error) {
        console.error("[DiscountRules GET Error]", error);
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
        const { name, percentOff, duration, durationInMonths } = body;

        if (!name || !percentOff || !duration) {
            return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
        }

        // 1. Create Stripe Coupon
        // Duration in Stripe must be lowercase: 'once', 'forever', 'repeating'
        const stripeCoupon = await stripe.coupons.create({
            name: name,
            percent_off: parseFloat(percentOff),
            duration: duration.toLowerCase() as 'once' | 'forever' | 'repeating',
            ...(duration === DiscountDuration.REPEATING ? { duration_in_months: parseInt(durationInMonths) } : {})
        });

        // 2. Save to DB
        const rule = await prisma.discountRule.create({
            data: {
                stripeCouponId: stripeCoupon.id,
                name,
                percentOff: parseFloat(percentOff),
                duration: duration as DiscountDuration,
                durationInMonths: duration === DiscountDuration.REPEATING ? parseInt(durationInMonths) : null,
                active: true
            }
        });

        return NextResponse.json(rule);
    } catch (error: any) {
        console.error("[DiscountRules POST Error]", error);
        return NextResponse.json({ error: error.message || "Internal error" }, { status: 500 });
    }
}

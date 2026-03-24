import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { stripe } from "@/lib/stripe";
import { NextResponse } from "next/server";

export async function POST(req: Request) {
    try {
        const session = await getServerSession(authOptions);
        if (!session) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
        }

        const { code } = await req.json();

        if (!code) {
             return NextResponse.json({ error: "Coupon code is required" }, { status: 400 });
        }

        try {
            const coupon = await stripe.coupons.retrieve(code);
            if (!coupon.valid) {
                return NextResponse.json({ error: "Invalid coupon" }, { status: 400 });
            }
            return NextResponse.json({ 
                id: coupon.id,
                percent_off: coupon.percent_off,
                amount_off: coupon.amount_off,
            });
        } catch (err: any) {
            return NextResponse.json({ error: "Coupon not found" }, { status: 404 });
        }

    } catch (error: any) {
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}

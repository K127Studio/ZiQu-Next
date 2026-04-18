import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getHostPartnerDiscounts } from "@/lib/partner-discounts";

export async function GET(req: Request) {
    try {
        const session = await getServerSession(authOptions);

        if (!session?.user || !(session.user as any).id) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
        }

        const userRole = (session.user as any).role;

        // 1. SuperAdmin: Get all discounts with search support
        if (userRole === "SUPERUSER") {
            const { searchParams } = new URL(req.url);
            const query = searchParams.get("q") || "";

            const p = prisma as any;
            const discounts = await p.partnerDiscount.findMany({
                where: query ? {
                    OR: [
                        { title: { contains: query, mode: 'insensitive' } },
                        { description: { contains: query, mode: 'insensitive' } }
                    ]
                } : {},
                orderBy: { createdAt: 'desc' }
            });

            // Map logo to URL if it exists (returning bool for list optimization)
            const data = discounts.map((d: any) => ({
                ...d,
                logo: !!d.logo
            }));

            return NextResponse.json(data);
        }

        // 2. Quiz Host: Get filtered discounts based on seniority
        const discountsResult = await getHostPartnerDiscounts((session.user as any).id);
        return NextResponse.json(discountsResult);

    } catch (error: any) {
        console.error("[PartnerDiscounts GET Error]:", error);
        return NextResponse.json({ error: error.message || "Internal Server Error" }, { status: 500 });
    }
}

export async function POST(req: Request) {
    try {
        const session = await getServerSession(authOptions);

        // Only SuperAdmins can create discounts
        if (!session || (session.user as any).role !== "SUPERUSER") {
            return NextResponse.json({ error: "Forbidden: SuperAdmin only" }, { status: 403 });
        }

        const formData = await req.formData();
        const title = formData.get("title") as string;
        const description = formData.get("description") as string;
        const discountCode = formData.get("discountCode") as string;
        const affiliateUrl = formData.get("affiliateUrl") as string;
        const requiredMonths = parseInt(formData.get("requiredMonths") as string || "0");
        const isActive = formData.get("isActive") === "true";
        const logoFile = formData.get("logo") as File | null;

        if (!title || !affiliateUrl || !description) {
            return NextResponse.json({ error: "Title, Affiliate URL and Description are required" }, { status: 400 });
        }

        let logoBuffer: Uint8Array | null = null;
        if (logoFile && logoFile.size > 0) {
            const bytes = await logoFile.arrayBuffer();
            logoBuffer = new Uint8Array(bytes);
        }

        const p = prisma as any;
        const newDiscount = await p.partnerDiscount.create({
            data: {
                title,
                description,
                discountCode,
                affiliateUrl,
                requiredMonths,
                isActive,
                logo: logoBuffer
            }
        });

        return NextResponse.json(newDiscount);
    } catch (error: any) {
        console.error("[PartnerDiscounts POST Error]:", error);
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}

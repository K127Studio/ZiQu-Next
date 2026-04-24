import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getHostPartnerDiscounts } from "@/lib/partner-discounts";

// 1. IL NOSTRO TIPO FRONTEND (Rimane così)
import { AuthenticatedUser, UserRole } from "@/types";
import { PartnerDiscount } from "@/types/templates/dashboard/partner-discounts";

// 2. IL TIPO DEL DATABASE (Lo importiamo assegnandogli un Alias!)
import { Prisma, PartnerDiscount as PrismaPartnerDiscount } from "@prisma/client";

export async function GET(req: Request) {
    try {
        const session = await getServerSession(authOptions);
        const user = session?.user as AuthenticatedUser | undefined;

        if (!user?.id) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
        }

        if (user.role === UserRole.SUPERUSER) {
            const { searchParams } = new URL(req.url);
            const query = searchParams.get("q")?.trim() || "";

            // 1. Leggiamo pagina e limite dall'URL (default: pagina 1, limite 12)
            const page = Number(searchParams.get("page")) || 1;
            const limit = Number(searchParams.get("limit")) || 12;
            const skip = (page - 1) * limit;

            let whereClause: Prisma.PartnerDiscountWhereInput = {};
            if (query) {
                whereClause = {
                    OR: [
                        { title: { contains: query, mode: 'insensitive' } },
                        { description: { contains: query, mode: 'insensitive' } }
                    ]
                };
            }

            // 2. Chiediamo a Prisma di fare sia il conteggio che l'estrazione paginata
            const [discounts, totalItems] = await Promise.all([
                prisma.partnerDiscount.findMany({
                    where: whereClause,
                    orderBy: { createdAt: 'desc' },
                    skip, // <-- Salta i record precedenti
                    take: limit // <-- Prende solo il limite richiesto
                }),
                prisma.partnerDiscount.count({ where: whereClause })
            ]);

            const data: PartnerDiscount[] = discounts.map((d: PrismaPartnerDiscount) => ({
                id: d.id,
                title: d.title,
                description: d.description,
                discountCode: d.discountCode,
                affiliateUrl: d.affiliateUrl,
                requiredMonths: d.requiredMonths,
                isActive: d.isActive,
                createdAt: d.createdAt,
                updatedAt: d.updatedAt,
                logo: !!d.logo
            }));

            // 3. Restituiamo un oggetto strutturato (non più un array piatto)
            return NextResponse.json({
                discounts: data,
                totalItems,
                totalPages: Math.ceil(totalItems / limit)
            });
        }

        const discountsResult = await getHostPartnerDiscounts(user.id);
        return NextResponse.json(discountsResult);

    } catch (error) {
        console.error("[PartnerDiscounts GET Error]:", error);
        return NextResponse.json({ error: error instanceof Error ? error.message : "Internal Server Error" }, { status: 500 });
    }
}

export async function POST(req: Request) {
    // ... il codice della POST rimane identico a prima ...
    try {
        const session = await getServerSession(authOptions);
        const user = session?.user as AuthenticatedUser | undefined;

        if (!user || user.role !== UserRole.SUPERUSER) {
            return NextResponse.json({ error: "Forbidden: SuperAdmin only" }, { status: 403 });
        }

        const formData = await req.formData();
        const title = formData.get("title") as string;
        const description = formData.get("description") as string;
        const discountCode = formData.get("discountCode") as string;
        const affiliateUrl = formData.get("affiliateUrl") as string;
        const requiredMonths = parseInt(formData.get("requiredMonths") as string || "0", 10);
        const isActive = formData.get("isActive") === "true";
        const logoFile = formData.get("logo") as File | null;

        if (!title || !affiliateUrl || !description) {
            return NextResponse.json({ error: "Title, Affiliate URL and Description are required" }, { status: 400 });
        }

        let logoBuffer: Buffer | null = null;
        if (logoFile && logoFile.size > 0) {
            const bytes = await logoFile.arrayBuffer();
            logoBuffer = Buffer.from(bytes);
        }

        const newDiscount = await prisma.partnerDiscount.create({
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

        const responseData: PartnerDiscount = {
            id: newDiscount.id,
            title: newDiscount.title,
            description: newDiscount.description,
            discountCode: newDiscount.discountCode,
            affiliateUrl: newDiscount.affiliateUrl,
            requiredMonths: newDiscount.requiredMonths,
            isActive: newDiscount.isActive,
            createdAt: newDiscount.createdAt,
            updatedAt: newDiscount.updatedAt,
            logo: !!newDiscount.logo
        };

        return NextResponse.json(responseData);

    } catch (error) {
        console.error("[PartnerDiscounts POST Error]:", error);
        return NextResponse.json({ error: error instanceof Error ? error.message : "Internal Server Error" }, { status: 500 });
    }
}
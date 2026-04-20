import { AuthenticatedUser, UserRole } from "@/types";
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";

export async function GET(req: NextRequest) {
    try {
        const session = await getServerSession(authOptions);
        if (!session || (session.user as AuthenticatedUser).role !== UserRole.SUPERUSER) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
        }

        const { searchParams } = new URL(req.url);
        const query = searchParams.get("q") || "";
        const active = searchParams.get("active");
        const page = parseInt(searchParams.get("page") || "1");
        const limit = parseInt(searchParams.get("limit") || "12");
        const skip = (page - 1) * limit;

        const where = {
            OR: [
                { name: { contains: query, mode: "insensitive" as const } },
                { email: { contains: query, mode: "insensitive" as const } }
            ],
            ...(active !== null ? { active: active === "true" } : {})
        };

        const [promoters, totalItems] = await Promise.all([
            prisma.promoter.findMany({
                where,
                skip,
                take: limit,
                orderBy: { createdAt: "desc" }
            }),
            prisma.promoter.count({ where })
        ]);

        return NextResponse.json({
            promoters,
            totalItems,
            totalPages: Math.ceil(totalItems / limit),
            currentPage: page
        });
    } catch (error) {
        console.error("[Promoters GET Error]", error);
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
        const { name, type, email, commissionRate, active } = body;

        if (!name || !type) {
            return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
        }

        const promoter = await prisma.promoter.create({
            data: {
                name,
                type,
                email,
                commissionRate: parseFloat(commissionRate) || 0,
                active: active ?? true
            }
        });

        return NextResponse.json(promoter);
    } catch (error) {
        console.error("[Promoters POST Error]", error);
        return NextResponse.json({ error: "Internal error" }, { status: 500 });
    }
}

export async function PUT(req: NextRequest) {
    try {
        const session = await getServerSession(authOptions);
        if (!session || (session.user as AuthenticatedUser).role !== UserRole.SUPERUSER) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
        }

        const body = await req.json();
        const { id, name, type, email, commissionRate, active } = body;

        if (!id) {
            return NextResponse.json({ error: "Missing promoter ID" }, { status: 400 });
        }

        const promoter = await prisma.promoter.update({
            where: { id },
            data: {
                name,
                type,
                email,
                commissionRate: parseFloat(commissionRate) || 0,
                active
            }
        });

        return NextResponse.json(promoter);
    } catch (error) {
        console.error("[Promoters PUT Error]", error);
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
        const id = searchParams.get("id");

        if (!id) {
            return NextResponse.json({ error: "Missing promoter ID" }, { status: 400 });
        }

        await prisma.promoter.delete({
            where: { id }
        });

        return NextResponse.json({ success: true });
    } catch (error) {
        console.error("[Promoters DELETE Error]", error);
        return NextResponse.json({ error: "Internal error" }, { status: 500 });
    }
}

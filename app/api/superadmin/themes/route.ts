import { AuthenticatedUser, UserRole } from "@/types";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { NextRequest, NextResponse } from "next/server";

export async function GET(req: NextRequest) {
    try {
        const session = await getServerSession(authOptions);
        if (!session || (session.user as AuthenticatedUser).role !== UserRole.SUPERUSER) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
        }

        const { searchParams } = new URL(req.url);
        const q = searchParams.get("q") || "";
        const limitParam = searchParams.get("limit");
        
        const where = q ? {
            name: { contains: q, mode: 'insensitive' as const }
        } : {};

        if (limitParam === 'all') {
            const allThemes = await prisma.theme.findMany({
                where,
                orderBy: { name: 'asc' },
                select: {
                    id: true,
                    name: true,
                    primaryColor: true,
                    secondaryColor: true
                }
            });
            return NextResponse.json({ themes: allThemes });
        }

        const page = parseInt(searchParams.get("page") || "1");
        const limit = parseInt(limitParam || "12");
        const skip = (page - 1) * limit;

        const [themes, totalItems] = await Promise.all([
            prisma.theme.findMany({
                where,
                orderBy: { createdAt: 'desc' },
                skip,
                take: limit
            }),
            prisma.theme.count({ where })
        ]);

        return NextResponse.json({
            themes,
            totalItems,
            totalPages: Math.ceil(totalItems / limit),
            currentPage: page
        });
    } catch (error) {
        console.error("[Themes SuperAdmin GET Error]", error);
        return NextResponse.json({ error: "Internal error" }, { status: 500 });
    }
}

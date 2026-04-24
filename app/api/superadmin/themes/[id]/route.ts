import { AuthenticatedUser, UserRole } from "@/types";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { NextRequest, NextResponse } from "next/server";

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    try {
        const session = await getServerSession(authOptions);
        if (!session || (session.user as AuthenticatedUser).role !== UserRole.SUPERUSER) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
        }

        const { id } = await params;
        const theme = await prisma.theme.findUnique({
            where: { id }
        });

        if (!theme) {
            return NextResponse.json({ error: "Theme not found" }, { status: 404 });
        }

        return NextResponse.json(theme);
    } catch (error) {
        console.error("[Theme SuperAdmin GET Error]", error);
        return NextResponse.json({ error: "Internal error" }, { status: 500 });
    }
}

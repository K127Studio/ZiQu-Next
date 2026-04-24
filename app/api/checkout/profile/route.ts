import { AuthenticatedUser } from "@/types";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { NextRequest, NextResponse } from "next/server";

export async function GET(req: NextRequest) {
    try {
        const session = await getServerSession(authOptions);
        if (!session) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
        }

        const userId = (session.user as AuthenticatedUser).id;

        const hostProfile = await prisma.quizHost.findUnique({
            where: { userId },
            include: {
                user: {
                    select: {
                        name: true,
                        email: true
                    }
                }
            }
        });

        if (!hostProfile) {
            return NextResponse.json({ error: "Profile not found" }, { status: 404 });
        }

        return NextResponse.json(hostProfile);
    } catch (error) {
        console.error("[Checkout Profile GET Error]", error);
        return NextResponse.json({ error: "Internal error" }, { status: 500 });
    }
}

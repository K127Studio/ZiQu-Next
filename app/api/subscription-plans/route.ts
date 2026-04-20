// app/api/subscription-plans/route.ts
import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { AuthenticatedUser, UserRole } from "@/types";

export async function GET(request: Request) {
    try {
        const session = await getServerSession(authOptions);
        const user = session?.user as AuthenticatedUser | undefined;

        if (!user?.id) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
        }

        // Estraiamo i parametri dalla query string (?hostId=...&status=...)
        const { searchParams } = new URL(request.url);
        const hostId = searchParams.get("hostId");
        const status = searchParams.get("status");

        // Costruiamo la clausola 'where' dinamicamente
        const whereClause: any = {};

        if (status) {
            whereClause.status = status;
        }

        if (hostId) {
            // Se viene richiesto un host specifico
            whereClause.hostId = hostId;
        } else {
            // Se NON viene passato un hostId, solo i SUPERUSER possono vedere tutti i piani
            if (user.role !== UserRole.SUPERUSER) {
                return NextResponse.json({ error: "Forbidden: hostId required" }, { status: 403 });
            }
        }

        // Recuperiamo i piani includendo i dettagli della Subscription (nome, limiti, ecc.)
        const plans = await prisma.subscriptionPlan.findMany({
            where: whereClause,
            include: {
                subscription: true,
            },
            orderBy: {
                createdAt: 'desc',
            },
        });

        return NextResponse.json(plans);

    } catch (error) {
        console.error("[Subscription Plans GET Error]:", error);
        return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
    }
}
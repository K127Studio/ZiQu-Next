import { AuthenticatedUser, UserRole } from "@/types";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { NextResponse as NextResp } from "next/server";

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
    try {
        const { id } = await params;
        const session = await getServerSession(authOptions);

        if (!session || (session.user as AuthenticatedUser).role !== UserRole.SUPERUSER) {
            return NextResp.json({ error: "Unauthorized" }, { status: 401 });
        }

        const data = await req.json();

        // ----------------------------------------------------
        // AGGIUNTA LA VALIDAZIONE BACKEND (Uguale al POST)
        // ----------------------------------------------------
        const errors: string[] = [];
        if (!data.name) errors.push("name");

        const isNumeric = (val: any) => val !== undefined && val !== null && val !== "" && !isNaN(Number(val));

        if (!isNumeric(data.maxQuizzes)) errors.push("maxQuizzes");
        if (!isNumeric(data.maxSessionsPerMonth)) errors.push("maxSessionsPerMonth");

        if (data.hasAiAssistant === undefined || data.hasAiAssistant === null) {
            errors.push("hasAiAssistant");
        }

        if (errors.length > 0) {
            return NextResp.json({
                error: "validationError",
                errors
            }, { status: 400 });
        }
        // ----------------------------------------------------

        const updatedSubscription = await prisma.subscription.update({
            where: { id },
            data: {
                name: data.name,
                stripePriceIdMonthly: data.stripePriceIdMonthly || null,
                stripePriceIdSemestral: data.stripePriceIdSemestral || null,
                stripePriceIdAnnual: data.stripePriceIdAnnual || null,
                maxQuizzes: data.maxQuizzes !== null ? parseInt(data.maxQuizzes, 10) : -1,
                maxSessionsPerMonth: data.maxSessionsPerMonth !== null ? parseInt(data.maxSessionsPerMonth, 10) : -1,
                hasAiAssistant: data.hasAiAssistant || false,
                themes: data.themeIds ? {
                    set: data.themeIds.map((id: string) => ({ id }))
                } : undefined
            }
        });

        return NextResp.json({ success: true, id: updatedSubscription.id });
    } catch (error: any) {
        console.error("[Subscription API Error]:", error);
        if (error.code === 'P2025') {
            return NextResp.json({ error: "Subscription not found." }, { status: 404 });
        }
        if (error.code === 'P2002') {
            return NextResp.json({ error: "A subscription with this name already exists." }, { status: 400 });
        }
        return NextResp.json({ error: error.message }, { status: 500 });
    }
}

export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
    try {
        const { id } = await params;
        const session = await getServerSession(authOptions);

        if (!session || (session.user as AuthenticatedUser).role !== UserRole.SUPERUSER) {
            return NextResp.json({ error: "Unauthorized" }, { status: 401 });
        }

        await prisma.subscription.delete({
            where: { id }
        });

        return NextResp.json({ success: true });
    } catch (error: any) {
        console.error("[Subscription DELETE Error]:", error);
        if (error.code === 'P2025') {
            return NextResp.json({ error: "Subscription not found." }, { status: 404 });
        }
        return NextResp.json({ error: "Failed to delete subscription." }, { status: 500 });
    }
}

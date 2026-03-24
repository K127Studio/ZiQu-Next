import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { NextResponse as NextResp } from "next/server";

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
    try {
        const { id } = await params;
        const session = await getServerSession(authOptions);

        if (!session || (session.user as any).role !== "SUPERUSER") {
            return NextResp.json({ error: "Unauthorized" }, { status: 401 });
        }

        const data = await req.json();

        const updatedSubscription = await prisma.subscription.update({
            where: { id },
            data: {
                name: data.name,
                stripePriceIdMonthly: data.stripePriceIdMonthly || null,
                stripePriceIdSemestral: data.stripePriceIdSemestral || null,
                stripePriceIdAnnual: data.stripePriceIdAnnual || null,
                maxQuizzes: data.maxQuizzes !== null ? data.maxQuizzes : null,
                maxSessionsPerMonth: data.maxSessionsPerMonth !== null ? data.maxSessionsPerMonth : null,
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

        if (!session || (session.user as any).role !== "SUPERUSER") {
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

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

        const formData = await req.formData();
        const name = formData.get("name") as string;
        const primaryColor = formData.get("primaryColor") as string;
        const secondaryColor = formData.get("secondaryColor") as string;
        const fontFamily = formData.get("fontFamily") as string;
        
        const bgImageFile = formData.get("bgImage") as File | null;
        const bgImageAction = formData.get("bgImageAction") as string;

        const soundtrackFile = formData.get("soundtrack") as File | null;
        const soundtrackAction = formData.get("soundtrackAction") as string;

        let bgImageBuffer: Buffer | null = null;
        if (bgImageAction === 'upload' && bgImageFile && bgImageFile.size > 0) {
            const bytes = await bgImageFile.arrayBuffer();
            bgImageBuffer = Buffer.from(bytes);
        }

        let soundtrackBuffer: Buffer | null = null;
        if (soundtrackAction === 'upload' && soundtrackFile && soundtrackFile.size > 0) {
            const bytes = await soundtrackFile.arrayBuffer();
            soundtrackBuffer = Buffer.from(bytes);
        }

        const existingTheme = await prisma.theme.findUnique({ where: { id } });
        if (!existingTheme) {
            return NextResp.json({ error: "Theme not found." }, { status: 404 });
        }

        const updateData: any = {
            name,
            primaryColor: primaryColor || null,
            secondaryColor: secondaryColor || null,
            fontFamily: fontFamily || null,
        };

        if (bgImageAction === 'delete') {
            updateData.bgImage = null;
            updateData.bgMediaType = null;
        } else if (bgImageAction === 'upload' && bgImageBuffer) {
            updateData.bgImage = bgImageBuffer;
            updateData.bgMediaType = bgImageFile?.type || null;
        }

        if (soundtrackAction === 'delete') {
            updateData.soundtrack = null;
            updateData.soundtrackName = null;
        } else if (soundtrackAction === 'upload' && soundtrackBuffer) {
            updateData.soundtrack = soundtrackBuffer;
            updateData.soundtrackName = soundtrackFile?.name || null;
        }

        const updatedTheme = await prisma.theme.update({
            where: { id },
            data: updateData
        });

        return NextResp.json({ success: true, id: updatedTheme.id });
    } catch (error: any) {
        console.error("[Theme API Error]:", error);
        if (error.code === 'P2002') {
            return NextResp.json({ error: "A theme with this name already exists." }, { status: 400 });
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

        await prisma.theme.delete({
            where: { id }
        });

        return NextResp.json({ success: true });
    } catch (error: any) {
        console.error("[Theme DELETE Error]:", error);
        if (error.code === 'P2025') {
            return NextResp.json({ error: "Theme not found." }, { status: 404 });
        }
        return NextResp.json({ error: "Failed to delete theme." }, { status: 500 });
    }
}


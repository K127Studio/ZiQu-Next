import { AuthenticatedUser, UserRole } from "@/types";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { NextResponse as NextResp } from "next/server";

export async function POST(req: Request) {
    try {
        const session = await getServerSession(authOptions);

        if (!session || (session.user as AuthenticatedUser).role !== UserRole.SUPERUSER) {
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

        // ----------------------------------------------------
        // BACKEND VALIDATION (Strict Double Check)
        // ----------------------------------------------------
        const errors: string[] = [];

        if (!name || name.trim().length < 3) errors.push("name");
        if (!primaryColor || primaryColor.trim().length < 4) errors.push("primaryColor");
        if (!secondaryColor || secondaryColor.trim().length < 4) errors.push("secondaryColor");
        if (!fontFamily || fontFamily.trim() === "") errors.push("fontFamily");

        // Background Media Check
        if (bgImageAction === 'upload') {
            if (!bgImageFile || bgImageFile.size === 0) {
                errors.push("bgImage");
            } else {
                const mime = bgImageFile.type.toLowerCase();
                const fileName = bgImageFile.name.toLowerCase();

                const isImage = mime.startsWith('image/') && (fileName.endsWith('.jpg') || fileName.endsWith('.jpeg') || fileName.endsWith('.png') || fileName.endsWith('.webp') || fileName.endsWith('.gif'));
                const isVideo = mime.startsWith('video/') && (fileName.endsWith('.mp4') || fileName.endsWith('.webm'));

                if (!isImage && !isVideo) errors.push("bgImage");
            }
        } else {
            // Un nuovo tema deve sempre avere un background
            errors.push("bgImage");
        }

        // Soundtrack Check (Se presente)
        if (soundtrackAction === 'upload' && soundtrackFile && soundtrackFile.size > 0) {
            const mime = soundtrackFile.type.toLowerCase();
            const fileName = soundtrackFile.name.toLowerCase();
            const isAudio = mime.startsWith('audio/') && (fileName.endsWith('.mp3') || fileName.endsWith('.wav') || fileName.endsWith('.mpeg') || fileName.endsWith('.m4a'));

            if (!isAudio) errors.push("soundtrack");
        }

        if (errors.length > 0) {
            return NextResp.json({ error: "validationError", errors }, { status: 400 });
        }
        // ----------------------------------------------------

        let bgImageBuffer: Uint8Array<ArrayBuffer> | null = null;
        if (bgImageAction === 'upload' && bgImageFile && bgImageFile.size > 0) {
            const bytes = await bgImageFile.arrayBuffer();
            bgImageBuffer = new Uint8Array(bytes.slice(0));
        }

        let soundtrackBuffer: Uint8Array<ArrayBuffer> | null = null;
        if (soundtrackAction === 'upload' && soundtrackFile && soundtrackFile.size > 0) {
            const bytes = await soundtrackFile.arrayBuffer();
            soundtrackBuffer = new Uint8Array(bytes.slice(0));
        }

        const newTheme = await prisma.theme.create({
            data: {
                name,
                primaryColor: primaryColor || null,
                secondaryColor: secondaryColor || null,
                fontFamily: fontFamily || null,
                bgImage: bgImageBuffer || undefined,
                bgMediaType: bgImageFile?.type || null,
                soundtrack: soundtrackBuffer || undefined,
                soundtrackName: soundtrackFile?.name || null
            }
        });

        return NextResp.json({ success: true, id: newTheme.id });
    } catch (error: any) {
        console.error("[Theme API Error]:", error);
        if (error.code === 'P2002') {
            return NextResp.json({ error: "A theme with this name already exists." }, { status: 400 });
        }
        return NextResp.json({ error: error.message }, { status: 500 });
    }
}
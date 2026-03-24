import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";

export async function GET(req: Request) {
    const { searchParams } = new URL(req.url);
    const themeId = searchParams.get('themeId');
    const type = searchParams.get('type');

    if (!themeId || !type) {
        return new NextResponse("Missing parameters", { status: 400 });
    }

    try {
        const theme = await prisma.theme.findUnique({
            where: { id: themeId },
            select: {
                bgImage: true,
                bgMediaType: true,
                soundtrack: true
            }
        });

        if (!theme) return new NextResponse("Not found", { status: 404 });

        let buffer: Buffer | null = null;
        let contentType = 'application/octet-stream';

        if (type === 'bgImage' && theme.bgImage) {
            buffer = theme.bgImage as unknown as Buffer;
            contentType = theme.bgMediaType || 'image/jpeg';
        } else if (type === 'soundtrack' && theme.soundtrack) {
            buffer = theme.soundtrack as unknown as Buffer;
            contentType = 'audio/mpeg';
        }

        if (!buffer) {
            return new NextResponse("Media not found", { status: 404 });
        }

        return new NextResponse(new Uint8Array(buffer), {
            headers: {
                'Content-Type': contentType,
                'Cache-Control': 'public, max-age=86400, immutable',
            },
        });
    } catch (e) {
        return new NextResponse("Internal error", { status: 500 });
    }
}

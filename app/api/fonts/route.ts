import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { NextRequest, NextResponse } from "next/server";
import { writeFile, readdir, mkdir } from "fs/promises";
import { existsSync } from "fs";
import path from "path";
import { AuthenticatedUser, UserRole } from "@/types"; // Importiamo i tipi globali

const FONTS_DIR = path.join(process.cwd(), "public", "fonts");

async function ensureFontsDir() {
    if (!existsSync(FONTS_DIR)) {
        await mkdir(FONTS_DIR, { recursive: true });
    }
}

// GET /api/fonts — list all uploaded OTF fonts
export async function GET() {
    try {
        await ensureFontsDir();
        const files = await readdir(FONTS_DIR);
        const fonts = files
            .filter(f => f.toLowerCase().endsWith(".otf"))
            .map(f => ({
                name: f.replace(/\.otf$/i, ""),
                filename: f,
                url: `/fonts/${f}`,
            }));
        return NextResponse.json({ fonts });
    } catch (error: any) {
        console.error("[Fonts GET Error]:", error);
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}

// POST /api/fonts — upload a new OTF font (SUPERUSER only)
export async function POST(req: NextRequest) {
    try {
        const session = await getServerSession(authOptions);
        // Usiamo AuthenticatedUser invece di any
        const user = session?.user as AuthenticatedUser | undefined;

        // Controllo del ruolo tipizzato con l'Enum UserRole
        if (!user || user.role !== UserRole.SUPERUSER) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
        }

        const formData = await req.formData();
        const file = formData.get("font") as File | null;

        if (!file) {
            return NextResponse.json({ error: "No file provided" }, { status: 400 });
        }

        if (!file.name.toLowerCase().endsWith(".otf")) {
            return NextResponse.json({ error: "Only OTF font files are supported" }, { status: 400 });
        }

        await ensureFontsDir();

        const bytes = await file.arrayBuffer();
        const buffer = Buffer.from(bytes);
        
        // Pulizia del nome file per evitare problemi di path traversal o caratteri strani
        const safeName = file.name.replace(/[^a-zA-Z0-9.\-_]/g, "_");
        const filePath = path.join(FONTS_DIR, safeName);

        await writeFile(filePath, buffer);

        return NextResponse.json({
            success: true,
            font: {
                name: safeName.replace(/\.otf$/i, ""),
                filename: safeName,
                url: `/fonts/${safeName}`,
            },
        });
    } catch (error: any) {
        console.error("[Fonts POST Error]:", error);
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}
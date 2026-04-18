import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";

export async function GET(req: Request) {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");

    if (!id) {
        return new NextResponse("Missing ID", { status: 400 });
    }

    const discount = await prisma.partnerDiscount.findUnique({
        where: { id },
        select: { logo: true }
    });

    if (!discount || !discount.logo) {
        return new NextResponse("Not Found", { status: 404 });
    }

    // Qui potremmo voler rilevare il mime type se lo avessimo salvato,
    // ma siccome è un logo partner, assumiamo PNG/JPG o simili.
    // Una versione più robusta salverebbe il mimeType nel DB.
    return new NextResponse(discount.logo, {
        headers: {
            "Content-Type": "image/png", // Fallback, browser di solito correggono
            "Cache-Control": "public, max-age=31536000, immutable"
        }
    });
}

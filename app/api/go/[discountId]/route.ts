import { NextResponse } from "next/server";
import { prisma as prismaBase } from "@/lib/prisma";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { headers } from "next/headers";

const prisma = prismaBase as any;

interface ExtendedUser {
  id: string;
  email?: string | null;
  name?: string | null;
  role?: string;
}

export async function GET(
  request: Request,
  { params }: { params: Promise<{ discountId: string }> } // Destrutturazione corretta
) {
  try {
    // 1. Attendi i parametri della rotta
    const { discountId } = await params;

    // 2. Controllo Sessione
    const session = await getServerSession(authOptions);
    const user = session?.user as ExtendedUser | undefined;
    if (!user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // 3. Trova l'host e lo sconto in parallelo (ottimizzazione)
    const [host, discount] = await Promise.all([
      prisma.quizHost.findUnique({ where: { userId: user.id } }),
      prisma.partnerDiscount.findUnique({ where: { id: discountId } })
    ]);

    if (!host) {
      return NextResponse.json({ error: "Host profile not found" }, { status: 404 });
    }

    if (!discount || !discount.isActive) {
      return NextResponse.json({ error: "Discount not found or inactive" }, { status: 404 });
    }

    // 4. Registra il click (senza bloccare il redirect se fallisce)
    const headersList = await headers();
    const userAgent = headersList.get('user-agent') || 'unknown';

    try {
      await prisma.discountClick.create({
        data: {
          discountId: discount.id,
          hostId: host.id,
          userAgent: userAgent,
        }
      });
    } catch (e) {
      console.error("Tracking error:", e);
    }

    // 5. Redirect al link affiliato
    return NextResponse.redirect(new URL(discount.affiliateUrl));

  } catch (error) {
    console.error("Global error:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
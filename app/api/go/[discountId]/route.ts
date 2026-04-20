import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma"; // Usa l'istanza tipizzata direttamente
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { headers } from "next/headers";
import { AuthenticatedUser } from "@/types"; // Importiamo il tipo centralizzato

export async function GET(
  request: Request,
  { params }: { params: Promise<{ discountId: string }> }
) {
  try {
    // 1. Attendi i parametri della rotta
    const { discountId } = await params;

    // 2. Controllo Sessione con AuthenticatedUser
    const session = await getServerSession(authOptions);
    const user = session?.user as AuthenticatedUser | undefined;

    if (!user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // 3. Trova l'host e lo sconto in parallelo
    // Rimosso 'as any', Prisma ora riconosce i modelli grazie ai tipi generati
    const [host, discount] = await Promise.all([
      prisma.quizHost.findUnique({ 
        where: { userId: user.id } 
      }),
      prisma.partnerDiscount.findUnique({ 
        where: { id: discountId } 
      })
    ]);

    if (!host) {
      return NextResponse.json({ error: "Host profile not found" }, { status: 404 });
    }

    if (!discount || !discount.isActive) {
      return NextResponse.json({ error: "Discount not found or inactive" }, { status: 404 });
    }

    // 4. Registra il click
    const headersList = await headers();
    const userAgent = headersList.get('user-agent') || 'unknown';

    try {
      await prisma.discountClick.create({
        data: {
          discountId: discount.id,
          hostId: host.id,
          userAgent: userAgent,
          // Se avevi ipAddress nello schema, lo prenderesti qui:
          // ipAddress: headersList.get('x-forwarded-for')?.split(',')[0] || 'unknown',
        }
      });
    } catch (e) {
      console.error("Tracking error:", e);
      // Non blocchiamo il redirect se il tracking fallisce
    }

    // 5. Redirect al link affiliato
    return NextResponse.redirect(new URL(discount.affiliateUrl));

  } catch (error) {
    console.error("Global error:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
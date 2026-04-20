import { AuthenticatedUser, UserRole } from "@/types";
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { stripe } from "@/lib/stripe";

export async function POST(req: NextRequest) {
    try {
        const session = await getServerSession(authOptions);
        
        if (!session) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
        }

        const user = (session.user as AuthenticatedUser);

        // Recuperiamo l'hostProfile usando la tua logica specifica
        const hostProfile = await prisma.quizHost.findUnique({
            where: { userId: user.id },
            include: {
                subscriptionPlans: {
                    where: { status: "ACTIVE" },
                    orderBy: { createdAt: "desc" },
                    take: 1,
                },
            }
        });

        // Estraiamo il customerId dal piano trovato tramite l'host
        const activePlan = hostProfile?.subscriptionPlans?.[0];
        const stripeCustomerId = activePlan?.stripeCustomerId;

        console.log("Stripe Customer ID trovato:", stripeCustomerId);

        if (!stripeCustomerId) {
            return NextResponse.json({ 
                error: "No Stripe Customer found for this host profile" 
            }, { status: 404 });
        }
        let returnurl = `${process.env.NEXT_PUBLIC_BASE_URL}/dashboard`;
   console.log(returnurl, 'returnurl')

        // Creazione della sessione del Portale di Stripe
        const portalSession = await stripe.billingPortal.sessions.create({
            customer: stripeCustomerId,
            return_url: returnurl,
        });

        return NextResponse.json({ url: portalSession.url });

    } catch (error) {
        console.error("[Stripe Portal Error]", error);
        return NextResponse.json({ error: "Internal error" }, { status: 500 });
    }
}
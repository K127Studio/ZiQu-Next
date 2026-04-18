import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { StripeLoginButton } from "./StripeLoginButton";

export async function StripePortalWrapper() {
    const session = await getServerSession(authOptions);
    const user = session?.user as any;

    // Se non è un Quiz Host, non renderizziamo nulla
    if (!user || user.role !== 'QUIZ_HOST') return null;

    try {
        // Usiamo la logica "deep include" che hai fornito per essere sicuri di trovare il piano
        const hostProfile = await (prisma.quizHost as any).findUnique({
            where: { userId: user.id },
            include: {
                subscriptionPlans: {
                    where: { status: "ACTIVE" },
                    orderBy: { createdAt: "desc" },
                    take: 1,
                },
            }
        });

        // Recuperiamo il customerId dal primo piano attivo trovato nell'array subscriptionPlans
        const activePlan = hostProfile?.subscriptionPlans?.[0];
        const stripeCustomerId = activePlan?.stripeCustomerId;

        // Se non abbiamo un ID cliente Stripe, usciamo silenziosamente
        if (!stripeCustomerId) {
            return null;
        }

        return (
            <StripeLoginButton
                hostId={user.id}
            />
        );
    } catch (error) {
        console.error("[StripePortalWrapper Error]", error);
        return null;
    }
}
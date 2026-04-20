// app/[locale]/plans/page.tsx
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { getCurrencyFromLocale, getCurrencyForHost } from '@/lib/currencies';
import PlansClient from "@/components/common/plans-client";
import { fetchInternal } from "@/lib/api-utils";
import { Subscription, AuthenticatedUser, QuizHost } from "@/types";

export default async function PlansPage({ params }: { params: Promise<{ locale: string }> }) {
    // 1. Risoluzione parametri e sessione
    const { locale } = await params;
    const session = await getServerSession(authOptions);
    const user = session?.user as AuthenticatedUser | undefined;

    let currency = getCurrencyFromLocale(locale);
    let activePlanId: string | null = null;

    // 2. Recupero dati Host tramite API interna (fetchInternal)
    if (user?.id) {
        // fetchInternal usa il tipo generico <QuizHost> per garantirti l'autocompletamento
        const hostProfile = await fetchInternal<QuizHost>(`/api/host/${user.id}`);

        if (hostProfile) {
            // Gestione valuta basata sul paese dell'host
            if (hostProfile.country) {
                currency = getCurrencyForHost(hostProfile.country, locale);
            }
            
            // Identificazione del piano attivo (se presente)
            if (hostProfile.subscriptionPlans && hostProfile.subscriptionPlans.length > 0) {
                // Cerchiamo il piano con status ACTIVE
                const activePlan = hostProfile.subscriptionPlans.find(
                    (p: any) => p.status === "ACTIVE"
                );
                if (activePlan) {
                    activePlanId = activePlan.subscriptionId;
                }
            }
        }
    }

    // 3. Recupero Sottoscrizioni tramite API interna filtrata per valuta
    // Questo sostituisce la query diretta a Prisma garantendo che i dati siano 
    // già formattati correttamente (stringhe/numeri) per il Client Component.
    const subscriptions = await fetchInternal<Subscription[]>(
        `/api/subscription?currency=${currency}`
    ) || [];

    // 4. Render del Client Component
    return (
        <PlansClient 
            initialSubscriptions={subscriptions}
            initialActivePlanId={activePlanId}
            resolvedCurrency={currency}
            session={session}
        />
    );
}
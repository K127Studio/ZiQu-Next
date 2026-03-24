import { SubscriptionForm } from '@/components/SubscriptionForm';
import { prisma } from '@/lib/prisma';
import { notFound } from 'next/navigation';

export default async function EditSubscriptionPage({ params }: { params: Promise<{ id: string }> }) {
    const { id } = await params;
    const subscription = await prisma.subscription.findUnique({
        where: { id },
        include: {
            themes: true
        }
    });

    if (!subscription) {
        notFound();
    }

    const allThemes = await prisma.theme.findMany({
        select: {
            id: true,
            name: true,
            primaryColor: true,
            secondaryColor: true
        },
        orderBy: {
            createdAt: 'desc'
        }
    });

    return (
        <SubscriptionForm
            mode="EDIT"
            themes={allThemes}
            initialData={{
                id: subscription.id,
                name: subscription.name,
                priceMonthly: subscription.priceMonthly,
                priceSemestral: subscription.priceSemestral,
                priceAnnual: subscription.priceAnnual,
                stripePriceIdMonthly: subscription.stripePriceIdMonthly,
                stripePriceIdSemestral: subscription.stripePriceIdSemestral,
                stripePriceIdAnnual: subscription.stripePriceIdAnnual,
                maxQuizzes: subscription.maxQuizzes,
                maxSessionsPerMonth: subscription.maxSessionsPerMonth,
                hasAiAssistant: subscription.hasAiAssistant,
                themeIds: subscription.themes.map(t => t.id)
            }}
        />
    );
}

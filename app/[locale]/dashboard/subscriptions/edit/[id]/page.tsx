import { SubscriptionForm } from '@/components/superadmin/subscriptions/SubscriptionForm';
import { notFound } from 'next/navigation';
import { fetchInternal } from '@/lib/api-utils';
import { Theme, Subscription } from '@/types';

export default async function EditSubscriptionPage({ params }: { params: Promise<{ id: string }> }) {
    const { id } = await params;
    
    const [subscription, themesData] = await Promise.all([
        fetchInternal<Subscription & { themes: Theme[] }>(`/api/superadmin/subscriptions/${id}`),
        fetchInternal<{ themes: Theme[] }>('/api/superadmin/themes?limit=all')
    ]);

    if (!subscription) {
        notFound();
    }

    const allThemes = (themesData?.themes || []).map(t => ({
        ...t,
        primaryColor: t.primaryColor ?? null,
        secondaryColor: t.secondaryColor ?? null
    }));

    return (
        <SubscriptionForm
            mode="EDIT"
            themes={allThemes}
            initialData={{
                id: subscription.id,
                name: subscription.name,
                stripePriceIdMonthly: subscription.stripePriceIdMonthly ?? null,
                stripePriceIdSemestral: subscription.stripePriceIdSemestral ?? null,
                stripePriceIdAnnual: subscription.stripePriceIdAnnual ?? null,
                maxQuizzes: subscription.maxQuizzes,
                maxSessionsPerMonth: subscription.maxSessionsPerMonth,
                hasAiAssistant: subscription.hasAiAssistant,
                themeIds: subscription.themes.map(t => t.id)
            }}
        />
    );
}

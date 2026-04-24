import { SubscriptionForm } from '@/components/superadmin/subscriptions/SubscriptionForm';
import { fetchInternal } from '@/lib/api-utils';
import { Theme } from '@/types';

export default async function CreateSubscriptionPage() {
    const data = await fetchInternal<{ themes: Theme[] }>('/api/superadmin/themes?limit=all');
    const themes = (data?.themes || []).map(t => ({
        ...t,
        primaryColor: t.primaryColor ?? null,
        secondaryColor: t.secondaryColor ?? null
    }));

    return <SubscriptionForm mode="CREATE" themes={themes} />;
}

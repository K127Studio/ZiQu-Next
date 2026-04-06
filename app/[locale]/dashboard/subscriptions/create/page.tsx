import { SubscriptionForm } from '@/components/superadmin/subscriptions/SubscriptionForm';
import { prisma } from '@/lib/prisma';

export default async function CreateSubscriptionPage() {
    const themes = await prisma.theme.findMany({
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

    return <SubscriptionForm mode="CREATE" themes={themes} />;
}

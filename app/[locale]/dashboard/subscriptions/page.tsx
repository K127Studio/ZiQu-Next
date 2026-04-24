import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
import { fetchInternal } from "@/lib/api-utils";
import { getTranslations } from "next-intl/server";
import { SubscriptionsClientWrapper } from "@/components/superadmin/subscriptions/SubscriptionsClientWrapper";
import { AuthenticatedUser, UserRole, Subscription } from "@/types";

export const dynamic = "force-dynamic";

interface SubscriptionsResponse {
    subscriptions: (Subscription & { stripePrices: { label: string; amount: number; currency: string }[] })[];
    totalItems: number;
    totalPages: number;
}

export default async function SubscriptionsPage({
    params,
    searchParams
}: {
    params: Promise<{ locale: string }>;
    searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
    const { locale } = await params;
    const resolvedSearchParams = await searchParams;
    const session = await getServerSession(authOptions);
    const t = await getTranslations('SuperAdmin');

    if (!session || (session.user as AuthenticatedUser).role !== UserRole.SUPERUSER) {
        redirect('/dashboard');
    }

    const page = Number(resolvedSearchParams.page) || 1;
    const limit = Number(resolvedSearchParams.limit) || 12;
    const q = typeof resolvedSearchParams.q === 'string' ? resolvedSearchParams.q.trim() : '';

    const query = new URLSearchParams({
        page: page.toString(),
        limit: limit.toString(),
        ...(q && { q })
    });

    const data = await fetchInternal<SubscriptionsResponse>(`/api/superadmin/subscriptions?${query.toString()}`, 86400);

    if (!data) {
        return <div className="p-10 text-center">Error loading subscriptions...</div>;
    }

    return (
        <div className="animate-in fade-in duration-700">
            <SubscriptionsClientWrapper
                initialSubscriptions={data.subscriptions}
                totalItems={data.totalItems}
                totalPages={data.totalPages}
                currentPage={page}
                currentLimit={limit}
                currentSearch={q}
                locale={locale}
            />
        </div>
    );
}

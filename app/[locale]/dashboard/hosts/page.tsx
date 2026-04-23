import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import DashboardTabHeading from "@/components/common/dashboard-tab-heading";
import { HostsClientWrapper } from "@/components/superadmin/hosts/HostsClientWrapper";
import { fetchInternal } from "@/lib/api-utils";
import { AuthenticatedUser, UserRole, QuizHost, Subscription } from "@/types";
import { QuizHostListItem } from "@/types/templates/dashboard/hosts";

export const dynamic = "force-dynamic";

interface AdminHostsResponse {
    hosts: QuizHostListItem[];
    totalItems: number;
    totalPages: number;
    subscriptions: Subscription[];
}

export default async function HostsPage({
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

    const user = session?.user as AuthenticatedUser | undefined;

    if (!user || user.role !== UserRole.SUPERUSER) {
        redirect('/dashboard');
    }

    const page = Number(resolvedSearchParams.page) || 1;
    const limit = Number(resolvedSearchParams.limit) || 12;
    const searchString = typeof resolvedSearchParams.q === 'string' ? resolvedSearchParams.q.trim() : '';

    // Chiamiamo l'API che fa tutto il lavoro di calcolo e database
    const query = new URLSearchParams({
        page: page.toString(),
        limit: limit.toString(),
        ...(searchString && { q: searchString })
    });

    const data: AdminHostsResponse | null = await fetchInternal<AdminHostsResponse>(`/api/superadmin/hosts?${query.toString()}`, 86400);

    if (!data) {
        return <div className="p-10 text-center">Error loading hosts...</div>;
    }

    return (
        <div className="space-y-10">
            <DashboardTabHeading
                title={t('hostsTitle')}
                subtitle={t('hostsSubtitle')}
                sticky={false}
            />

            <HostsClientWrapper
                initialHosts={data.hosts as QuizHostListItem[]}
                currentPage={page}
                totalPages={data.totalPages}
                totalItems={data.totalItems}
                currentLimit={limit}
                currentSearch={searchString}
                subscriptions={data.subscriptions}
            />
        </div>
    );
}
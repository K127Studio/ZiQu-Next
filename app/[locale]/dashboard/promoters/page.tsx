import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
import { fetchInternal } from "@/lib/api-utils";
import { getTranslations } from "next-intl/server";
import { PromotersClientWrapper } from "@/components/superadmin/promoters/PromotersClientWrapper";
import { AuthenticatedUser, UserRole, Promoter } from "@/types";

export const dynamic = "force-dynamic";

interface PromotersResponse {
    promoters: Promoter[];
    totalItems: number;
    totalPages: number;
}

export default async function PromotersPage({
    params,
    searchParams
}: {
    params: Promise<{ locale: string }>;
    searchParams: Promise<{ q?: string; page?: string; limit?: string }>;
}) {
    const { locale } = await params;
    const { q = "", page = "1", limit = "12" } = await searchParams;

    const session = await getServerSession(authOptions);
    const t = await getTranslations('Promoters');

    if (!session || (session.user as AuthenticatedUser).role !== UserRole.SUPERUSER) {
        redirect('/dashboard');
    }

    const currentPage = parseInt(page);
    const currentLimit = parseInt(limit);

    const query = new URLSearchParams({
        page: currentPage.toString(),
        limit: currentLimit.toString(),
        ...(q && { q })
    });

    const data = await fetchInternal<PromotersResponse>(`/api/superadmin/promoters?${query.toString()}`, 86400);

    if (!data) {
        return <div className="p-10 text-center">Error loading promoters...</div>;
    }

    return (
        <div className="animate-in fade-in duration-700">
            <PromotersClientWrapper
                initialPromoters={data.promoters}
                totalItems={data.totalItems}
                totalPages={data.totalPages}
                currentPage={currentPage}
                currentLimit={currentLimit}
                currentSearch={q}
                title={t('title')}
                subtitle={t('subtitle')}
            />
        </div>
    );
}

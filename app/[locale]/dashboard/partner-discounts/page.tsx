import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
import { PartnerDiscountsClientWrapper } from "@/components/superadmin/partner-discounts/PartnerDiscountsClientWrapper";
import { fetchInternal } from "@/lib/api-utils";
import { AuthenticatedUser, PartnerDiscount } from "@/types";

export const dynamic = "force-dynamic";

interface PartnerDiscountsResponse {
    discounts: PartnerDiscount[];
    totalItems: number;
    totalPages: number;
}

export default async function PartnerDiscountsAdminPage({
    params,
    searchParams
}: {
    params: Promise<{ locale: string }>;
    searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
    const { locale } = await params;
    const resolvedSearchParams = await searchParams;
    const session = await getServerSession(authOptions);

    const user = session?.user as AuthenticatedUser | undefined;

    if (!session || !user || user.role !== "SUPERUSER") {
        redirect('/dashboard');
    }

    const page = Number(resolvedSearchParams.page) || 1;
    const limit = Number(resolvedSearchParams.limit) || 12;
    const searchString = typeof resolvedSearchParams.q === 'string' ? resolvedSearchParams.q.trim() : '';

    const query = new URLSearchParams({
        page: page.toString(),
        limit: limit.toString(),
        ...(searchString && { q: searchString })
    });

    const data = await fetchInternal<PartnerDiscountsResponse>(`/api/superadmin/partner-discounts?${query.toString()}`, 86400);

    if (!data) {
        return <div className="p-10 text-center">Error loading partner discounts...</div>;
    }

    return (
        <div className="">
            <PartnerDiscountsClientWrapper
                initialDiscounts={data.discounts}
                currentPage={page}
                totalPages={data.totalPages}
                totalItems={data.totalItems}
                currentLimit={limit}
                currentSearch={searchString}
            />
        </div>
    );
}

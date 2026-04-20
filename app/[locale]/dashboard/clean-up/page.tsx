import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
import { fetchInternal } from "@/lib/api-utils";
import { CleanUpClientWrapper, StaleHost } from "@/components/superadmin/clean-up/CleanUpClientWrapper";

export const dynamic = "force-dynamic";

export default async function CleanUpPage({
    params
}: {
    params: Promise<{ locale: string }>;
}) {
    const { locale } = await params;
    const session = await getServerSession(authOptions);

    if (!session || (session.user as any).role !== "SUPERUSER") {
        redirect(`/${locale}/dashboard`);
    }

    // Fetch initial list of stale hosts from the API server-side
    const staleHosts = await fetchInternal<StaleHost[]>('/api/superadmin/clean-up', 0);

    return (
        <CleanUpClientWrapper initialHosts={staleHosts || []} />
    );
}

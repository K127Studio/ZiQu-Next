import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
import { fetchInternal } from "@/lib/api-utils";
import { getTranslations } from "next-intl/server";
import { ThemesClientWrapper } from "@/components/superadmin/themes/ThemesClientWrapper";
import { AuthenticatedUser, UserRole, Theme } from "@/types";

export const dynamic = "force-dynamic";

interface ThemesResponse {
    themes: (Theme & { hasBgImage: boolean; isVideo: boolean })[];
    totalItems: number;
    totalPages: number;
}

export default async function ThemesPage({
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

    const data = await fetchInternal<ThemesResponse>(`/api/superadmin/themes?${query.toString()}`, 86400);

    if (!data) {
        return <div className="p-10 text-center">Error loading themes...</div>;
    }

    const themes = data.themes.map(t => ({
        ...t,
        hasBgImage: t.hasBgImage,
        isVideo: t.isVideo,
        bgImage: undefined,
    }));

    return (
        <div className="animate-in fade-in duration-700">
            <ThemesClientWrapper
                initialThemes={themes as any}
                totalItems={data.totalItems}
                totalPages={data.totalPages}
                currentPage={page}
                currentLimit={limit}
                currentSearch={q}
            />
        </div>
    );
}

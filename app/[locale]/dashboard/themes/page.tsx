import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getTranslations } from "next-intl/server";
import { ThemesClientWrapper } from "@/components/superadmin/themes/ThemesClientWrapper";

export const dynamic = "force-dynamic";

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

    if (!session || (session.user as any).role !== "SUPERUSER") {
        redirect(`/${locale}/dashboard`);
    }

    const page = Number(resolvedSearchParams.page) || 1;
    const limit = Number(resolvedSearchParams.limit) || 12;
    const q = typeof resolvedSearchParams.q === 'string' ? resolvedSearchParams.q.trim() : '';
    const skip = (page - 1) * limit;

    const where = q ? {
        name: { contains: q, mode: 'insensitive' as const }
    } : {};

    const [themesRaw, totalItems] = await Promise.all([
        prisma.theme.findMany({
            where,
            orderBy: { createdAt: 'desc' },
            select: {
                id: true,
                name: true,
                primaryColor: true,
                secondaryColor: true,
                createdAt: true,
                bgImage: true,
                bgMediaType: true,
            },
            skip,
            take: limit
        }),
        prisma.theme.count({ where })
    ]);

    const themes = themesRaw.map(t => ({
        ...t,
        hasBgImage: !!t.bgImage,
        isVideo: t.bgMediaType?.startsWith('video/') || false,
        bgImage: undefined,
    }));

    return (
        <div className="animate-in fade-in duration-700">
            <ThemesClientWrapper 
                initialThemes={themes}
                totalItems={totalItems}
                totalPages={Math.ceil(totalItems / limit)}
                currentPage={page}
                currentLimit={limit}
                currentSearch={q}
            />
        </div>
    );
}

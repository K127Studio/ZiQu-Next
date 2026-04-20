import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { PromotionsClientWrapper } from "@/components/superadmin/promotions/PromotionsClientWrapper";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export default async function PromotionsPage({
    params,
    searchParams
}: {
    params: Promise<{ locale: string }>;
    searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
    const { locale } = await params;
    const resolvedSearchParams = await searchParams;
    const session = await getServerSession(authOptions);
    const t = await getTranslations('Promotions');

    if (!session || (session.user as any).role !== "SUPERUSER") {
        redirect(`/${locale}/dashboard`);
    }

    const page = Number(resolvedSearchParams.page) || 1;
    const limit = Number(resolvedSearchParams.limit) || 12;
    const q = typeof resolvedSearchParams.q === 'string' ? resolvedSearchParams.q.trim() : '';
    const skip = (page - 1) * limit;

    const where = q ? {
        OR: [
            { code: { contains: q, mode: 'insensitive' as const } },
            { promoter: { name: { contains: q, mode: 'insensitive' as const } } }
        ]
    } : {};

    const [promotions, totalItems] = await Promise.all([
        (prisma as any).promoCode.findMany({
            where,
            include: {
                promoter: true,
                discountRule: true
            },
            skip,
            take: limit,
            orderBy: { createdAt: "desc" }
        }),
        (prisma as any).promoCode.count({ where })
    ]);

    return (
        <div className="animate-in fade-in duration-700">
            <PromotionsClientWrapper 
                title={t('title')} 
                subtitle={t('subtitle')} 
                initialPromotions={JSON.parse(JSON.stringify(promotions))}
                totalItems={totalItems}
                totalPages={Math.ceil(totalItems / limit)}
                currentPage={page}
                currentLimit={limit}
                currentSearch={q}
            />
        </div>
    );
}

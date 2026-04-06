import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { PromotersClientWrapper } from "@/components/superadmin/promoters/PromotersClientWrapper";
import { prisma } from "@/lib/prisma";


export const dynamic = "force-dynamic";

interface PromotersPageProps {
    params: Promise<{ locale: string }>;
    searchParams: Promise<{ q?: string; page?: string; limit?: string }>;
}

export default async function PromotersPage({ 
    params,
    searchParams
}: PromotersPageProps) {
    const { locale } = await params;
    const { q = "", page = "1", limit = "12" } = await searchParams;
    
    const session = await getServerSession(authOptions);
    const t = await getTranslations('Promoters');

    if (!session || (session.user as any).role !== "SUPERUSER") {
        redirect(`/${locale}/dashboard`);
    }

    const currentPage = parseInt(page);
    const currentLimit = parseInt(limit);
    const skip = (currentPage - 1) * currentLimit;

    const where = {
        OR: [
            { name: { contains: q, mode: "insensitive" as const } },
            { email: { contains: q, mode: "insensitive" as const } }
        ]
    };

    const [promoters, totalItems] = await Promise.all([
        (prisma as any).promoter.findMany({
            where,
            skip,
            take: currentLimit,
            orderBy: { createdAt: "desc" }
        }),
        (prisma as any).promoter.count({ where })
    ]);

    return (
        <div className="animate-in fade-in duration-700">
            <PromotersClientWrapper 
                initialPromoters={JSON.parse(JSON.stringify(promoters))}
                totalItems={totalItems}
                totalPages={Math.ceil(totalItems / currentLimit)}
                currentPage={currentPage}
                currentLimit={currentLimit}
                currentSearch={q}
                title={t('title')}
                subtitle={t('subtitle')}
            />
        </div>
    );
}

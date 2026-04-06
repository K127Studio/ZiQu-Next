import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { PromotionsClientWrapper } from "@/components/superadmin/promotions/PromotionsClientWrapper";

export const dynamic = "force-dynamic";

export default async function PromotionsPage({ 
    params 
}: { 
    params: Promise<{ locale: string }> 
}) {
    const { locale } = await params;
    const session = await getServerSession(authOptions);
    const t = await getTranslations('Promotions');

    if (!session || (session.user as any).role !== "SUPERUSER") {
        redirect(`/${locale}/dashboard`);
    }

    return (
        <div className="animate-in fade-in duration-700">
            <PromotionsClientWrapper title={t('title')} subtitle={t('subtitle')} />
        </div>
    );
}

import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
import { PromotionFormFullPage } from "@/components/PromotionFormFullPage";

export const dynamic = "force-dynamic";

export default async function NewPromotionPage({ 
    params 
}: { 
    params: Promise<{ locale: string }> 
}) {
    const { locale } = await params;
    const session = await getServerSession(authOptions);

    if (!session || (session.user as any).role !== "SUPERUSER") {
        redirect(`/${locale}/dashboard`);
    }

    return <PromotionFormFullPage locale={locale} />;
}

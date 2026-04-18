import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { PartnerDiscountsClientWrapper } from "@/components/superadmin/partner-discounts/PartnerDiscountsClientWrapper";

export const dynamic = "force-dynamic";

export default async function PartnerDiscountsAdminPage({
    params
}: {
    params: Promise<{ locale: string }>
}) {
    const { locale } = await params;
    const session = await getServerSession(authOptions);

    if (!session || (session.user as any).role !== "SUPERUSER") {
        redirect(`/dashboard`);
    }

    // Qui non passiamo dati iniziali perché il wrapper fa fetch client-side con search/pagination
    return (
        <div className="">
            <PartnerDiscountsClientWrapper />
        </div>
    );
}

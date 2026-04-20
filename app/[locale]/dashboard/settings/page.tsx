import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
import { fetchInternal } from "@/lib/api-utils";
import { AuthenticatedUser, UserRole } from "@/types";
import { HostProfileWithRelations } from "@/types/templates/dashboard";
import { SettingsClientWrapper } from "@/components/host/settings/SettingsClientWrapper";

export const dynamic = "force-dynamic";

export default async function SettingsPage({ params }: { params: Promise<{ locale: string }> }) {
    const { locale } = await params;
    const session = await getServerSession(authOptions);

    if (!session || (session.user as AuthenticatedUser).role !== UserRole.QUIZ_HOST) {
        redirect(`/${locale}/sign-in`);
    }

    // Fetch profile data using fetchInternal
    const profile = await fetchInternal<HostProfileWithRelations>('/api/host/profile');

    return (
        <div className="animate-in fade-in duration-700">
            <SettingsClientWrapper initialProfile={profile} />
        </div>
    );
}

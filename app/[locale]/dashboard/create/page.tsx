import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
import { fetchInternal } from "@/lib/api-utils";
import { AuthenticatedUser, UserRole } from "@/types";
import { HostProfileWithRelations, ThemeSummary } from "@/types/templates/dashboard";
import { QuizForm } from "@/components/QuizForm";
import { QuizLimitModalWrapper } from "@/components/host/quizzes/QuizLimitModalWrapper";

export const dynamic = "force-dynamic";

export default async function CreateQuizPage({ params }: { params: Promise<{ locale: string }> }) {
    const { locale } = await params;
    const session = await getServerSession(authOptions);

    if (!session || (session.user as AuthenticatedUser).role !== UserRole.QUIZ_HOST) {
        redirect(`/${locale}/sign-in`);
    }

    // Fetch data using fetchInternal
    const [themes, profile] = await Promise.all([
        fetchInternal<ThemeSummary[]>('/api/host/themes'),
        fetchInternal<HostProfileWithRelations>('/api/host/profile')
    ]);

    const activePlan = profile?.subscriptionPlans?.[0];
    const current = profile?._count?.quizzes || 0;
    const max = activePlan?.subscription?.maxQuizzes ?? 0;
    
    // Check if limit is reached
    const isLimitReached = !activePlan || (max !== null && current >= max);

    return (
        <>
            <QuizForm 
                mode="CREATE" 
                availableThemes={themes || []} 
                currentPlanName={activePlan?.subscription?.name}
            />
            <QuizLimitModalWrapper 
                isOpen={isLimitReached} 
                currentCount={current} 
                maxCount={max || 0} 
            />
        </>
    );
}

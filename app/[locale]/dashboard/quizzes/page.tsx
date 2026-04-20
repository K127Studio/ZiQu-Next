import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { Plus } from 'lucide-react';
import { Button } from '@/components/common/button';
import DashboardTabHeading from '@/components/common/dashboard-tab-heading';
import { fetchInternal } from "@/lib/api-utils";
import { AuthenticatedUser, UserRole } from "@/types";
import { HostProfileWithRelations, QuizSummary } from "@/types/templates/dashboard";
import { QuizzesClientWrapper } from "@/components/host/quizzes/QuizzesClientWrapper";

export const dynamic = "force-dynamic";

export default async function MyQuizzesPage({ params }: { params: Promise<{ locale: string }> }) {
    const { locale } = await params;
    const session = await getServerSession(authOptions);
    
    if (!session || (session.user as AuthenticatedUser).role !== UserRole.QUIZ_HOST) {
        redirect(`/${locale}/sign-in`);
    }

    const user = session.user as AuthenticatedUser;
    const hostName = user.name?.toLowerCase().replace(/ /g, '-') || '';

    // Fetch data using fetchInternal
    const [quizzes, hostProfile] = await Promise.all([
        fetchInternal<QuizSummary[]>('/api/host/quizzes'),
        fetchInternal<HostProfileWithRelations>('/api/host/profile')
    ]);

    const t = await getTranslations('Quizzes');

    return (
        <div className="space-y-10">
            <DashboardTabHeading
                title={t('title')}
                subtitle={t('subtitle')}
                sticky={false}
            >
                <Button
                    href="/dashboard/create"
                    variant="primary"
                    size="md"
                    icon={<Plus size={18} />}
                >
                    {t('newQuiz')}
                </Button>
            </DashboardTabHeading>

            <QuizzesClientWrapper 
                initialQuizzes={quizzes || []} 
                hostProfile={hostProfile} 
                hostName={hostName}
            />
        </div>
    );
}

import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
import { fetchInternal } from "@/lib/api-utils";
import { AuthenticatedUser, UserRole, QuizWithQuestions } from "@/types";
import { ThemeSummary, HostProfileWithRelations } from "@/types/templates/dashboard";
import { QuizForm } from "@/components/QuizForm";
import { getTranslations } from "next-intl/server";

export const dynamic = "force-dynamic";

export default async function EditQuizPage({ params }: { params: Promise<{ id: string; locale: string }> }) {
    const { id, locale } = await params;
    const session = await getServerSession(authOptions);

    if (!session || (session.user as AuthenticatedUser).role !== UserRole.QUIZ_HOST) {
        redirect(`/${locale}/sign-in`);
    }

    const t = await getTranslations('Quizzes');

    // Fetch data using fetchInternal
    const [quiz, themes, profile] = await Promise.all([
        fetchInternal<QuizWithQuestions>(`/api/host/quizzes/${id}`),
        fetchInternal<ThemeSummary[]>('/api/host/themes'),
        fetchInternal<HostProfileWithRelations>('/api/host/profile')
    ]);

    if (!quiz) {
        return (
            <div className="flex flex-col items-center justify-center p-24 space-y-4">
                <h2 className="text-xl font-bold text-slate-900 uppercase">{t('quizNotFound')}</h2>
            </div>
        );
    }

    if (quiz.isSample) {
        return (
            <div className="flex flex-col items-center justify-center p-24 space-y-6 text-center">
                <div className="w-16 h-16 bg-custom-yellow/20 rounded-full flex items-center justify-center border border-custom-yellow/50">
                    <span className="text-2xl">🔒</span>
                </div>
                <div className="space-y-2">
                    <h2 className="text-2xl font-black text-custom-dark dark:text-custom-cream uppercase tracking-tight">Read Only Quiz</h2>
                    <p className="text-sm font-bold text-custom-dark/40 dark:text-custom-cream/40 uppercase tracking-widest max-w-sm">
                        Sample quizzes are globally protected. You can launch them but not modify them.
                    </p>
                </div>
                {/* Back button using a simpler form as it's a server component */}
                <a 
                    href={`/${locale}/dashboard/quizzes`}
                    className="bg-custom-dark text-white dark:bg-custom-cream dark:text-custom-dark px-6 py-2 rounded-xl font-bold uppercase text-xs tracking-widest hover:opacity-80 transition-all"
                >
                    Go Back
                </a>
            </div>
        );
    }

    return (
        <QuizForm
            mode="EDIT"
            availableThemes={themes || []}
            currentPlanName={profile?.subscriptionPlans?.[0]?.subscription?.name}
            initialData={{
                id: quiz.id,
                title: quiz.title,
                themeId: quiz.themeId || '',
                questionDuration: quiz.questionDuration || 60,
                questions: quiz.questions as any[] // QuizForm will handle mapping
            }}
        />
    );
}

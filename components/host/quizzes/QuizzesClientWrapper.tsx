'use client';

import { useState } from 'react';
import {
    Gamepad2,
    Calendar,
    Clock,
    Eye,
    Pencil,
    Trash2,
    Play,
} from 'lucide-react';
import { useTranslations } from 'next-intl';
import { Link, useRouter } from '@/lib/navigation';
import { ConfirmationModal } from '@/components/ConfirmationModal';
import { SessionLimitModal } from '@/components/SessionLimitModal';
import { Card, CardBody, CardFooter } from '@/components/common/card';
import { Button } from '@/components/common/button';
import { QuizSummary, HostProfileWithRelations } from '@/types/templates/dashboard';

interface QuizzesClientWrapperProps {
    initialQuizzes: QuizSummary[];
    hostProfile: HostProfileWithRelations | null;
    hostName: string;
}

export function QuizzesClientWrapper({ initialQuizzes, hostProfile, hostName }: QuizzesClientWrapperProps) {
    const [quizzes, setQuizzes] = useState<QuizSummary[]>(initialQuizzes);
    const [deleteModal, setDeleteModal] = useState<{ isOpen: boolean; quizId: string | null; quizTitle: string }>({
        isOpen: false,
        quizId: null,
        quizTitle: ''
    });
    const [isDeleting, setIsDeleting] = useState(false);
    const [sessionLimitModalOpen, setSessionLimitModalOpen] = useState(false);

    const router = useRouter();
    const t = useTranslations('Quizzes');
    const tCommon = useTranslations('Common');
    const tRoot = useTranslations();

    const handleDelete = async () => {
        if (!deleteModal.quizId) return;
        setIsDeleting(true);

        try {
            const res = await fetch(`/api/host/quizzes/${deleteModal.quizId}`, {
                method: 'DELETE',
            });

            if (res.ok) {
                setQuizzes(quizzes.filter(q => q.id !== deleteModal.quizId));
                setDeleteModal({ isOpen: false, quizId: null, quizTitle: '' });
            } else {
                alert(tCommon('errorDeletion'));
            }
        } catch (err) {
            console.error(err);
            alert(tCommon('errorConnection'));
        } finally {
            setIsDeleting(false);
        }
    };

    const handleLaunch = (e: React.MouseEvent, launchUrl: string, isPreview: boolean = false) => {
        e.preventDefault();
        e.stopPropagation();

        if (isPreview) {
            router.push(launchUrl as any);
            return;
        }

        const activePlan = hostProfile?.subscriptionPlans?.[0];
        if (activePlan && activePlan.sessionsLeft <= 0) {
            setSessionLimitModalOpen(true);
        } else {
            router.push(launchUrl as any);
        }
    };

    return (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {quizzes.map((quiz) => {
                const isSample = quiz.isSample;
                let quizSlug = quiz.title.toLowerCase().replace(/ /g, '-');

                if (isSample) {
                    if (quiz.title === 'Samples.quiz1.title') quizSlug = 'incredible-india';
                    else if (quiz.title === 'Samples.quiz2.title') quizSlug = 'animal-wonders';
                    else if (quiz.title === 'Samples.quiz3.title') quizSlug = 'global-cuisine';
                }

                const hostForUrl = quiz.isSample ? 'ziqu-quiz-sample' : hostName;
                const launchUrl = `/${hostForUrl}/${quizSlug}?fresh=true`;
                const previewUrl = `/${hostForUrl}/${quizSlug}?fresh=true&preview=true`;
                const displayedTitle = isSample ? tRoot(quiz.title) : quiz.title;

                return (
                    <Card
                        key={quiz.id}
                        hoverable
                        className="group flex flex-col overflow-hidden relative"
                    >
                        {/* OVERLAY GRADIENT PER SAMPLE */}
                        {isSample && (
                            <div className="absolute inset-0 pointer-events-none z-0 select-none">
                                {/* Sfumatura che parte da destra e chiude in basso a destra */}
                                <div className="absolute inset-0 bg-linear-to-br from-transparent from-20% via-custom-cyan/20 to-custom-pink/25" />
                                {/* Rinforzo sul bordo inferiore per l'effetto "chiusura" */}
                                <div className="absolute inset-x-0 bottom-0 h-12 bg-linear-to-t from-custom-purple/20 to-transparent" />
                            </div>
                        )}

                        <CardBody className="p-5 flex flex-col gap-5 relative z-10">
                            {/* HEADER: Titolo a sx, Badge/Azioni a dx */}
                            <div className="flex items-start justify-between gap-4">
                                <h3 className="text-xl font-black text-custom-dark dark:text-custom-cream uppercase truncate transition-colors flex-1">
                                    {displayedTitle}
                                </h3>

                                <div className="flex flex-col items-end gap-2 shrink-0">
                                    {isSample && (
                                        <div className="bg-custom-yellow text-custom-dark text-[9px] font-black px-2 py-0.5 rounded uppercase tracking-widest shadow-sm">
                                            {t('sample')}
                                        </div>
                                    )}

                                    {!isSample && (
                                        <div className="flex gap-1">
                                            <Button
                                                href={`/dashboard/quizzes/${quiz.id}` as any}
                                                variant="ghost"
                                                size="xs"
                                                icon={<Pencil size={16} />}
                                                className="bg-custom-dark/5 dark:bg-custom-cream/5 text-custom-dark/40 dark:text-custom-cream/40 hover:text-custom-yellow"
                                            />
                                            <Button
                                                variant="ghost"
                                                size="xs"
                                                onClick={(e) => {
                                                    e.preventDefault();
                                                    e.stopPropagation();
                                                    setDeleteModal({ isOpen: true, quizId: quiz.id, quizTitle: quiz.title });
                                                }}
                                                icon={<Trash2 size={16} />}
                                                className="bg-custom-dark/5 dark:bg-custom-cream/5 text-custom-dark/40 dark:text-custom-cream/40 hover:text-red-600"
                                            />
                                        </div>
                                    )}
                                </div>
                            </div>

                            {/* INFO VERTICALI */}
                            <div className="flex flex-col gap-2 text-sm text-custom-dark/80 dark:text-custom-cream/80">
                                <div className="flex items-center gap-2">
                                    <Gamepad2 size={14} className="text-custom-purple" />
                                    <span>{quiz._count?.questions || 0} {t('questions')}</span>
                                </div>
                                <div className="flex items-center gap-2">
                                    <Clock size={14} className='text-custom-pink' />
                                    <span>{quiz.questionDuration} {t('questionDuration')}</span>
                                </div>
                                <div className="flex items-center gap-2">
                                    <Calendar size={14} className='text-custom-cyan' />
                                    <span>{new Date(quiz.createdAt).toLocaleDateString()}</span>
                                </div>
                            </div>
                        </CardBody>

                        {/* ACTION */}
                        <CardFooter className="px-5 py-4 mt-auto w-full flex flex-col gap-2 relative z-10">
                            {!isSample && (
                                <Button
                                    href={previewUrl as any}
                                    onClick={(e) => handleLaunch(e, previewUrl, true)}
                                    variant="outline"
                                    size="md"
                                    fullWidth
                                    icon={<Eye size={16} />}
                                >
                                    {t('preview')}
                                </Button>
                            )}
                            <Button
                                href={launchUrl as any}
                                onClick={(e) => handleLaunch(e, launchUrl)}
                                variant="success"
                                size="md"
                                fullWidth
                                icon={<Play size={16} />}
                            >
                                {t('launch')}
                            </Button>
                        </CardFooter>
                    </Card>
                );
            })}

            {quizzes.length === 0 && (
                <div className="col-span-full py-24 bg-white dark:bg-custom-dark border border-custom-dark/10 dark:border-custom-cream/10 rounded-4xl flex flex-col items-center justify-center text-custom-dark/40 text-center px-6 transition-colors">
                    <Gamepad2 size={64} className="mb-4 opacity-10" />
                    <h3 className="text-xl font-black text-custom-dark dark:text-custom-cream uppercase mb-2">{t('noQuizzes')}</h3>
                    <p className="max-w-xs font-medium italic mb-8 text-custom-dark/60 dark:text-custom-cream/60">{t('noQuizzesSubtitle')}</p>
                    <Link
                        href="/dashboard/create"
                        className="text-custom-purple dark:text-custom-cyan font-bold uppercase text-xs tracking-widest border-2 border-custom-purple/20 dark:border-custom-cyan/20 px-8 py-3 rounded-xl hover:bg-custom-purple/10 dark:hover:bg-custom-cyan/10 transition-all"
                    >
                        {t('startNow')}
                    </Link>
                </div>
            )}

            {/* Deletion Modal */}
            <ConfirmationModal
                isOpen={deleteModal.isOpen}
                onClose={() => setDeleteModal({ ...deleteModal, isOpen: false })}
                onConfirm={handleDelete}
                title={t('deleteTitle')}
                message={t('deleteConfirm', { title: deleteModal.quizTitle })}
                confirmLabel={t('confirmDelete')}
                cancelLabel={t('cancel')}
                loadingLabel={tCommon('loading')}
                isLoading={isDeleting}
            />

            {hostProfile?.subscriptionPlans?.[0] && (
                <SessionLimitModal
                    isOpen={sessionLimitModalOpen}
                    onClose={() => setSessionLimitModalOpen(false)}
                    currentCount={(hostProfile.subscriptionPlans[0].subscription?.maxSessionsPerMonth || 0) - hostProfile.subscriptionPlans[0].sessionsLeft}
                    maxCount={hostProfile.subscriptionPlans[0].subscription?.maxSessionsPerMonth || 0}
                />
            )}
        </div>
    );
}

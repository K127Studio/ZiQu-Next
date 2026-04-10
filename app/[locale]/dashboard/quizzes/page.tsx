'use client';

import { useEffect, useState } from 'react';
import { useSession } from 'next-auth/react';
import {
    Plus,
    Gamepad2,
    Calendar,
    Pencil,
    Trash2,
    Play,
    Loader2
} from 'lucide-react';
import { useTranslations } from 'next-intl';
import { Link, useRouter } from '@/lib/navigation';
import { ConfirmationModal } from '@/components/ConfirmationModal';
import { SessionLimitModal } from '@/components/SessionLimitModal';
import { Card, CardHeader, CardBody, CardFooter } from '@/components/common/card';
import { Button } from '@/components/common/button';

export default function MyQuizzesPage() {
    const { data: session } = useSession();
    const [quizzes, setQuizzes] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [deleteModal, setDeleteModal] = useState<{ isOpen: boolean; quizId: string | null; quizTitle: string }>({
        isOpen: false,
        quizId: null,
        quizTitle: ''
    });
    const [isDeleting, setIsDeleting] = useState(false);
    const [hostProfile, setHostProfile] = useState<any>(null);
    const [sessionLimitModalOpen, setSessionLimitModalOpen] = useState(false);
    const router = useRouter();
    const t = useTranslations('Quizzes');
    const commonT = useTranslations('Common');

    const hostName = (session?.user as any)?.name?.toLowerCase().replace(/ /g, '-') || '';

    const fetchQuizzes = () => {
        setLoading(true);
        fetch('/api/host/quizzes')
            .then(res => res.json())
            .then(data => {
                setQuizzes(Array.isArray(data) ? data : []);
                setLoading(false);
            })
            .catch(() => setLoading(false));
    };

    useEffect(() => {
        fetchQuizzes();

        fetch('/api/host/profile')
            .then(res => res.json())
            .then(data => setHostProfile(data))
            .catch(err => console.error('Error fetching host profile:', err));
    }, []);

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
                alert(commonT('errorDeletion'));
            }
        } catch (err) {
            console.error(err);
            alert(commonT('errorConnection'));
        } finally {
            setIsDeleting(false);
        }
    };

    const handleLaunch = (e: React.MouseEvent, launchUrl: string) => {
        e.preventDefault();
        e.stopPropagation();

        const activePlan = hostProfile?.subscriptionPlans?.[0];
        if (activePlan && activePlan.sessionsLeft <= 0) {
            setSessionLimitModalOpen(true);
        } else {
            router.push(launchUrl as any);
        }
    };

    if (loading) {
        return (
            <div className="flex items-center justify-center p-24">
                <Loader2 className="animate-spin text-custom-purple" size={48} />
            </div>
        );
    }

    return (
        <div className="space-y-10">
            <div className="flex justify-between items-end">
                <div>
                    <h1 className="text-4xl font-black text-custom-dark dark:text-custom-cream uppercase tracking-tight transition-colors">{t('title')}</h1>
                    <p className="text-custom-dark/60 dark:text-custom-cream/60 font-medium italic transition-colors">{t('subtitle')}</p>
                </div>
                <Button
                    href="/dashboard/create"
                    variant="primary"
                    size="md"
                    icon={<Plus size={18} />}
                >
                    {t('newQuiz')}
                </Button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {quizzes.map((quiz) => {
                    const quizSlug = quiz.title.toLowerCase().replace(/ /g, '-');
                    const launchUrl = `/${hostName}/${quizSlug}?fresh=true`;

                    return (
                        <Card
                            key={quiz.id}
                            hoverable
                            className="group flex flex-col h-full border-b-4 border-b-transparent hover:border-b-custom-purple"
                        >
                            {/* HERO GRADIENT (Top) */}
                            <div className="h-32 relative overflow-hidden flex items-center justify-center text-custom-dark/20 dark:text-custom-cream/20 bg-linear-to-br from-custom-cyan/80 via-custom-purple/80 to-custom-pink/80 after:content-[''] after:absolute after:inset-0 after:bg-custom-yellow/20 after:mix-blend-lighten dark:bg-linear-to-br dark:from-custom-cyan/60 dark:via-custom-purple/60 dark:to-custom-pink/60 dark:after:bg-custom-yellow/30 dark:after:mix-blend-soft-light">
                                <Gamepad2 size={40} />

                                <div className="absolute top-4 right-4 flex gap-2">
                                    <Button
                                        variant="ghost"
                                        size="xs"
                                        onClick={(e) => {
                                            e.preventDefault();
                                            e.stopPropagation();
                                            setDeleteModal({ isOpen: true, quizId: quiz.id, quizTitle: quiz.title });
                                        }}
                                        icon={<Trash2 size={16} />}
                                        className="bg-custom-cream/90 dark:bg-custom-dark/90 backdrop-blur shadow-sm text-custom-dark/40 dark:text-custom-cream/40 hover:text-red-600 dark:hover:text-red-400 hover:bg-white dark:hover:bg-custom-dark"
                                    />
                                </div>
                            </div>

                            {/* MAIN CONTENT */}
                            <CardBody className="flex-1 flex flex-col gap-4 -me-2">
                                <div className="flex items-center justify-between gap-4">
                                    <h3 className="text-xl font-black text-custom-dark dark:text-custom-cream uppercase truncate transition-colors">
                                        {quiz.title}
                                    </h3>
                                    <Button
                                        href={`/dashboard/quizzes/${quiz.id}` as any}
                                        variant="ghost"
                                        size="xs"
                                        icon={<Pencil size={16} />}
                                        className="shrink-0 bg-custom-cream/90 dark:bg-custom-dark/90 backdrop-blur shadow-sm text-custom-dark/40 dark:text-custom-cream/40 hover:text-custom-yellow"
                                    />
                                </div>

                                <div className="flex items-center gap-4 text-[10px] font-bold text-custom-dark/40 dark:text-custom-cream/40 uppercase tracking-widest transition-colors">
                                    <span className="flex items-center gap-1">
                                        <Gamepad2 size={12} /> {quiz._count?.questions || 0} {t('questions')}
                                    </span>
                                    <span className="flex items-center gap-1">
                                        <Calendar size={12} /> {new Date(quiz.createdAt).toLocaleDateString()}
                                    </span>
                                </div>
                            </CardBody>

                            {/* LAUNCH ACTION */}
                            <CardFooter>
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
            </div>

            {/* Delete Confirmation Modal */}
            <ConfirmationModal
                isOpen={deleteModal.isOpen}
                onClose={() => setDeleteModal({ ...deleteModal, isOpen: false })}
                onConfirm={handleDelete}
                title={t('deleteTitle')}
                message={t('deleteConfirm', { title: deleteModal.quizTitle })}
                confirmLabel={t('confirmDelete')}
                cancelLabel={t('cancel')}
                loadingLabel={commonT('loading')}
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
        </div >
    );
}

'use client';

import { useEffect, useState } from 'react';
import { useSession } from 'next-auth/react';
import {
    Plus,
    Gamepad2,
    Calendar,
    Pencil,
    Trash2,
    AlertCircle,
    Play,
    Loader2
} from 'lucide-react';
import { useTranslations } from 'next-intl';
import { Link } from '@/lib/navigation';

export default function MyQuizzesPage() {
    const { data: session } = useSession();
    const [quizzes, setQuizzes] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [deleteModal, setDeleteModal] = useState<{ isOpen: boolean; quizId: string | null; quizTitle: string }>({
        isOpen: false,
        quizId: null,
        quizTitle: ''
    });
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
    }, []);

    const handleDelete = async () => {
        if (!deleteModal.quizId) return;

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
            <div className="flex justify-between">
                <div>
                    <h1 className="text-4xl font-black text-custom-dark dark:text-white uppercase tracking-tight transition-colors">{t('title')}</h1>
                    <p className="text-custom-dark/60 dark:text-custom-cream/60 font-medium italic transition-colors">{t('subtitle')}</p>
                </div>
                <Link
                    href="/dashboard/create"
                    className="bg-custom-purple text-white px-8 py-3 rounded-2xl font-black uppercase text-xs tracking-widest hover:bg-custom-cyan transition-all flex items-center gap-2"
                >
                    <Plus size={18} /> {t('newQuiz')}
                </Link>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {quizzes.map((quiz) => {
                    const quizSlug = quiz.title.toLowerCase().replace(/ /g, '-');
                    const launchUrl = `/${hostName}/${quizSlug}?fresh=true`;

                    return (
                        <div key={quiz.id} className="bg-white dark:bg-custom-dark rounded-2xl shadow-sm border border-custom-dark/10 dark:border-custom-cream/10 overflow-hidden group hover:shadow-xl dark:hover:shadow-custom-purple/10 transition-all border-b-4 border-b-custom-purple/0 hover:border-b-custom-purple flex flex-col">
                            <div className="h-40 bg-custom-dark/5 dark:bg-custom-cream/5 relative overflow-hidden transition-colors">
                                {quiz.bannerImage ? (
                                    <img src={`/api/quiz/image?quizId=${quiz.id}&t=${new Date(quiz.updatedAt).getTime()}`} alt={quiz.title} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700" />
                                ) : (
                                    <div className="w-full h-full flex items-center justify-center text-custom-dark/20 dark:text-custom-cream/20">
                                        <Gamepad2 size={48} />
                                    </div>
                                )}
                                <div className="absolute top-4 right-4 flex gap-2">
                                    <button
                                        onClick={(e) => {
                                            e.preventDefault();
                                            e.stopPropagation();
                                            setDeleteModal({ isOpen: true, quizId: quiz.id, quizTitle: quiz.title });
                                        }}
                                        className="p-2 bg-custom-cream/90 dark:bg-custom-dark/90 backdrop-blur rounded-xl shadow-sm text-custom-dark/40 dark:text-custom-cream/40 hover:text-red-600 dark:hover:text-red-400 transition-colors"
                                    >
                                        <Trash2 size={16} />
                                    </button>
                                </div>
                            </div>
                            <div className="p-4 space-y-4 flex-1">
                                <div>
                                    <div className="flex items-center justify-between">
                                        <h3 className="text-xl font-black text-custom-dark dark:text-white uppercase truncate mb-1 transition-colors">{quiz.title}</h3>
                                        <Link href={`/dashboard/quizzes/${quiz.id}` as any} className="p-2 bg-custom-cream/90 dark:bg-custom-dark/90 backdrop-blur rounded-xl shadow-sm text-custom-dark/40 dark:text-custom-cream/40 hover:text-custom-yellow transition-colors">
                                            <Pencil size={16} />
                                        </Link>
                                    </div>

                                    <div className="flex items-center gap-4 text-[10px] font-bold text-custom-dark/40 dark:text-custom-cream/40 uppercase tracking-widest transition-colors">
                                        <span className="flex items-center gap-1"><Gamepad2 size={12} /> {quiz._count?.questions || 0} {t('questions')}</span>
                                        <span className="flex items-center gap-1"><Calendar size={12} /> {new Date(quiz.createdAt).toLocaleDateString()}</span>
                                    </div>
                                </div>
                                <div className="flex gap-2 pt-2">
                                    <Link
                                        href={launchUrl as any}
                                        onClick={(e) => e.stopPropagation()}
                                        className="flex-1 bg-emerald-50 text-emerald-600 mx-2 py-3 rounded-xl font-black uppercase text-[10px] tracking-widest hover:bg-emerald-100 transition-all flex items-center justify-center gap-2"
                                    >
                                        <Play size={12} /> {t('launch')}
                                    </Link>
                                </div>
                            </div>
                        </div>
                    );
                })}

                {quizzes.length === 0 && (
                    <div className="col-span-full py-24 bg-white dark:bg-custom-dark border border-custom-dark/10 dark:border-custom-cream/10 rounded-4xl flex flex-col items-center justify-center text-custom-dark/40 text-center px-6 transition-colors">
                        <Gamepad2 size={64} className="mb-4 opacity-10" />
                        <h3 className="text-xl font-black text-custom-dark dark:text-white uppercase mb-2">{t('noQuizzes')}</h3>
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
            {
                deleteModal.isOpen && (
                    <div className="fixed inset-0 z-50 flex items-center justify-center p-6">
                        <div className="absolute inset-0 bg-custom-dark/60 dark:bg-custom-dark/80 backdrop-blur-sm animate-in fade-in duration-300" onClick={() => setDeleteModal({ ...deleteModal, isOpen: false })} />
                        <div className="relative bg-white dark:bg-custom-dark w-full max-w-md rounded-2xl p-8 shadow-2xl animate-in zoom-in-95 duration-300 overflow-hidden transition-colors">
                            <div className="absolute top-0 left-0 right-0 h-2 bg-red-500" />
                            <div className="space-y-6 text-center">
                                <div className="w-16 h-16 bg-red-50 dark:bg-red-900/20 rounded-2xl flex items-center justify-center mx-auto text-red-600 dark:text-red-400">
                                    <AlertCircle size={32} />
                                </div>
                                <div className="space-y-2">
                                    <h3 className="text-2xl font-black text-custom-dark dark:text-white uppercase tracking-tight transition-colors">{t('deleteTitle')}</h3>
                                    <p className="text-custom-dark/60 dark:text-custom-cream/60 font-medium transition-colors">
                                        {t('deleteConfirm', { title: deleteModal.quizTitle })}
                                    </p>
                                </div>
                                <div className="flex gap-4 pt-2">
                                    <button
                                        onClick={() => setDeleteModal({ isOpen: false, quizId: null, quizTitle: '' })}
                                        className="flex-1 bg-custom-dark/5 dark:bg-custom-cream/5 text-custom-dark/60 dark:text-custom-cream/60 py-4 rounded-2xl font-black uppercase text-xs tracking-widest hover:bg-custom-dark/10 dark:hover:bg-custom-cream/10 transition-all flex items-center justify-center gap-2"
                                    >
                                        {t('cancel')}
                                    </button>
                                    <button
                                        onClick={handleDelete}
                                        className="flex-1 bg-red-600 text-white py-4 rounded-2xl font-black uppercase text-xs tracking-widest hover:bg-red-700 transition-all flex items-center justify-center gap-2"
                                    >
                                        {t('confirmDelete')}
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>
                )
            }
        </div >
    );
}

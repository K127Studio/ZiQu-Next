'use client';

import { useEffect, useState, use } from 'react';
import { QuizForm } from '@/components/QuizForm';
import { useTranslations } from 'next-intl';

interface EditQuizPageProps {
    params: Promise<{ id: string; locale: string }>;
}

export default function EditQuizPage({ params }: EditQuizPageProps) {
    const { id } = use(params);
    const t = useTranslations('Quizzes');
    const [quiz, setQuiz] = useState<any>(null);
    const [themes, setThemes] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        // Fetch themes
        fetch('/api/host/themes')
            .then(res => res.json())
            .then(data => setThemes(Array.isArray(data) ? data : []))
            .catch(err => console.error('Fetch themes error:', err));

        // Fetch quiz
        fetch(`/api/host/quizzes/${id}`)
            .then(res => res.json())
            .then(data => {
                setQuiz(data);
                setLoading(false);
            })
            .catch(() => setLoading(false));
    }, [id]);

    if (loading) return (
        <div className="flex items-center justify-center p-24">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600"></div>
        </div>
    );

    if (!quiz) return (
        <div className="flex flex-col items-center justify-center p-24 space-y-4">
            <h2 className="text-xl font-bold text-slate-900 uppercase">{t('quizNotFound')}</h2>
        </div>
    );

    if (quiz.isSample) return (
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
            <button 
                onClick={() => window.history.back()}
                className="bg-custom-dark text-white dark:bg-custom-cream dark:text-custom-dark px-6 py-2 rounded-xl font-bold uppercase text-xs tracking-widest hover:opacity-80 transition-all"
            >
                Go Back
            </button>
        </div>
    );

    return (
        <QuizForm
            mode="EDIT"
            availableThemes={themes}
            initialData={{
                id: quiz.id,
                title: quiz.title,
                themeId: quiz.themeId || '',
                questionDuration: quiz.questionDuration || 60,
                questions: quiz.questions
            }}
        />
    );
}

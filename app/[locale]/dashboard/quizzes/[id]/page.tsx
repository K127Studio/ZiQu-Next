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
    const [loading, setLoading] = useState(true);

    useEffect(() => {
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

    return (
        <QuizForm
            mode="EDIT"
            initialData={{
                id: quiz.id,
                title: quiz.title,
                bannerImage: quiz.bannerImage || '',
                questionDuration: quiz.questionDuration || 60,
                questions: quiz.questions
            }}
        />
    );
}

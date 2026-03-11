'use client';

import { useState } from 'react';
import { useRouter } from '@/lib/navigation';
import {
    Plus,
    Trash2,
    Image as ImageIcon,
    Type,
    Save,
    X,
    AlertCircle,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useTranslations } from 'next-intl';

type QuestionType = 'TEXT' | 'IMAGE' | 'PRESSURE';
type ScoringType = 'SINGLE' | 'SEMI' | 'PENALTY';

interface Answer {
    id?: string;
    text: string;
    points: number;
    isCorrect: boolean;
}

interface Question {
    id?: string;
    text: string;
    image?: File | string | null;
    type: QuestionType;
    scoringType: ScoringType;
    answers: Answer[];
}

interface QuizFormProps {
    initialData?: {
        id?: string;
        title: string;
        bannerImage: string;
        questionDuration: number;
        questions: Question[];
    };
    mode?: 'CREATE' | 'EDIT';
}

export function QuizForm({ initialData, mode = 'CREATE' }: QuizFormProps) {
    const router = useRouter();
    const t = useTranslations('QuizForm');
    const tCommon = useTranslations('Common');

    const [title, setTitle] = useState(initialData?.title || '');
    const [questionDuration, setQuestionDuration] = useState(initialData?.questionDuration || 60);
    const [bannerImage, setBannerImage] = useState<File | string | null>(
        initialData?.id && initialData.bannerImage ? `/api/quiz/image?quizId=${initialData.id}&t=${Date.now()}` : null
    );
    const [questions, setQuestions] = useState<Question[]>(
        initialData?.questions.map(q => ({
            ...q,
            image: q.image ? `/api/quiz/image?questionId=${q.id}&t=${Date.now()}` : null
        })) || []
    );
    const [loading, setLoading] = useState(false);

    const addQuestion = () => {
        if (questions.length >= 30) return;
        const newQuestion: Question = {
            id: crypto.randomUUID(),
            text: '',
            type: 'TEXT',
            scoringType: 'SINGLE',
            answers: [
                { id: crypto.randomUUID(), text: '', points: 100, isCorrect: true },
                { id: crypto.randomUUID(), text: '', points: 0, isCorrect: false },
                { id: crypto.randomUUID(), text: '', points: 0, isCorrect: false },
                { id: crypto.randomUUID(), text: '', points: 0, isCorrect: false },
            ]
        };
        setQuestions([...questions, newQuestion]);
    };

    const removeQuestion = (qId: string) => {
        setQuestions(questions.filter(q => q.id !== qId));
    };

    const updateQuestion = (qId: string, updates: Partial<Question>) => {
        setQuestions(questions.map(q => q.id === qId ? { ...q, ...updates } : q));
    };

    const addAnswer = (qId: string) => {
        setQuestions(questions.map(q => {
            if (q.id === qId && q.answers.length < 6) {
                return {
                    ...q,
                    answers: [...q.answers, { id: crypto.randomUUID(), text: '', points: 0, isCorrect: false }]
                };
            }
            return q;
        }));
    };

    const removeAnswer = (qId: string, aId: string) => {
        setQuestions(questions.map(q => {
            if (q.id === qId) {
                return { ...q, answers: q.answers.filter(a => a.id !== aId) };
            }
            return q;
        }));
    };

    const updateAnswer = (qId: string, aId: string, updates: Partial<Answer>) => {
        setQuestions(questions.map(q => {
            if (q.id === qId) {
                return {
                    ...q,
                    answers: q.answers.map(a => a.id === aId ? { ...a, ...updates } : a)
                };
            }
            return q;
        }));
    };

    const resetScoring = (qId: string, type: ScoringType) => {
        setQuestions(questions.map(q => {
            if (q.id === qId) {
                const newAnswers = q.answers.map((a, i) => {
                    if (type === 'SINGLE') return { ...a, points: i === 0 ? 100 : 0, isCorrect: i === 0 };
                    if (type === 'PENALTY') return { ...a, points: i === 0 ? 100 : (i === 1 ? 0 : -25), isCorrect: i === 0 };
                    return a;
                });
                return { ...q, scoringType: type, answers: newAnswers };
            }
            return q;
        }));
    };

    const handleSave = async () => {
        if (!title) return alert(t('errors.titleRequired'));
        if (questions.length === 0) return alert(t('errors.questionRequired'));

        setLoading(true);
        try {
            const url = mode === 'CREATE' ? '/api/host/quizzes' : `/api/host/quizzes/${initialData?.id}`;
            const method = mode === 'CREATE' ? 'POST' : 'PATCH';

            const formData = new FormData();
            formData.append('title', title);
            formData.append('questionDuration', questionDuration.toString());

            // Append questions as JSON but without the image data (which is sent separately)
            const questionsToSubmit = questions.map((q, idx) => ({
                ...q,
                image: q.image instanceof File ? 'NEW_IMAGE' : (typeof q.image === 'string' ? 'EXISTING' : null)
            }));
            formData.append('questions', JSON.stringify(questionsToSubmit));

            if (bannerImage instanceof File) {
                formData.append('banner', bannerImage);
                formData.append('bannerAction', 'upload');
            } else if (bannerImage === null) {
                formData.append('bannerAction', 'delete');
            } else {
                formData.append('bannerAction', 'keep');
            }

            // Append each question image
            questions.forEach((q, idx) => {
                if (q.image instanceof File) {
                    formData.append(`question_image_${idx}`, q.image);
                }
            });

            const res = await fetch(url, {
                method,
                body: formData
            });

            if (res.ok) {
                router.push('/dashboard/quizzes');
            } else {
                const data = await res.json();
                alert(data.error || t('errors.saveError'));
            }
        } catch (err) {
            console.error(err);
            alert(t('errors.connectionError'));
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="mx-auto space-y-12 pb-24">
            {/* Header */}
            <div className="flex justify-between sticky top-0 z-10 backdrop-blur-md py-4 border-b border-custom-dark/10 dark:border-custom-cream/10 transition-all duration-300">
                <div>
                    <h1 className="text-4xl font-black text-custom-dark dark:text-white uppercase tracking-tight transition-colors">
                        {mode === 'CREATE' ? t('createTitle') : t('editTitle')}
                    </h1>
                    <p className="text-custom-dark/60 dark:text-custom-cream/60 font-medium italic transition-colors">
                        {t('configure')}
                    </p>
                </div>
                <div className="flex gap-4">
                    <button
                        onClick={() => router.back()}
                        className="bg-custom-dark/10 dark:bg-custom-cream/10 text-custom-dark/60 dark:text-custom-cream/60 px-6 py-3 rounded-2xl font-black uppercase text-xs tracking-widest hover:bg-custom-dark/20 dark:hover:bg-custom-cream/20 transition-all flex items-center gap-2"
                    >
                        <X size={16} /> {t('cancel')}
                    </button>
                    <button
                        onClick={handleSave}
                        disabled={loading}
                        className="bg-emerald-600 text-white px-8 py-3 rounded-2xl font-black uppercase text-xs tracking-widest hover:bg-emerald-700 transition-all flex items-center gap-2 disabled:opacity-50"
                    >
                        <Save size={16} />
                        {loading ? t('saving') : t('save')}
                    </button>
                </div>
            </div>

            {/* General Info */}
            <section className="bg-white dark:bg-custom-dark p-8 rounded-4xl shadow-sm border border-custom-dark/10 dark:border-custom-cream/10 space-y-6 transition-colors">
                <h2 className="text-xs font-black uppercase tracking-widest text-custom-dark/40 dark:text-custom-cream/40">{t('generalDetails')}</h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-2">
                        <label className="text-xs font-black uppercase tracking-widest text-custom-dark/40 dark:text-custom-cream/40 ml-2">{t('quizTitle')}</label>
                        <input
                            type="text"
                            value={title}
                            onChange={(e) => setTitle(e.target.value)}
                            placeholder={t('titlePlaceholder')}
                            className="w-full bg-custom-cream dark:bg-custom-dark/50 border-none rounded-2xl px-6 py-4 font-bold text-custom-dark dark:text-white focus:ring-4 focus:ring-custom-cyan/20 transition-all outline-none"
                        />
                    </div>
                    <div className="space-y-2">
                        <label className="text-xs font-black uppercase tracking-widest text-custom-dark/40 dark:text-custom-cream/40 ml-2">{t('questionDuration')}</label>
                        <input
                            type="number"
                            min="5"
                            max="300"
                            value={questionDuration}
                            onChange={(e) => setQuestionDuration(parseInt(e.target.value) || 60)}
                            placeholder={t('durationPlaceholder')}
                            className="w-full bg-custom-cream dark:bg-custom-dark/50 border-none rounded-2xl px-6 py-4 font-bold text-custom-dark dark:text-white focus:ring-4 focus:ring-custom-cyan/20 transition-all outline-none tabular-nums"
                        />
                    </div>
                    <div className="space-y-4 md:col-span-2">
                        <label className="text-xs font-black uppercase tracking-widest text-custom-dark/40 dark:text-custom-cream/40 ml-2">{t('quizBanner')}</label>
                        <div className="flex flex-col gap-4">
                            {bannerImage && (
                                <div className="relative w-full h-32 rounded-2xl overflow-hidden border-2 border-custom-dark/10 dark:border-custom-cream/10 group">
                                    <img
                                        src={bannerImage instanceof File ? URL.createObjectURL(bannerImage) : bannerImage}
                                        alt="Banner Preview"
                                        className="w-full h-full object-cover"
                                    />
                                    <button
                                        onClick={() => setBannerImage(null)}
                                        className="absolute top-2 right-2 bg-red-500 text-white p-2 rounded-xl opacity-0 group-hover:opacity-100 transition-all"
                                    >
                                        <Trash2 size={16} />
                                    </button>
                                </div>
                            )}
                            {!bannerImage && (
                                <label className="w-full h-32 rounded-2xl border-2 border-dashed border-custom-dark/10 dark:border-custom-cream/10 flex flex-col items-center justify-center gap-2 cursor-pointer hover:border-custom-cyan transition-all group">
                                    <ImageIcon className="text-custom-dark/30 dark:text-custom-cream/30 group-hover:text-custom-cyan transition-colors" size={32} />
                                    <span className="text-xs font-black uppercase text-custom-dark/40 dark:text-custom-cream/40 tracking-widest group-hover:text-custom-cyan">
                                        {t('uploadBanner')}
                                    </span>
                                    <input
                                        type="file"
                                        accept="image/*"
                                        className="hidden"
                                        onChange={(e) => {
                                            const file = e.target.files?.[0];
                                            if (file) setBannerImage(file);
                                        }}
                                    />
                                </label>
                            )}
                        </div>
                    </div>
                </div>
            </section>

            {/* Questions List */}
            <div className="space-y-8">
                <div className="flex items-center justify-between">
                    <h2 className="text-xl font-black text-custom-dark dark:text-white uppercase tracking-tight transition-colors">
                        {t('questions')} ({questions.length}/30)
                    </h2>
                    <button
                        onClick={addQuestion}
                        className="text-custom-purple dark:text-custom-cyan font-black uppercase text-xs tracking-widest flex items-center gap-2 hover:bg-custom-purple/10 dark:hover:bg-custom-cyan/10 px-4 py-2 rounded-xl transition-all"
                    >
                        <Plus size={16} /> {t('addQuestion')}
                    </button>
                </div>

                {[...questions].reverse().map((q, qIndex) => (
                    <div key={q.id || (questions.length - 1 - qIndex)} className="bg-white dark:bg-custom-dark/80 p-8 rounded-4xl shadow-sm border border-custom-dark/10 dark:border-custom-cream/10 space-y-8 relative group transition-colors">
                        <button
                            onClick={() => removeQuestion(q.id!)}
                            className="absolute top-6 right-6 text-custom-dark/20 dark:text-custom-cream/20 hover:text-red-500 transition-colors"
                        >
                            <X size={20} />
                        </button>

                        <div className="flex items-center gap-4">
                            <span className="w-10 h-10 rounded-lg bg-custom-dark dark:bg-custom-cream text-white dark:text-custom-dark flex items-center justify-center font-black transition-colors">
                                {questions.length - qIndex}
                            </span>
                            <div className="flex-1">
                                <input
                                    type="text"
                                    value={q.text}
                                    onChange={(e) => updateQuestion(q.id || '', { text: e.target.value })}
                                    placeholder={t('questionPlaceholder')}
                                    className="w-full border-b-2 border-custom-dark/10 dark:border-custom-cream/10 focus:border-custom-purple dark:focus:border-custom-cyan text-xl font-bold p-2 transition-all outline-none text-custom-dark dark:text-white bg-transparent"
                                />
                            </div>
                        </div>

                        {/* Question Settings Tabs */}
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                            <div className="space-y-4">
                                <label className="text-[10px] font-black uppercase tracking-widest text-custom-dark/40 dark:text-custom-cream/40">{t('questionType')}</label>
                                <div className="flex gap-2 p-1 bg-custom-dark/5 dark:bg-custom-cream/5 rounded-lg w-fit transition-colors">
                                    <button
                                        onClick={() => updateQuestion(q.id || '', { type: 'TEXT' })}
                                        className={cn("px-4 py-2 rounded-lg text-xs font-black uppercase transition-all flex items-center gap-2",
                                            q.type === 'TEXT' ? "bg-white dark:bg-custom-dark shadow-sm text-custom-purple dark:text-custom-cyan" : "text-custom-dark/40 dark:text-custom-cream/40")}
                                    >
                                        <Type size={14} /> {t('textOnly')}
                                    </button>
                                    <button
                                        onClick={() => updateQuestion(q.id || '', { type: 'IMAGE' })}
                                        className={cn("px-4 py-2 rounded-lg text-xs font-black uppercase transition-all flex items-center gap-2",
                                            q.type === 'IMAGE' ? "bg-white dark:bg-custom-dark shadow-sm text-custom-purple dark:text-custom-cyan" : "text-custom-dark/40 dark:text-custom-cream/40")}
                                    >
                                        <ImageIcon size={14} /> {t('withImage')}
                                    </button>
                                    <button
                                        onClick={() => updateQuestion(q.id || '', { type: 'PRESSURE' })}
                                        className={cn("px-4 py-2 rounded-lg text-xs font-black uppercase transition-all flex items-center gap-2",
                                            q.type === 'PRESSURE' ? "bg-white dark:bg-custom-dark shadow-sm text-red-600 dark:text-red-400" : "text-custom-dark/40 dark:text-custom-cream/40")}
                                    >
                                        <AlertCircle size={14} /> {t('pressure')}
                                    </button>
                                </div>
                                {q.type === 'IMAGE' && (
                                    <div className="flex flex-col gap-4">
                                        {q.image && (
                                            <div className="relative w-full h-40 rounded-2xl overflow-hidden border-2 border-custom-dark/10 dark:border-custom-cream/10 group/img">
                                                <img
                                                    src={q.image instanceof File ? URL.createObjectURL(q.image) : q.image as string}
                                                    alt="Question Preview"
                                                    className="w-full h-full object-cover"
                                                />
                                                <button
                                                    onClick={() => updateQuestion(q.id || '', { image: null })}
                                                    className="absolute top-2 right-2 bg-red-500 text-white p-2 rounded-xl opacity-0 group-hover/img:opacity-100 transition-all shadow-lg"
                                                >
                                                    <Trash2 size={16} />
                                                </button>
                                            </div>
                                        )}
                                        {!q.image && (
                                            <label className="w-full h-40 rounded-2xl border-2 border-dashed border-custom-dark/10 dark:border-custom-cream/10 flex flex-col items-center justify-center gap-2 cursor-pointer hover:border-custom-cyan transition-all group/upload">
                                                <ImageIcon className="text-custom-dark/30 dark:text-custom-cream/30 group-hover/upload:text-custom-cyan transition-colors" size={32} />
                                                <span className="text-xs font-black uppercase text-custom-dark/40 dark:text-custom-cream/40 tracking-widest group-hover/upload:text-custom-cyan">
                                                    {t('uploadQuestionImage')}
                                                </span>
                                                <input
                                                    type="file"
                                                    accept="image/*"
                                                    className="hidden"
                                                    onChange={(e) => {
                                                        const file = e.target.files?.[0];
                                                        if (file) updateQuestion(q.id || '', { image: file });
                                                    }}
                                                />
                                            </label>
                                        )}
                                    </div>
                                )}
                            </div>

                            <div className="space-y-4">
                                <label className="text-[10px] font-black uppercase tracking-widest text-custom-dark/40 dark:text-custom-cream/40">{t('scoringMode')}</label>
                                <select
                                    value={q.scoringType}
                                    onChange={(e) => resetScoring(q.id || '', e.target.value as ScoringType)}
                                    className="w-full bg-custom-dark/5 dark:bg-custom-cream/5 border-none rounded-lg px-4 py-2 text-sm font-bold text-custom-dark dark:text-white focus:ring-4 focus:ring-custom-cyan/20 transition-all outline-none appearance-none cursor-pointer"
                                >
                                    <option value="SINGLE" className="dark:bg-custom-dark">{t('scoringTypes.SINGLE')}</option>
                                    <option value="SEMI" className="dark:bg-custom-dark">{t('scoringTypes.SEMI')}</option>
                                    <option value="PENALTY" className="dark:bg-custom-dark">{t('scoringTypes.PENALTY')}</option>
                                </select>
                            </div>
                        </div>

                        {/* Answers */}
                        <div className="space-y-4">
                            <div className="flex items-center justify-between">
                                <label className="text-[10px] font-black uppercase tracking-widest text-custom-dark/40 dark:text-custom-cream/40">
                                    {t('answers')} ({q.answers.length}/6)
                                </label>
                                {q.answers.length < 6 && (
                                    <button onClick={() => addAnswer(q.id || '')} className="text-[10px] font-bold uppercase text-custom-purple dark:text-custom-cyan hover:underline">
                                        + {t('addAnswer')}
                                    </button>
                                )}
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                {q.answers.map((a, aIndex) => (
                                    <div key={a.id || aIndex} className="relative group/answer">
                                        <div className={cn("flex items-center gap-3 p-4 rounded-2xl border transition-all duration-300",
                                            a.points > 0
                                                ? "border-emerald-100 bg-emerald-50/30 dark:border-emerald-900/30 dark:bg-emerald-900/10"
                                                : (a.points < 0
                                                    ? "border-red-100 bg-red-50/30 dark:border-red-900/30 dark:bg-red-900/10"
                                                    : "border-slate-100 bg-slate-50/30 dark:border-slate-800 dark:bg-slate-800/30"))}>

                                            <input
                                                type="text"
                                                value={a.text}
                                                onChange={(e) => updateAnswer(q.id || '', a.id || '', { text: e.target.value })}
                                                placeholder={`${t('answerPlaceholder')} ${aIndex + 1}`}
                                                className="flex-1 bg-transparent border-none font-bold text-custom-dark dark:text-white outline-none placeholder:text-custom-dark/30 dark:placeholder:text-custom-cream/30 transition-colors"
                                            />

                                            <div className="flex items-center gap-2">
                                                {q.scoringType === 'SEMI' ? (
                                                    <select
                                                        value={a.points}
                                                        onChange={(e) => updateAnswer(q.id || '', a.id || '', { points: parseInt(e.target.value) })}
                                                        className="bg-white dark:bg-custom-dark rounded-lg text-[10px] font-black px-2 py-1 border border-custom-dark/10 dark:border-custom-cream/10 dark:text-white outline-none transition-colors"
                                                    >
                                                        {[0, 25, 50, 75, 100].map(p => <option key={p} value={p} className="dark:bg-custom-dark">{p} {tCommon('points')}</option>)}
                                                    </select>
                                                ) : (
                                                    <span className={cn("text-[10px] font-black uppercase px-2 py-1 rounded-lg",
                                                        a.points === 100 ? "bg-emerald-500 text-white" : (a.points === 0 ? "bg-slate-200 text-slate-500" : "bg-red-500 text-white"))}>
                                                        {a.points} {tCommon('points')}
                                                    </span>
                                                )}

                                                {q.answers.length > 2 && (
                                                    <button onClick={() => removeAnswer(q.id || '', a.id || '')} className="text-custom-dark/20 dark:text-custom-cream/20 hover:text-red-500 shrink-0"><Trash2 size={14} /></button>
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>
                ))}

                {questions.length === 0 && (
                    <div className="py-24 border-2 border-dashed border-custom-dark/10 dark:border-custom-cream/10 rounded-4xl flex flex-col items-center justify-center text-custom-dark/40 dark:text-custom-cream/40 gap-4 transition-colors">
                        <AlertCircle size={48} className="opacity-20" />
                        <p className="font-bold italic">{t('noQuestions')}</p>
                    </div>
                )}
            </div>
        </div>
    );
}

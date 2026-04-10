'use client';

import { useState, useEffect } from 'react';
import { useRouter } from '@/lib/navigation';
import {
    Plus,
    Trash2,
    Image as ImageIcon,
    Type,
    Save,
    X,
    Crown,
    AlertCircle,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useTranslations } from 'next-intl';
import { Button } from '@/components/common/button';
import { BaseModal, BaseModalHeader, BaseModalBody } from '@/components/common/base-modal';
import { validateForm, buildQuizSchema } from '@/lib/validator';

// --- CONFIGURATION CONSTANTS ---
const QUESTION_OPTIONS: QuestionType[] = [
    { type: 'TEXT', isPremium: false },
    { type: 'IMAGE', isPremium: true },
    { type: 'PRESSURE', isPremium: false }
];

const SCORING_OPTIONS: ScoringType[] = [
    { type: 'SINGLE', isPremium: false },
    { type: 'SEMI', isPremium: false },
    { type: 'PENALTY', isPremium: true }
];

// --- TYPES ---
type QuestionType =
    | { type: 'TEXT'; isPremium: false }
    | { type: 'IMAGE'; isPremium: true }
    | { type: 'PRESSURE'; isPremium: false };

type ScoringType =
    | { type: 'SINGLE'; isPremium: false }
    | { type: 'SEMI'; isPremium: false }
    | { type: 'PENALTY'; isPremium: true };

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
        themeId?: string;
        questionDuration: number;
        questions: Question[];
    };
    mode?: 'CREATE' | 'EDIT';
    availableThemes?: { id: string, name: string }[];
}

export function QuizForm({ initialData, mode = 'CREATE', availableThemes }: QuizFormProps) {
    const router = useRouter();
    const t = useTranslations('QuizForm');
    const tCommon = useTranslations('Common');

    const [title, setTitle] = useState(initialData?.title || '');
    const [themeId, setThemeId] = useState(initialData?.themeId || '');
    const [questionDuration, setQuestionDuration] = useState(initialData?.questionDuration || 60);
    const [questions, setQuestions] = useState<Question[]>(
        initialData?.questions.map(q => ({
            ...q,
            image: q.image ? `/api/quiz/image?questionId=${q.id}&t=${Date.now()}` : null
        })) || []
    );
    const [loading, setLoading] = useState(false);
    const [validationErrors, setValidationErrors] = useState<string[]>([]);
    const [isPremiumModalOpen, setIsPremiumModalOpen] = useState(false);
    const [hostPlan, setHostPlan] = useState<string | null>(null);

    useEffect(() => {
        fetch('/api/host/profile')
            .then(res => res.json())
            .then(data => {
                if (data?.subscriptionPlans?.[0]?.subscription?.name) {
                    setHostPlan(data.subscriptionPlans[0].subscription.name.toLowerCase());
                }
            })
            .catch(err => console.error('Fetch host profile error:', err));
    }, []);

    const isPremiumHost = hostPlan === 'premium' || hostPlan === 'ultimate';

    // --- HANDLERS ---
    const addQuestion = () => {
        if (questions.length >= 30) return;

        const newQuestion: Question = {
            id: crypto.randomUUID(),
            text: '',
            type: { type: 'TEXT', isPremium: false },
            scoringType: { type: 'SINGLE', isPremium: false },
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

    const handleOptionSelect = (qId: string, option: QuestionType | ScoringType, isScoring: boolean) => {
        if (option.isPremium && !isPremiumHost) {
            setIsPremiumModalOpen(true);
            return;
        }

        if (isScoring) {
            resetScoring(qId, option as ScoringType);
        } else {
            updateQuestion(qId, { type: option as QuestionType });
        }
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

    const resetScoring = (qId: string, scoringObj: ScoringType) => {
        setQuestions(questions.map(q => {
            if (q.id === qId) {
                const newAnswers = q.answers.map((a, i) => {
                    if (scoringObj.type === 'SINGLE') return { ...a, points: i === 0 ? 100 : 0, isCorrect: i === 0 };
                    if (scoringObj.type === 'PENALTY') return { ...a, points: i === 0 ? 100 : (i === 1 ? 0 : -25), isCorrect: i === 0 };
                    return a;
                });
                return { ...q, scoringType: scoringObj, answers: newAnswers };
            }
            return q;
        }));
    };

    const handleSave = async () => {
        setValidationErrors([]);
        const schema = buildQuizSchema(t);
        const { isValid, errors: schemaErrors } = validateForm(schema, { title, questionDuration, themeId }, tCommon);
        let allErrors = [...schemaErrors];

        if (questions.length === 0) {
            allErrors.push(t('errors.questionRequired'));
        } else {
            questions.forEach((q, idx) => {
                const qNum = idx + 1;
                if (!q.text.trim()) allErrors.push(`${t('question')} ${qNum}: ${tCommon('isMissing')}`);
                if (q.answers.length === 0) {
                    allErrors.push(`${t('question')} ${qNum}: ${t('errors.noAnswers')}`);
                } else {
                    if (!q.answers.some(a => a.text.trim())) {
                        allErrors.push(`${t('question')} ${qNum}: ${t('errors.atLeastOneAnswer')}`);
                    }
                }
            });
        }

        if (allErrors.length > 0) {
            setValidationErrors(allErrors);
            window.scrollTo({ top: 0, behavior: 'smooth' });
            return;
        }

        setLoading(true);
        try {
            const url = mode === 'CREATE' ? '/api/host/quizzes' : `/api/host/quizzes/${initialData?.id}`;
            const method = mode === 'CREATE' ? 'POST' : 'PATCH';
            const formData = new FormData();
            formData.append('title', title);
            formData.append('themeId', themeId);
            formData.append('questionDuration', questionDuration.toString());

            const questionsToSubmit = questions.map((q) => ({
                ...q,
                type: q.type.type, // Inviamo solo la stringa al server
                scoringType: q.scoringType.type,
                answers: q.answers.filter(a => a.text.trim()),
                image: q.image instanceof File ? 'NEW_IMAGE' : (typeof q.image === 'string' ? 'EXISTING' : null)
            }));
            formData.append('questions', JSON.stringify(questionsToSubmit));

            questions.forEach((q, idx) => {
                if (q.image instanceof File) formData.append(`question_image_${idx}`, q.image);
            });

            const res = await fetch(url, { method, body: formData });
            if (res.ok) router.push('/dashboard/quizzes');
            else {
                const data = await res.json();
                alert(data.error || t('errors.saveError'));
            }
        } catch (err) {
            alert(t('errors.connectionError'));
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="mx-auto space-y-12 pb-24">
            {/* Header */}
            <div className="flex justify-between items-end sticky top-0 z-10 backdrop-blur-md py-4 border-b border-custom-dark/10 dark:border-custom-cream/10 transition-all duration-300">
                <div>
                    <h1 className="text-4xl font-black text-custom-dark dark:text-custom-cream uppercase tracking-tight">
                        {mode === 'CREATE' ? t('createTitle') : t('editTitle')}
                    </h1>
                    <p className="text-custom-dark/60 dark:text-custom-cream/60 font-medium italic">
                        {t('configure')}
                    </p>
                </div>
                <div className="flex gap-4">
                    <Button onClick={() => router.back()} variant="secondary" size="md" icon={<X size={16} />}>
                        {t('cancel')}
                    </Button>
                    <Button onClick={handleSave} disabled={loading} variant="primary" size="md" icon={<Save size={16} />}>
                        {loading ? t('saving') : t('save')}
                    </Button>
                </div>
            </div>

            {/* Validation Errors */}
            {validationErrors.length > 0 && (
                <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-900/50 rounded-3xl p-6">
                    <div className="flex items-center gap-3 mb-4 text-red-600 dark:text-red-400">
                        <AlertCircle size={24} />
                        <h3 className="font-black uppercase tracking-widest text-sm">{tCommon('error')}</h3>
                    </div>
                    <ul className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-2">
                        {validationErrors.map((error, idx) => (
                            <li key={idx} className="text-sm font-bold text-red-700 dark:text-red-300 flex items-center gap-2">
                                <span className="w-1.5 h-1.5 rounded-full bg-red-400 shrink-0" />
                                {error}
                            </li>
                        ))}
                    </ul>
                </div>
            )}

            {/* General Info */}
            <section className="bg-white dark:bg-custom-dark p-8 rounded-4xl shadow-sm border border-custom-dark/10 dark:border-custom-cream/10 space-y-6">
                <h2 className="text-[10px] font-black uppercase tracking-widest text-custom-dark/40 dark:text-custom-cream/40">{t('generalDetails')}</h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-2">
                        <div className="flex justify-between items-center ml-2">
                            <label className="text-[10px] font-black uppercase tracking-widest text-custom-dark/40 dark:text-custom-cream/40">
                                {t('quizTitle')} <span className="text-red-500 ml-1">*</span>
                            </label>
                            <span className={cn("text-[10px] font-bold", title.length > 50 ? "text-red-500" : "text-custom-dark/20 dark:text-custom-cream/20")}>
                                {title.length}/60
                            </span>
                        </div>
                        <input
                            type="text"
                            value={title}
                            maxLength={60}
                            onChange={(e) => setTitle(e.target.value)}
                            placeholder={t('titlePlaceholder')}
                            className="w-full bg-custom-cream dark:bg-custom-dark/50 border-none rounded-2xl px-6 py-4 font-bold text-custom-dark dark:text-custom-cream focus:ring-4 focus:ring-custom-cyan/20 transition-all outline-none"
                        />
                    </div>
                    <div className="space-y-2">
                        <label className="text-[10px] font-black uppercase tracking-widest text-custom-dark/40 dark:text-custom-cream/40 ml-2">
                            {t('questionDuration')} <span className="text-red-500 ml-1">*</span>
                        </label>
                        <input
                            type="number"
                            min="5"
                            max="300"
                            value={questionDuration}
                            onChange={(e) => setQuestionDuration(parseInt(e.target.value) || 60)}
                            className="w-full bg-custom-cream dark:bg-custom-dark/50 border-none rounded-2xl px-6 py-4 font-bold text-custom-dark dark:text-custom-cream focus:ring-4 focus:ring-custom-cyan/20 transition-all outline-none tabular-nums"
                        />
                    </div>
                    <div className="space-y-2">
                        <label className="text-[10px] font-black uppercase tracking-widest text-custom-dark/40 dark:text-custom-cream/40 ml-2">
                            {t('quizTheme') || 'Quiz Theme'} <span className="text-red-500 ml-1">*</span>
                        </label>
                        <select
                            value={themeId}
                            onChange={(e) => setThemeId(e.target.value)}
                            className="w-full bg-custom-cream dark:bg-custom-dark/50 border-none rounded-2xl px-6 py-4 font-bold text-custom-dark dark:text-custom-cream appearance-none cursor-pointer outline-none"
                        >
                            <option value="">{t('defaultTheme') || 'Default Theme'}</option>
                            {availableThemes?.map(theme => (
                                <option key={theme.id} value={theme.id}>{theme.name}</option>
                            ))}
                        </select>
                    </div>
                </div>
            </section>

            {/* Questions List */}
            <div className="space-y-8">
                <div className="flex items-center justify-between">
                    <h2 className="text-xl font-black text-custom-dark dark:text-custom-cream uppercase tracking-tight">
                        {t('questions')} ({questions.length}/30) <span className="text-red-500 ml-1">*</span>
                    </h2>
                    <button onClick={addQuestion} className="text-custom-purple dark:text-custom-cyan font-black uppercase text-xs tracking-widest flex items-center gap-2 hover:bg-custom-purple/10 dark:hover:bg-custom-cyan/10 px-4 py-2 rounded-xl transition-all">
                        <Plus size={16} /> {t('addQuestion')}
                    </button>
                </div>

                {[...questions].reverse().map((q, qIndex) => (
                    <div key={q.id || (questions.length - 1 - qIndex)} className="bg-white dark:bg-custom-dark/80 p-8 rounded-4xl shadow-sm border border-custom-dark/10 dark:border-custom-cream/10 space-y-8 relative group">
                        <button onClick={() => removeQuestion(q.id!)} className="absolute top-6 right-6 text-custom-dark/20 dark:text-custom-cream/20 hover:text-red-500 transition-colors">
                            <X size={20} />
                        </button>

                        <div className="flex items-center gap-4">
                            <span className="w-10 h-10 rounded-lg bg-custom-dark dark:bg-custom-cream text-white dark:text-custom-dark flex items-center justify-center font-black">
                                {questions.length - qIndex}
                            </span>
                            <div className="flex-1 space-y-2">
                                <div className="flex justify-between items-center ml-2">
                                    <label className="text-[10px] font-black uppercase tracking-widest text-custom-dark/40 dark:text-custom-cream/40">
                                        {t('question')} {questions.length - qIndex} <span className="text-red-500 ml-1">*</span>
                                    </label>
                                    <span className={cn("text-[10px] font-bold", q.text.length > 100 ? "text-red-500" : "text-custom-dark/20 dark:text-custom-cream/20")}>
                                        {q.text.length}/120
                                    </span>
                                </div>
                                <input
                                    type="text"
                                    value={q.text}
                                    maxLength={120}
                                    onChange={(e) => updateQuestion(q.id || '', { text: e.target.value })}
                                    placeholder={t('questionPlaceholder')}
                                    className="w-full border-b-2 border-custom-dark/10 dark:border-custom-cream/10 focus:border-custom-purple dark:focus:border-custom-cyan text-xl font-bold p-2 transition-all outline-none text-custom-dark dark:text-custom-cream bg-transparent"
                                />
                            </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                            <div className="space-y-4">
                                <label className="text-[10px] font-black uppercase tracking-widest text-custom-dark/40 dark:text-custom-cream/40">
                                    {t('questionType')} <span className="text-red-500 ml-1">*</span>
                                </label>
                                <div className="flex gap-2 p-1 bg-custom-dark/5 dark:bg-custom-cream/5 rounded-lg w-fit transition-colors">
                                    {QUESTION_OPTIONS.map((opt) => (
                                        <button
                                            key={opt.type}
                                            onClick={() => handleOptionSelect(q.id || '', opt, false)}
                                            className={cn("px-4 py-2 rounded-lg text-xs font-black uppercase transition-all flex items-center gap-2",
                                                q.type.type === opt.type ? "bg-white dark:bg-custom-dark shadow-sm text-custom-purple dark:text-custom-cyan" : "text-custom-dark/40 dark:text-custom-cream/40")}
                                        >
                                            {opt.type === 'TEXT' && <Type size={14} />}
                                            {opt.type === 'IMAGE' && <ImageIcon size={14} />}
                                            {opt.type === 'PRESSURE' && <AlertCircle size={14} />}
                                            {t(opt.type.toLowerCase() + 'Question')}
                                            {opt.isPremium ? ' 👑' : ''}
                                        </button>
                                    ))}
                                </div>
                                {q.type.type === 'IMAGE' && (
                                    <div className="flex flex-col gap-4">
                                        {q.image ? (
                                            <div className="relative w-full h-40 rounded-2xl overflow-hidden border-2 border-custom-dark/10 dark:border-custom-cream/10 group/img">
                                                <img src={q.image instanceof File ? URL.createObjectURL(q.image) : q.image as string} alt="Preview" className="w-full h-full object-cover" />
                                                <button onClick={() => updateQuestion(q.id || '', { image: null })} className="absolute top-2 right-2 bg-red-500 text-white p-2 rounded-xl opacity-0 group-hover/img:opacity-100 transition-all shadow-lg">
                                                    <Trash2 size={16} />
                                                </button>
                                            </div>
                                        ) : (
                                            <label className="w-full h-40 rounded-2xl border-2 border-dashed border-custom-dark/10 dark:border-custom-cream/10 flex flex-col items-center justify-center gap-2 cursor-pointer hover:border-custom-cyan transition-all group/upload">
                                                <ImageIcon className="text-custom-dark/30 dark:text-custom-cream/30 group-hover/upload:text-custom-cyan" size={32} />
                                                <span className="text-xs font-black uppercase text-custom-dark/40 dark:text-custom-cream/40 tracking-widest">{t('uploadQuestionImage')}</span>
                                                <input type="file" accept="image/*" className="hidden" onChange={(e) => {
                                                    const file = e.target.files?.[0];
                                                    if (file) updateQuestion(q.id || '', { image: file });
                                                }} />
                                            </label>
                                        )}
                                    </div>
                                )}
                            </div>

                            <div className="space-y-4">
                                <label className="text-[10px] font-black uppercase tracking-widest text-custom-dark/40 dark:text-custom-cream/40">
                                    {t('scoringMode')} <span className="text-red-500 ml-1">*</span>
                                </label>
                                <div className="relative">
                                    <select
                                        value={q.scoringType.type}
                                        onChange={(e) => {
                                            const opt = SCORING_OPTIONS.find(o => o.type === e.target.value);
                                            if (opt) handleOptionSelect(q.id || '', opt, true);
                                        }}
                                        className="w-full bg-custom-dark/5 dark:bg-custom-cream/5 border-none rounded-lg px-4 py-2 text-sm font-bold text-custom-dark dark:text-custom-cream appearance-none cursor-pointer outline-none"
                                    >
                                        {SCORING_OPTIONS.map(opt => (
                                            <option key={opt.type} value={opt.type} className="dark:bg-custom-dark">
                                                {t(`scoringTypes.${opt.type}`)} {opt.isPremium ? ' 👑' : ''}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                            </div>
                        </div>

                        {/* Answers Section */}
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
                                        <div className={cn("flex flex-col gap-2 p-4 rounded-2xl border transition-all duration-300",
                                            a.points > 0 ? "border-emerald-100 bg-emerald-50/30 dark:border-emerald-900/30 dark:bg-emerald-900/10" :
                                                (a.points < 0 ? "border-red-100 bg-red-50/30 dark:border-red-900/30 dark:bg-red-900/10" : "border-slate-100 bg-slate-50/30 dark:border-slate-800 dark:bg-slate-800/30"))}>
                                            <div className="flex justify-between items-center px-1">
                                                <label className="text-[10px] font-black uppercase tracking-widest text-custom-dark/40 dark:text-custom-cream/40">
                                                    {t('answer')} {aIndex + 1} {aIndex === 0 && <span className="text-red-500 ml-1">*</span>}
                                                </label>
                                                <span className="text-[9px] font-bold text-custom-dark/20 dark:text-custom-cream/20">
                                                    {a.text.length}/60
                                                </span>
                                            </div>
                                            <div className="flex items-center gap-3">
                                                <input
                                                    type="text"
                                                    value={a.text}
                                                    maxLength={60}
                                                    onChange={(e) => updateAnswer(q.id || '', a.id || '', { text: e.target.value })}
                                                    placeholder={`${t('answerPlaceholder')} ${aIndex + 1}`}
                                                    className="flex-1 bg-transparent border-none font-bold text-custom-dark dark:text-custom-cream outline-none"
                                                />
                                                <div className="flex items-center gap-2">
                                                    {q.scoringType.type === 'SEMI' ? (
                                                        <select
                                                            value={a.points}
                                                            onChange={(e) => updateAnswer(q.id || '', a.id || '', { points: parseInt(e.target.value) })}
                                                            className="bg-white dark:bg-custom-dark rounded-lg text-[10px] font-black px-2 py-1 border border-custom-dark/10 dark:border-custom-cream/10 dark:text-white"
                                                        >
                                                            {[0, 25, 50, 75, 100].map(p => <option key={p} value={p}>{p} pts</option>)}
                                                        </select>
                                                    ) : (
                                                        <span className={cn("text-[10px] font-black uppercase px-2 py-1 rounded-lg",
                                                            a.points === 100 ? "bg-emerald-500 text-white" : (a.points === 0 ? "bg-slate-200 text-slate-500" : "bg-red-500 text-white"))}>
                                                            {a.points} pts
                                                        </span>
                                                    )}
                                                    {q.answers.length > 2 && (
                                                        <button onClick={() => removeAnswer(q.id || '', a.id || '')} className="text-custom-dark/20 dark:text-custom-cream/20 hover:text-red-500 shrink-0"><Trash2 size={14} /></button>
                                                    )}
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>
                ))}

                {questions.length === 0 && (
                    <div className="py-24 border-2 border-dashed border-custom-dark/10 dark:border-custom-cream/10 rounded-4xl flex flex-col items-center justify-center text-custom-dark/40 dark:text-custom-cream/40 gap-4">
                        <AlertCircle size={48} className="opacity-20" />
                        <p className="font-bold italic">{t('noQuestions')}</p>
                    </div>
                )}
            </div>
            <BaseModal
                isOpen={isPremiumModalOpen}
                maxWidth="max-w-md"
                onClose={() => setIsPremiumModalOpen(false)}
                showCloseButton={true}

            >

                <BaseModalBody>
                    <div className="flex flex-col items-center text-center pt-16">
                        <div className={cn(
                            "w-16 h-16 rounded-2xl flex items-center justify-center mb-6 animate-bounce bg-custom-yellow/10 text-amber-500 ",
                        )}>
                            <Crown className='fill-amber-500' size={32} />
                        </div>

                        <h2 className="text-2xl font-black text-custom-dark dark:text-custom-cream uppercase mb-3 px-4">
                            {t('isPremiumModalTitle')}
                        </h2>

                        <p className="text-sm font-bold text-custom-dark/60 dark:text-custom-cream/60 mb-8 leading-relaxed">
                            {t('isPremiumModalMessage')}
                        </p>
                    </div>
                </BaseModalBody>
            </BaseModal>
        </div>
    );
}
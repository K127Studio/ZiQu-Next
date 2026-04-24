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
    Crown,
    AlertCircle,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useTranslations } from 'next-intl';
import { Button } from '@/components/common/button';
import DashboardTabHeading from '@/components/common/dashboard-tab-heading';
import { BaseModal, BaseModalBody } from '@/components/common/base-modal';
import { Select, SelectOption } from '@/components/common/select';
import { validateForm, buildQuizSchema } from '@/lib/validator';

// --- CONFIGURATION CONSTANTS ---
const QUESTION_OPTIONS: QUESTION_OPTIONS_TYPE[] = [
    { type: 'TEXT', isPremium: false },
    { type: 'IMAGE', isPremium: true },
    { type: 'PRESSURE', isPremium: false }
];

const SCORING_OPTIONS: SCORING_OPTIONS_TYPE[] = [
    { type: 'SINGLE', isPremium: false },
    { type: 'SEMI', isPremium: false },
    { type: 'PENALTY', isPremium: true }
];

// --- TYPES ---
type QUESTION_OPTIONS_TYPE =
    | { type: 'TEXT'; isPremium: false }
    | { type: 'IMAGE'; isPremium: true }
    | { type: 'PRESSURE'; isPremium: false };

type SCORING_OPTIONS_TYPE =
    | { type: 'SINGLE'; isPremium: false }
    | { type: 'SEMI'; isPremium: false }
    | { type: 'PENALTY'; isPremium: true };

interface AnswerFormState {
    id?: string;
    text: string;
    points: number;
    isCorrect: boolean;
}

interface QuestionFormState {
    id?: string;
    text: string;
    image?: File | string | null;
    type: QUESTION_OPTIONS_TYPE;
    scoringType: SCORING_OPTIONS_TYPE;
    answers: AnswerFormState[];
}

interface QuizFormProps {
    initialData?: {
        id?: string;
        title: string;
        themeId?: string;
        questionDuration: number;
        questions: any[]; // Mapped from QuizSummary or QuizWithQuestions
    };
    mode?: 'CREATE' | 'EDIT';
    availableThemes?: { id: string, name: string }[];
    currentPlanName?: string;
}

export function QuizForm({ initialData, mode = 'CREATE', availableThemes, currentPlanName }: QuizFormProps) {
    const router = useRouter();
    const t = useTranslations('QuizForm');
    const tCommon = useTranslations('Common');

    const [title, setTitle] = useState(initialData?.title || '');
    const [themeId, setThemeId] = useState(initialData?.themeId || '');
    const [questionDuration, setQuestionDuration] = useState(initialData?.questionDuration || 60);
    const [questions, setQuestions] = useState<QuestionFormState[]>(
        initialData?.questions.map(q => ({
            ...q,
            type: QUESTION_OPTIONS.find(o => o.type === (typeof q.type === 'string' ? q.type : q.type.type)) || QUESTION_OPTIONS[0],
            scoringType: SCORING_OPTIONS.find(o => o.type === (typeof q.scoringType === 'string' ? q.scoringType : q.scoringType.type)) || SCORING_OPTIONS[0],
            image: q.image ? (typeof q.image === 'string' ? q.image : `/api/quiz/image?questionId=${q.id}&t=${Date.now()}`) : null
        })) || []
    );
    const [loading, setLoading] = useState(false);
    const [validationErrors, setValidationErrors] = useState<string[]>([]);
    const [isPremiumModalOpen, setIsPremiumModalOpen] = useState(false);

    const hostPlan = currentPlanName?.toLowerCase() || null;

    const isPremiumHost = hostPlan === 'premium' || hostPlan === 'ultimate';

    // --- HANDLERS ---
    const addQuestion = () => {
        if (questions.length >= 30) return;

        const newQuestion: QuestionFormState = {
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

    const updateQuestion = (qId: string, updates: Partial<QuestionFormState>) => {
        setQuestions(questions.map(q => q.id === qId ? { ...q, ...updates } : q));
    };

    const handleOptionSelect = (qId: string, option: QUESTION_OPTIONS_TYPE | SCORING_OPTIONS_TYPE, isScoring: boolean) => {
        if (option.isPremium && !isPremiumHost) {
            setIsPremiumModalOpen(true);
            return;
        }

        if (isScoring) {
            resetScoring(qId, option as SCORING_OPTIONS_TYPE);
        } else {
            updateQuestion(qId, { type: option as QUESTION_OPTIONS_TYPE });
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

    const updateAnswer = (qId: string, aId: string, updates: Partial<AnswerFormState>) => {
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

    const resetScoring = (qId: string, scoringObj: SCORING_OPTIONS_TYPE) => {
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
            <DashboardTabHeading
                title={mode === 'CREATE' ? t('createTitle') : t('editTitle')}
                subtitle={t('configure')}
                sticky={true} // mantiene il backdrop-blur e il bordo
            >
                {/* I children vengono posizionati automaticamente a destra in un flex gap-4 */}
                <Button
                    onClick={() => router.back()}
                    variant="secondary"
                    size="md"
                    icon={<X size={16} />}
                >
                    {t('cancel')}
                </Button>

                <Button
                    onClick={handleSave}
                    disabled={loading}
                    variant="primary"
                    size="md"
                    icon={<Save size={16} />}
                >
                    {loading ? t('saving') : t('save')}
                </Button>
            </DashboardTabHeading>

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
                        <Select
                            value={themeId}
                            onChange={(value) => setThemeId(value)}
                        >
                            <SelectOption value="">{t('defaultTheme') || 'Default Theme'}</SelectOption>
                            {availableThemes?.map(theme => (
                                <SelectOption key={theme.id} value={theme.id}>{theme.name}</SelectOption>
                            ))}
                        </Select>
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
                            <span className="w-12 h-12 rounded-2xl bg-custom-dark dark:bg-custom-cream text-white dark:text-custom-dark flex items-center justify-center font-black text-lg shadow-lg">
                                {questions.length - qIndex}
                            </span>
                            <div className="flex-1 space-y-2">
                                <div className="flex justify-between items-center ml-2">
                                    <label className="text-[10px] font-black uppercase tracking-widest text-custom-dark/40 dark:text-custom-cream/40">
                                        {t('question')} {questions.length - qIndex} <span className="text-red-500 ml-1">*</span>
                                    </label>
                                </div>
                                <input
                                    type="text"
                                    value={q.text}
                                    maxLength={120}
                                    onChange={(e) => updateQuestion(q.id || '', { text: e.target.value })}
                                    placeholder={t('questionPlaceholder')}
                                    className="w-full border-b-2 border-custom-dark/10 dark:border-custom-cream/10 focus:border-custom-purple dark:focus:border-custom-cyan text-2xl font-bold p-2 transition-all outline-none text-custom-dark dark:text-custom-cream bg-transparent placeholder:opacity-20"
                                />
                            </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-8"> {/* FIX: items-end aiuta a pareggiare le basi */}
                            <div className="space-y-4">
                                <label className="text-[10px] font-black uppercase tracking-widest text-custom-dark/40 dark:text-custom-cream/40">
                                    {t('questionType')} <span className="text-red-500 ml-1">*</span>
                                </label>
                                {/* FIX: rimosso h-full dal container, aggiunto items-stretch */}
                                <div className="flex items-stretch gap-2 p-1.5 bg-custom-dark/5 dark:bg-custom-cream/5 rounded-2xl w-full">
                                    {QUESTION_OPTIONS.map((opt) => (
                                        <button
                                            key={opt.type}
                                            type="button"
                                            onClick={() => handleOptionSelect(q.id || '', opt, false)}
                                            className={cn(
                                                "flex-1 px-4 py-4 rounded-xl text-xs font-black uppercase transition-all flex items-center justify-center gap-2 outline-none focus-visible:ring-2 focus-visible:ring-custom-purple",
                                                q.type.type === opt.type
                                                    ? "bg-white dark:bg-custom-dark shadow-md text-custom-purple dark:text-custom-cyan"
                                                    : "text-custom-dark/40 dark:text-custom-cream/40 hover:bg-custom-dark/5"
                                            )}
                                        >
                                            {opt.type === 'TEXT' && <Type size={16} />}
                                            {opt.type === 'IMAGE' && <ImageIcon size={16} />}
                                            {opt.type === 'PRESSURE' && <AlertCircle size={16} />}
                                            <span className="truncate">{t(opt.type.toLowerCase() + 'Question')}</span>
                                            {opt.isPremium && <Crown className='text-yellow-500 shrink-0' size={14} />}
                                        </button>
                                    ))}
                                </div>

                                {/* Logica Immagine con altezza fissa per non rompere il layout */}
                                {q.type.type === 'IMAGE' && (
                                    <div className="animate-in fade-in slide-in-from-top-2 duration-300">
                                        {q.image ? (
                                            <div className="relative w-full h-44 rounded-2xl overflow-hidden border-2 border-custom-dark/10 dark:border-custom-cream/10 group/img shadow-inner">
                                                <img src={q.image instanceof File ? URL.createObjectURL(q.image) : q.image as string} alt="Preview" className="w-full h-full object-cover" />
                                                <div className="absolute inset-0 bg-black/40 opacity-0 group-hover/img:opacity-100 transition-opacity flex items-center justify-center">
                                                    <button onClick={() => updateQuestion(q.id || '', { image: null })} className="bg-red-500 text-white p-3 rounded-2xl hover:scale-110 transition-transform shadow-xl">
                                                        <Trash2 size={20} />
                                                    </button>
                                                </div>
                                            </div>
                                        ) : (
                                            <label className="w-full h-44 rounded-2xl border-2 border-dashed border-custom-dark/10 dark:border-custom-cream/10 flex flex-col items-center justify-center gap-2 cursor-pointer hover:border-custom-purple/50 hover:bg-custom-purple/5 transition-all group/upload">
                                                <div className="p-3 rounded-full bg-custom-dark/5 dark:bg-custom-cream/5 group-hover/upload:scale-110 transition-transform">
                                                    <ImageIcon className="text-custom-dark/30 dark:text-custom-cream/30 group-hover/upload:text-custom-purple" size={28} />
                                                </div>
                                                <span className="text-[10px] font-black uppercase text-custom-dark/40 dark:text-custom-cream/40 tracking-tighter">{t('uploadQuestionImage')}</span>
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
                                <Select
                                    value={q.scoringType.type}
                                    onChange={(value) => {
                                        const opt = SCORING_OPTIONS.find(o => o.type === value);
                                        if (opt) handleOptionSelect(q.id || '', opt, true);
                                    }}
                                >
                                    {SCORING_OPTIONS.map(opt => (
                                        <SelectOption
                                            key={opt.type}
                                            value={opt.type}
                                            icon={opt.isPremium ? <Crown size={16} className="text-yellow-500" /> : null}
                                        >
                                            {t(`scoringTypes.${opt.type}`)}
                                        </SelectOption>
                                    ))}
                                </Select>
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
                                                        <Select
                                                            value={a.points.toString()}
                                                            onChange={(value) => updateAnswer(q.id || '', a.id || '', { points: parseInt(value) })}
                                                            size='sm'
                                                            fullWidth={false}
                                                        >
                                                            {[0, 25, 50, 75, 100].map(p => <SelectOption key={p} value={p.toString()}>{p} pts</SelectOption>)}
                                                        </Select>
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
                            <Crown className='text-yellow-500' size={32} />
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
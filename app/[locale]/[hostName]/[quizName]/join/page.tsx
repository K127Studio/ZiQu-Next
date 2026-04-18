'use client';

import { useState, useEffect, use, useRef, useMemo } from 'react';
import { useRouter } from '@/lib/navigation';
import { useSearchParams } from 'next/navigation';
import { AvatarSelector } from '@/components/AvatarSelector';
import Pusher from 'pusher-js';
import { cn } from '@/lib/utils';
import {
    CheckCircle2,
    Gamepad2,
    Clock,
    Trophy,
    Lock,
    ArrowRight,
    AlertCircle
} from 'lucide-react';
import { useTranslations } from 'next-intl';

interface JoinPageProps {
    params: Promise<{
        locale: string;
        hostName: string;
        quizName: string;
    }>;
}

type LocalState = 'JOIN' | 'WAITING' | 'PLAYING' | 'RESULTS';

function deterministicShuffle<T>(array: T[], seed: string): T[] {
    const hash = (str: string) => {
        let h = 0;
        for (let i = 0; i < str.length; i++) {
            h = (h << 5) - h + str.charCodeAt(i);
            h |= 0;
        }
        return Math.abs(h);
    };

    return [...array].sort((a, b) => {
        const hashA = hash(seed + (a as any).id);
        const hashB = hash(seed + (b as any).id);
        return hashA - hashB;
    });
}

export default function JoinPage({ params }: JoinPageProps) {
    const { locale, hostName, quizName } = use(params);
    const router = useRouter();
    const searchParams = useSearchParams();
    const quizIdParam = searchParams.get('id');
    const t = useTranslations('Join');
    const tCommon = useTranslations('Common');
    const tHost = useTranslations('Host');
    const tRoot = useTranslations();

    // Security
    const [securityError, setSecurityError] = useState(false);
    const [invalidQuizError, setInvalidQuizError] = useState(false);

    // Player Data
    const [name, setName] = useState('');
    const [avatar, setAvatar] = useState('');
    const [playerId, setPlayerId] = useState<string | null>(null);
    const [score, setScore] = useState(0);

    // Quiz State from Host
    const [localState, setLocalState] = useState<LocalState>('JOIN');
    const localStateRef = useRef<LocalState>(localState);

    const updateLocalState = (val: typeof localState) => {
        setLocalState(val);
        localStateRef.current = val;
    };
    const [quizStatus, setQuizStatus] = useState<any>(null); // { state, question, questionIndex }
    const [selectedAnswer, setSelectedAnswer] = useState<string | null>(null);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [quizData, setQuizData] = useState<any>(null); // To store quiz info, etc.
    const [isPaused, setIsPaused] = useState(false);
    const [timeLeft, setTimeLeft] = useState(60);
    const [loading, setLoading] = useState(true);
    const syncTimeoutRef = useRef<NodeJS.Timeout | null>(null);

    const channelName = `quiz-${hostName}-${quizName}`;

    // 1. Join Quiz
    const handleJoin = async () => {
        if (!name || !avatar) return;

        // Check 1-player limit for samples
        if (quizData?.isSample && quizStatus?.players?.length >= 1) {
            alert("Sample quizzes are limited to 1 player.");
            return;
        }

        const id = crypto.randomUUID();
        const response = await fetch('/api/join', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ name, avatar, id, hostName, quizName }),
        });

        if (response.ok) {
            setPlayerId(id);
            updateLocalState('WAITING');
            // Include gameSessionId from quizStatus if available
            localStorage.setItem(`ziqu-player-${channelName}`, JSON.stringify({
                id,
                name,
                avatar,
                gameSessionId: quizStatus?.gameSessionId
            }));
        }
    };

    // 1.5 Fetch Quiz Metadata
    useEffect(() => {
        if (!quizIdParam) {
            setInvalidQuizError(true);
            setLoading(false);
            return;
        }

        fetch(`/api/quiz/public?hostName=${hostName}&quizName=${quizName}&id=${quizIdParam}`)
            .then(res => {
                if (!res.ok) throw new Error("Quiz not found or invalid ID");
                return res.json();
            })
            .then(data => {
                if (data.error) {
                    setInvalidQuizError(true);
                    setLoading(false);
                    return;
                }
                if (data.isSample && data.questions) {
                    data.questions = deterministicShuffle(data.questions, data.id);
                }
                setQuizData(data);
                setLoading(false);
            })
            .catch(err => {
                console.error("Failed to fetch quiz metadata:", err);
                setInvalidQuizError(true);
                setLoading(false);
            });
    }, [hostName, quizName, quizIdParam]);

    // 2. Real-time Listeners
    useEffect(() => {
        if (!playerId) return;

        const pusher = new Pusher(process.env.NEXT_PUBLIC_SOKETI_KEY!, {
            wsHost: process.env.NEXT_PUBLIC_SOKETI_HOST!,
            wsPort: Number(process.env.NEXT_PUBLIC_SOKETI_PORT!),
            wssPort: Number(process.env.NEXT_PUBLIC_SOKETI_PORT!),
            forceTLS: process.env.NEXT_PUBLIC_USE_TLS === 'true',
            cluster: '',
            disableStats: true,
            enabledTransports: ['ws', 'wss'],
        });

        const channel = pusher.subscribe(channelName);

        // TRIGGER SYNC REQUEST: After subscription, ask the Host for current state
        channel.bind('pusher:subscription_succeeded', () => {
            console.log("Joined channel, requesting sync...");
            fetch('/api/quiz/sync', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ channelName }),
            });

            // Set timeout: If no status-update received in 2s, assume host is gone
            if (syncTimeoutRef.current) clearTimeout(syncTimeoutRef.current);
            syncTimeoutRef.current = setTimeout(() => {
                if (localStateRef.current === 'WAITING' || localStateRef.current === 'PLAYING' || localStateRef.current === 'RESULTS') {
                    console.log("Sync timeout: Host not responding, resetting session.");
                    localStorage.removeItem(`ziqu-player-${channelName}`);
                    setPlayerId(null);
                    updateLocalState('JOIN');
                    setQuizStatus(null);
                }
            }, 2000);
        });

        channel.bind('status-update', (data: any) => {
            console.log("Received status update:", data.state);
            if (syncTimeoutRef.current) clearTimeout(syncTimeoutRef.current);

            // Check if gameSessionId matches
            const savedSessionJSON = localStorage.getItem(`ziqu-player-${channelName}`);
            const savedSession = savedSessionJSON ? JSON.parse(savedSessionJSON) : {};

            if (data.gameSessionId && savedSession.gameSessionId && data.gameSessionId !== savedSession.gameSessionId) {
                // If we are WAITING, we just adopt the new session ID instead of resetting
                // This happens when the host starts a new match from the lobby
                if (localStateRef.current === 'WAITING' || localStateRef.current === 'JOIN') {
                    console.log("Adopting new Match Session ID while waiting.");
                    localStorage.setItem(`ziqu-player-${channelName}`, JSON.stringify({
                        ...savedSession,
                        gameSessionId: data.gameSessionId,
                        score: 0,
                        lastQuestionIndex: -1
                    }));
                } else {
                    console.log("Session ID mismatch! New Match detected. Resetting local session.");
                    localStorage.removeItem(`ziqu-player-${channelName}`);
                    setPlayerId(null);
                    setLocalState('JOIN');
                    setQuizStatus(null);
                    setScore(0);
                    setSelectedAnswer(null);
                    setIsSubmitting(false);
                    return;
                }
            }

            setQuizStatus(data);
            setIsPaused(!!data.isPaused);

            if (data.state === 'QUESTION') {
                updateLocalState('PLAYING');

                // Only reset selectedAnswer if it's a NEW question
                if (savedSession.lastQuestionIndex !== data.questionIndex) {
                    setSelectedAnswer(null);
                    setIsSubmitting(false);
                }

                if (data.timeLeft !== undefined) {
                    setTimeLeft(data.timeLeft);
                }
            } else if (data.state === 'REVEAL') {
                updateLocalState('RESULTS');
            } else if (data.state === 'FINAL_RESULTS') {
                updateLocalState('RESULTS');
                pusher.disconnect();
            }
        });

        return () => {
            pusher.unsubscribe(channelName);
            pusher.disconnect();
        };
    }, [playerId, channelName]);

    useEffect(() => {
        const saved = localStorage.getItem(`ziqu-player-${channelName}`);
        if (saved) {
            try {
                const { id, name, avatar, score: savedScore, selectedAnswer: savedAns, isSubmitting: savedSub, localState: savedLocalState } = JSON.parse(saved);
                setPlayerId(id);
                setName(name);
                setAvatar(avatar);
                if (savedLocalState) updateLocalState(savedLocalState); // Use updateLocalState for rehydration
                setScore(savedScore || 0);
                setSelectedAnswer(savedAns || null);
                setIsSubmitting(savedSub || false);
                // The following line is redundant if savedLocalState is handled above
                // if (localState === 'JOIN') setLocalState('WAITING');
            } catch (e) {
                console.error("Failed to parse saved player session", e);
            }
        }
    }, [channelName]);

    // Update localStorage when score or answers change
    useEffect(() => {
        if (playerId && quizStatus?.state !== 'FINAL_RESULTS') {
            const currentData = JSON.parse(localStorage.getItem(`ziqu-player-${channelName}`) || '{}');
            localStorage.setItem(`ziqu-player-${channelName}`, JSON.stringify({
                ...currentData,
                score,
                selectedAnswer,
                isSubmitting,
                localState,
                gameSessionId: quizStatus?.gameSessionId || currentData.gameSessionId,
                lastQuestionIndex: quizStatus?.questionIndex
            }));
        }
    }, [score, playerId, channelName, selectedAnswer, isSubmitting, quizStatus, localState]);

    // --- DYNAMIC VIEW ---
    const currentView = localState === 'JOIN' ? 'JOIN' :
        (quizStatus?.state === 'QUESTION') ? 'PLAYING' :
            (quizStatus?.state === 'REVEAL' || quizStatus?.state === 'FINAL_RESULTS') ? 'RESULTS' :
                localState;

    const currentQuestion = quizStatus?.question;
    const shuffledAnswers = useMemo(() => {
        if (!currentQuestion?.answers) return [];
        return deterministicShuffle(currentQuestion.answers, currentQuestion.id);
    }, [currentQuestion?.id, currentQuestion?.answers]);

    const isPressure = currentQuestion?.type === 'PRESSURE';

    // Timer Logic for Player
    useEffect(() => {
        if (currentView !== 'PLAYING' || isPaused) return;

        const timer = setInterval(() => {
            setTimeLeft(prev => (prev > 0 ? prev - 1 : 0));
        }, 1000);

        return () => clearInterval(timer);
    }, [currentView, isPaused, quizStatus?.questionIndex]);

    // 3. Submit Answer
    const submitAnswer = async (answerId: string, points: number) => {
        if (selectedAnswer || isSubmitting) return;

        setSelectedAnswer(answerId);
        setIsSubmitting(true);

        const earnedPoints = points > 0 ? points + timeLeft : points;

        try {
            await fetch('/api/quiz/answer', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ channelName, playerId, answerId, points: earnedPoints }),
            });
            // Always update local score (handles negative points like -25)
            setScore(prev => prev + earnedPoints);
        } catch (err) {
            console.error(err);
            setIsSubmitting(false);
            setSelectedAnswer(null);
        }
    };

    // --- DYNAMIC VIEW ---
    // If we have a quizStatus, it should drive the main view

    // --- RENDER ---
    if (loading) return (
        <div className="min-h-screen bg-custom-dark flex flex-col items-center justify-center p-8 space-y-6">
            <div className="w-16 h-16 bg-white/10 rounded-2xl flex items-center justify-center animate-pulse border border-white/20">
                <Gamepad2 className="text-white/40" size={32} />
            </div>
            <div className="flex flex-col items-center gap-2">
                <div className="h-4 w-32 bg-white/10 rounded-full animate-pulse" />
                <div className="h-2 w-20 bg-white/5 rounded-full animate-pulse" />
            </div>
        </div>
    );

    return (
        <div className="min-h-screen relative overflow-hidden">
            {/* SECURITY ERROR OVERLAY */}
            {securityError && (
                <div className="fixed inset-0 z-200 bg-custom-dark flex flex-col items-center justify-center p-8 text-center">
                    <div className="w-20 h-20 bg-red-500/20 rounded-full flex items-center justify-center mb-8 border border-red-500/50">
                        <Lock className="text-red-500" size={40} />
                    </div>
                    <h2 className="text-3xl font-black text-white uppercase tracking-tighter mb-4">
                        Access Denied
                    </h2>
                    <p className="text-slate-400 font-bold uppercase text-[10px] tracking-[0.2em] max-w-xs leading-relaxed">
                        Invalid or missing security token. Please scan the QR code again from the Host's screen.
                    </p>
                </div>
            )}

            {/* INVALID QUIZ ERROR OVERLAY */}
            {invalidQuizError && (
                <div className="fixed inset-0 z-200 bg-custom-dark flex flex-col items-center justify-center p-8 text-center">
                    <div className="w-20 h-20 bg-red-500/20 rounded-full flex items-center justify-center mb-8 border border-red-500/50">
                        <AlertCircle className="text-red-500" size={40} />
                    </div>
                    <h2 className="text-3xl font-black text-white uppercase tracking-tighter mb-4">
                        {t('accessDenied')}
                    </h2>
                    <p className="text-slate-400 font-bold uppercase text-[10px] tracking-[0.2em] max-w-xs leading-relaxed">
                        {t('invalidQuiz')}
                    </p>
                </div>
            )}

            {/* GLOBAL PAUSE OVERLAY */}
            {isPaused && currentView !== 'JOIN' && (
                <div className="fixed inset-0 z-100 bg-custom-dark/95 backdrop-blur-xl flex flex-col items-center justify-center p-8 text-center animate-in fade-in duration-500">
                    <div className="w-20 h-20 bg-custom-pink rounded-full flex items-center justify-center mb-8 animate-bounce shadow-[0_0_30px_rgba(251,100,182,0.5)]">
                        <Gamepad2 className="text-white" size={40} />
                    </div>
                    <h2 className="text-3xl font-black text-white uppercase tracking-tighter mb-4">
                        {tHost('pauseTitle')}
                    </h2>
                    <p className="text-sm font-black text-custom-cyan uppercase italic tracking-widest opacity-80">
                        {tHost('pauseSubtitle')}
                    </p>
                </div>
            )}

            {/* UI - Render Join Form */}
            {currentView === 'JOIN' && (
                <div className="min-h-screen bg-custom-cream flex flex-col items-center justify-center p-6">
                    <div className="w-full max-w-sm bg-white p-8 rounded-4xl shadow-xl space-y-8 border border-custom-dark/10 relative z-10">
                        <div className="space-y-4">
                            <label className="text-[10px] font-black uppercase text-custom-dark/40 tracking-widest ml-1">{t('nickname')}</label>
                            <input
                                type="text"
                                value={name}
                                onChange={(e) => setName(e.target.value)}
                                placeholder={t('placeholder')}
                                className="w-full bg-custom-cream border-none rounded-2xl px-6 py-4 font-bold text-custom-dark focus:ring-4 focus:ring-custom-cyan/20 transition-all outline-none"
                            />
                        </div>

                        <div className="space-y-4">
                            <label className="text-[10px] font-black uppercase text-custom-dark/40 tracking-widest ml-1 text-center block">{t('avatar')}</label>
                            <AvatarSelector onSelect={setAvatar} selectedAvatar={avatar} />
                        </div>

                        <button
                            onClick={handleJoin}
                            disabled={!name || !avatar}
                            className="w-full bg-custom-purple text-white py-5 rounded-2xl font-black uppercase text-sm tracking-widest hover:bg-custom-cyan disabled:opacity-50 transition-all active:scale-95 flex items-center justify-center gap-2"
                        >
                            {t('joinBtn')} <ArrowRight size={16} />
                        </button>
                    </div>
                </div>
            )}

            {/* UI - Waiting Room */}
            {currentView === 'WAITING' && (
                <div className="min-h-screen bg-custom-purple flex flex-col items-center relative overflow-hidden">
                    {quizData?.bannerImage && (
                        <div className="w-full h-32 md:h-48 relative overflow-hidden mb-8 shadow-lg">
                            <img
                                src={`/api/quiz/image?quizId=${quizData.id}&t=${new Date(quizData.updatedAt).getTime()}`}
                                alt="Banner"
                                className="w-full h-full object-cover"
                            />
                            <div className="absolute inset-0 bg-custom-dark/60 backdrop-blur-[1px]" />
                        </div>
                    )}

                    <div className="absolute inset-0 opacity-10 pointer-events-none overflow-hidden">
                        <Gamepad2 size={400} className="absolute -top-20 -left-20 rotate-12" />
                        <Trophy size={300} className="absolute -bottom-20 -right-20 -rotate-12" />
                    </div>

                    <div className={cn("flex flex-col items-center justify-center flex-1 space-y-8 z-10", quizData?.bannerImage && "-mt-12")}>
                        <div className="w-24 h-24 rounded-full bg-white/20 border-4 border-white/30 flex items-center justify-center animate-bounce shadow-2xl overflow-hidden">
                            <img src={avatar} className="w-full h-full object-contain" />
                        </div>

                        <div className="space-y-4">
                            <h1 className="text-xs font-black uppercase tracking-[0.5em] text-custom-cream/60">{t('youAreIn')}</h1>
                            <p className="text-5xl font-black text-white uppercase italic drop-shadow-xl">{name}</p>
                            {quizData?.isSample && (
                                <p className="text-[10px] font-black text-custom-yellow uppercase tracking-widest text-center">
                                    {tRoot(quizData.title)}
                                </p>
                            )}
                        </div>

                        <div className="bg-white/10 backdrop-blur-md px-8 py-4 rounded-3xl border border-white/20 flex items-center gap-3 animate-pulse">
                            <Clock className="text-white" size={20} />
                            <span className="text-white font-black uppercase text-sm tracking-widest">{t('waiting')}</span>
                        </div>
                    </div>
                </div>
            )}

            {/* UI - Question View */}
            {currentView === 'PLAYING' && (
                <div className={cn(
                    "min-h-screen p-4 flex flex-col relative overflow-hidden transition-colors duration-1000",
                    quizStatus?.question?.type === 'PRESSURE' ? "animate-pressure-combined" : "bg-custom-dark"
                )}>
                    {/* Question Reveal / Wait Overlay */}
                    {selectedAnswer && !isPaused && (
                        <div className="absolute inset-0 z-40 bg-custom-dark/60 backdrop-blur-sm flex flex-col items-center justify-center p-8 text-center animate-in fade-in duration-500">
                            <div className="w-20 h-20 bg-custom-purple rounded-full flex items-center justify-center mb-8 animate-pulse shadow-[0_0_30px_rgba(194,122,255,0.5)]">
                                <CheckCircle2 className="text-white" size={40} />
                            </div>
                            <h2 className="text-3xl font-black text-white uppercase tracking-tighter mb-4">
                                {t('answerSent')}
                            </h2>
                            <p className="text-sm font-black text-custom-cream/60 uppercase italic tracking-widest opacity-80">
                                {t('stayTuned')}
                            </p>
                        </div>
                    )}

                    {/* Timebar */}
                    <div className="absolute top-0 left-0 w-full h-2 bg-custom-dark z-30 shadow-lg">
                        <div
                            className={cn(
                                "h-full transition-all duration-1000 ease-linear rounded-r-full",
                                timeLeft > 30 ? "bg-emerald-500 shadow-[0_0_15px_rgba(16,185,129,0.5)]" :
                                    timeLeft > 10 ? "bg-amber-500 shadow-[0_0_15px_rgba(245,158,11,0.5)]" :
                                        "bg-red-500 shadow-[0_0_20px_rgba(239,68,68,0.8)] animate-pulse"
                            )}
                            style={{ width: `${(timeLeft / (isPressure ? Math.floor((quizData?.questionDuration || 60) / 2) : (quizData?.questionDuration || 60))) * 100}%` }}
                        />
                    </div>

                    {/* RED FLASH BACKGROUND */}
                    {timeLeft <= 10 && !selectedAnswer && !isPaused && (
                        <div className="absolute inset-0 bg-red-500 animate-[flash_0.5s_infinite] opacity-10 pointer-events-none z-0" />
                    )}

                    {/* Header Small */}
                    <header className="flex justify-between items-center py-4 px-2 mt-2 z-10 relative">
                        <div className="bg-custom-dark px-4 py-2 rounded-xl border border-custom-cream/5">
                            <span className="text-custom-cream/40 font-bold uppercase text-[10px] tracking-widest">
                                Q{(quizStatus?.questionIndex || 0) + 1}
                            </span>
                        </div>

                        {!selectedAnswer && !isPaused && (
                            <div className={cn(
                                "text-4xl font-black tabular-nums transition-all drop-shadow-glow",
                                timeLeft <= 10 ? "text-red-500 scale-110" : "text-white"
                            )}>
                                {timeLeft}
                            </div>
                        )}

                        <div className="bg-custom-pink/20 px-4 py-2 rounded-xl border border-custom-pink/30">
                            <span className="text-custom-pink font-bold text-xs tabular-nums">{score} {tCommon('points')}</span>
                        </div>
                    </header>

                    <div className="flex-1 flex flex-col justify-center space-y-8 animate-in fade-in duration-500">
                        {selectedAnswer ? (
                            <div className="text-center space-y-6">
                                <div className="w-24 h-24 bg-custom-purple rounded-full flex items-center justify-center mx-auto shadow-2xl animate-bounce">
                                    <CheckCircle2 size={48} className="text-white" />
                                </div>
                                <div className="space-y-2">
                                    <h2 className="text-3xl font-black text-white uppercase italic">{t('answerSent')}</h2>
                                    <p className="text-custom-cream/40 font-bold uppercase text-[10px] tracking-[0.2em]">{t('stayTuned')}</p>
                                </div>
                            </div>
                        ) : (
                            <>
                                {quizStatus?.question && (
                                    <>
                                        <h2 className={cn(
                                            "text-2xl md:text-3xl font-black uppercase text-center leading-tight",
                                            quizStatus.question.type === 'PRESSURE' ? "text-red-600 animate-pressure" : "text-white"
                                        )}>
                                            {quizData?.isSample ? tRoot(quizStatus.question.text) : quizStatus.question.text}
                                        </h2>

                                        {quizStatus.question.image && (
                                            <div className="w-full max-w-sm aspect-video rounded-3xl overflow-hidden shadow-2xl border-2 border-custom-dark/60 mx-auto animate-in zoom-in-95 duration-500">
                                                <img
                                                    src={`/api/quiz/image?questionId=${quizStatus.question.id}&t=${Date.now()}`}
                                                    className="w-full h-full object-cover"
                                                    alt="Question"
                                                />
                                            </div>
                                        )}

                                        <div className="grid grid-cols-1 gap-4 pt-4">
                                            {shuffledAnswers
                                                .filter((ans: any) => ans.text && ans.text.trim() !== '')
                                                .map((ans: any, idx: number) => (
                                                    <button
                                                        key={ans.id}
                                                        onClick={() => submitAnswer(ans.id, ans.points)}
                                                        disabled={selectedAnswer !== null || isSubmitting}
                                                        className={cn(
                                                            "w-full p-4 rounded-2xl border-2 text-left transition-all duration-300 flex items-center gap-4",
                                                            isPressure ? "border-red-900/50 bg-red-950/20 text-red-500" : "border-custom-dark/10 bg-white text-custom-dark",
                                                            selectedAnswer === ans.id && (isPressure ? "bg-red-600 text-white border-red-400" : "bg-custom-purple text-white border-custom-purple shadow-lg"),
                                                            selectedAnswer !== null && selectedAnswer !== ans.id && "opacity-50 grayscale scale-95"
                                                        )}
                                                    >
                                                        <div className="flex items-center gap-3">
                                                            <span className="opacity-50 text-xs shrink-0">0{idx + 1}</span>
                                                            <span className="wrap-break-word">{quizData?.isSample ? tRoot(ans.text) : ans.text}</span>
                                                        </div>
                                                    </button>
                                                ))}
                                        </div>
                                    </>
                                )}
                            </>
                        )}
                    </div>
                </div>
            )}

            {/* UI - Results View */}
            {currentView === 'RESULTS' && (
                <div className={cn(
                    "min-h-screen p-6 flex flex-col items-center justify-center text-center space-y-8 transition-colors duration-1000",
                    (() => {
                        if (quizStatus?.state === 'FINAL_RESULTS') return "";
                        if (!selectedAnswer) return isPressure ? "bg-red-950" : "bg-red-600";
                        const question = quizStatus?.question;
                        const myAnswer = question?.answers?.find((a: any) => a.id === selectedAnswer);
                        const pts = myAnswer?.points || 0;
                        const type = question?.scoringType;

                        if (type === 'SINGLE') return pts > 0 ? "bg-emerald-600" : "bg-red-600";
                        if (type === 'PENALTY') {
                            if (pts > 0) return "bg-emerald-600";
                            if (pts < 0) return "bg-red-600";
                            return "bg-slate-600";
                        }
                        if (pts >= 100) return "bg-emerald-600";
                        if (pts >= 75) return "bg-amber-500";
                        if (pts >= 50) return "bg-orange-500";
                        if (pts >= 25) return "bg-orange-600";
                        return "bg-red-600";
                    })()
                )}>

                    <div className="animate-in zoom-in duration-700">
                        {quizStatus?.state === 'FINAL_RESULTS' ? (
                            <Trophy size={100} className="text-white mx-auto drop-shadow-2xl" />
                        ) : (
                            (() => {
                                const question = quizStatus?.question;
                                const myAnswer = question?.answers?.find((a: any) => a.id === selectedAnswer);
                                return (myAnswer?.points || 0) > 0 ? <CheckCircle2 size={100} className="text-white mx-auto" /> : <AlertCircle size={100} className="text-white mx-auto" />;
                            })()
                        )}
                    </div>

                    <div className="space-y-4">
                        <h1 className="text-4xl font-black text-white uppercase italic tracking-tight">
                            {quizStatus?.state === 'FINAL_RESULTS' ? t('exit') + "!" : (selectedAnswer ? (((quizStatus?.question?.answers?.find((a: any) => a.id === selectedAnswer)?.points || 0) > 0) ? t('correct') : t('wrong')) : t('timeExpired'))}
                        </h1>
                        {quizStatus?.state !== 'FINAL_RESULTS' && (
                            <div className="space-y-2">
                                <p className="text-white/60 font-bold uppercase text-[10px] tracking-[0.3em]">{t('correctAnswerWas')}</p>
                                <p className="text-white font-black uppercase text-xl">
                                    {quizData?.isSample 
                                        ? tRoot(quizStatus?.question?.answers?.find((a: any) => a.points > 0)?.text || '') 
                                        : quizStatus?.question?.answers?.find((a: any) => a.points > 0)?.text}
                                </p>
                            </div>
                        )}
                    </div>

                    <div className="bg-black/20 p-8 rounded-4xl border border-white/10 w-full max-w-md transition-all duration-1000 relative overflow-hidden">
                        {quizStatus?.state === 'FINAL_RESULTS' && quizStatus?.isNewRecord && quizStatus?.recordWinnerId === playerId && (
                            <div className="absolute top-0 right-0 bg-white text-amber-600 px-4 py-1 rounded-bl-2xl font-black text-[10px] tracking-widest animate-pulse shadow-xl">
                                {t('newRecord')}
                            </div>
                        )}
                        <p className="text-white/40 text-[10px] font-black uppercase tracking-widest mb-1">{t('totalScore')}</p>
                        <p className="text-6xl font-black text-white tabular-nums">{score}</p>
                        {quizStatus?.state === 'FINAL_RESULTS' && quizStatus?.isNewRecord && quizStatus?.recordWinnerId === playerId && (
                            <div className="mt-4 flex items-center justify-center gap-2 text-white font-black uppercase text-xs animate-bounce">
                                <Trophy size={16} /> {t('setRecord')}
                            </div>
                        )}
                    </div>

                    {quizStatus?.state === 'FINAL_RESULTS' && quizStatus?.players && (
                        <div className="w-full max-w-md mt-8 space-y-3">
                            <h3 className="text-white font-black uppercase text-xs tracking-[0.2em] mb-4">{tHost('finalRankings')}</h3>
                            {quizStatus.players.slice(0, 10).map((p: any, i: number) => (
                                <div key={p.id} className={cn(
                                    "p-4 rounded-2xl flex items-center justify-between border transition-all",
                                    p.id === playerId ? "bg-white/20 border-white/40 scale-105" : "bg-black/20 border-white/5"
                                )}>
                                    <div className="flex items-center gap-4">
                                        <span className={cn("text-xl font-black italic w-6",
                                            i === 0 ? "text-amber-400" : i === 1 ? "text-slate-300" : i === 2 ? "text-orange-400" : "text-white/20")}>
                                            #{i + 1}
                                        </span>
                                        <div className="w-8 h-8 rounded-lg bg-custom-purple overflow-hidden">
                                            {p.avatar && <img src={p.avatar} className="w-full h-full object-cover" />}
                                        </div>
                                        <span className="text-sm font-bold text-white uppercase truncate max-w-[120px]">{p.name}</span>
                                    </div>
                                    <span className="text-custom-pink font-black text-sm">{p.score || 0}</span>
                                </div>
                            ))}
                        </div>
                    )}

                    {quizStatus?.state !== 'FINAL_RESULTS' && (
                        <div className="bg-white/10 px-6 py-3 rounded-2xl animate-pulse">
                            <span className="text-white font-bold uppercase text-[10px] tracking-widest">{t('waitNext')}</span>
                        </div>
                    )}

                </div>
            )}
        </div>
    );
}

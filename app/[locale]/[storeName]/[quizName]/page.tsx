'use client';

import { useEffect, useState, use, useRef } from 'react';
import { Player } from '@/lib/types';
import { PlayerList } from '@/components/PlayerList';
import Pusher from 'pusher-js';
import { cn } from '@/lib/utils';
import {
    Trophy,
    Gamepad2,
    Clock,
    Users,
    CheckCircle2,
    AlertCircle
} from 'lucide-react';
import { useTranslations } from 'next-intl';
import { Link } from '@/lib/navigation';

interface HostPageProps {
    params: Promise<{
        locale: string;
        storeName: string;
        quizName: string;
    }>;
}

type QuizState = 'LOBBY' | 'QUESTION' | 'REVEAL' | 'FINAL_RESULTS';

export default function HostPage({ params }: HostPageProps) {
    const { locale, storeName, quizName } = use(params);
    const t = useTranslations('Host');
    const tCommon = useTranslations('Common');
    const tQuizForm = useTranslations('QuizForm');

    // Quiz Data & State
    const [quizData, setQuizData] = useState<any>(null);
    const [gameState, setGameState] = useState<QuizState>('LOBBY');
    const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
    const [loading, setLoading] = useState(true);
    const [recordStatus, setRecordStatus] = useState<{ isNewRecord: boolean; recordWinnerId: string | null }>({
        isNewRecord: false,
        recordWinnerId: null,
    });
    const [isPaused, setIsPaused] = useState(false);
    const [gameSessionId, setGameSessionId] = useState<number | null>(null);
    const [hasRehydrated, setHasRehydrated] = useState(false);

    // Players & Progress
    const [players, setPlayers] = useState<Player[]>([]);
    const [playerAnswers, setPlayerAnswers] = useState<Record<string, string>>({}); // playerId -> answerId

    // Timer
    const [timeLeft, setTimeLeft] = useState(60);
    const [currentQuestionDuration, setCurrentQuestionDuration] = useState(60);
    const timerRef = useRef<NodeJS.Timeout | null>(null);
    const stateRef = useRef<{
        state: QuizState;
        index: number;
        isPaused: boolean;
        timeLeft: number;
        quizData: any;
        gameSessionId: number | null;
    }>({
        state: 'LOBBY',
        index: 0,
        isPaused: false,
        timeLeft: 60,
        quizData: null,
        gameSessionId: null
    });

    // Keep ref updated for sync responses
    useEffect(() => {
        stateRef.current = {
            state: gameState,
            index: currentQuestionIndex,
            isPaused,
            timeLeft,
            quizData,
            gameSessionId
        };
    }, [gameState, currentQuestionIndex, isPaused, timeLeft, quizData, gameSessionId]);

    const channelName = `quiz-${storeName}-${quizName}`;

    // URLs
    const joinLink = typeof window !== 'undefined'
        ? `${window.location.origin}/${locale}/${storeName}/${quizName}/join`
        : '';
    const qrCodeUrl = `https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=${encodeURIComponent(joinLink)}`;

    useEffect(() => {
        // 1. Fetch static quiz data
        fetch(`/api/quiz/public?storeName=${storeName}&quizName=${quizName}`)
            .then(res => res.json())
            .then(data => {
                if (!data.error) {
                    setQuizData(data);
                }
                setLoading(false);
            })
            .catch(() => setLoading(false));

        // 2. Rehydrate from localStorage
        const urlParams = new URLSearchParams(window.location.search);
        const isFresh = urlParams.get('fresh') === 'true';

        if (isFresh) {
            localStorage.removeItem(`host-session-${channelName}`);
            // Scrub the fresh=true param so future refreshes rehydrate
            const newUrl = window.location.pathname;
            window.history.replaceState({}, '', newUrl);
        }

        const saved = isFresh ? null : localStorage.getItem(`host-session-${channelName}`);

        if (saved) {
            try {
                const parsed = JSON.parse(saved);
                if (parsed.players) setPlayers(parsed.players);
                if (parsed.gameState) setGameState(parsed.gameState);
                if (parsed.currentQuestionIndex !== undefined) setCurrentQuestionIndex(parsed.currentQuestionIndex);
                if (parsed.playerAnswers) setPlayerAnswers(parsed.playerAnswers);
                if (parsed.timeLeft !== undefined) setTimeLeft(parsed.timeLeft);
                if (parsed.currentQuestionDuration !== undefined) setCurrentQuestionDuration(parsed.currentQuestionDuration);
                if (parsed.isPaused !== undefined) setIsPaused(parsed.isPaused);
                if (parsed.gameSessionId) setGameSessionId(parsed.gameSessionId);
            } catch (e) {
                console.error("Failed to parse saved host state", e);
            }
        } else if (!isFresh) {
            // Not fresh but no save? Initialize session ID
            setGameSessionId(Date.now());
        }
        setHasRehydrated(true);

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

        channel.bind('player-joined', (newPlayer: Player) => {
            setPlayers((prev) => prev.find(p => p.id === newPlayer.id) ? prev : [...prev, newPlayer]);
        });

        channel.bind('answer-submitted', (data: { playerId: string, answerId: string, points: number }) => {
            setPlayerAnswers(prev => ({ ...prev, [data.playerId]: data.answerId }));
            setPlayers(prev => prev.map(p => p.id === data.playerId ? { ...p, score: (p.score || 0) + data.points } : p));
        });

        channel.bind('request-sync', () => {
            const { state, index, isPaused: paused, timeLeft: time, quizData: data, gameSessionId: sessionId } = stateRef.current;
            if (data) {
                // Send current state immediately to the syncing player
                fetch('/api/quiz/status', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        channelName,
                        state,
                        questionIndex: index,
                        isPaused: paused,
                        question: (state === 'QUESTION' || state === 'REVEAL') ? data.questions[index] : null,
                        timeLeft: time,
                        gameSessionId: sessionId
                    }),
                });
            }
        });

        return () => {
            pusher.unsubscribe(channelName);
            pusher.disconnect();
        };
    }, [storeName, quizName, channelName]);

    // Persistence Hook
    useEffect(() => {
        if (!loading && quizData && hasRehydrated) {
            localStorage.setItem(`host-session-${channelName}`, JSON.stringify({
                players,
                gameState,
                currentQuestionIndex,
                playerAnswers,
                timeLeft,
                currentQuestionDuration,
                gameSessionId,
                isPaused
            }));
        }
    }, [players, gameState, currentQuestionIndex, playerAnswers, loading, quizData, channelName, timeLeft, currentQuestionDuration, gameSessionId, isPaused, hasRehydrated]);

    // Handlers
    const startQuiz = async () => {
        const newSessionId = Date.now();
        setGameSessionId(newSessionId);

        // Reset all current players scores for the new match
        setPlayers(prev => prev.map(p => ({ ...p, score: 0 })));
        setPlayerAnswers({});

        let duration = quizData?.questionDuration || 60;
        const firstQuestion = quizData?.questions?.[0];
        if (firstQuestion?.type === 'PRESSURE') {
            duration = Math.floor(duration / 2);
        }
        setCurrentQuestionDuration(duration);
        setTimeLeft(duration);
        setGameState('QUESTION');
        broadcastStatusUpdate('QUESTION', 0, {
            timeLeft: duration,
            gameSessionId: newSessionId
        });
    };

    // Global Timer Effect (Declarative & Robust)
    useEffect(() => {
        if (gameState !== 'QUESTION' || isPaused) {
            if (timerRef.current) {
                clearInterval(timerRef.current);
                timerRef.current = null;
            }
            return;
        }

        // Always clear before starting a new one just in case
        if (timerRef.current) clearInterval(timerRef.current);

        console.log("[TIMER] Starting host interval");
        timerRef.current = setInterval(() => {
            setTimeLeft(prev => {
                if (prev <= 1) {
                    revealAnswer();
                    return 0;
                }
                return prev - 1;
            });
        }, 1000);

        return () => {
            if (timerRef.current) {
                console.log("[TIMER] Cleaning up host interval");
                clearInterval(timerRef.current);
                timerRef.current = null;
            }
        };
    }, [gameState, isPaused, currentQuestionIndex]);

    const transitionTimerRef = useRef<NodeJS.Timeout | null>(null);

    const revealAnswer = () => {
        if (timerRef.current) clearInterval(timerRef.current);
        setGameState('REVEAL');
        broadcastState('REVEAL', currentQuestionIndex);

        // Auto transition after 5 seconds
        if (transitionTimerRef.current) clearTimeout(transitionTimerRef.current);
        transitionTimerRef.current = setTimeout(() => {
            nextQuestion();
        }, 5000);
    };

    const nextQuestion = async () => {
        if (transitionTimerRef.current) clearTimeout(transitionTimerRef.current);
        const nextIndex = currentQuestionIndex + 1;
        if (nextIndex < quizData.questions.length) {
            setCurrentQuestionIndex(nextIndex);
            setPlayerAnswers({});
            let duration = quizData?.questionDuration || 60;
            const nextQuestionData = quizData.questions[nextIndex];
            if (nextQuestionData?.type === 'PRESSURE') {
                duration = Math.floor(duration / 2);
            }
            setCurrentQuestionDuration(duration);
            setTimeLeft(duration);
            setGameState('QUESTION');
            broadcastState('QUESTION', nextIndex, { timeLeft: duration });
        } else {
            await finishQuiz();
        }
    };

    const finishQuiz = async () => {
        if (timerRef.current) clearInterval(timerRef.current);
        if (transitionTimerRef.current) clearTimeout(transitionTimerRef.current);

        setGameState('FINAL_RESULTS');

        // 1. Calculate winner and check record
        const sortedPlayers = [...players].sort((a, b) => (b.score || 0) - (a.score || 0));
        const winner = sortedPlayers[0];
        let recordData: { isNewRecord: boolean; recordWinnerId: string | null } = { isNewRecord: false, recordWinnerId: null };

        if (winner && winner.score > 0) {
            try {
                const res = await fetch('/api/host/record', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        storeName,
                        score: winner.score,
                        playerId: winner.id
                    })
                });
                const data = await res.json();
                if (data.isNewRecord) {
                    recordData = { isNewRecord: true, recordWinnerId: winner.id };
                }
            } catch (err) {
                console.error("Record update failed:", err);
            }
        }

        setRecordStatus(recordData);
        broadcastState('FINAL_RESULTS', -1, recordData);
    };

    const togglePause = () => {
        const newPausedState = !isPaused;
        setIsPaused(newPausedState);
        broadcastStatusUpdate(gameState, currentQuestionIndex, { isPaused: newPausedState });
    };

    const terminateGame = async () => {
        if (confirm(t('terminateConfirm'))) {
            await finishQuiz();
        }
    };

    const broadcastState = async (state: QuizState, questionIndex: number, extraData: any = {}) => {
        broadcastStatusUpdate(state, questionIndex, extraData);
    };

    const broadcastStatusUpdate = async (state: QuizState, questionIndex: number, extraData: any = {}) => {
        try {
            await fetch('/api/quiz/status', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    channelName,
                    state,
                    questionIndex,
                    isPaused: extraData.isPaused !== undefined ? extraData.isPaused : isPaused,
                    question: state === 'QUESTION' || state === 'REVEAL' ? quizData.questions[questionIndex] : null,
                    timeLeft,
                    gameSessionId,
                    ...extraData
                })
            });
        } catch (err) {
            console.error("Broadcast failed:", err);
        }
    };

    // Check if everyone answered
    useEffect(() => {
        if (gameState === 'QUESTION' && players.length > 0 && Object.keys(playerAnswers).length === players.length) {
            revealAnswer();
        }
    }, [playerAnswers, players, gameState]);

    if (loading) return <div className="min-h-screen bg-indigo-950 flex items-center justify-center animate-pulse" />;

    const currentQuestion = quizData?.questions?.[currentQuestionIndex];

    // UI Components
    if (gameState === 'LOBBY') {
        return (
            <div className="min-h-screen bg-gradient-to-br from-indigo-900 via-purple-900 to-pink-900 flex flex-col items-center">
                <div className="w-full h-[300px] relative overflow-hidden mb-4 group shrink-0">
                    {quizData?.bannerImage ? (
                        <>
                            <img
                                src={`/api/quiz/image?quizId=${quizData.id}&t=${new Date(quizData.updatedAt).getTime()}`}
                                alt="Banner"
                                className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                            />
                            {/* Overlay and Blur */}
                            <div className="absolute inset-0 bg-slate-900/30 backdrop-blur-[1px]" />
                            {/* Bottom Fade */}
                            <div className="absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-indigo-900 via-indigo-900/80 to-transparent" />
                        </>
                    ) : (
                        <div className="w-full h-full bg-indigo-900/50" />
                    )}

                    {/* Content Overlaid on Banner */}
                    <div className="absolute inset-0 flex flex-col p-6 md:p-12">
                        {/* Top Row: Host Info and Status */}
                        <div className="flex justify-between items-start w-full">
                            <div className="flex items-center gap-4 animate-in slide-in-from-left duration-700">
                                {quizData?.host?.id && (
                                    <div className="w-12 h-12 md:w-20 md:h-20 rounded-2xl bg-white p-2 shadow-2xl shrink-0 border-2 border-white/20">
                                        <img
                                            src={`/api/host/image?type=logo&userId=${quizData.host.userId}`}
                                            alt="Logo"
                                            className="w-full h-full object-contain"
                                        />
                                    </div>
                                )}
                                <div className="hidden sm:block">
                                    <p className="text-indigo-200 font-black uppercase tracking-[0.2em] text-[10px] opacity-70">{t('hostedBy')}</p>
                                    <p className="text-white font-black uppercase tracking-tight text-xl md:text-2xl drop-shadow-md">
                                        {quizData?.host?.user?.name}
                                    </p>
                                </div>
                            </div>

                            <div className="bg-emerald-500/20 backdrop-blur-md me-8 px-6 py-2 rounded-full border border-emerald-500/30 flex items-center gap-2 animate-in slide-in-from-right duration-700">
                                <div className="w-2 h-2 rounded-full bg-emerald-500 animate-ping" />
                                <span className="text-emerald-400 font-black text-xs uppercase tracking-widest">{t('waitingPlayers')}</span>
                            </div>
                        </div>

                        {/* Center Piece: Quiz Title */}
                        <div className="flex-1 flex flex-col items-center justify-center animate-in zoom-in duration-1000">
                            <h1 className="text-5xl md:text-8xl lg:text-9xl font-black text-white uppercase tracking-tighter drop-shadow-[0_10px_50px_rgba(0,0,0,0.5)] text-center leading-[0.85]">
                                {quizData?.title}
                            </h1>
                            <div className="mt-8 w-24 h-2 bg-pink-500 rounded-full shadow-[0_0_30px_rgba(236,72,153,0.8)]" />
                        </div>
                    </div>
                </div>

                <main className="w-full max-w-7xl grid grid-cols-1 lg:grid-cols-4 gap-16 flex-1 px-8 pb-12">
                    <div className="lg:col-span-1 flex flex-col items-center lg:items-start animate-in zoom-in duration-500">
                        <div className="flex items-center gap-3 border-b-2 border-white/10 pb-6 mb-8 w-full h-[88px] items-end">
                            <Gamepad2 className="text-pink-400" size={32} />
                            <h2 className="text-4xl font-black text-white uppercase italic">{t('join')}</h2>
                        </div>
                        <div className="p-4 bg-white rounded-[3rem] shadow-2xl border-[12px] border-white/5 group active:scale-95 transition-all duration-500 cursor-pointer w-full max-w-[280px] lg:max-w-full">
                            <img src={`${qrCodeUrl}?id=${quizData.id}`} alt="QR" className="w-full aspect-square rounded-[1.5rem]" />
                        </div>
                        <p className="mt-2 text-indigo-200/50 font-black uppercase text-[10px] tracking-[0.2em] text-center w-full">
                            {t('scanToEnter')}
                        </p>
                    </div>

                    <div className="lg:col-span-3 space-y-8">
                        <div className="flex justify-between items-end border-b-2 border-white/10 pb-6 h-[88px]">
                            <div className="flex items-center gap-3">
                                <Users className="text-pink-400" size={32} />
                                <h2 className="text-4xl font-black text-white uppercase italic">{t('players')}</h2>
                            </div>
                            <span className="text-6xl font-black text-pink-400 drop-shadow-[0_0_15px_rgba(244,114,182,0.5)]">{players.length}</span>
                        </div>
                        <PlayerList players={players} className="py-8" />
                        {players.length > 0 && (
                            <button onClick={startQuiz} className="w-full bg-emerald-500 text-white py-6 rounded-3xl font-black text-2xl uppercase tracking-[0.2em] shadow-[0_20px_50px_rgba(16,185,129,0.3)] hover:bg-emerald-400 hover:-translate-y-1 active:translate-y-0 transition-all">
                                {t('startQuiz')}
                            </button>
                        )}
                    </div>
                </main>
            </div>
        );
    }

    if (gameState === 'QUESTION' || gameState === 'REVEAL') {
        const isReveal = gameState === 'REVEAL';
        const isPressure = currentQuestion?.type === 'PRESSURE';

        return (
            <div className={cn(
                "min-h-screen p-8 flex flex-col items-center overflow-hidden relative transition-colors duration-1000",
                isPressure ? "animate-pressure" : "bg-[#0f172a]"
            )}>
                {isPressure && (
                    <style jsx global>{`
                        @keyframes pressure-pulse {
                            0% { transform: scale(1); filter: brightness(1); background-color: rgb(0, 0, 0); }
                            50% { transform: scale(1.02); filter: brightness(1.2) drop-shadow(0 0 20px rgba(220, 38, 38, 0.5)); background-color: rgb(69, 10, 10); }
                            100% { transform: scale(1); filter: brightness(1); background-color: rgb(0, 0, 0); }
                        }
                        @keyframes pressure-vibrate {
                            0% { transform: translate(0); }
                            25% { transform: translate(2px, -2px); }
                            50% { transform: translate(-2px, 2px); }
                            75% { transform: translate(2px, 2px); }
                            100% { transform: translate(0); }
                        }
                        .animate-pressure {
                            animation: pressure-pulse 0.5s infinite ease-in-out, pressure-vibrate 0.1s infinite linear;
                        }
                    `}</style>
                )}
                {/* Pause Overlay */}
                {isPaused && (
                    <div className="absolute inset-0 z-50 bg-indigo-950/90 backdrop-blur-xl flex flex-col items-center justify-center p-12 text-center animate-in fade-in duration-500">
                        <div className="w-32 h-32 bg-pink-500 rounded-full flex items-center justify-center mb-12 animate-bounce shadow-[0_0_50px_rgba(236,72,153,0.5)]">
                            <Gamepad2 className="text-white" size={64} />
                        </div>
                        <h2 className="text-6xl md:text-8xl font-black text-white uppercase tracking-tighter mb-6">
                            {t('pauseTitle')}
                        </h2>
                        <p className="text-2xl md:text-3xl font-black text-indigo-300 uppercase italic tracking-widest opacity-80 mb-12">
                            {t('pauseSubtitle')}
                        </p>


                        <div className="flex gap-4">
                            {[1, 2, 3].map(i => (
                                <div key={i} className="w-4 h-4 rounded-full bg-pink-500 animate-pulse" style={{ animationDelay: `${i * 200}ms` }} />
                            ))}
                        </div>
                        <button
                            onClick={togglePause}
                            className="bg-emerald-500 hover:bg-emerald-400 text-white px-12 py-5 rounded-3xl font-black uppercase text-xl tracking-[0.2em] shadow-[0_20px_50px_rgba(16,185,129,0.3)] hover:scale-105 active:scale-95 transition-all absolute bottom-12 right-12"
                        >
                            {t('resume')}
                        </button>
                    </div>
                )}

                {/* Progress Bar / Timer */}
                <div className="w-full max-w-6xl h-4 bg-slate-800 rounded-full overflow-hidden mb-12 relative border border-white/5">
                    <div
                        className={cn(
                            "h-full transition-all duration-1000 ease-linear rounded-full",
                            timeLeft > 30 ? "bg-emerald-500 shadow-[0_0_20px_rgba(16,185,129,0.5)]" :
                                timeLeft > 10 ? "bg-amber-500 shadow-[0_0_20px_rgba(245,158,11,0.5)]" :
                                    "bg-red-500 shadow-[0_0_30px_rgba(239,68,68,0.8)] animate-pulse"
                        )}
                        style={{ width: `${(timeLeft / currentQuestionDuration) * 100}%` }}
                    />
                    {timeLeft <= 10 && !isReveal && (
                        <div className="absolute inset-0 bg-red-500 animate-[flash_0.5s_infinite] opacity-20 pointer-events-none" />
                    )}
                </div>

                <header className="w-full max-w-6xl flex justify-between items-center mb-12 h-16">
                    <div className="flex items-center gap-4">
                        <span className="bg-slate-800 text-slate-400 px-4 py-2 rounded-xl font-black text-xs uppercase tracking-widest border border-white/5">
                            {t('question')} {currentQuestionIndex + 1} {t('of')} {quizData.questions.length}
                        </span>
                        <span className="bg-pink-500/20 text-pink-400 px-4 py-2 rounded-xl font-black text-xs uppercase tracking-widest border border-pink-500/30">
                            {tQuizForm(`scoringTypes.${currentQuestion.scoringType}`)}
                        </span>
                    </div>
                    {!isReveal && (
                        <div className={cn("text-6xl font-black tabular-nums transition-all drop-shadow-glow",
                            timeLeft <= 10 ? "text-red-500 scale-125" : "text-white")}>
                            {timeLeft}
                        </div>
                    )}
                    <div className="flex items-center gap-6">
                        <div className="flex items-center gap-2 text-slate-400 font-bold uppercase text-[10px] tracking-widest">
                            <Trophy size={14} className="text-amber-500" /> {t('topScore')}: 1240
                        </div>
                    </div>
                </header>

                <main className="w-full max-w-5xl flex flex-col items-center space-y-12">
                    <h2 className={cn(
                        "text-5xl md:text-6xl font-black text-center leading-tight uppercase tracking-tight drop-shadow-2xl px-4 animate-in slide-in-from-bottom duration-700",
                        isPressure ? "text-red-600 animate-pressure" : "text-white"
                    )}>
                        {currentQuestion.text}
                    </h2>

                    {currentQuestion.image && (
                        <div className="w-full max-w-2xl aspect-video rounded-3xl overflow-hidden shadow-2xl border-4 border-slate-800 animate-in zoom-in-95 duration-500">
                            <img
                                src={`/api/quiz/image?questionId=${currentQuestion.id}&t=${Date.now()}`}
                                className="w-full h-full object-cover"
                                alt="Question Image"
                            />
                        </div>
                    )}

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 w-full pt-12">
                        {currentQuestion.answers
                            .filter((ans: any) => ans.text && ans.text.trim() !== "")
                            .map((ans: any, idx: number) => {
                                const getRevealColor = (type: string, pts: number) => {
                                    if (type === 'SINGLE') {
                                        return pts > 0
                                            ? "border-emerald-500 bg-emerald-500/10 text-emerald-500 shadow-[0_0_30px_rgba(16,185,129,0.2)]"
                                            : "border-red-500 bg-red-500/10 text-red-500 shadow-[0_0_30px_rgba(239,68,68,0.2)]";
                                    }
                                    if (type === 'PENALTY') {
                                        if (pts > 0) return "border-emerald-500 bg-emerald-500/10 text-emerald-500 shadow-[0_0_30px_rgba(16,185,129,0.2)]";
                                        if (pts < 0) return "border-red-500 bg-red-500/10 text-red-500 shadow-[0_0_30px_rgba(239,68,68,0.2)]";
                                        return "border-slate-500 bg-slate-500/10 text-slate-400 shadow-none";
                                    }
                                    // SEMI (Gradual)
                                    if (pts >= 100) return "border-emerald-500 bg-emerald-500/10 text-emerald-500 shadow-[0_0_30px_rgba(16,185,129,0.2)]";
                                    if (pts >= 75) return "border-amber-500 bg-amber-500/10 text-amber-500 shadow-[0_0_30px_rgba(245,158,11,0.2)]";
                                    if (pts >= 50) return "border-orange-500 bg-orange-500/10 text-orange-500 shadow-[0_0_30px_rgba(249,115,22,0.2)]";
                                    if (pts >= 25) return "border-orange-700 bg-orange-700/10 text-orange-600 shadow-[0_0_30px_rgba(194,65,12,0.2)]";
                                    return "border-red-500 bg-red-500/10 text-red-500 shadow-[0_0_30px_rgba(239,68,68,0.2)]";
                                };

                                const getIconBgColor = (type: string, pts: number) => {
                                    if (type === 'SINGLE') {
                                        return pts > 0 ? "bg-emerald-500 text-white" : "bg-red-500 text-white";
                                    }
                                    if (type === 'PENALTY') {
                                        if (pts > 0) return "bg-emerald-500 text-white";
                                        if (pts < 0) return "bg-red-500 text-white";
                                        return "bg-slate-500 text-white";
                                    }
                                    // SEMI (Gradual)
                                    if (pts >= 100) return "bg-emerald-500 text-white";
                                    if (pts >= 75) return "bg-amber-500 text-white";
                                    if (pts >= 50) return "bg-orange-500 text-white";
                                    if (pts >= 25) return "bg-orange-700 text-white";
                                    return "bg-red-500 text-white";
                                };

                                const revealStyles = isReveal ? getRevealColor(currentQuestion.scoringType, ans.points) : (isPressure ? "bg-red-950/20 border-red-900/50 text-red-500 hover:border-red-600" : "bg-slate-800/40 border-slate-700 hover:border-indigo-500 hover:bg-slate-800 active:scale-95 text-white");
                                const iconStyles = isReveal ? getIconBgColor(currentQuestion.scoringType, ans.points) : (isPressure ? "bg-red-900 text-red-200" : "bg-slate-700 text-slate-400");

                                return (
                                    <div
                                        key={ans.id}
                                        className={cn(
                                            "p-4 md:p-8 rounded-[1.5rem] md:rounded-[2rem] border-2 md:border-4 transition-all duration-500 flex items-center justify-between group",
                                            revealStyles,
                                            isReveal && ans.points <= 0 && currentQuestion.scoringType !== "SEMI" && "opacity-40 scale-95",
                                            isPressure && !isReveal && "animate-pressure"
                                        )}
                                    >
                                        <div className="flex items-center gap-4 md:gap-6 min-w-0">
                                            <span className={cn("w-10 h-10 md:w-12 md:h-12 rounded-xl md:rounded-2xl flex items-center justify-center font-black text-lg md:text-xl shrink-0 transition-colors duration-500", iconStyles)}>
                                                {String.fromCharCode(65 + idx)}
                                            </span>
                                            <span className="text-lg md:text-2xl font-bold uppercase tracking-tight break-words">
                                                {ans.text}
                                            </span>
                                        </div>
                                        {isReveal && ans.points > 0 && <CheckCircle2 className="shrink-0" size={32} />}
                                        {isReveal && ans.points < 0 && <AlertCircle className="shrink-0" size={32} />}
                                    </div>
                                );
                            })}
                    </div>
                </main>

                <footer className="mt-auto w-full max-w-6xl flex justify-between items-center py-8">
                    <div className="flex items-center gap-4">
                        <div className="flex -space-x-3">
                            {players.slice(0, 5).map(p => (
                                <div key={p.id} className="w-10 h-10 rounded-full border-2 border-[#0f172a] bg-indigo-500 flex items-center justify-center text-[10px] font-bold text-white uppercase overflow-hidden">
                                    {p.avatar ? <img src={p.avatar} /> : p.name[0]}
                                </div>
                            ))}
                        </div>
                        <span className="text-xs font-black text-slate-500 uppercase tracking-widest">
                            {Object.keys(playerAnswers).length} / {players.length} {t('haveAnswered')}
                        </span>
                    </div>

                    <div className="flex items-center gap-4">
                        <button
                            onClick={togglePause}
                            className={cn(
                                "px-8 py-4 rounded-2xl font-black uppercase text-sm tracking-[0.2em] transition-all transform active:scale-95",
                                isPaused
                                    ? "bg-emerald-500 text-white shadow-[0_0_30px_rgba(16,185,129,0.4)] animate-pulse"
                                    : "bg-slate-800 text-slate-400 border border-white/5 hover:bg-slate-700 hover:text-white"
                            )}
                        >
                            {isPaused ? t('resume') : t('pause')}
                        </button>

                        <button
                            onClick={terminateGame}
                            className="bg-red-500/10 hover:bg-red-500 text-red-500 hover:text-white px-8 py-4 rounded-2xl font-black uppercase text-sm tracking-[0.2em] border border-red-500/30 transition-all transform hover:-translate-y-1 active:translate-y-0"
                        >
                            {t('terminateGame')}
                        </button>
                    </div>
                </footer>
            </div>
        );
    }

    if (gameState === 'FINAL_RESULTS') {
        return (
            <div className="min-h-screen bg-[#0f172a] flex flex-col items-center justify-center p-8 space-y-12">
                <div className="text-center space-y-4">
                    <Trophy size={100} className="text-amber-500 mx-auto drop-shadow-[0_0_50px_rgba(245,158,11,0.5)] animate-bounce" />
                    <h1 className="text-7xl font-black text-white uppercase tracking-tighter italic">{t('finalRankings')}</h1>
                    <p className="text-indigo-400 font-bold uppercase tracking-[0.3em]">{t('championship')}</p>
                </div>

                <div className="w-full max-w-3xl space-y-4">
                    {/* Podium / Ranking items */}
                    {players.sort((a, b) => (b.score || 0) - (a.score || 0)).map((p, i) => (
                        <div key={p.id} className={cn("p-6 rounded-3xl flex items-center justify-between border-2 transition-all duration-1000 animate-in slide-in-from-right",
                            i === 0 ? "bg-amber-500/10 border-amber-500/50 scale-105" : "bg-slate-800/40 border-white/5")}
                            style={{ animationDelay: `${i * 200}ms` }}
                        >
                            <div className="flex items-center gap-6">
                                <span className={cn("text-4xl font-black italic",
                                    i === 0 ? "text-amber-500" : i === 1 ? "text-slate-300" : i === 2 ? "text-orange-400" : "text-slate-600")}>
                                    #{i + 1}
                                </span>
                                <div className="flex items-center gap-4">
                                    <div className="w-12 h-12 rounded-2xl bg-indigo-500 overflow-hidden border-2 border-white/10">
                                        {p.avatar && <img src={p.avatar} />}
                                    </div>
                                    <div className="flex flex-col">
                                        <div className="flex items-center gap-2">
                                            <span className="text-2xl font-black text-white uppercase tracking-tight">{p.name}</span>
                                            {i === 0 && recordStatus.isNewRecord && recordStatus.recordWinnerId === p.id && (
                                                <span className="bg-amber-500 text-[10px] font-black px-2 py-0.5 rounded-lg text-white animate-pulse">
                                                    {t('newRecord')}
                                                </span>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            </div>
                            <span className="text-3xl font-black text-pink-500 tabular-nums">{p.score || 0} {tCommon('points')}</span>
                        </div>
                    ))}
                </div>

                <button
                    onClick={() => {
                        localStorage.removeItem(`host-session-${channelName}`);
                        window.location.reload();
                    }}
                    className="text-slate-500 font-bold uppercase text-xs tracking-widest hover:text-white transition-colors"
                >
                    {t('backToLobby')}
                </button>
            </div>
        );
    }
}

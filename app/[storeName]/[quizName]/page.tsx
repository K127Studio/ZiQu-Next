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

interface HostPageProps {
    params: Promise<{
        storeName: string;
        quizName: string;
    }>;
}

type QuizState = 'LOBBY' | 'QUESTION' | 'REVEAL' | 'FINAL_RESULTS';

export default function HostPage({ params }: HostPageProps) {
    const { storeName, quizName } = use(params);

    // Quiz Data & State
    const [quizData, setQuizData] = useState<any>(null);
    const [gameState, setGameState] = useState<QuizState>('LOBBY');
    const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
    const [loading, setLoading] = useState(true);
    const [recordStatus, setRecordStatus] = useState<{ isNewRecord: boolean; recordWinnerId: string | null }>({
        isNewRecord: false,
        recordWinnerId: null,
    });

    // Players & Progress
    const [players, setPlayers] = useState<Player[]>([]);
    const [playerAnswers, setPlayerAnswers] = useState<Record<string, string>>({}); // playerId -> answerId

    // Timer
    const [timeLeft, setTimeLeft] = useState(60);
    const timerRef = useRef<NodeJS.Timeout | null>(null);

    const channelName = `quiz-${storeName}-${quizName}`;

    // URLs
    const joinLink = typeof window !== 'undefined'
        ? `${window.location.origin}/${storeName}/${quizName}/join`
        : '';
    const qrCodeUrl = `https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=${encodeURIComponent(joinLink)}`;

    useEffect(() => {
        fetch(`/api/quiz/public?storeName=${storeName}&quizName=${quizName}`)
            .then(res => res.json())
            .then(data => {
                if (!data.error) setQuizData(data);
                setLoading(false);
            })
            .catch(() => setLoading(false));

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

        return () => {
            pusher.unsubscribe(channelName);
            pusher.disconnect();
        };
    }, [storeName, quizName]);

    // Handlers
    const startQuiz = async () => {
        setGameState('QUESTION');
        broadcastState('QUESTION', 0);
        startTimer();
    };

    const startTimer = () => {
        setTimeLeft(60);
        if (timerRef.current) clearInterval(timerRef.current);
        timerRef.current = setInterval(() => {
            setTimeLeft(prev => {
                if (prev <= 1) {
                    revealAnswer();
                    return 0;
                }
                return prev - 1;
            });
        }, 1000);
    };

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
            setGameState('QUESTION');
            broadcastState('QUESTION', nextIndex);
            startTimer();
        } else {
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
        }
    };

    const broadcastState = async (state: QuizState, questionIndex: number, extraData: any = {}) => {
        try {
            await fetch('/api/quiz/status', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    channelName,
                    state,
                    questionIndex,
                    question: state === 'QUESTION' || state === 'REVEAL' ? quizData.questions[questionIndex] : null,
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
                {quizData?.bannerImage && (
                    <div className="w-full h-48 md:h-64 relative overflow-hidden mb-8 shadow-2xl">
                        <img
                            src={`/api/quiz/image?quizId=${quizData.id}&t=${new Date(quizData.updatedAt).getTime()}`}
                            alt="Banner"
                            className="w-full h-full object-cover"
                        />
                        <div className="absolute inset-0 bg-slate-900/40 backdrop-blur-[2px]" />
                    </div>
                )}
                <header className={cn(
                    "w-full max-w-6xl flex justify-between items-center px-8 flex-shrink-0 animate-in slide-in-from-top duration-700",
                    !quizData?.bannerImage && "mt-12 mb-12"
                )}>
                    <div className="flex items-center gap-6">
                        {quizData?.host?.id && (
                            <div className="w-16 h-16 rounded-2xl bg-white p-2 shadow-2xl shrink-0 border-2 border-white/20">
                                <img src={`/api/host/image?type=logo&userId=${quizData.host.userId}`} alt="Logo" className="w-full h-full object-contain" />
                            </div>
                        )}
                        <div>
                            <h1 className="text-4xl font-black text-white uppercase tracking-tighter drop-shadow-2xl">{quizData?.title}</h1>
                            <p className="text-indigo-200 font-bold uppercase tracking-widest text-sm opacity-80">Host: {quizData?.host?.user?.name}</p>
                        </div>
                    </div>
                    <div className="flex flex-col items-end">
                        <div className="bg-emerald-500/20 backdrop-blur-md px-6 py-2 rounded-full border border-emerald-500/30 flex items-center gap-2">
                            <div className="w-2 h-2 rounded-full bg-emerald-500 animate-ping" />
                            <span className="text-emerald-400 font-black text-xs uppercase tracking-widest">Waiting</span>
                        </div>
                    </div>
                </header>

                <main className="w-full max-w-6xl grid grid-cols-1 lg:grid-cols-3 gap-12 flex-1">
                    <div className="flex flex-col items-center lg:items-start space-y-8 animate-in zoom-in duration-500">
                        <div className="p-6 bg-white rounded-[2.5rem] shadow-2xl border-8 border-white/10 group active:scale-95 transition-transform cursor-pointer">
                            <img src={qrCodeUrl} alt="QR" className="w-64 h-64 md:w-80 md:h-80 rounded-2xl" />
                        </div>
                        <div className="bg-black/20 p-6 rounded-[2rem] border border-white/10 backdrop-blur-md max-w-xs">
                            <h3 className="text-white font-black uppercase text-sm mb-2">How to join:</h3>
                            <p className="text-indigo-200 text-sm leading-relaxed">Scan the code or visit the link in your browser to join the challenge!</p>
                        </div>
                    </div>

                    <div className="lg:col-span-2 space-y-6">
                        <div className="flex justify-between items-end border-b-2 border-white/10 pb-6">
                            <div className="flex items-center gap-3">
                                <Users className="text-pink-400" size={32} />
                                <h2 className="text-4xl font-black text-white uppercase italic">Players</h2>
                            </div>
                            <span className="text-6xl font-black text-pink-400 drop-shadow-[0_0_15px_rgba(244,114,182,0.5)]">{players.length}</span>
                        </div>
                        <PlayerList players={players} className="py-8" />
                        {players.length > 0 && (
                            <button onClick={startQuiz} className="w-full bg-emerald-500 text-white py-6 rounded-3xl font-black text-2xl uppercase tracking-[0.2em] shadow-[0_20px_50px_rgba(16,185,129,0.3)] hover:bg-emerald-400 hover:-translate-y-1 active:translate-y-0 transition-all">
                                Start Quiz
                            </button>
                        )}
                    </div>
                </main>
            </div>
        );
    }

    if (gameState === 'QUESTION' || gameState === 'REVEAL') {
        const isReveal = gameState === 'REVEAL';
        return (
            <div className="min-h-screen bg-[#0f172a] p-8 flex flex-col items-center overflow-hidden">
                {/* Progress Bar / Timer */}
                <div className="w-full max-w-6xl h-4 bg-slate-800 rounded-full overflow-hidden mb-12 relative border border-white/5">
                    <div
                        className={cn(
                            "h-full transition-all duration-1000 ease-linear rounded-full",
                            timeLeft > 30 ? "bg-emerald-500 shadow-[0_0_20px_rgba(16,185,129,0.5)]" :
                                timeLeft > 10 ? "bg-amber-500 shadow-[0_0_20px_rgba(245,158,11,0.5)]" :
                                    "bg-red-500 shadow-[0_0_30px_rgba(239,68,68,0.8)] animate-pulse"
                        )}
                        style={{ width: `${(timeLeft / 60) * 100}%` }}
                    />
                    {timeLeft <= 10 && !isReveal && (
                        <div className="absolute inset-0 bg-red-500 animate-[flash_0.5s_infinite] opacity-20 pointer-events-none" />
                    )}
                </div>

                <header className="w-full max-w-6xl flex justify-between items-center mb-12 h-16">
                    <div className="flex items-center gap-4">
                        <span className="bg-slate-800 text-slate-400 px-4 py-2 rounded-xl font-black text-xs uppercase tracking-widest border border-white/5">
                            Question {currentQuestionIndex + 1} of {quizData.questions.length}
                        </span>
                        <span className="bg-pink-500/20 text-pink-400 px-4 py-2 rounded-xl font-black text-xs uppercase tracking-widest border border-pink-500/30">
                            {currentQuestion.scoringType}
                        </span>
                    </div>
                    {!isReveal && (
                        <div className={cn("text-6xl font-black tabular-nums transition-all drop-shadow-glow",
                            timeLeft <= 10 ? "text-red-500 scale-125" : "text-white")}>
                            {timeLeft}
                        </div>
                    )}
                    <div className="flex items-center gap-2 text-slate-400 font-bold uppercase text-[10px] tracking-widest">
                        <Trophy size={14} className="text-amber-500" /> TOP SCORE: 1240
                    </div>
                </header>

                <main className="w-full max-w-5xl flex flex-col items-center space-y-12">
                    <h2 className="text-5xl md:text-6xl font-black text-center leading-tight text-white uppercase tracking-tight drop-shadow-2xl px-4 animate-in slide-in-from-bottom duration-700">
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
                        {currentQuestion.answers.map((ans: any, idx: number) => (
                            <div
                                key={ans.id}
                                className={cn(
                                    "p-8 rounded-[2rem] border-4 transition-all duration-500 flex items-center justify-between group",
                                    isReveal
                                        ? (ans.points > 0 ? "bg-emerald-500/20 border-emerald-500 shadow-[0_0_30px_rgba(16,185,129,0.2)]" : "bg-slate-800/20 border-slate-800 opacity-30 scale-95")
                                        : "bg-slate-800/40 border-slate-700 hover:border-indigo-500 hover:bg-slate-800 active:scale-95"
                                )}
                            >
                                <div className="flex items-center gap-6">
                                    <span className={cn("w-12 h-12 rounded-2xl flex items-center justify-center font-black text-xl",
                                        isReveal && ans.points > 0 ? "bg-emerald-500 text-white" : "bg-slate-700 text-slate-400")}>
                                        {String.fromCharCode(65 + idx)}
                                    </span>
                                    <span className="text-2xl font-bold text-white uppercase tracking-tight">{ans.text}</span>
                                </div>
                                {isReveal && ans.points > 0 && <CheckCircle2 className="text-emerald-500" size={32} />}
                                {isReveal && ans.points < 0 && <AlertCircle className="text-red-500" size={32} />}
                            </div>
                        ))}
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
                            {Object.keys(playerAnswers).length} / {players.length} HAVE ANSWERED
                        </span>
                    </div>

                    {isReveal && (
                        <button
                            onClick={nextQuestion}
                            className="bg-white text-slate-950 px-8 py-4 rounded-2xl font-black uppercase text-sm tracking-[0.2em] shadow-2xl hover:bg-pink-500 hover:text-white transition-all transform hover:-translate-y-1 active:translate-y-0"
                        >
                            Next Question &rarr;
                        </button>
                    )}
                </footer>
            </div>
        );
    }

    if (gameState === 'FINAL_RESULTS') {
        return (
            <div className="min-h-screen bg-[#0f172a] flex flex-col items-center justify-center p-8 space-y-12">
                <div className="text-center space-y-4">
                    <Trophy size={100} className="text-amber-500 mx-auto drop-shadow-[0_0_50px_rgba(245,158,11,0.5)] animate-bounce" />
                    <h1 className="text-7xl font-black text-white uppercase tracking-tighter italic">Final Rankings</h1>
                    <p className="text-indigo-400 font-bold uppercase tracking-[0.3em]">ZiQu Championship</p>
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
                                                    NEW RECORD!
                                                </span>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            </div>
                            <span className="text-3xl font-black text-pink-500 tabular-nums">{p.score || 0} pt</span>
                        </div>
                    ))}
                </div>

                <button
                    onClick={() => window.location.reload()}
                    className="text-slate-500 font-bold uppercase text-xs tracking-widest hover:text-white transition-colors"
                >
                    Back to Lobby
                </button>
            </div>
        );
    }

    return null;
}

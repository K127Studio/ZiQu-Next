'use client';

import { useState, useEffect, use } from 'react';
import { useRouter } from 'next/navigation';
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

interface JoinPageProps {
    params: Promise<{
        storeName: string;
        quizName: string;
    }>;
}

type LocalState = 'JOIN' | 'WAITING' | 'PLAYING' | 'RESULTS';

export default function JoinPage({ params }: JoinPageProps) {
    const { storeName, quizName } = use(params);
    const router = useRouter();

    // Player Data
    const [name, setName] = useState('');
    const [avatar, setAvatar] = useState('');
    const [playerId, setPlayerId] = useState<string | null>(null);
    const [score, setScore] = useState(0);

    // Quiz State from Host
    const [localState, setLocalState] = useState<LocalState>('JOIN');
    const [quizStatus, setQuizStatus] = useState<any>(null); // { state, question, questionIndex }
    const [selectedAnswer, setSelectedAnswer] = useState<string | null>(null);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [quizData, setQuizData] = useState<any>(null); // To store bannerImage info, etc.

    const channelName = `quiz-${storeName}-${quizName}`;

    // 1. Join Quiz
    const handleJoin = async () => {
        if (!name || !avatar) return;

        const id = crypto.randomUUID();
        const response = await fetch('/api/join', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ name, avatar, id, storeName, quizName }),
        });

        if (response.ok) {
            setPlayerId(id);
            setLocalState('WAITING');
            localStorage.setItem(`ziqu-player-${channelName}`, JSON.stringify({ id, name, avatar }));
        }
    };

    // 1.5 Fetch Quiz Metadata
    useEffect(() => {
        fetch(`/api/quiz/public?storeName=${storeName}&quizName=${quizName}`)
            .then(res => res.json())
            .then(data => {
                if (!data.error) setQuizData(data);
            })
            .catch(err => console.error("Failed to fetch quiz metadata:", err));
    }, [storeName, quizName]);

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

        channel.bind('status-update', (data: any) => {
            setQuizStatus(data);
            if (data.state === 'QUESTION') {
                setLocalState('PLAYING');
                setSelectedAnswer(null);
                setIsSubmitting(false);
            } else if (data.state === 'REVEAL') {
                setLocalState('RESULTS');
            } else if (data.state === 'FINAL_RESULTS') {
                setLocalState('RESULTS');
            }
        });

        return () => {
            pusher.unsubscribe(channelName);
            pusher.disconnect();
        };
    }, [playerId, channelName]);

    // 3. Submit Answer
    const submitAnswer = async (answerId: string, points: number) => {
        if (selectedAnswer || isSubmitting) return;

        setSelectedAnswer(answerId);
        setIsSubmitting(true);

        try {
            await fetch('/api/quiz/answer', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ channelName, playerId, answerId, points }),
            });
            // Always update local score (handles negative points like -25)
            setScore(prev => prev + points);
        } catch (err) {
            console.error(err);
            setIsSubmitting(false);
            setSelectedAnswer(null);
        }
    };

    // UI - Render Join Form
    if (localState === 'JOIN') {
        return (
            <div className="min-h-screen bg-slate-50 flex flex-col items-center">
                {quizData?.bannerImage && (
                    <div className="w-full h-48 md:h-48 relative overflow-hidden mb-8 shadow-lg">
                        <img
                            src={`/api/quiz/image?quizId=${quizData.id}&t=${new Date(quizData.updatedAt).getTime()}`}
                            alt="Banner"
                            className="w-full h-full object-cover"
                        />
                        <div className="absolute inset-0 bg-slate-900/40 backdrop-blur-[1px]" />
                        <div className="absolute inset-0 flex flex-col items-center justify-center text-center p-4">
                            <h1 className="text-2xl md:text-3xl font-black text-white uppercase italic drop-shadow-lg">{quizData.title}</h1>
                            <p className="text-white/80 font-bold uppercase text-[10px] tracking-[0.3em]">Join the Challenge</p>
                        </div>
                    </div>
                )}

                {!quizData?.bannerImage && (
                    <div className="text-center pt-12 pb-4 space-y-2">
                        <h1 className="text-4xl font-black text-slate-900 uppercase italic">Join the Quiz</h1>
                        <p className="text-slate-500 font-bold uppercase text-[10px] tracking-[0.3em]">ZiQu Interactive Platform</p>
                    </div>
                )}

                <div className={cn(
                    "w-full max-w-sm bg-white p-8 rounded-[2.5rem] shadow-xl space-y-8 border border-slate-100",
                    quizData?.bannerImage && "mt-[-2rem] relative z-10 mx-6"
                )}>
                    <div className="space-y-4">
                        <label className="text-[10px] font-black uppercase text-slate-400 tracking-widest ml-1">Choose your nickname</label>
                        <input
                            type="text"
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            placeholder="e.g.: Gamer99"
                            className="w-full bg-slate-50 border-none rounded-2xl px-6 py-4 font-bold text-slate-900 focus:ring-4 focus:ring-indigo-100 transition-all outline-none"
                        />
                    </div>

                    <div className="space-y-4">
                        <label className="text-[10px] font-black uppercase text-slate-400 tracking-widest ml-1 text-center block">Choose your Avatar</label>
                        <AvatarSelector onSelect={setAvatar} selectedAvatar={avatar} />
                    </div>

                    <button
                        onClick={handleJoin}
                        disabled={!name || !avatar}
                        className="w-full bg-indigo-600 text-white py-5 rounded-2xl font-black uppercase text-sm tracking-widest hover:bg-indigo-700 disabled:opacity-50 transition-all active:scale-95 flex items-center justify-center gap-2"
                    >
                        Join Now <ArrowRight size={16} />
                    </button>
                </div>
            </div>
        );
    }

    // UI - Waiting Room
    if (localState === 'WAITING') {
        const isDark = true; // Waiting room is usually dark/indigo
        return (
            <div className="min-h-screen bg-indigo-600 flex flex-col items-center relative overflow-hidden">
                {quizData?.bannerImage && (
                    <div className="w-full h-32 md:h-48 relative overflow-hidden mb-8 shadow-lg">
                        <img
                            src={`/api/quiz/image?quizId=${quizData.id}&t=${new Date(quizData.updatedAt).getTime()}`}
                            alt="Banner"
                            className="w-full h-full object-cover"
                        />
                        <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-[1px]" />
                    </div>
                )}

                <div className="absolute inset-0 opacity-10 pointer-events-none overflow-hidden">
                    <Gamepad2 size={400} className="absolute -top-20 -left-20 rotate-12" />
                    <Trophy size={300} className="absolute -bottom-20 -right-20 -rotate-12" />
                </div>

                <div className={cn("flex flex-col items-center justify-center flex-1 space-y-8 z-10", quizData?.bannerImage && "mt-[-3rem]")}>
                    <div className="w-24 h-24 rounded-full bg-white/20 border-4 border-white/30 flex items-center justify-center animate-bounce shadow-2xl overflow-hidden">
                        <img src={avatar} className="w-full h-full object-contain" />
                    </div>

                    <div className="space-y-4">
                        <h1 className="text-xs font-black uppercase tracking-[0.5em] text-indigo-200">You're in!</h1>
                        <p className="text-5xl font-black text-white uppercase italic drop-shadow-xl">{name}</p>
                    </div>

                    <div className="bg-white/10 backdrop-blur-md px-8 py-4 rounded-3xl border border-white/20 flex items-center gap-3 animate-pulse">
                        <Clock className="text-white" size={20} />
                        <span className="text-white font-black uppercase text-sm tracking-widest">Waiting for Host...</span>
                    </div>
                </div>
            </div>
        );
    }

    // UI - Question View
    if (localState === 'PLAYING') {
        const question = quizStatus.question;
        return (
            <div className="min-h-screen bg-slate-900 p-4 flex flex-col">
                {/* Header Small */}
                <header className="flex justify-between items-center py-4 px-2">
                    <div className="bg-slate-800 px-4 py-2 rounded-xl border border-white/5">
                        <span className="text-slate-400 font-bold uppercase text-[10px] tracking-widest">
                            Q{quizStatus.questionIndex + 1}
                        </span>
                    </div>
                    <div className="bg-pink-500/20 px-4 py-2 rounded-xl border border-pink-500/30">
                        <span className="text-pink-400 font-bold text-xs tabular-nums">{score} PT</span>
                    </div>
                </header>

                <div className="flex-1 flex flex-col justify-center space-y-8 animate-in fade-in duration-500">
                    {selectedAnswer ? (
                        <div className="text-center space-y-6">
                            <div className="w-24 h-24 bg-indigo-600 rounded-full flex items-center justify-center mx-auto shadow-2xl animate-bounce">
                                <CheckCircle2 size={48} className="text-white" />
                            </div>
                            <div className="space-y-2">
                                <h2 className="text-3xl font-black text-white uppercase italic">Answer Sent!</h2>
                                <p className="text-slate-500 font-bold uppercase text-[10px] tracking-[0.2em]">Stay tuned...</p>
                            </div>
                        </div>
                    ) : (
                        <>
                            <h2 className="text-2xl md:text-3xl font-black text-white uppercase text-center leading-tight">
                                {question.text}
                            </h2>

                            {question.image && (
                                <div className="w-full max-w-sm aspect-video rounded-3xl overflow-hidden shadow-2xl border-2 border-slate-700 mx-auto animate-in zoom-in-95 duration-500">
                                    <img
                                        src={`/api/quiz/image?questionId=${question.id}&t=${Date.now()}`}
                                        className="w-full h-full object-cover"
                                        alt="Question"
                                    />
                                </div>
                            )}

                            <div className="grid grid-cols-1 gap-4 pt-4">
                                {question.answers
                                    .filter((ans: any) => ans.text && ans.text.trim() !== "")
                                    .map((ans: any, idx: number) => (
                                        <button
                                            key={ans.id}
                                            onClick={() => submitAnswer(ans.id, ans.points)}
                                            disabled={selectedAnswer !== null}
                                            className={cn(
                                                "w-full p-4 md:p-6 min-h-[5rem] rounded-2xl font-black uppercase text-sm tracking-widest border-4 transition-all flex items-center justify-between",
                                                "bg-slate-800 border-slate-700 text-slate-400 active:scale-95"
                                            )}
                                        >
                                            <div className="flex items-center gap-4 text-left">
                                                <span className="opacity-50 text-xs shrink-0">0{idx + 1}</span>
                                                <span className="break-words">{ans.text}</span>
                                            </div>
                                        </button>
                                    ))}
                            </div>
                        </>
                    )}
                </div>
            </div>
        );
    }

    // UI - Results View
    if (localState === 'RESULTS') {
        const isFinal = quizStatus?.state === 'FINAL_RESULTS';
        const question = quizStatus.question;
        const correctAnswer = question?.answers?.find((a: any) => a.points > 0);
        const myAnswer = question?.answers?.find((a: any) => a.id === selectedAnswer);
        const isCorrect = myAnswer?.points > 0;

        const getResultBgColor = () => {
            if (isFinal) return "bg-amber-500";
            if (!selectedAnswer) return "bg-red-600";
            const pts = myAnswer?.points || 0;
            const type = question.scoringType;

            if (type === 'SINGLE') {
                return pts > 0 ? "bg-emerald-600" : "bg-red-600";
            }
            if (type === 'PENALTY') {
                if (pts > 0) return "bg-emerald-600";
                if (pts < 0) return "bg-red-600";
                return "bg-slate-600";
            }
            // SEMI (Gradual)
            if (pts >= 100) return "bg-emerald-600";
            if (pts >= 75) return "bg-amber-500";
            if (pts >= 50) return "bg-orange-500";
            if (pts >= 25) return "bg-orange-600";
            return "bg-red-600";
        };

        return (
            <div className={cn("min-h-screen p-6 flex flex-col items-center justify-center text-center space-y-8 transition-colors duration-1000", getResultBgColor())}>

                <div className="animate-in zoom-in duration-700">
                    {isFinal ? (
                        <Trophy size={100} className="text-white mx-auto drop-shadow-2xl" />
                    ) : (
                        isCorrect ? <CheckCircle2 size={100} className="text-white mx-auto" /> : <AlertCircle size={100} className="text-white mx-auto" />
                    )}
                </div>

                <div className="space-y-4">
                    <h1 className="text-4xl font-black text-white uppercase italic tracking-tight">
                        {isFinal ? "Quiz Finished!" : (selectedAnswer ? (isCorrect ? "Correct!" : "Wrong!") : "Time Expired!")}
                    </h1>
                    {!isFinal && (
                        <div className="space-y-2">
                            <p className="text-white/60 font-bold uppercase text-[10px] tracking-[0.3em]">The correct answer was:</p>
                            <p className="text-white font-black uppercase text-xl">{correctAnswer?.text}</p>
                        </div>
                    )}
                </div>

                <div className="bg-black/20 p-8 rounded-[2rem] border border-white/10 w-full max-w-xs transition-all duration-1000 relative overflow-hidden">
                    {isFinal && quizStatus?.isNewRecord && quizStatus?.recordWinnerId === playerId && (
                        <div className="absolute top-0 right-0 bg-white text-amber-600 px-4 py-1 rounded-bl-2xl font-black text-[10px] tracking-widest animate-pulse shadow-xl">
                            NEW RECORD!
                        </div>
                    )}
                    <p className="text-white/40 text-[10px] font-black uppercase tracking-widest mb-1">Your Total Score</p>
                    <p className="text-6xl font-black text-white tabular-nums">{score}</p>
                    {isFinal && quizStatus?.isNewRecord && quizStatus?.recordWinnerId === playerId && (
                        <div className="mt-4 flex items-center justify-center gap-2 text-white font-black uppercase text-xs animate-bounce">
                            <Trophy size={16} /> YOU SET THE RECORD!
                        </div>
                    )}
                </div>

                {!isFinal && (
                    <div className="bg-white/10 px-6 py-3 rounded-2xl animate-pulse">
                        <span className="text-white font-bold uppercase text-[10px] tracking-widest">Wait for the next one...</span>
                    </div>
                )}

                {isFinal && (
                    <button
                        onClick={() => router.push(`/${storeName}/${quizName}/join`)}
                        className="text-white/60 font-medium underline uppercase text-[10px] tracking-widest"
                    >
                        Exit
                    </button>
                )}
            </div>
        );
    }

    return null;
}

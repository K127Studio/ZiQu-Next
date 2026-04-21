'use client';

import { useState, useEffect, use, useRef, useMemo } from 'react';
import { useSearchParams } from 'next/navigation';
import { AvatarSelector } from '@/components/AvatarSelector';
import { usePathname, useRouter } from '@/lib/navigation';
import Pusher from 'pusher-js';
import { cn } from '@/lib/utils';
import {
    CheckCircle2,
    Gamepad2,
    Clock,
    Trophy,
    Lock,
    ArrowRight,
    AlertCircle,
    Users,
    Volume2,
    VolumeX,
    Play,
    Pause,
    SkipForward,
    Home,
    Activity,
    Settings,
    LogOut,
    Smartphone,
    XCircle,
    FastForward
} from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useSession, signIn } from 'next-auth/react';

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
    const pathname = usePathname();
    const searchParams = useSearchParams();
    const quizIdParam = searchParams.get('id');
    const t = useTranslations('Join');
    const tCommon = useTranslations('Common');
    const tHost = useTranslations('Host');
    const tRoot = useTranslations();

    // Security & Session
    const { data: session, status: sessionStatus } = useSession();
    const [securityError, setSecurityError] = useState(false);
    const [invalidQuizError, setInvalidQuizError] = useState(false);
    const [remoteVolume, setRemoteVolume] = useState(100);

    // Player Data
    const [name, setName] = useState('');
    const [avatar, setAvatar] = useState('');
    const [playerId, setPlayerId] = useState<string | null>(null);
    const [score, setScore] = useState(0);

    // Quiz State
    const [localState, setLocalState] = useState<LocalState>('JOIN');
    const localStateRef = useRef<LocalState>(localState);
    const [quizStatus, setQuizStatus] = useState<any>(null);
    const [selectedAnswer, setSelectedAnswer] = useState<string | null>(null);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [quizData, setQuizData] = useState<any>(null);
    const [isPaused, setIsPaused] = useState(false);
    const [timeLeft, setTimeLeft] = useState(60);
    const [commandStatus, setCommandStatus] = useState<{ type: 'success' | 'error', message: string } | null>(null);
    const [isTerminateModalOpen, setIsTerminateModalOpen] = useState(false);
    const [loading, setLoading] = useState(true);
    const syncTimeoutRef = useRef<NodeJS.Timeout | null>(null);

    const updateLocalState = (val: LocalState) => {
        setLocalState(val);
        localStateRef.current = val;
    };

    const [isHost, setIsHost] = useState<boolean | null>(null); // null = still checking

    // Check server-side if the logged-in user is the host of this quiz
    useEffect(() => {
        // Wait until NextAuth has finished loading the session
        if (sessionStatus === 'loading') return;
        
        // No user logged in → definitely not a host
        if (!session?.user || !quizIdParam) {
            setIsHost(false);
            return;
        }
        fetch(`/api/quiz/is-host?quizId=${quizIdParam}&hostName=${hostName}&quizName=${quizName}`, {
            cache: 'no-store',
            headers: { 'Cache-Control': 'no-cache' }
        })
            .then(res => res.json())
            .then(data => setIsHost(!!data.isHost))
            .catch(() => setIsHost(false));
    }, [sessionStatus, session, quizIdParam, hostName, quizName]);

    const channelName = `quiz-${hostName}-${quizName}`;

    // 1. Join Quiz
    const handleJoin = async () => {
        if (!name || !avatar) return;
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
            localStorage.setItem(`ziqu-player-${channelName}`, JSON.stringify({
                id,
                name,
                avatar,
                gameSessionId: quizStatus?.gameSessionId
            }));
        }
    };

    // 2. Fetch Quiz Metadata
    useEffect(() => {
        if (!quizIdParam) {
            setInvalidQuizError(true);
            setLoading(false);
            return;
        }

        fetch(`/api/quiz/public?hostName=${hostName}&quizName=${quizName}&id=${quizIdParam}`)
            .then(res => res.json())
            .then(data => {
                if (data.error) {
                    setInvalidQuizError(true);
                } else {
                    if (data.isSample && data.questions) {
                        data.questions = deterministicShuffle(data.questions, data.id);
                    }
                    setQuizData(data);
                }
                setLoading(false);
            })
            .catch(() => {
                setInvalidQuizError(true);
                setLoading(false);
            });
    }, [hostName, quizName, quizIdParam]);

    // 3. Real-time Listeners
    useEffect(() => {
        if (!playerId && !isHost) return;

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

        if (isHost) {
            channel.bind('player-joined', (newPlayer: any) => {
                setQuizStatus((prev: any) => ({
                    ...prev,
                    players: (prev?.players || []).find((p: any) => p.id === newPlayer.id) 
                        ? prev.players 
                        : [...(prev?.players || []), newPlayer]
                }));
            });

            channel.bind('answer-submitted', (data: { playerId: string, points: number }) => {
                setQuizStatus((prev: any) => {
                    if (!prev?.players) return prev;
                    const newPlayers = prev.players.map((p: any) => 
                        p.id === data.playerId ? { ...p, score: (p.score || 0) + data.points } : p
                    );
                    return { ...prev, players: newPlayers };
                });
            });
        }

        channel.bind('pusher:subscription_succeeded', () => {
            fetch('/api/quiz/sync', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ channelName }),
            });

            if (syncTimeoutRef.current) clearTimeout(syncTimeoutRef.current);
            syncTimeoutRef.current = setTimeout(() => {
                if (localStateRef.current !== 'JOIN' && !isHost) {
                    localStorage.removeItem(`ziqu-player-${channelName}`);
                    setPlayerId(null);
                    updateLocalState('JOIN');
                }
            }, 3000);
        });

        channel.bind('status-update', (data: any) => {
            if (syncTimeoutRef.current) clearTimeout(syncTimeoutRef.current);
            
            const savedSessionJSON = localStorage.getItem(`ziqu-player-${channelName}`);
            const savedSession = savedSessionJSON ? JSON.parse(savedSessionJSON) : {};

            if (data.gameSessionId && savedSession.gameSessionId && data.gameSessionId !== savedSession.gameSessionId) {
                if (localStateRef.current === 'WAITING' || localStateRef.current === 'JOIN') {
                    localStorage.setItem(`ziqu-player-${channelName}`, JSON.stringify({
                        ...savedSession,
                        gameSessionId: data.gameSessionId,
                        score: 0,
                        lastQuestionIndex: -1
                    }));
                } else {
                    localStorage.removeItem(`ziqu-player-${channelName}`);
                    setPlayerId(null);
                    updateLocalState('JOIN');
                    return;
                }
            }

            setQuizStatus(data);
            setIsPaused(!!data.isPaused);

            if (data.state === 'QUESTION') {
                updateLocalState('PLAYING');
                if (savedSession.lastQuestionIndex !== data.questionIndex) {
                    setSelectedAnswer(null);
                    setIsSubmitting(false);
                }
                if (data.timeLeft !== undefined) setTimeLeft(data.timeLeft);
            } else if (data.state === 'REVEAL' || data.state === 'FINAL_RESULTS') {
                updateLocalState('RESULTS');
            }
        });

        return () => {
            pusher.unsubscribe(channelName);
            pusher.disconnect();
        };
    }, [playerId, channelName, isHost]);

    // 4. Session Recovery
    useEffect(() => {
        const saved = localStorage.getItem(`ziqu-player-${channelName}`);
        if (saved) {
            try {
                const data = JSON.parse(saved);
                setPlayerId(data.id);
                setName(data.name);
                setAvatar(data.avatar);
                if (data.localState) updateLocalState(data.localState);
                setScore(data.score || 0);
                setSelectedAnswer(data.selectedAnswer || null);
                setIsSubmitting(data.isSubmitting || false);
            } catch (e) { console.error(e); }
        }
    }, [channelName]);

    // 5. Persist State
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

    // 6. Remote Command
    const sendCommand = async (command: string, payload?: any) => {
        if (typeof navigator !== 'undefined' && navigator.vibrate) navigator.vibrate(50);
        try {
            const res = await fetch('/api/quiz/command', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ 
                    channelName, 
                    command, 
                    payload,
                    hostName,
                    quizName
                }),
            });
            
            if (res.ok) {
                setCommandStatus({ type: 'success', message: t('remote.commandSent', { command: command }) });
                setTimeout(() => setCommandStatus(null), 2000);
            } else {
                const errData = await res.json();
                setCommandStatus({ type: 'error', message: errData.error || t('remote.commandFailed') });
                setTimeout(() => setCommandStatus(null), 4000);
            }
        } catch (err) { 
            console.error(err);
            setCommandStatus({ type: 'error', message: t('remote.connectionError') });
            setTimeout(() => setCommandStatus(null), 4000);
        }
    };

    // 7. Submit Answer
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
            setScore(prev => prev + earnedPoints);
        } catch (err) {
            setIsSubmitting(false);
            setSelectedAnswer(null);
        }
    };

    // Derived Views
    const currentView = localState === 'JOIN' ? 'JOIN' :
        (localState === 'WAITING' && (quizStatus?.state === 'LOBBY' || !quizStatus)) ? 'WAITING' :
        (quizStatus?.state === 'QUESTION') ? 'PLAYING' : 'RESULTS';

    const currentQuestion = quizStatus?.question;
    const shuffledAnswers = useMemo(() => {
        if (!currentQuestion?.answers) return [];
        return deterministicShuffle(currentQuestion.answers, currentQuestion.id);
    }, [currentQuestion?.id, currentQuestion?.answers]);

    useEffect(() => {
        if (currentView !== 'PLAYING' || isPaused || isHost) return;
        const timer = setInterval(() => setTimeLeft(p => (p > 0 ? p - 1 : 0)), 1000);
        return () => clearInterval(timer);
    }, [currentView, isPaused, quizStatus?.questionIndex, isHost]);

    if (loading || isHost === null) return (
        <div className="min-h-screen bg-custom-dark flex flex-col items-center justify-center p-8 space-y-6">
            <div className="w-16 h-16 bg-white/10 rounded-2xl flex items-center justify-center animate-pulse border border-white/20">
                <Gamepad2 className="text-white/40" size={32} />
            </div>
            <div className="h-4 w-32 bg-white/10 rounded-full animate-pulse" />
        </div>
    );

    return (
        <div className="min-h-screen relative overflow-hidden bg-custom-dark">
            {/* OVERLAYS */}
            {securityError && (
                <div className="fixed inset-0 z-200 bg-custom-dark flex flex-col items-center justify-center p-8 text-center animate-in fade-in">
                    <Lock className="text-red-500 mb-8" size={60} />
                    <h2 className="text-3xl font-black text-white uppercase mb-4 tracking-tighter">Access Denied</h2>
                    <p className="text-white/40 text-xs font-black uppercase tracking-widest">Invalid Security Token</p>
                </div>
            )}

            {isPaused && currentView !== 'JOIN' && !isHost && (
                <div className="fixed inset-0 z-100 bg-custom-dark/90 backdrop-blur-xl flex flex-col items-center justify-center p-8 text-center animate-in fade-in">
                    <Pause className="text-custom-pink mb-8 animate-pulse" size={60} />
                    <h2 className="text-3xl font-black text-white uppercase mb-4 tracking-tighter">{tHost('pauseTitle')}</h2>
                    <p className="text-custom-cyan text-xs font-black uppercase tracking-widest">{tHost('pauseSubtitle')}</p>
                </div>
            )}

            {/* --- HOST REMOTE --- */}
            {isHost && (
                <div className="min-h-screen flex flex-col p-6 space-y-8 animate-in fade-in overflow-y-auto pb-32">
                    {/* Status Feedback Overlay */}
                    {commandStatus && (
                        <div className={cn(
                            "fixed top-12 left-1/2 -translate-x-1/2 z-100 px-6 py-3 rounded-full font-black uppercase text-[10px] tracking-widest shadow-2xl animate-in slide-in-from-top-8 duration-300",
                            commandStatus.type === 'success' ? "bg-emerald-500 text-white" : "bg-red-500 text-white"
                        )}>
                            {commandStatus.message}
                        </div>
                    )}

                    <header className="flex justify-between items-center">
                        <div className="space-y-1">
                            <h2 className="text-custom-cyan text-[10px] font-black uppercase tracking-[0.3em]">{t('remote.remoteControl')}</h2>
                            <p className="text-white font-black text-xl uppercase tracking-tighter italic">{t('remote.liveDashboard')}</p>
                        </div>
                        <div className="flex items-center gap-3">
                            <div className="flex items-center gap-2 bg-white/5 py-1.5 px-3 rounded-full border border-white/10">
                                <Users size={12} className="text-white/40" />
                                <span className="text-white font-black text-[10px]">{quizStatus?.players?.length || 0}</span>
                            </div>
                            <div className="flex items-center gap-2 bg-emerald-500/10 px-3 py-1.5 rounded-full border border-emerald-500/20">
                                <div className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-pulse" />
                                <span className="text-emerald-500 font-black text-[8px] uppercase tracking-widest">Live</span>
                            </div>
                        </div>
                    </header>

                    <div className="grid grid-cols-2 gap-4">
                        <div className="bg-white/5 border border-white/10 p-5 rounded-3xl flex flex-col justify-between">
                            <span className="text-white/40 text-[8px] font-black uppercase block mb-1">{t('remote.stateLabel')}</span>
                            <span className="text-white font-black text-sm uppercase italic leading-none">{quizStatus?.state || 'LOBBY'}</span>
                        </div>
                        <div className="bg-white/5 border border-white/10 p-5 rounded-3xl flex flex-col justify-between">
                            <span className="text-white/40 text-[8px] font-black uppercase block mb-1">{t('remote.questionLabel')}</span>
                            <span className="text-white font-black text-sm tabular-nums leading-none">{(quizStatus?.questionIndex || 0) + 1} / {quizData?.questions?.length}</span>
                        </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                        <button onClick={() => sendCommand('PAUSE')} className={cn("py-10 rounded-4xl flex flex-col items-center gap-3 border-2 transition-all active:scale-95", isPaused ? "bg-emerald-500/10 border-emerald-500 text-emerald-500 shadow-[0_0_20px_rgba(16,185,129,0.1)]" : "bg-custom-pink/10 border-custom-pink text-custom-pink shadow-[0_0_20px_rgba(231,10,121,0.1)]")}>
                            {isPaused ? <Play size={32} fill="currentColor" /> : <Pause size={32} fill="currentColor" />}
                            <span className="font-black uppercase text-[10px] tracking-widest">{isPaused ? t('remote.resume') || 'Resume' : t('remote.pause') || 'Pause'}</span>
                        </button>
                        <button onClick={() => sendCommand('NEXT')} className="py-10 bg-custom-purple/10 border-2 border-custom-purple text-custom-purple rounded-4xl flex flex-col items-center gap-3 transition-all active:scale-95 shadow-[0_0_20px_rgba(128,81,255,0.1)]">
                            <SkipForward size={32} fill="currentColor" />
                            <span className="font-black uppercase text-[10px] tracking-widest">
                                {quizStatus?.state === 'LOBBY' ? t('remote.startQuiz') : (quizStatus?.state === 'QUESTION' ? t('remote.skipTimer') : t('remote.nextQuestion'))}
                            </span>
                        </button>
                    </div>

                    {/* Manual Advance Button (Only visible during QUESTION/REVEAL) */}
                    {(quizStatus?.state === 'QUESTION' || quizStatus?.state === 'REVEAL') && (
                        <button 
                            onClick={() => sendCommand('FORCE_NEXT')}
                            className="w-full py-6 bg-custom-cyan/10 border border-custom-cyan/30 text-custom-cyan rounded-3xl font-black uppercase text-[10px] tracking-widest flex items-center justify-center gap-3 active:scale-95 transition-all shadow-[0_0_30px_rgba(6,182,212,0.05)]"
                        >
                            <FastForward size={18} fill="currentColor" /> {t('remote.forceNext')}
                        </button>
                    )}

                    <div className="bg-white/5 border border-white/10 p-6 rounded-4xl space-y-5">
                        <div className="flex justify-between items-center">
                            <div className="flex items-center gap-2 text-white font-black uppercase text-[10px]">
                                {quizStatus?.isMuted ? <VolumeX size={16} className="text-red-500" /> : <Volume2 size={16} className="text-custom-cyan" />}
                                {t('remote.audioVolume')}
                            </div>
                            <div className="flex items-center gap-4">
                                <button 
                                    onClick={() => sendCommand('MUTE')}
                                    className={cn("px-3 py-1 rounded-lg font-black text-[8px] uppercase tracking-tighter border transition-all", quizStatus?.isMuted ? "bg-red-500 border-red-500 text-white" : "border-white/20 text-white/40 hover:border-white/40")}
                                >
                                    {quizStatus?.isMuted ? t('remote.muted') : t('remote.mute')}
                                </button>
                                <span className="text-custom-cyan font-black tabular-nums text-xs">{remoteVolume}%</span>
                            </div>
                        </div>
                        <input type="range" min="0" max="100" value={remoteVolume} onChange={e => { setRemoteVolume(parseInt(e.target.value)); sendCommand('VOLUME', parseInt(e.target.value)); }} className="w-full h-1.5 bg-white/10 rounded-full appearance-none accent-custom-cyan cursor-pointer" />
                    </div>

                    <div className="space-y-4">
                        <div className="flex justify-between items-end px-1">
                            <h3 className="text-white font-black uppercase text-[10px] tracking-widest">Live Leaderboard</h3>
                            <span className="text-white/20 font-black text-[8px] uppercase">{quizStatus?.players?.length || 0} Connected</span>
                        </div>
                        <div className="space-y-2">
                            {quizStatus?.players?.length > 0 ? (
                                [...quizStatus.players]
                                    .sort((a, b) => (b.score || 0) - (a.score || 0))
                                    .map((p, i) => (
                                        <div key={p.id} className="bg-white/5 border border-white/5 p-4 rounded-2xl flex items-center justify-between animate-in slide-in-from-left-4 duration-300" style={{ animationDelay: `${i * 50}ms` }}>
                                            <div className="flex items-center gap-3">
                                                <span className="text-white/20 font-black italic text-xs w-5">#{i + 1}</span>
                                                <div className="w-10 h-10 rounded-xl bg-custom-purple/20 p-1 border border-white/5 overflow-hidden">
                                                    {p.avatar && <img src={p.avatar} className="w-full h-full object-cover rounded-lg" />}
                                                </div>
                                                <div className="flex flex-col">
                                                    <span className="text-white font-bold text-xs uppercase truncate max-w-[120px]">{p.name}</span>
                                                    <span className="text-white/20 text-[8px] font-black uppercase">Active</span>
                                                </div>
                                            </div>
                                            <div className="text-right">
                                                <span className="text-custom-pink font-black text-sm tabular-nums drop-shadow-[0_0_8px_rgba(231,10,121,0.3)]">{p.score || 0}</span>
                                                <span className="text-white/20 text-[8px] font-black uppercase block">Points</span>
                                            </div>
                                        </div>
                                    ))
                            ) : (
                                <div className="bg-white/2 border border-dashed border-white/10 rounded-3xl py-12 flex flex-col items-center justify-center space-y-3">
                                    <Users className="text-white/10" size={40} />
                                    <div className="text-center">
                                        <p className="text-white/20 font-black uppercase text-[10px] tracking-widest">{t('remote.waitingPlayers')}</p>
                                        <p className="text-white/10 text-[8px] uppercase font-bold">{t('remote.scanInstructions')}</p>
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>
                    
                    <div className="pt-4">
                        <button 
                            onClick={() => setIsTerminateModalOpen(true)}
                            className="w-full py-5 bg-red-500/10 border-2 border-red-500/20 text-red-500 rounded-3xl font-black uppercase text-[10px] tracking-[0.2em] flex items-center justify-center gap-3 active:scale-95 transition-all"
                        >
                            <XCircle size={18} /> {t('remote.terminateBtn')}
                        </button>
                    </div>

                    {/* Custom Terminate Modal */}
                    {isTerminateModalOpen && (
                        <div className="fixed inset-0 z-200 flex items-center justify-center p-6 bg-custom-dark/80 backdrop-blur-md animate-in fade-in duration-300">
                            <div className="bg-[#1e293b] border border-white/10 w-full max-w-sm rounded-[2.5rem] p-8 space-y-6 shadow-2xl animate-in zoom-in-95 duration-300">
                                <div className="w-16 h-16 bg-red-500/10 rounded-2xl flex items-center justify-center border border-red-500/20 mx-auto">
                                    <XCircle className="text-red-500" size={32} />
                                </div>
                                <div className="text-center space-y-2">
                                    <h3 className="text-xl font-black text-white uppercase tracking-tighter">{t('remote.confirmTerminateTitle')}</h3>
                                    <p className="text-white/60 text-xs leading-relaxed lowercase italic first-letter:uppercase">
                                        {t('remote.confirmTerminateDesc')}
                                    </p>
                                </div>
                                <div className="grid grid-cols-2 gap-4 pt-2">
                                    <button 
                                        onClick={() => setIsTerminateModalOpen(false)}
                                        className="py-4 bg-white/5 text-white/60 rounded-2xl font-black uppercase text-[10px] tracking-widest hover:bg-white/10 transition-all active:scale-95"
                                    >
                                        {t('remote.cancel')}
                                    </button>
                                    <button 
                                        onClick={() => {
                                            sendCommand('TERMINATE');
                                            setIsTerminateModalOpen(false);
                                        }}
                                        className="py-4 bg-red-500 text-white rounded-2xl font-black uppercase text-[10px] tracking-widest shadow-lg shadow-red-500/20 active:scale-95 transition-all"
                                    >
                                        {t('remote.terminate')}
                                    </button>
                                </div>
                            </div>
                        </div>
                    )}

                    <div className="fixed bottom-6 left-6 right-6 bg-[#0f172a]/80 backdrop-blur-2xl border border-white/10 rounded-[2.5rem] p-4 flex justify-around shadow-2xl z-50 shadow-black/50">
                        <button className="p-3 bg-custom-cyan/10 rounded-2xl text-custom-cyan">
                            <Activity size={24} />
                        </button>
                        <button className="p-3 text-white/40 hover:text-white transition-colors">
                            <Settings size={24} />
                        </button>
                        <button className="p-3 text-white/40 hover:text-white transition-colors">
                            <Home size={24} />
                        </button>
                        <button onClick={() => window.location.href = '/dashboard'} className="p-3 text-red-500/60 hover:text-red-500 transition-colors">
                            <LogOut size={24} />
                        </button>
                    </div>
                </div>
            )}

            {/* --- PLAYER --- */}
            {!isHost && (
                <>
                    {currentView === 'JOIN' && (
                        <div className="min-h-screen bg-custom-cream flex flex-col items-center justify-center p-6 space-y-8 animate-in fade-in">
                            <div className="w-full max-w-sm bg-white p-8 rounded-4xl shadow-xl border border-custom-dark/10 relative z-10">
                                <div className="flex flex-col items-center gap-4 text-center mb-8">
                                    <div className="w-16 h-16 bg-custom-purple/10 rounded-2xl flex items-center justify-center border border-custom-purple/20">
                                        <Gamepad2 className="text-custom-purple" size={32} />
                                    </div>
                                    <div className="space-y-1">
                                        <h1 className="text-2xl font-black text-custom-dark uppercase tracking-tighter">{quizData?.isSample ? tRoot(quizData.title) : quizData?.title}</h1>
                                        <p className="text-[10px] font-black text-custom-dark/40 uppercase tracking-widest">Ready to play?</p>
                                    </div>
                                </div>
                                <div className="space-y-6">
                                    <div className="space-y-4">
                                        <label className="text-[10px] font-black uppercase text-custom-dark/40 tracking-widest ml-1">{t('nickname')}</label>
                                        <input type="text" value={name} onChange={e => setName(e.target.value)} placeholder={t('placeholder')} className="w-full bg-custom-cream border-none rounded-2xl px-6 py-4 font-bold text-custom-dark focus:ring-4 focus:ring-custom-cyan/20 outline-none transition-all" />
                                    </div>
                                    <div className="space-y-4">
                                        <label className="text-[10px] font-black uppercase text-custom-dark/40 tracking-widest ml-1 text-center block">{t('avatar')}</label>
                                        <AvatarSelector onSelect={setAvatar} selectedAvatar={avatar} />
                                    </div>
                                    <button onClick={handleJoin} disabled={!name || !avatar} className="w-full bg-custom-purple text-white py-5 rounded-2xl font-black uppercase text-sm tracking-widest hover:bg-custom-cyan disabled:opacity-50 transition-all active:scale-95 flex items-center justify-center gap-2 shadow-lg shadow-custom-purple/20">
                                        {t('joinBtn')} <ArrowRight size={16} />
                                    </button>
                                </div>
                            </div>
                            <div className="flex flex-col items-center gap-4 animate-in fade-in slide-in-from-top-4 delay-500 duration-1000">
                                <p className="text-[10px] font-black text-custom-dark/40 uppercase tracking-widest">Official Host?</p>
                                <button 
                                    onClick={() => signIn(undefined, { callbackUrl: `${pathname}${window.location.search}` })}
                                    className="group bg-custom-dark text-white px-8 py-4 rounded-2xl font-black uppercase text-xs tracking-[0.2em] hover:bg-custom-purple transition-all active:scale-95 flex items-center gap-3 shadow-xl border border-white/5"
                                >
                                    <Smartphone className="group-hover:rotate-12 transition-transform" size={16} /> Admin Remote Login
                                </button>
                            </div>
                        </div>
                    )}

                    {currentView === 'WAITING' && (
                        <div className="min-h-screen bg-custom-purple flex flex-col items-center justify-center p-6 text-center space-y-8 animate-in zoom-in">
                            <div className="relative">
                                <Users className="text-white/20 animate-pulse" size={120} />
                                <div className="absolute inset-0 flex items-center justify-center">
                                    <img src={avatar} className="w-20 h-20 rounded-full border-4 border-white shadow-2xl" />
                                </div>
                            </div>
                            <div className="space-y-2">
                                <h2 className="text-white text-3xl font-black uppercase tracking-tighter italic">{t('waitingForHost')}</h2>
                                <p className="text-custom-cyan text-xs font-black uppercase tracking-[0.3em]">{name}</p>
                            </div>
                            <div className="w-12 h-1 bg-white/10 rounded-full overflow-hidden">
                                <div className="h-full bg-custom-pink animate-loading-bar" />
                            </div>
                        </div>
                    )}

                    {currentView === 'PLAYING' && (
                        <div className={cn("min-h-screen p-6 flex flex-col transition-colors duration-1000", quizStatus?.question?.type === 'PRESSURE' ? "bg-red-950/40" : "bg-custom-dark")}>
                            {selectedAnswer && !isPaused && (
                                <div className="fixed inset-0 z-40 bg-custom-dark/80 backdrop-blur-md flex flex-col items-center justify-center p-8 text-center animate-in fade-in">
                                    <CheckCircle2 className="text-custom-purple mb-8 animate-bounce" size={80} />
                                    <h2 className="text-3xl font-black text-white uppercase mb-2 tracking-tighter">{t('answerSent')}</h2>
                                    <p className="text-white/40 text-xs font-black uppercase tracking-widest">{t('stayTuned')}</p>
                                </div>
                            )}

                            <header className="flex justify-between items-center mb-8">
                                <div className="bg-white/5 px-4 py-2 rounded-xl border border-white/10 text-white/40 text-[10px] font-black uppercase tracking-widest">Q{(quizStatus?.questionIndex||0)+1}</div>
                                {!selectedAnswer && <div className={cn("text-5xl font-black tabular-nums transition-all", timeLeft <= 10 ? "text-red-500 scale-110" : "text-white")}>{timeLeft}</div>}
                                <div className="bg-custom-pink/10 px-4 py-2 rounded-xl border border-custom-pink/20 text-custom-pink font-black text-xs">{score} PTS</div>
                            </header>

                            <div className="flex-1 flex flex-col justify-center space-y-12">
                                <h2 className="text-3xl font-black text-white uppercase text-center leading-tight tracking-tighter italic">{quizData?.isSample ? tRoot(currentQuestion?.text) : currentQuestion?.text}</h2>
                                <div className="grid grid-cols-1 gap-4">
                                    {shuffledAnswers.map((ans: any, idx: number) => (
                                        <button key={ans.id} onClick={() => submitAnswer(ans.id, ans.points)} disabled={!!selectedAnswer} className={cn("w-full p-6 rounded-3xl border-2 text-left transition-all flex items-center gap-4", selectedAnswer === ans.id ? "bg-custom-purple border-custom-purple text-white shadow-2xl scale-105" : "bg-white/5 border-white/5 text-white/60")}>
                                            <span className="text-[10px] font-black opacity-30 shrink-0">0{idx+1}</span>
                                            <span className="font-bold uppercase tracking-tight text-lg">{quizData?.isSample ? tRoot(ans.text) : ans.text}</span>
                                        </button>
                                    ))}
                                </div>
                            </div>
                        </div>
                    )}

                    {currentView === 'RESULTS' && (
                        <div className={cn("min-h-screen p-6 flex flex-col items-center justify-center text-center space-y-8 animate-in fade-in transition-colors duration-1000", (quizStatus?.question?.answers?.find((a:any) => a.id === selectedAnswer)?.points || 0) > 0 ? "bg-emerald-600" : "bg-red-600")}>
                            <div className="w-32 h-32 bg-white/20 rounded-full flex items-center justify-center shadow-2xl animate-bounce">
                                {(quizStatus?.question?.answers?.find((a:any) => a.id === selectedAnswer)?.points || 0) > 0 ? <CheckCircle2 size={64} className="text-white" /> : <AlertCircle size={64} className="text-white" />}
                            </div>
                            <div className="space-y-2">
                                <h1 className="text-5xl font-black text-white uppercase italic tracking-tighter">{(quizStatus?.question?.answers?.find((a:any) => a.id === selectedAnswer)?.points || 0) > 0 ? "CORRECT!" : "WRONG!"}</h1>
                                <p className="text-white/60 font-black uppercase text-[10px] tracking-[0.3em]">{t('totalScore')}</p>
                                <p className="text-7xl font-black text-white tabular-nums drop-shadow-2xl">{score}</p>
                            </div>
                            <div className="bg-black/20 px-8 py-4 rounded-3xl border border-white/10 animate-pulse">
                                <span className="text-white font-black uppercase text-[10px] tracking-widest opacity-80">{t('waitNext')}</span>
                            </div>
                        </div>
                    )}
                </>
            )}
        </div>
    );
}

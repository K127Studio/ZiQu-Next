'use client';

import { useState, useEffect, use, useRef, useMemo } from 'react';
import { useSearchParams } from 'next/navigation';
import { usePathname, useRouter } from '@/lib/navigation';
import Pusher from 'pusher-js';
import { useTranslations } from 'next-intl';
import { useSession, signIn } from 'next-auth/react';
import { RemoteControl } from '@/components/host/quiz/RemoteControl';
import { QuizTemplate } from '@/components/player/QuizTemplate';
import { Gamepad2 } from 'lucide-react';
import { Player } from '@/lib/types';
import { QuizWithQuestions, Answer } from '@/types';

interface JoinPageProps {
    params: Promise<{
        locale: string;
        hostName: string;
        quizName: string;
    }>;
}

type LocalState = 'JOIN' | 'WAITING' | 'PLAYING' | 'RESULTS';

export interface QuizStatus {
    state: 'LOBBY' | 'QUESTION' | 'REVEAL' | 'FINAL_RESULTS';
    index: number;
    questionIndex?: number;
    timeLeft: number;
    gameSessionId: number | null;
    players: Player[];
    volume?: number;
    fxVolume?: number;
    isPaused?: boolean;
    isMuted?: boolean;
    question?: any; // Can be refined later if needed
}

function deterministicShuffle<T extends { id: string }>(array: T[], seed: string): T[] {
    const hash = (str: string) => {
        let h = 0;
        for (let i = 0; i < str.length; i++) {
            h = (h << 5) - h + str.charCodeAt(i);
            h |= 0;
        }
        return Math.abs(h);
    };
    return [...array].sort((a, b) => {
        const hashA = hash(seed + a.id);
        const hashB = hash(seed + b.id);
        return hashA - hashB;
    });
}

export default function JoinPage({ params }: JoinPageProps) {
    const { locale, hostName, quizName } = use(params);
    const router = useRouter();
    const pathname = usePathname();
    const searchParams = useSearchParams();
    const rawQuizId = searchParams.get('id');
    const quizIdParam = rawQuizId?.replace(/['"\s]+$/g, '');
    const tRoot = useTranslations();

    // Session for Host check
    const { data: session, status: sessionStatus } = useSession();
    
    // Debug Logs
    console.log('[DEBUG] JoinPage Init', { hostName, quizName, quizId: quizIdParam, authStatus: sessionStatus, user: session?.user?.name });

    // States
    const [loading, setLoading] = useState(true);
    const [quizData, setQuizData] = useState<QuizWithQuestions | null>(null);
    const [quizStatus, setQuizStatus] = useState<QuizStatus | null>(null);
    const [commandStatus, setCommandStatus] = useState<{ type: 'success' | 'error', message: string } | null>(null);
    const [localState, setLocalState] = useState<LocalState>('JOIN');
    const localStateRef = useRef<LocalState>(localState);
    const [isPaused, setIsPaused] = useState(false);
    const [timeLeft, setTimeLeft] = useState(60);
    const [remoteTab, setRemoteTab] = useState<'GAME' | 'PLAYERS' | 'AUDIO' | 'TEAMS'>('GAME');
    const [remoteVolume, setRemoteVolume] = useState(100);
    const [remoteFxVolume, setRemoteFxVolume] = useState(100);
    const [isTerminateModalOpen, setIsTerminateModalOpen] = useState(false);
    
    // Player States
    const [name, setName] = useState('');
    const [avatar, setAvatar] = useState('');
    const [playerId, setPlayerId] = useState<string | null>(null);
    const [score, setScore] = useState(0);
    const [selectedAnswer, setSelectedAnswer] = useState<string | null>(null);
    const [isSubmitting, setIsSubmitting] = useState(false);

    const channelName = `quiz-${hostName}-${quizName}`;
    const normalizedHostName = hostName.replace(/-/g, ' ').toLowerCase();
    const isHost = session?.user?.name?.toLowerCase() === normalizedHostName || 
                   session?.user?.email?.toLowerCase() === normalizedHostName ||
                   session?.user?.name?.toLowerCase().replace(/\s+/g, '-') === hostName.toLowerCase();

    // 0. Persistence Hook (Load)
    useEffect(() => {
        if (!channelName) return;
        const saved = localStorage.getItem(`ziqu_session_${channelName}`);
        if (saved) {
            try {
                const parsed = JSON.parse(saved);
                if (parsed.name) setName(parsed.name);
                if (parsed.avatar) setAvatar(parsed.avatar);
                if (parsed.playerId) setPlayerId(parsed.playerId);
                if (parsed.score !== undefined) setScore(parsed.score);
                if (parsed.selectedAnswer !== undefined) setSelectedAnswer(parsed.selectedAnswer);
                if (parsed.localState) setLocalState(parsed.localState);
                if (parsed.timeLeft !== undefined) setTimeLeft(parsed.timeLeft);
                if (parsed.quizStatus) setQuizStatus(parsed.quizStatus);
                if (parsed.isPaused !== undefined) setIsPaused(parsed.isPaused);
                if (parsed.remoteVolume !== undefined) setRemoteVolume(parsed.remoteVolume);
                if (parsed.remoteFxVolume !== undefined) setRemoteFxVolume(parsed.remoteFxVolume);
                if (parsed.remoteTab) setRemoteTab(parsed.remoteTab);
                console.log('[DEBUG] Restored state from localStorage');
            } catch (e) {
                console.error("Failed to parse local storage session", e);
            }
        }
    }, [channelName]);

    // 0. Persistence Hook (Save)
    useEffect(() => {
        if (!channelName || (!playerId && !isHost)) return; // Only save valid sessions
        const stateToSave = {
            name, avatar, playerId, score, selectedAnswer, localState, timeLeft,
            quizStatus, isPaused, remoteVolume, remoteFxVolume, remoteTab
        };
        localStorage.setItem(`ziqu_session_${channelName}`, JSON.stringify(stateToSave));
    }, [channelName, name, avatar, playerId, score, selectedAnswer, localState, timeLeft, quizStatus, isPaused, remoteVolume, remoteFxVolume, remoteTab, isHost]);

    // Reset answer state when a new question arrives
    useEffect(() => {
        setSelectedAnswer(null);
        setIsSubmitting(false);
    }, [quizStatus?.question?.id]);

    // 1. Fetch Quiz Data
    useEffect(() => {
        if (!quizIdParam) return;
        setLoading(true);
        console.log('[DEBUG] Fetching Quiz Data...', { id: quizIdParam, hostName, quizName });
        fetch(`/api/quiz/public?id=${quizIdParam}&hostName=${hostName}&quizName=${quizName}`)
            .then(res => res.json())
            .then(data => {
                console.log('[DEBUG] Quiz Data Loaded', data.id);
                if (data.isSample && data.questions) {
                    data.questions = deterministicShuffle(data.questions, data.id);
                }
                setQuizData(data);
                setLoading(false);
            })
            .catch(err => {
                console.error('[DEBUG] Fetch Error', err);
                setLoading(false);
            });
    }, [quizIdParam]);

    // 2. Real-time setup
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

        // Request initial sync
        fetch('/api/quiz/sync', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ channelName }),
        }).catch(err => console.error("Sync request failed", err));

        channel.bind('status-update', (data: QuizStatus) => {
            console.log('[DEBUG] Status Update Received', data.state);
            setQuizStatus((prev: QuizStatus | null) => ({
                ...data,
                players: data.players || prev?.players || []
            }));
            setIsPaused(!!data.isPaused);
            if (data.volume !== undefined) setRemoteVolume(data.volume);
            if (data.fxVolume !== undefined) setRemoteFxVolume(data.fxVolume);

            if (data.state === 'QUESTION') {
                setLocalState('PLAYING');
            } else if (data.state === 'REVEAL' || data.state === 'FINAL_RESULTS') {
                setLocalState('RESULTS');
            }
        });

        if (isHost) {
            channel.bind('player-joined', (newPlayer: Player) => {
                setQuizStatus((prev: QuizStatus | null) => {
                    if (!prev) return null;
                    return {
                        ...prev,
                        players: [...(prev.players || []), newPlayer]
                    };
                });
            });
        }

        return () => {
            pusher.unsubscribe(channelName);
            pusher.disconnect();
        };
    }, [playerId, isHost, channelName]);

    // Command sender
    const sendCommand = async (command: string, payload?: number | boolean | string) => {
        try {
            const res = await fetch('/api/quiz/command', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ channelName, command, payload, hostName, quizName }),
            });
            if (res.ok) setCommandStatus({ type: 'success', message: 'Command Sent' });
            else setCommandStatus({ type: 'error', message: 'Failed' });
            setTimeout(() => setCommandStatus(null), 2000);
        } catch (err) {
            setCommandStatus({ type: 'error', message: 'Connection Error' });
        }
    };

    // Join logic
    const handleJoin = async () => {
        const id = crypto.randomUUID();
        const response = await fetch('/api/join', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ name, avatar, id, hostName, quizName }),
        });
        if (response.ok) {
            setPlayerId(id);
            setLocalState('WAITING');
        }
    };

    // Answer logic
    const submitAnswer = async (answerId: string, points: number) => {
        if (selectedAnswer || isSubmitting) return;
        setSelectedAnswer(answerId);
        setIsSubmitting(true);
        const earnedPoints = points > 0 ? points + timeLeft : points;
        await fetch('/api/quiz/answer', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ channelName, playerId, answerId, points: earnedPoints }),
        });
        setScore(prev => prev + earnedPoints);
    };

    const shuffledAnswers = useMemo((): Answer[] => {
        if (!quizStatus?.question?.answers) return [];
        return deterministicShuffle(quizStatus.question.answers as Answer[], quizStatus.question.id);
    }, [quizStatus?.question?.id]);

    useEffect(() => {
        if (localState === 'PLAYING' && !isPaused && !isHost) {
            const timer = setInterval(() => setTimeLeft(p => (p > 0 ? p - 1 : 0)), 1000);
            return () => clearInterval(timer);
        }
    }, [localState, isPaused, isHost]);

    const exitSession = () => {
        if (channelName) localStorage.removeItem(`ziqu_session_${channelName}`);
        router.push('/');
    };

    if (loading || sessionStatus === 'loading') return (
        <div className="min-h-screen bg-custom-dark flex flex-col items-center justify-center p-8">
            <Gamepad2 className="text-white/20 animate-pulse mb-4" size={48} />
            <p className="text-white/40 text-[10px] font-black uppercase tracking-widest">Loading Quiz...</p>
        </div>
    );

    if (isHost) {
        return (
            <RemoteControl
                quizData={quizData}
                quizStatus={quizStatus}
                sendCommand={sendCommand}
                commandStatus={commandStatus}
                isPaused={isPaused}
                remoteTab={remoteTab}
                setRemoteTab={setRemoteTab}
                remoteVolume={remoteVolume}
                setRemoteVolume={setRemoteVolume}
                remoteFxVolume={remoteFxVolume}
                setRemoteFxVolume={setRemoteFxVolume}
                isTerminateModalOpen={isTerminateModalOpen}
                setIsTerminateModalOpen={setIsTerminateModalOpen}
                onExit={exitSession}
            />
        );
    }

    return (
        <QuizTemplate
            quizData={quizData}
            quizStatus={quizStatus}
            currentView={localState === 'JOIN' ? 'JOIN' : (quizStatus?.state === 'QUESTION' ? 'PLAYING' : (quizStatus?.state === 'REVEAL' || quizStatus?.state === 'FINAL_RESULTS' ? 'RESULTS' : 'WAITING'))}
            isPaused={isPaused}
            name={name}
            setName={setName}
            avatar={avatar}
            setAvatar={setAvatar}
            handleJoin={handleJoin}
            score={score}
            timeLeft={timeLeft}
            selectedAnswer={selectedAnswer}
            submitAnswer={submitAnswer}
            shuffledAnswers={shuffledAnswers}
            playerId={playerId}
            tRoot={(k) => tRoot(k)}
            signIn={() => signIn(undefined, { callbackUrl: `${pathname}${window.location.search}` })}
            pathname={pathname}
            onExit={exitSession}
        />
    );
}

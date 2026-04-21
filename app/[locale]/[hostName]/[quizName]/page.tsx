'use client';

import { useEffect, useState, use, useRef, useMemo } from 'react';
import { Player } from '@/lib/types';
import { PlayerList } from '@/components/PlayerList';
import Pusher from 'pusher-js';
import { cn } from '@/lib/utils';
import {
    Trophy,
    Gamepad2,
    Users,
    CheckCircle2,
    AlertCircle,
    Copy
} from 'lucide-react';
import { useTranslations } from 'next-intl';
import { notFound } from 'next/navigation';
import { QRCodeSVG } from 'qrcode.react';
import { SessionLimitModal } from '@/components/SessionLimitModal';

interface HostPageProps {
    params: Promise<{
        locale: string;
        hostName: string;
        quizName: string;
    }>;
}

type QuizState = 'LOBBY' | 'QUESTION' | 'REVEAL' | 'FINAL_RESULTS';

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

export default function HostPage({ params }: HostPageProps) {
    const { locale, hostName, quizName } = use(params);
    const t = useTranslations('HostPublic');
    const tCommon = useTranslations('Common');
    const tQuizForm = useTranslations('QuizForm');
    const tRoot = useTranslations();

    // Quiz Data & State
    const [quizData, setQuizData] = useState<any>(null);
    const [gameState, setGameState] = useState<QuizState>('LOBBY');
    const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
    const [loading, setLoading] = useState(true);
    const [notFoundError, setNotFoundError] = useState(false);
    const [recordStatus, setRecordStatus] = useState<{ isNewRecord: boolean; recordWinnerId: string | null }>({
        isNewRecord: false,
        recordWinnerId: null,
    });
    const [isPaused, setIsPaused] = useState(false);
    const [volume, setVolume] = useState(100); // 0-100
    const [gameSessionId, setGameSessionId] = useState<number | null>(null);
    const [hasRehydrated, setHasRehydrated] = useState(false);
    const [isSessionLimitModalOpen, setIsSessionLimitModalOpen] = useState(false);
    const [hasCopiedUrl, setHasCopiedUrl] = useState(false);
    const [isMuted, setIsMuted] = useState(false);

    // Players & Progress
    const [players, setPlayers] = useState<Player[]>([]);
    const [playerAnswers, setPlayerAnswers] = useState<Record<string, string>>({}); // playerId -> answerId

    // Timer
    const [timeLeft, setTimeLeft] = useState(60);
    const [currentQuestionDuration, setCurrentQuestionDuration] = useState(60);
    const [mediaLoading, setMediaLoading] = useState({ bg: false, audio: false });
    const [visualProgress, setVisualProgress] = useState(0);
    const [showMediaProgress, setShowMediaProgress] = useState(false);
    const audioRef = useRef<HTMLAudioElement>(null);
    const timerRef = useRef<NodeJS.Timeout | null>(null);
    const stateRef = useRef<{
        state: QuizState;
        index: number;
        isPaused: boolean;
        isMuted: boolean;
        timeLeft: number;
        quizData: any;
        gameSessionId: number | null;
        players: Player[];
    }>({
        state: 'LOBBY',
        index: 0,
        isPaused: false,
        isMuted: false,
        timeLeft: 60,
        quizData: null,
        gameSessionId: null,
        players: []
    });

    // Keep ref updated for sync responses
    useEffect(() => {
        stateRef.current = {
            state: gameState,
            index: currentQuestionIndex,
            isPaused,
            isMuted,
            timeLeft,
            quizData,
            gameSessionId,
            players
        };
    }, [gameState, currentQuestionIndex, isPaused, isMuted, timeLeft, quizData, gameSessionId, players]);

    const channelName = `quiz-${hostName}-${quizName}`;

    // URLs
    const joinLink = typeof window !== 'undefined'
        ? `${window.location.origin}/${locale}/${hostName}/${quizName}/join${quizData?.id ? `?id=${quizData.id}` : ''}`
        : '';

    useEffect(() => {
        let imgRef: HTMLImageElement | null = null;

        // 1. Fetch dei dati statici (ora veloce!)
        fetch(`/api/quiz/public?hostName=${hostName}&quizName=${quizName}`)
            .then(res => res.json())
            .then(data => {
                if (!data.error) {
                    if (data.isSample && data.questions) {
                        data.questions = deterministicShuffle(data.questions, data.id);
                    }
                    setQuizData(data);

                    if (data.theme) {
                        const themeId = data.theme.id;
                        const hasAudio = data.theme.hasSoundtrack && data.theme.name !== 'Default';

                        // Attiviamo lo stato di caricamento
                        setMediaLoading({ bg: true, audio: hasAudio });
                        setShowMediaProgress(true);
                        setVisualProgress(0);

                        // CARICAMENTO IMMAGINE DI SFONDO (REALE O FALLBACK)
                        imgRef = new Image();
                        const hasBgMedia = data.theme.bgMediaType && data.theme.bgMediaType !== 'NONE';
                        imgRef.src = hasBgMedia 
                            ? `/api/theme/media?themeId=${themeId}&type=bgImage` 
                            : '/images/default-theme-bg.png';

                        imgRef.onload = () => {
                            setMediaLoading(prev => ({ ...prev, bg: false }));
                        };
                        imgRef.onerror = () => {
                            setMediaLoading(prev => ({ ...prev, bg: false }));
                        };

                        // CARICAMENTO AUDIO (REALE)
                        if (hasAudio) {
                            const localAudioRef = new Audio();
                            localAudioRef.src = `/api/theme/media?themeId=${themeId}&type=soundtrack`;

                            localAudioRef.oncanplaythrough = () => {
                                setMediaLoading(prev => ({ ...prev, audio: false }));
                            };
                            localAudioRef.onerror = () => {
                                setMediaLoading(prev => ({ ...prev, audio: false }));
                            };
                            localAudioRef.load();
                        }
                    }
                } else {
                    setNotFoundError(true);
                }
                setLoading(false);
            })
            .catch(() => {
                setNotFoundError(true);
                setLoading(false);
            });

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
            const { state, index, isPaused: paused, isMuted: muted, timeLeft: time, quizData: data, gameSessionId: sessionId, players: currentPlayers } = stateRef.current;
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
                        isMuted: muted,
                        question: (state === 'QUESTION' || state === 'REVEAL') ? data.questions[index] : null,
                        timeLeft: time,
                        gameSessionId: sessionId,
                        players: currentPlayers
                    }),
                });
            }
        });

        channel.bind('remote-command', (data: { command: string, payload?: any }) => {
            console.log("[REMOTE] Received command:", data.command);
            switch (data.command) {
                case 'PAUSE':
                    togglePause();
                    break;
                case 'NEXT':
                    if (stateRef.current.state === 'QUESTION' || stateRef.current.state === 'LOBBY') {
                      // Se siamo in lobby lanciamo il quiz, se siamo in domanda saltiamo
                      if (stateRef.current.state === 'LOBBY') startQuiz();
                      else revealAnswer();
                    } else if (stateRef.current.state === 'REVEAL') {
                      nextQuestion();
                    }
                    break;
                case 'FORCE_NEXT':
                    // Salto brutale alla prossima domanda (anche saltando reveal)
                    nextQuestion();
                    break;
                case 'VOLUME':
                    if (data.payload !== undefined) {
                      setVolume(data.payload);
                      if (audioRef?.current) {
                        // If muted, we keep the UI volume state but keep audio silent or set it
                        audioRef.current.volume = isMuted ? 0 : data.payload / 100;
                      }
                    }
                    break;
                case 'MUTE':
                    setIsMuted(prev => {
                        const newMute = !prev;
                        if (audioRef.current) {
                            audioRef.current.volume = newMute ? 0 : volume / 100;
                        }
                        // Broadcast the mute state to keep remote in sync
                        broadcastStatusUpdate(stateRef.current.state, stateRef.current.index, { isMuted: newMute });
                        return newMute;
                    });
                    break;
                case 'TERMINATE':
                    terminateGame();
                    break;
            }
        });

        return () => {
            pusher.unsubscribe(channelName);
            pusher.disconnect();
            if (imgRef) {
                imgRef.onload = null;
                imgRef.onerror = null;
            }
            // Non puliamo l'audio globale qui perché lo gestiamo tramite audioRef.current
        };
    }, [hostName, quizName, channelName]);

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
        const currentData = stateRef.current.quizData;
        if (!currentData) {
            console.error("Quiz data not loaded yet");
            return;
        }

        // 0. Check session limit (Bypass for sample quizzes)
        const activePlan = currentData?.host?.subscriptionPlans?.[0];
        const isSampleQuiz = currentData?.isSample;
        
        if (!isSampleQuiz && (!activePlan || activePlan.sessionsLeft <= 0)) {
            setIsSessionLimitModalOpen(true);
            return;
        }

        const newSessionId = Date.now();
        setGameSessionId(newSessionId);

        // Reset all current players scores for the new match
        setPlayers(prev => prev.map(p => ({ ...p, score: 0 })));
        setPlayerAnswers({});

        let duration = currentData?.questionDuration || 60;
        const firstQuestion = currentData?.questions?.[0];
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

        // Track the last time this host started a session (Only for non-samples)
        if (!isSampleQuiz) {
            fetch('/api/host/active-session', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    hostName,
                    hostId: currentData.host.id
                })
            }).catch(err => console.error("Failed to track session", err));
        }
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
        const currentData = stateRef.current.quizData;
        if (!currentData) return;

        if (transitionTimerRef.current) clearTimeout(transitionTimerRef.current);
        const nextIndex = currentQuestionIndex + 1;
        if (nextIndex < currentData.questions.length) {
            setCurrentQuestionIndex(nextIndex);
            setPlayerAnswers({});
            let duration = currentData?.questionDuration || 60;
            const nextQuestionData = currentData.questions[nextIndex];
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
        const currentData = stateRef.current.quizData;
        if (!currentData) return;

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
                        hostName,
                        hostId: currentData.host.id,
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
        broadcastState('FINAL_RESULTS', -1, { ...recordData, players: sortedPlayers });
    };

    // Simulated Media Progress Effect
useEffect(() => {
    if (!showMediaProgress) return;

    const interval = setInterval(() => {
        setVisualProgress((prev) => {
            const hasAudio = !!quizData?.theme?.hasSoundtrack;

            // 1. TRAGUARDO FINALE: Se tutto è caricato, corriamo al 100%
            const allLoaded = !mediaLoading.bg && (!hasAudio || !mediaLoading.audio);
            if (allLoaded) {
                if (prev < 100) return prev + 1; // Incremento fluido verso la fine
                return 100;
            }

            // 2. MURO DEL BACKGROUND: Se l'immagine non è ancora pronta, ci fermiamo al 60%
            if (mediaLoading.bg) {
                if (prev < 60) return prev + 1;
                return prev; // Resta bloccato al 60% finché bg è true
            }

            // 3. MURO DELL'AUDIO: Se lo sfondo è pronto ma l'audio no, ci fermiamo al 90%
            if (hasAudio && mediaLoading.audio) {
                // Se abbiamo appena superato il muro del bg (60), facciamo un piccolo salto
                if (prev < 65) return prev + 2; 
                if (prev < 90) return prev + 0.5; // Avanza molto lentamente mentre aspetta l'audio
                return prev;
            }

            return prev;
        });
    }, 50); // 50ms per un movimento molto fluido (20fps)

    return () => clearInterval(interval);
}, [showMediaProgress, mediaLoading, quizData]);

    // Persistence Effect: Hide bar after 2s of 100%
    useEffect(() => {
        if (visualProgress >= 100 && showMediaProgress) {
            const timeout = setTimeout(() => {
                setShowMediaProgress(false);
            }, 2000);
            return () => timeout && clearTimeout(timeout);
        }
    }, [visualProgress, showMediaProgress]);

    // Audio Pause/Resume Sync Effect
    useEffect(() => {
        if (audioRef.current) {
            if (isPaused) {
                audioRef.current.pause();
            } else {
                // Browsers might block this if no user interaction, 
                // but the host has definitely interacted by this point (Lobby -> Start)
                audioRef.current.play().catch(err => console.log("Audio resume blocked/failed", err));
            }
        }
    }, [isPaused]);

    const togglePause = () => {
        const newPausedState = !isPaused;
        setIsPaused(newPausedState);
        broadcastStatusUpdate(gameState, currentQuestionIndex, { isPaused: newPausedState });
    };

    const terminateGame = async () => {
        await finishQuiz();
    };

    const broadcastState = async (state: QuizState, questionIndex: number, extraData: any = {}) => {
        broadcastStatusUpdate(state, questionIndex, extraData);
    };

    const broadcastStatusUpdate = async (state: QuizState, questionIndex: number, extraData: any = {}) => {
        const currentData = stateRef.current.quizData;
        if (!currentData) return;
        
        try {
            await fetch('/api/quiz/status', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    channelName,
                    state,
                    questionIndex,
                    isPaused: extraData.isPaused !== undefined ? extraData.isPaused : isPaused,
                    isMuted: extraData.isMuted !== undefined ? extraData.isMuted : isMuted,
                    question: state === 'QUESTION' || state === 'REVEAL' ? currentData.questions[questionIndex] : null,
                    timeLeft,
                    gameSessionId,
                    players,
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

    const currentQuestion = quizData?.questions?.[currentQuestionIndex];
    const theme = quizData?.theme;
    const isPressure = currentQuestion?.type === 'PRESSURE';
    const isImage = currentQuestion?.type === 'IMAGE';

    const shuffledAnswers = useMemo(() => {
        if (!currentQuestion?.answers) return [];
        return deterministicShuffle(currentQuestion.answers, currentQuestion.id);
    }, [currentQuestion?.id, currentQuestion?.answers]);

    if (loading) return <div className="min-h-screen bg-custom-dark flex items-center justify-center animate-pulse" />;

    const isReveal = gameState === 'REVEAL';

    // Font utility
    const GOOGLE_FONT_NAMES = ['Inter', 'Roboto', 'Outfit', 'Playfair Display', 'Montserrat', 'Fira Code', 'Comic Neue'];

    const getFontFamily = (fontName: string) => {
        if (!fontName) return 'inherit';
        if (fontName.includes(' ')) return `"${fontName}", sans-serif`;
        return `${fontName}, sans-serif`;
    };

    // If fontFamily is a custom uploaded OTF (not a Google Font), generate the @font-face rule
    const getCustomFontFace = (fontName: string) => {
        if (!fontName || GOOGLE_FONT_NAMES.includes(fontName)) return '';
        const filename = fontName.replace(/\s+/g, '_') + '.otf';
        return `@font-face { font-family: '${fontName}'; src: url('/fonts/${filename}') format('opentype'); }`;
    };
    if (notFoundError) {
        notFound();
    }

    return (
        <div className={cn(
            "h-screen w-screen flex flex-col items-center overflow-hidden transition-all duration-1000 relative select-none",
            theme?.fontFamily ? "theme-font-family" : "",
            theme ? "bg-transparent" : (
                gameState === 'LOBBY' ? "bg-linear-to-br from-custom-dark via-custom-purple to-custom-pink" :
                    (gameState === 'QUESTION' || gameState === 'REVEAL') ? (isPressure ? "animate-pressure-combined" : "bg-[#0f172a]") :
                        "custom-bg"
            )
        )} style={{ fontSize: 'min(1.2vw, 18px)' }}>
            {/* Dynamic Theme Styles */}
            {theme && (
                <style dangerouslySetInnerHTML={{
                    __html: `
                    ${getCustomFontFace(theme.fontFamily)}
                    :root {
                        --theme-primary: ${theme.primaryColor || '#fb64b6'};
                        --theme-secondary: ${theme.secondaryColor || '#2dd4bf'};
                        --theme-font: ${getFontFamily(theme.fontFamily)};
                    }
                    .theme-font-family { font-family: var(--theme-font); }
                    .theme-text-primary { color: var(--theme-primary); }
                    .theme-bg-primary { background-color: var(--theme-primary); }
                    .theme-border-primary { border-color: var(--theme-primary); }
                    .theme-shadow-primary { box-shadow: 0 0 30px var(--theme-primary); }
                    .theme-text-secondary { color: var(--theme-secondary); }
                    .theme-bg-secondary { background-color: var(--theme-secondary); }
                    .theme-border-secondary { border-color: var(--theme-secondary); }
                    .theme-shadow-secondary { box-shadow: 0 0 30px var(--theme-secondary); }
                `}} />
            )}

            {/* Theme Background Layer */}
            {theme && (
                <div className="fixed inset-0 z-0 overflow-hidden pointer-events-none">
                    {theme.bgMediaType?.startsWith('video/') ? (
                        <video
                            autoPlay
                            loop
                            muted
                            playsInline
                            className="w-full h-full object-cover opacity-40"
                            src={`/api/theme/media?themeId=${theme.id}&type=bgImage`}
                            onLoadedData={() => setMediaLoading(prev => ({ ...prev, bg: false }))}
                        />
                    ) : (
                        <img
                            src={(theme.bgMediaType && theme.bgMediaType !== 'NONE') ? `/api/theme/media?themeId=${theme.id}&type=bgImage` : '/images/default-theme-bg.png'}
                            className="w-full h-full object-cover"
                            alt="Theme Background"
                            onLoad={() => setMediaLoading(prev => ({ ...prev, bg: false }))}
                        />
                    )}
                    {/* Common color overlay to ensure readability */}
                    <div className="absolute inset-0 bg-custom-dark/40" />
                </div>
            )}

            {/* Theme Soundtrack */}
            {theme?.hasSoundtrack && theme.name !== 'Default' && (
                <audio
                    ref={audioRef}
                    src={`/api/theme/media?themeId=${theme.id}&type=soundtrack`}
                    autoPlay
                    loop
                    onCanPlayThrough={() => {
                      setMediaLoading(prev => ({ ...prev, audio: false }));
                      if (audioRef.current) audioRef.current.volume = volume / 100;
                    }}
                />
            )}

            {/* Content Container */}
            <div className="relative z-10 w-full h-full flex flex-col items-center overflow-hidden">
                {gameState === 'LOBBY' && (
                    <div className="w-full h-full flex flex-col items-center overflow-hidden">
                        {/* 1. Header Area (Logo/Title) */}
                        <div className="w-full h-[28vh] overflow-hidden mb-[1vh] shrink-0">
                            <div className="flex flex-col p-[2vh] justify-between">
                                <div className="flex justify-between items-start w-full">
                                    <div className="flex flex-col gap-2 animate-in slide-in-from-left duration-700">
                                        {quizData?.isSample ? (
                                            <span className="hidden md:block text-3xl font-black text-custom-pink font-view text-stroke-2 text-stroke-custom-dark dark:text-stroke-custom-cream uppercase tracking-tighter">
                                                ZiQu
                                            </span>
                                        ) : (
                                            quizData?.host?.id && (
                                                <div className="w-[5vw] h-[5vw] min-w-[60px] min-h-[60px]">
                                                    <img
                                                        src={`/api/host/image?type=logo&userId=${quizData.host.userId}`}
                                                        alt="Logo"
                                                        className="w-full h-full object-contain"
                                                    />
                                                </div>
                                            )
                                        )}
                                        {!quizData?.isSample && (
                                            <div className="flex flex-col">
                                                <p className={cn("font-black font-sans uppercase tracking-[0.3em] text-xs  opacity-70 mb-1", theme ? "theme-text-primary" : "text-custom-cyan")}>
                                                    {t('hostedBy')}
                                                </p>
                                                <p className="text-white font-black font-sans uppercase tracking-tight text-lg leading-none drop-shadow-lg">
                                                {quizData?.host?.user?.name}
                                            </p>
                                        </div>
                                        )}
                                    </div>

                                    <div className="flex flex-col items-end gap-[1vh] animate-in slide-in-from-right duration-700">
                                        <div className="bg-emerald-500/20 backdrop-blur-md px-[2vw] py-[1vh] rounded-full border border-emerald-500/30 flex items-center gap-[0.5vw] shadow-lg shadow-emerald-500/10">
                                            <div className="w-[0.6vw] h-[0.6vw] min-w-[8px] min-h-[8px] rounded-full bg-emerald-500 animate-pulse" />
                                            <span className="text-emerald-400 font-bold text-[0.7rem] font-sans uppercase tracking-widest leading-none">
                                                {t('waitingPlayers')}
                                            </span>
                                        </div>

                                        {showMediaProgress && (
                                            <div className="w-full min-w-[120px] space-y-1 self-end animate-in fade-in slide-in-from-top-2 duration-500 backdrop-blur-sm p-2 rounded-lg bg-black/10">
                                                <div className="flex justify-between items-center text-[0.5rem] font-black uppercase tracking-widest text-white/70">
                                                    <span className="font-sans">{tCommon('loading')}...</span>
                                                    <span>{Math.floor(visualProgress)}%</span>
                                                </div>
                                                <div className="h-1 bg-white/10 rounded-full overflow-hidden">
                                                    <div
                                                        className={cn(
                                                            "h-full transition-all duration-300",
                                                            visualProgress >= 100 ? "bg-emerald-500 shadow-[0_0_10px_rgba(16,185,129,0.5)]" : "bg-custom-cyan"
                                                        )}
                                                        style={{ width: `${visualProgress}%` }}
                                                    />
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                </div>

                                <div className="flex flex-col items-center justify-center animate-in zoom-in duration-1000 text-center">
                                    <h1 className="text-[5.5rem] font-black text-white uppercase tracking-tighter leading-[0.8] mb-[1.5vh]">
                                        {quizData?.isSample ? tRoot(quizData.title) : quizData?.title}
                                    </h1>
                                    <div className={cn(
                                        "w-[8vw] h-[0.8vh] rounded-full",
                                        theme ? "theme-bg-primary theme-shadow-primary" : "bg-custom-pink shadow-[0_0_20px_rgba(251,100,182,0.8)]"
                                    )} />
                                </div>
                            </div>
                        </div>

                        {/* 2. Main Content (QR + Players) */}
                        <main className="w-full flex-1 flex gap-[3vw] px-[1vw] pb-[2vh] overflow-hidden">
                            {/* Left: QR Interaction */}
                            <div className="w-[30%] flex flex-col justify-between items-center bg-black/10 backdrop-blur-xxs rounded-4xl p-[3vh] border theme-border-primary shadow-2xl animate-in zoom-in-95 duration-700">
                                <div className="h-[8vh] min-h-[70px] flex items-center gap-[1vw] border-b theme-border-primary pb-[2vh] mb-[2vh] w-full shrink-0">
                                    <Gamepad2 className={theme ? "theme-text-secondary" : "text-custom-pink"} size={40} />
                                    <h2 className="text-[1.8rem] font-black text-white uppercase italic tracking-tight leading-none">{t('join')}</h2>
                                </div>

                                <div className="flex-1 flex flex-col items-center justify-center w-full min-h-0">
                                    <div
                                        onClick={() => {
                                            navigator.clipboard.writeText(joinLink);
                                            setHasCopiedUrl(true);
                                            setTimeout(() => setHasCopiedUrl(false), 2000);
                                        }}
                                        className="relative bg-white rounded-[1.2rem] shadow-[0_0_50px_rgba(0,0,0,0.3)] border-[0.5rem] border-white/5 group active:scale-95 transition-all duration-500 cursor-pointer h-[25vh] aspect-square p-[1vh] flex items-center justify-center shrink-0 overflow-hidden"
                                    >
                                        <QRCodeSVG
                                            value={`${joinLink}`}
                                            size={512}
                                            level="L"
                                            className="w-full h-full rounded-md"
                                        />
                                        <div className="absolute inset-0 bg-black/60 backdrop-blur-sm opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex flex-col items-center justify-center gap-2 p-2 rounded-md">
                                            {hasCopiedUrl ? (
                                                <>
                                                    <CheckCircle2 className="text-emerald-400 shrink-0" size={32} />
                                                    <span className="text-emerald-400 font-bold text-xs uppercase tracking-widest text-center leading-tight">
                                                        {tCommon('copied') || 'Copied!'}
                                                    </span>
                                                </>
                                            ) : (
                                                <>
                                                    <Copy className="text-white drop-shadow-md shrink-0" size={32} />
                                                    <span className="text-white font-sans font-bold text-xs uppercase tracking-widest drop-shadow-md text-center leading-tight">
                                                        {tCommon('copyLink') || 'Copy Link'}
                                                    </span>
                                                </>
                                            )}
                                        </div>
                                    </div>
                                    <p className={cn("mt-[1.5vh] font-black uppercase text-[1rem] tracking-[0.2em] text-center w-full drop-shadow-sm leading-tight", theme ? "theme-text-secondary" : "text-custom-yellow")}>
                                        {t('scanToEnter')}
                                    </p>
                                </div>

                                <div className="w-full mt-[1.5vh] pt-[1.5vh] border-t border-white/10 hidden">
                                    <div className="bg-black/40 rounded-2xl p-[1.5vh] flex flex-col items-center gap-[0.2vh] border border-white/5 shadow-inner">
                                        <span className={cn("text-[0.6rem] font-black uppercase tracking-[0.3em] opacity-50", theme ? "theme-text-primary" : "text-custom-cyan")}>JOIN URL</span>
                                        <span className="text-[0.85rem] text-white font-mono break-all text-center selection:bg-custom-pink/30">{joinLink}</span>
                                    </div>
                                </div>
                            </div>

                            {/* Right: Player List & Action */}
                            <div className="flex-1 flex flex-col rounded-4xl p-[3vh] border theme-border-primary shadow-2xl animate-in fade-in duration-700 min-h-0">
                                <div className="h-[8vh] min-h-[70px] flex justify-between items-center border-b theme-border-primary pb-[2vh] mb-[2vh] shrink-0">
                                    <div className="flex items-center gap-[1vw]">
                                        <Users className={theme ? "theme-text-secondary" : "text-custom-pink"} size={40} />
                                        <h2 className="text-[1.8rem] font-black text-white uppercase italic tracking-tight leading-none">{t('players')}</h2>
                                    </div>
                                    <div className="flex items-baseline gap-2">
                                        <span className={cn(
                                            "text-[3.5rem] font-black leading-none",
                                            theme ? "theme-text-secondary drop-shadow-[0_0_15px_var(--theme-secondary)]" : "text-custom-cyan drop-shadow-[0_0_15px_rgba(45,212,191,0.5)]"
                                        )}>{players.length}</span>
                                    </div>
                                </div>

                                <div className="flex-1 overflow-y-auto pr-4 scrollbar-hide py-[1vh] mask-linear-fade">
                                    <PlayerList players={players} />
                                </div>

                                {players.length > 0 && (
                                    <div className="mt-[3vh] shrink-0">
                                        <button
                                            onClick={startQuiz}
                                            className={cn(
                                                "w-full py-[2.5vh] rounded-2xl font-sans font-black text-[1.4rem] uppercase tracking-[0.3em] shadow-[0_20px_50px_rgba(16,185,129,0.2)] hover:scale-[1.02] hover:-translate-y-1 active:scale-[0.98] transition-all duration-300 text-white",
                                                theme ? "theme-bg-primary hover:opacity-90" : "bg-emerald-500 hover:bg-emerald-400"
                                            )}
                                        >
                                            {t('startQuiz')}
                                        </button>
                                    </div>
                                )}
                            </div>
                        </main>
                    </div>
                )}

                {(gameState === 'QUESTION' || gameState === 'REVEAL') && (
                    <div className="w-full h-full p-[4vh] flex flex-col items-center overflow-hidden">
                        {/* Pause Overlay */}
                        {isPaused && (
                            <div className="absolute inset-0 z-50 bg-custom-dark/95 backdrop-blur-2xl flex flex-col items-center justify-center p-[8vh] text-center animate-in fade-in duration-500">
                                <div className={cn("w-[12vw] h-[12vw] rounded-full flex items-center justify-center mb-[6vh] animate-bounce", theme ? "theme-bg-primary theme-shadow-primary" : "bg-custom-pink shadow-[0_0_50px_rgba(251,100,182,0.5)]")}>
                                    <Gamepad2 className="text-white" size={80} />
                                </div>
                                <h2 className="text-[6rem] font-black text-white uppercase tracking-tighter mb-[2vh]">
                                    {t('pauseTitle')}
                                </h2>
                                <p className={cn("text-[2rem] font-black uppercase italic tracking-[0.2em] opacity-80 mb-[8vh]", theme ? "theme-text-primary" : "text-custom-cyan")}>
                                    {t('pauseSubtitle')}
                                </p>
                                <button
                                    onClick={togglePause}
                                    className="bg-emerald-500 hover:bg-emerald-400 text-white px-[4vw] py-[2vh] rounded-4xl font-black uppercase text-[1.5rem] tracking-[0.3em] shadow-[0_20px_50px_rgba(16,185,129,0.3)] hover:scale-110 active:scale-95 transition-all absolute bottom-[6vh] right-[6vw]"
                                >
                                    {t('resume')}
                                </button>
                            </div>
                        )}

                        {/* Top Progress Bar */}
                        <div className="w-full max-w-[80vw] h-[1.5vh] bg-custom-dark/80 rounded-full overflow-hidden mb-[6vh] relative border border-white/5 shadow-inner">
                            <div
                                className={cn(
                                    "h-full transition-all duration-1000 ease-linear rounded-full",
                                    theme ? "theme-bg-primary theme-shadow-primary" : (
                                        timeLeft > 30 ? "bg-emerald-500 shadow-[0_0_20px_rgba(16,185,129,0.5)]" :
                                            timeLeft > 10 ? "bg-amber-500 shadow-[0_0_20px_rgba(245,158,11,0.5)]" :
                                                "bg-red-500 shadow-[0_0_30px_rgba(239,68,68,0.8)] animate-pulse"
                                    )
                                )}
                                style={{ width: `${(timeLeft / currentQuestionDuration) * 100}%` }}
                            />
                            {timeLeft <= 10 && !isReveal && (
                                <div className="absolute inset-0 bg-red-500 animate-[flash_0.5s_infinite] opacity-20 pointer-events-none" />
                            )}
                        </div>

                        {/* Question Header */}
                        <header className="w-full max-w-[85vw] flex justify-between items-center mb-[4vh] h-[8vh] shrink-0">
                            <div className="flex items-center gap-[1.5vw]">
                                <span className="bg-white/5 backdrop-blur-md text-white/70 px-[1.5vw] py-[1vh] rounded-2xl font-black text-[0.8rem] uppercase tracking-widest border border-white/10">
                                    {t('question')} {currentQuestionIndex + 1} <span className="opacity-40">{t('of')}</span> {quizData.questions.length}
                                </span>
                                <span className={cn(
                                    "px-[1.5vw] py-[1vh] rounded-2xl font-black text-[0.8rem] uppercase tracking-widest border",
                                    theme ? "theme-bg-primary/20 theme-text-primary theme-border-primary/30" : "bg-custom-pink/20 text-custom-pink border-custom-pink/30"
                                )}>
                                    {tQuizForm(`scoringTypes.${currentQuestion.scoringType}`)}
                                </span>
                            </div>

                            {!isReveal && (
                                <div className="text-[6rem] font-black tabular-nums transition-all drop-shadow-glow leading-none"
                                    style={{ color: timeLeft <= 10 ? "rgb(239, 68, 68)" : "white", transform: timeLeft <= 10 ? "scale(1.2)" : "scale(1)" }}>
                                    {timeLeft}
                                </div>
                            )}

                            {quizData.isSample && (
                                <div className="absolute top-[12vh] left-1/2 -translate-x-1/2 bg-custom-yellow text-custom-dark text-[14px] font-black px-4 py-1 rounded-full shadow-lg uppercase tracking-widest z-50">
                                    Sample Quiz: {tRoot(quizData.title)}
                                </div>
                            )}
                        </header>

                        {/* Main Interaction Area */}
                        <main className="w-full max-w-[85vw] flex flex-col items-center space-y-[6vh] flex-1 overflow-hidden pr-2 scrollbar-hide">
                            <h2 className={cn(
                                "text-[4.5rem] font-black text-center leading-[1.1] uppercase tracking-tight drop-shadow-2xl px-[2vw] animate-in slide-in-from-bottom duration-700",
                                currentQuestion.image && !isReveal ? "mb-0" : "",
                                currentQuestion.image && isReveal ? "mb-[6vh]" : "",
                                isPressure ? "text-red-600 animate-pressure" : (theme ? "theme-text-primary" : "text-white")
                            )}>
                                {quizData.isSample ? tRoot(currentQuestion.text) : currentQuestion.text}
                            </h2>

                            {currentQuestion.image && !isReveal && (
                                <div className={cn(
                                    "w-full max-w-[60vw] h-[50vh] overflow-hidden shrink-0",

                                )}>
                                    <img
                                        src={`/api/quiz/image?questionId=${currentQuestion.id}&t=${Date.now()}`}
                                        className="w-full h-full object-contain"
                                        alt="Question Image"
                                    />
                                </div>
                            )}

                            {(!currentQuestion.image || isReveal) && (
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-[2vh] w-full pb-[4vh] animate-in slide-in-from-bottom-10 fade-in duration-700">
                                    {shuffledAnswers
                                        .filter((ans: any) => ans.text && ans.text.trim() !== "")
                                        .map((ans: any, idx: number) => {
                                            const getRevealColor = (type: string, pts: number) => {
                                                if (type === 'SINGLE') {
                                                    return pts > 0
                                                        ? "border-emerald-500 bg-emerald-500/10 text-emerald-500 shadow-[0_0_40px_rgba(16,185,129,0.3)]"
                                                        : "border-red-500 bg-red-500/10 text-red-500 shadow-[0_0_40px_rgba(239,68,68,0.3)]";
                                                }
                                                if (type === 'PENALTY') {
                                                    if (pts > 0) return "border-emerald-500 bg-emerald-500/10 text-emerald-500 shadow-[0_0_40px_rgba(16,185,129,0.3)]";
                                                    if (pts < 0) return "border-red-500 bg-red-500/10 text-red-500 shadow-[0_0_40px_rgba(239,68,68,0.3)]";
                                                    return "border-white/10 bg-white/5 text-white/40 shadow-none";
                                                }
                                                if (pts >= 100) return "border-emerald-500 bg-emerald-500/10 text-emerald-500 shadow-[0_0_40px_rgba(16,185,129,0.3)]";
                                                if (pts >= 75) return "border-amber-500 bg-amber-500/10 text-amber-500 shadow-[0_0_40px_rgba(245,158,11,0.3)]";
                                                if (pts >= 50) return "border-orange-500 bg-orange-500/10 text-orange-500 shadow-[0_0_40px_rgba(249,115,22,0.3)]";
                                                if (pts >= 25) return "border-orange-700 bg-orange-700/10 text-orange-600 shadow-[0_0_40px_rgba(194,65,12,0.3)]";
                                                return "border-red-500 bg-red-500/10 text-red-500 shadow-[0_0_40px_rgba(239,68,68,0.3)]";
                                            };

                                            const getIconBgColor = (type: string, pts: number) => {
                                                if (type === 'SINGLE') {
                                                    return pts > 0 ? "bg-emerald-500 text-white shadow-lg shadow-emerald-500/50" : "bg-red-500 text-white shadow-lg shadow-red-500/50";
                                                }
                                                if (type === 'PENALTY') {
                                                    if (pts > 0) return "bg-emerald-500 text-white shadow-lg shadow-emerald-500/50";
                                                    if (pts < 0) return "bg-red-500 text-white shadow-lg shadow-red-500/50";
                                                    return "bg-white/20 text-white";
                                                }
                                                if (pts >= 100) return "bg-emerald-500 text-white shadow-lg shadow-emerald-500/50";
                                                if (pts >= 75) return "bg-amber-500 text-white shadow-lg shadow-amber-500/50";
                                                if (pts >= 50) return "bg-orange-500 text-white shadow-lg shadow-orange-500/50";
                                                if (pts >= 25) return "bg-orange-700 text-white shadow-lg shadow-orange-700/50";
                                                return "bg-red-500 text-white shadow-lg shadow-red-500/50";
                                            };

                                            const revealStyles = isReveal ? getRevealColor(currentQuestion.scoringType, ans.points) : (isPressure ? "bg-red-950/20 border-red-900/50 text-red-500 hover:border-red-600" : (theme ? "bg-white/5 border-white/10  active:scale-95 text-white" : "bg-white/5 border-white/10 active:scale-95 text-white"));
                                            const iconStyles = isReveal ? getIconBgColor(currentQuestion.scoringType, ans.points) : (isPressure ? "bg-red-900 text-red-200" : (theme ? "theme-bg-secondary text-white" : "bg-custom-purple text-custom-cream"));

                                            return (
                                                <div
                                                    key={ans.id}
                                                    className={cn(
                                                        "p-[3vh] rounded-4xl border-[3px] transition-all duration-500 flex items-center justify-between group h-full",
                                                        revealStyles,
                                                        isReveal && ans.points <= 0 && currentQuestion.scoringType !== "SEMI" && "opacity-20 scale-95 grayscale-[0.5]",
                                                        isPressure && !isReveal && "animate-pressure-combined"
                                                    )}
                                                >
                                                    <div className="flex items-center gap-[1.5vw] min-w-0">
                                                        <span className={cn("w-[4vw] h-[4vw] min-w-[50px] min-h-[50px] rounded-2xl flex items-center justify-center font-black text-[1.5rem] shrink-0 transition-all duration-500", iconStyles)}>
                                                            {String.fromCharCode(65 + idx)}
                                                        </span>
                                                        <span className="text-[1.8rem] font-bold uppercase tracking-tight leading-tight">
                                                            {quizData.isSample ? tRoot(ans.text) : ans.text}
                                                        </span>
                                                    </div>
                                                    {isReveal && ans.points > 0 && <CheckCircle2 className="shrink-0 text-emerald-500" size={40} />}
                                                    {isReveal && ans.points < 0 && <AlertCircle className="shrink-0 text-red-500" size={40} />}
                                                </div>
                                            );
                                        })}
                                </div>
                            )}
                        </main>

                        <footer className="w-full max-w-[85vw] flex justify-between items-center py-[2vh] shrink-0 border-t border-white/10 mt-auto">
                            <div className="flex items-center gap-[2vw]">
                                <div className="flex -space-x-4">
                                    {players.slice(0, 8).map(p => (
                                        <div key={p.id} className="w-[3.5vw] h-[3.5vw] min-w-[40px] min-h-[40px] rounded-full border-[3px] border-custom-dark bg-custom-purple flex items-center justify-center text-[0.6rem] font-bold text-white uppercase overflow-hidden shadow-lg transition-transform hover:scale-110 hover:z-10">
                                            {p.avatar ? <img src={p.avatar} className="w-full h-full object-cover" /> : p.name[0]}
                                        </div>
                                    ))}
                                    {players.length > 8 && (
                                        <div className="w-[3.5vw] h-[3.5vw] min-w-[40px] min-h-[40px] rounded-full border-[3px] border-custom-dark bg-white/10 backdrop-blur-md flex items-center justify-center text-[0.8rem] font-black text-white shadow-lg">
                                            +{players.length - 8}
                                        </div>
                                    )}
                                </div>
                                <span className="text-[0.7rem] font-black text-white/40 uppercase tracking-[0.2em] ml-2">
                                    <span className="text-white/80">{Object.keys(playerAnswers).length}</span> / {players.length} {t('haveAnswered')}
                                </span>
                            </div>

                            <div className="flex items-center gap-[1.5vw]">
                                <button
                                    onClick={togglePause}
                                    className={cn(
                                        "px-[2vw] py-[1.5vh] rounded-xl font-black uppercase text-[0.8rem] tracking-[0.2em] transition-all transform active:scale-95 border",
                                        isPaused
                                            ? "bg-emerald-500 text-white border-emerald-400 shadow-[0_0_30px_rgba(16,185,129,0.4)] animate-pulse"
                                            : "bg-white/5 text-white/40 border-white/10 hover:bg-white/10 hover:text-white"
                                    )}
                                >
                                    {isPaused ? t('resume') : t('pause')}
                                </button>

                                <button
                                    onClick={terminateGame}
                                    className="bg-red-500/10 hover:bg-red-500 text-red-500 hover:text-white px-[2vw] py-[1.5vh] rounded-xl font-black uppercase text-[0.8rem] tracking-[0.2em] border border-red-500/30 transition-all transform hover:-translate-y-1 active:translate-y-0"
                                >
                                    {t('terminateGame')}
                                </button>
                            </div>
                        </footer>
                    </div>
                )}

                {gameState === 'FINAL_RESULTS' && (
                    <div className="h-full w-full flex flex-col items-center justify-center p-[5vh] overflow-hidden animate-in fade-in zoom-in duration-1000">
                        <div className="text-center space-y-[2vh] mb-[4vh] shrink-0">
                            <div className="relative inline-block">
                                <Trophy size={140} className={cn("mx-auto animate-bounce", theme ? "theme-text-primary" : "text-amber-500 drop-shadow-[0_0_60px_rgba(245,158,11,0.6)]")} />
                                <div className="absolute inset-0 bg-white/20 blur-3xl rounded-full -z-10 animate-pulse" />
                            </div>
                            <h1 className="text-[6rem] font-black text-white uppercase tracking-tighter italic leading-none drop-shadow-2xl">{t('finalRankings')}</h1>
                            <p className={cn("font-black uppercase tracking-[0.4em] text-[1.2rem]", theme ? "theme-text-primary" : "text-custom-cyan")}>
                                {t('championship')}
                            </p>
                        </div>

                        <div className="w-full max-w-[75vw] flex-1 overflow-y-auto overflow-x-hidden pr-[1vw] scrollbar-hide space-y-[2vh] p-[2vh] mask-linear-fade">
                            {players.sort((a, b) => (b.score || 0) - (a.score || 0)).map((p, i) => (
                                <div key={p.id} className={cn(
                                    "mx-[1.5vw] pr-[3vw] pl-[2vw] py-[2.5vh] rounded-[2.5rem] flex items-center justify-between border-2 transition-all duration-1000 animate-in slide-in-from-right",
                                    i === 0 ? (theme ? "theme-bg-primary/20 theme-border-primary scale-105 shadow-[0_0_40px_rgba(var(--theme-primary-rgb),0.2)]" : "bg-amber-500/10 border-amber-500/50 scale-105 shadow-[0_0_40px_rgba(245,158,11,0.2)]") :
                                        i === 1 ? "bg-white/10 border-white/20 shadow-xl" :
                                            i === 2 ? "bg-white/5 border-white/10 shadow-lg" :
                                                "bg-black/20 border-white/5 opacity-80"
                                )}
                                    style={{ animationDelay: `${i * 150}ms` }}
                                >
                                    <div className="flex items-center gap-[2vw]">
                                        <span className={cn("text-[3rem] font-black italic min-w-[3vw] leading-none",
                                            i === 0 ? (theme ? "theme-text-primary" : "text-amber-500") :
                                                i === 1 ? "text-slate-300" :
                                                    i === 2 ? "text-orange-400" :
                                                        "text-white/20")}>
                                            #{i + 1}
                                        </span>
                                        <div className="flex items-center gap-[1.5vw]">
                                            <div className={cn(
                                                "w-[5vw] h-[5vw] min-w-[60px] min-h-[60px] rounded-3xl overflow-hidden border-2",
                                                i === 0 ? "border-amber-500/50" : "border-white/10"
                                            )}>
                                                {p.avatar ? (
                                                    <img src={p.avatar} className="w-full h-full object-cover" />
                                                ) : (
                                                    <div className="w-full h-full bg-custom-purple/40 flex items-center justify-center text-[1.5rem] font-black text-white">
                                                        {p.name[0].toUpperCase()}
                                                    </div>
                                                )}
                                            </div>
                                            <div className="flex flex-col">
                                                <div className="flex items-center gap-[1vw]">
                                                    <span className="text-[2.2rem] font-black text-white uppercase tracking-tight">{p.name}</span>
                                                    {i === 0 && recordStatus.isNewRecord && recordStatus.recordWinnerId === p.id && (
                                                        <span className={cn("text-[0.7rem] font-black px-3 py-1 rounded-xl text-white animate-pulse shadow-lg", theme ? "theme-bg-primary" : "bg-amber-500 shadow-amber-500/50")}>
                                                            {t('newRecord')}
                                                        </span>
                                                    )}
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                    <div className="flex flex-col items-end">
                                        <span className={cn("text-[2.8rem] font-black tabular-nums leading-none mb-1", theme ? "theme-text-primary" : "text-custom-pink")}>
                                            {p.score || 0}
                                        </span>
                                        <span className="text-[0.8rem] font-black text-white/30 uppercase tracking-widest">{tCommon('points')}</span>
                                    </div>
                                </div>
                            ))}
                        </div>

                        <div className="mt-[4vh] shrink-0">
                            <button
                                onClick={() => {
                                    localStorage.removeItem(`host-session-${channelName}`);
                                    window.location.reload();
                                }}
                                className="group flex flex-col items-center gap-[1vh] transition-all"
                            >
                                <span className={cn(
                                    "px-[3vw] py-[1.5vh] rounded-2xl font-black uppercase text-[1rem] tracking-[0.2em] border border-white/10 bg-white/5 group-hover:bg-white/10 group-hover:text-white group-hover:border-white/20 transition-all text-white/40 shadow-xl",
                                    theme ? "group-hover:text-theme-primary" : "group-hover:text-custom-cyan"
                                )}>
                                    {t('backToLobby')}
                                </span>
                            </button>
                        </div>
                    </div >
                )}
            </div>

            <SessionLimitModal
                isOpen={isSessionLimitModalOpen}
                onClose={() => setIsSessionLimitModalOpen(false)}
                currentCount={(quizData?.host?.subscriptionPlans?.[0]?.subscription?.maxSessionsPerMonth || 0) - (quizData?.host?.subscriptionPlans?.[0]?.sessionsLeft || 0)}
                maxCount={quizData?.host?.subscriptionPlans?.[0]?.subscription?.maxSessionsPerMonth || 0}
            />
        </div>
    );
}

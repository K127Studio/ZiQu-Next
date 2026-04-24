'use client';

import { cn } from '@/lib/utils';
import {
    Gamepad2,
    Users,
    ArrowRight,
    CheckCircle2,
    AlertCircle,
    Pause,
    Home,
    Smartphone
} from 'lucide-react';
import { useTranslations } from 'next-intl';
import { Button } from '@/components/common/button';
import { AvatarSelector } from '@/components/AvatarSelector';
import { QuizWithQuestions, Answer } from '@/types';
import { Player } from '@/lib/types';
import { QuizStatus } from '@/app/[locale]/[hostName]/[quizName]/join/page';

// ── Font utilities (same as host page) ──────────────────────────
const GOOGLE_FONT_NAMES = ['Inter', 'Roboto', 'Outfit', 'Playfair Display', 'Montserrat', 'Fira Code', 'Comic Neue'];

const getFontFamily = (fontName: string) => {
    if (!fontName) return 'inherit';
    if (fontName.includes(' ')) return `"${fontName}", sans-serif`;
    return `${fontName}, sans-serif`;
};

const getCustomFontFace = (fontName: string) => {
    if (!fontName || GOOGLE_FONT_NAMES.includes(fontName)) return '';
    const filename = fontName.replace(/\s+/g, '_') + '.otf';
    return `@font-face { font-family: '${fontName}'; src: url('/fonts/${filename}') format('opentype'); }`;
};

// ── Props ───────────────────────────────────────────────────────
interface QuizTemplateProps {
    quizData: QuizWithQuestions | null;
    quizStatus: QuizStatus | null;
    currentView: 'JOIN' | 'WAITING' | 'PLAYING' | 'RESULTS';
    isPaused: boolean;
    name: string;
    setName: (name: string) => void;
    avatar: string;
    setAvatar: (avatar: string) => void;
    handleJoin: () => Promise<void>;
    score: number;
    timeLeft: number;
    selectedAnswer: string | null;
    submitAnswer: (id: string, pts: number) => Promise<void>;
    shuffledAnswers: Answer[];
    playerId: string | null;
    tRoot: (key: string) => string;
    signIn: () => void;
    pathname: string;
    onExit: () => void;
}

export function QuizTemplate({
    quizData,
    quizStatus,
    currentView,
    isPaused,
    name,
    setName,
    avatar,
    setAvatar,
    handleJoin,
    score,
    timeLeft,
    selectedAnswer,
    submitAnswer,
    shuffledAnswers,
    playerId,
    tRoot,
    signIn,
    pathname,
    onExit
}: QuizTemplateProps) {
    const t = useTranslations('Join');
    const tHost = useTranslations('HostPublic');

    const theme = quizData?.theme;
    const currentQuestion = quizStatus?.question;

    console.log('[DEBUG] QuizTemplate render', { currentView, isPaused, playerId, fontFamily: theme?.fontFamily });

    return (
        <div className={cn(
            "min-h-screen relative overflow-hidden bg-custom-dark text-white"
        )}>
            {/* ── Theme CSS injection (same pattern as host page) ── */}
            {theme && (
                <style dangerouslySetInnerHTML={{
                    __html: `
                    ${getCustomFontFace(theme.fontFamily || 'Inter')}
                    :root {
                        --theme-primary: ${theme.primaryColor || '#9333ea'};
                        --theme-secondary: ${theme.secondaryColor || '#ffffff'};
                        --theme-font: ${getFontFamily(theme.fontFamily || 'Inter')};
                    }
                    .theme-font-family { font-family: var(--theme-font); }
                    .theme-text-primary { color: var(--theme-primary); }
                    .theme-bg-primary { background-color: var(--theme-primary); }
                    .theme-border-primary { border-color: var(--theme-primary); }
                    .theme-text-secondary { color: var(--theme-secondary); }
                    .theme-bg-secondary { background-color: var(--theme-secondary); }
                    .theme-border-secondary { border-color: var(--theme-secondary); }
                `}} />
            )}

            {/* ── PAUSE OVERLAY ── */}
            {isPaused && currentView !== 'JOIN' && (
                <div className="fixed inset-0 z-100 bg-custom-dark/90 backdrop-blur-xl flex flex-col items-center justify-center p-8 text-center animate-in fade-in">
                    <Pause className="text-custom-pink mb-8 animate-pulse" size={60} />
                    <h2 className="text-3xl font-black text-white uppercase mb-4 tracking-tighter">{tHost('pauseTitle')}</h2>
                    <p className="text-custom-cyan text-xs font-black uppercase tracking-widest">{tHost('pauseSubtitle')}</p>
                </div>
            )}

            <div className="h-screen w-full flex flex-col overflow-hidden relative">
                {/* ── Background Layer ── */}
                {theme && (
                    <div className="absolute inset-0 z-0 select-none pointer-events-none">
                        {theme.bgMediaType?.startsWith('video/') ? (
                            <video
                                autoPlay muted loop playsInline
                                className="w-full h-full object-cover"
                                src={`/api/theme/media?themeId=${theme.id}&type=bgImage`}
                            />
                        ) : (
                            <img
                                src={(theme.bgMediaType && theme.bgMediaType !== 'NONE') ? `/api/theme/media?themeId=${theme.id}&type=bgImage` : '/images/default-theme-bg.png'}
                                className="w-full h-full object-cover"
                                alt=""
                            />
                        )}
                        <div className="absolute inset-0 bg-custom-dark/60 backdrop-blur-[1px]" />
                    </div>
                )}

                {/* ═══════════ JOIN ═══════════ */}
                {currentView === 'JOIN' && (
                    <div className="flex-1 flex flex-col items-center justify-center p-6 space-y-8 animate-in fade-in relative z-10">
                        <div className="w-full max-w-sm bg-white/90 backdrop-blur-xl p-8 rounded-4xl shadow-2xl border border-white/20">
                            <div className="flex flex-col items-center gap-4 text-center mb-8">
                                <div className="w-16 h-16 bg-custom-purple/10 rounded-2xl flex items-center justify-center border border-custom-purple/20">
                                    <Gamepad2 className="text-custom-purple" size={32} />
                                </div>
                                <div className="space-y-1">
                                    <h1 className="text-2xl font-black text-custom-dark uppercase tracking-tighter theme-font-family">
                                        {quizData?.isSample ? tRoot(quizData.title || '') : quizData?.title}
                                    </h1>
                                    <p className="text-[10px] font-black text-custom-dark/40 uppercase tracking-widest">{t('readyToPlay')}</p>
                                </div>
                            </div>
                            <div className="space-y-6">
                                <div className="space-y-3">
                                    <label className="text-[10px] font-black uppercase text-custom-dark/40 tracking-widest ml-1">{t('nickname')}</label>
                                    <input type="text" value={name} onChange={e => setName(e.target.value)} placeholder={t('placeholder')} className="w-full bg-white/50 border-none rounded-2xl px-6 py-4 font-bold text-custom-dark focus:ring-4 focus:ring-custom-cyan/20 outline-none transition-all" />
                                </div>
                                <div className="space-y-3">
                                    <label className="text-[10px] font-black uppercase text-custom-dark/40 tracking-widest ml-1 text-center block">{t('avatar')}</label>
                                    <AvatarSelector onSelect={setAvatar} selectedAvatar={avatar} />
                                </div>
                                <Button onClick={handleJoin} disabled={!name || !avatar} fullWidth size="xl" variant="primary" icon={<ArrowRight size={20} />}>
                                    {t('joinBtn')}
                                </Button>
                            </div>
                        </div>
                        <div className="flex flex-col items-center gap-4 animate-in fade-in slide-in-from-top-4 delay-500 duration-1000">
                            <p className="text-[10px] font-black text-white/40 uppercase tracking-widest">{t('officialHost')}</p>
                            <Button onClick={signIn} variant="secondary" size="md" icon={<Smartphone size={16} />}>
                                {t('adminLogin')}
                            </Button>
                        </div>
                    </div>
                )}

                {/* ═══════════ WAITING ═══════════ */}
                {currentView === 'WAITING' && (
                    <div className="flex-1 flex flex-col items-center justify-center p-6 text-center space-y-8 animate-in zoom-in relative z-10">
                        <div className="">
                            <div className="inset-0 flex items-center justify-center">
                                <img src={avatar} className="w-20 h-20 rounded-full border-4 theme-border-primary shadow-2xl" alt="" />
                            </div>
                        </div>
                        <div className="space-y-2">
                            <h2 className="text-white text-3xl font-black uppercase tracking-tighter italic drop-shadow-lg theme-font-family">{t('waitingForHost')}</h2>
                            <p className="theme-text-primary text-xs font-black uppercase tracking-[0.3em]">{name}</p>
                        </div>
                        <div className="w-24 h-1.5 bg-white/10 rounded-full overflow-hidden">
                            <div className="h-full theme-bg-primary animate-loading-bar" />
                        </div>
                    </div>
                )}

                {/* ═══════════ PLAYING ═══════════ */}
                {currentView === 'PLAYING' && (
                    <div className={cn("flex-1 p-6 flex flex-col relative z-10", currentQuestion?.type === 'PRESSURE' ? "bg-red-950/40" : "")}>
                        {selectedAnswer && !isPaused && (
                            <div className="fixed inset-0 z-50 bg-custom-dark flex flex-col items-center justify-center p-8 text-center animate-in fade-in">
                                <CheckCircle2 className="theme-text-primary mb-8 animate-bounce" size={80} />
                                <h2 className="text-3xl font-black text-white uppercase mb-2 tracking-tighter theme-font-family">{t('answerSent')}</h2>
                                <p className="text-white/40 text-xs font-black uppercase tracking-widest">{t('stayTuned')}</p>
                            </div>
                        )}

                        <header className="flex justify-between items-center mb-6">
                            <div className="bg-white/5 px-4 py-2 rounded-xl backdrop-blur-md border border-white/10 text-white/60 text-[10px] font-black uppercase tracking-widest">
                                Q{(quizStatus?.questionIndex || 0) + 1}
                            </div>
                            {!selectedAnswer && (
                                <div className={cn("text-5xl font-black tabular-nums transition-all drop-shadow-glow", timeLeft <= 10 ? "text-red-500 scale-110" : "text-white")}>
                                    {timeLeft}
                                </div>
                            )}
                            <div className="theme-bg-primary/20 backdrop-blur-md px-4 py-2 rounded-xl border theme-border-primary/30 theme-text-primary font-black text-xs">
                                {score} PTS
                            </div>
                        </header>

                        <div className="flex-1 flex flex-col justify-center gap-6 min-h-0">
                            <h2 className="text-[1.8rem] font-black text-white uppercase text-center leading-[1.1] tracking-tighter italic balance drop-shadow-xl mb-4 theme-font-family">
                                {quizData?.isSample ? tRoot(currentQuestion?.text || '') : currentQuestion?.text}
                            </h2>
                            <div className="grid grid-cols-1 gap-3 overflow-y-auto pr-1">
                                {shuffledAnswers.map((ans: Answer, idx: number) => (
                                    <button
                                        key={ans.id}
                                        onClick={() => submitAnswer(ans.id, ans.points)}
                                        disabled={!!selectedAnswer}
                                        className={cn(
                                            "w-full p-5 rounded-2xl border-[3px] text-left transition-all flex items-center gap-4 relative overflow-hidden backdrop-blur-sm",
                                            selectedAnswer === ans.id
                                                ? "theme-bg-primary theme-border-primary text-white shadow-2xl scale-102"
                                                : "bg-white/5 border-white/10 text-white/80 hover:bg-white/10"
                                        )}
                                    >
                                        <span className="text-[10px] font-black opacity-30 shrink-0">0{idx + 1}</span>
                                        <span className="font-black uppercase tracking-tight text-base leading-tight">{quizData?.isSample ? tRoot(ans.text || '') : ans.text}</span>
                                        {selectedAnswer === ans.id && (
                                            <div className="absolute top-2 right-3">
                                                <CheckCircle2 size={16} className="text-white animate-in zoom-in" />
                                            </div>
                                        )}
                                    </button>
                                ))}
                            </div>
                        </div>
                    </div>
                )}

                {/* ═══════════ RESULTS ═══════════ */}
                {currentView === 'RESULTS' && (
                    <div className={cn(
                        "flex-1 p-6 flex flex-col items-center justify-center text-center space-y-6 relative z-10",
                        quizStatus?.state === 'FINAL_RESULTS'
                            ? "bg-custom-purple"
                            : (quizStatus?.question?.answers?.find((a: Answer) => a.id === selectedAnswer)?.points || 0) > 0
                                ? "bg-emerald-600"
                                : "bg-red-600"
                    )}>
                        {quizStatus?.state === 'FINAL_RESULTS' ? (
                            <div className="w-full max-w-md space-y-8 animate-in zoom-in duration-500">
                                <div className="space-y-2">
                                    <h1 className="text-4xl font-black text-white uppercase italic tracking-tighter theme-font-family">
                                        {t('gameOver')}
                                    </h1>
                                    <p className="text-white/60 font-black uppercase text-[10px] tracking-[0.3em]">{t('finalLeaderboard')}</p>
                                </div>

                                <div className="bg-black/20 rounded-3xl p-6 border border-white/10 space-y-3">
                                    {(quizStatus?.players || [])
                                        .sort((a: Player, b: Player) => (b.score || 0) - (a.score || 0))
                                        .slice(0, 5)
                                        .map((player: Player, idx: number) => (
                                            <div
                                                key={player.id}
                                                className={cn(
                                                    "flex items-center justify-between p-3 rounded-xl border transition-all",
                                                    player.id === playerId ? "bg-white text-custom-purple border-white scale-105" : "bg-white/5 text-white border-white/5"
                                                )}
                                            >
                                                <div className="flex items-center gap-3">
                                                    <span className="font-black text-xs opacity-50 w-4">#{idx + 1}</span>
                                                    <img src={player.avatar} className="w-8 h-8 rounded-full border-2 border-current/20" alt="" />
                                                    <span className="font-black uppercase text-sm truncate max-w-[120px]">{player.name}</span>
                                                </div>
                                                <span className="font-black tabular-nums">{player.score || 0}</span>
                                            </div>
                                        ))}
                                </div>

                                <div className="space-y-1">
                                    <p className="text-white/40 text-[10px] font-black uppercase tracking-widest">{t('finalScore')}</p>
                                    <p className="text-5xl font-black text-white">{score}</p>
                                </div>

                                <Button onClick={onExit} variant="secondary" size="lg" icon={<Home size={18} />}>
                                    {t('backToHome')}
                                </Button>
                            </div>
                        ) : (
                            <div className="flex flex-col items-center justify-center space-y-8 animate-in zoom-in duration-300">
                                <div className="w-24 h-24 bg-white/20 rounded-full flex items-center justify-center shadow-2xl animate-bounce">
                                    {(quizStatus?.question?.answers?.find((a: Answer) => a.id === selectedAnswer)?.points || 0) > 0
                                        ? <CheckCircle2 size={48} className="text-white" />
                                        : <AlertCircle size={48} className="text-white" />}
                                </div>
                                <div className="space-y-2">
                                    <h1 className="text-4xl font-black text-white uppercase italic tracking-tighter theme-font-family">
                                        {(quizStatus?.question?.answers?.find((a: Answer) => a.id === selectedAnswer)?.points || 0) > 0 ? t('correct') : t('wrong')}
                                    </h1>
                                    <p className="text-white/60 font-black uppercase text-[10px] tracking-[0.3em]">{t('totalScore')}</p>
                                    <p className="text-6xl font-black text-white tabular-nums drop-shadow-2xl">{score}</p>
                                </div>
                                <div className="bg-black/20 backdrop-blur-md px-8 py-4 rounded-4xl border border-white/10 animate-pulse">
                                    <span className="text-white font-black uppercase text-[10px] tracking-widest opacity-80">{t('waitNext')}</span>
                                </div>
                            </div>
                        )}
                    </div>
                )}
            </div>
        </div>
    );
}

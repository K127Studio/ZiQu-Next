'use client';

import { useState } from 'react';
import { cn } from '@/lib/utils';
import {
    Gamepad2,
    Users,
    Volume2,
    VolumeX,
    Play,
    Pause,
    SkipForward,
    XCircle,
    Activity,
    CheckCircle2,
} from 'lucide-react';
import { useTranslations } from 'next-intl';
import { Button } from '@/components/common/button';
import { QuizWithQuestions } from '@/types';
import { Player } from '@/lib/types';
import { QuizStatus } from '@/app/[locale]/[hostName]/[quizName]/join/page';


interface RemoteControlProps {
    quizData: QuizWithQuestions | null;
    quizStatus: QuizStatus | null;
    sendCommand: (command: string, payload?: number | boolean | string) => Promise<void>;
    commandStatus: { type: 'success' | 'error', message: string } | null;
    isPaused: boolean;
    remoteTab: 'GAME' | 'PLAYERS' | 'AUDIO' | 'TEAMS';
    setRemoteTab: (tab: 'GAME' | 'PLAYERS' | 'AUDIO' | 'TEAMS') => void;
    remoteVolume: number;
    setRemoteVolume: (vol: number) => void;
    remoteFxVolume: number;
    setRemoteFxVolume: (vol: number) => void;
    isTerminateModalOpen: boolean;
    setIsTerminateModalOpen: (open: boolean) => void;
    onExit: () => void;
}

export function RemoteControl({
    quizData,
    quizStatus,
    sendCommand,
    commandStatus,
    isPaused,
    remoteTab,
    setRemoteTab,
    remoteVolume,
    setRemoteVolume,
    remoteFxVolume,
    setRemoteFxVolume,
    isTerminateModalOpen,
    setIsTerminateModalOpen,
    onExit
}: RemoteControlProps) {
    const t = useTranslations('Join');

    console.log('[DEBUG] Rendering RemoteControl', { remoteTab, quizState: quizStatus?.state });

    return (
        <div className="min-h-screen bg-[#0f172a] relative overflow-x-hidden text-white">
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
                        <h2 className={cn(
                            "text-[10px] font-black uppercase tracking-[0.3em]",
                            remoteTab === 'GAME' ? "text-custom-cyan" : remoteTab === 'PLAYERS' ? "text-custom-purple" : remoteTab === 'AUDIO' ? "text-custom-pink" : "text-emerald-500"
                        )}>{t(`remoteTab.${remoteTab.toLowerCase()}`) || remoteTab}</h2>
                        <p className="font-black text-xl uppercase tracking-tighter italic" style={{ fontFamily: 'var(--theme-font)' }}>{t('remote.liveDashboard')}</p>
                    </div>
                    <div className="flex items-center gap-3">
                        <div className="flex items-center gap-2 bg-white/5 py-1.5 px-3 rounded-full border border-white/10">
                            <Users size={12} className="text-white/40" />
                            <span className="font-black text-[10px]">{quizStatus?.players?.length || 0}</span>
                        </div>
                        <div className="flex items-center gap-2 bg-emerald-500/10 px-3 py-1.5 rounded-full border border-emerald-500/20">
                            <div className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-pulse" />
                            <span className="text-emerald-500 font-black text-[8px] uppercase tracking-widest">Live</span>
                        </div>
                    </div>
                </header>

                <main className="flex-1 space-y-6">
                    {remoteTab === 'GAME' && (
                        <div className="space-y-6 animate-in slide-in-from-bottom-4 duration-500">
                            <div className="grid grid-cols-2 gap-4">
                                <div className="bg-white/5 border border-white/10 p-5 rounded-lg flex flex-col justify-between">
                                    <span className="text-white/40 text-[8px] font-black uppercase block mb-1">{t('remote.stateLabel')}</span>
                                    <span className="font-black text-sm uppercase italic leading-none">
                                        {quizStatus?.state === 'LOBBY' ? t('remote.waitingPlayers') : 
                                         quizStatus?.state === 'QUESTION' ? t('remote.questionLabel') : 
                                         quizStatus?.state === 'REVEAL' ? t('correct') : 
                                         quizStatus?.state === 'FINAL_RESULTS' ? t('remote.finalResults') :
                                         quizStatus?.state || 'LOBBY'}
                                    </span>
                                </div>
                                <div className="bg-white/5 border border-white/10 p-5 rounded-lg flex flex-col justify-between items-end">
                                    <span className="text-white/40 text-[8px] font-black uppercase block mb-1">{t('remote.questionLabel')}</span>
                                    <span className="font-black text-sm tabular-nums leading-none">{(quizStatus?.questionIndex || 0) + 1} / {quizData?.questions?.length}</span>
                                </div>
                            </div>

                            <div className="grid grid-cols-2 gap-4">
                                <Button 
                                    onClick={() => sendCommand('NEXT')}
                                    variant="success"
                                    size="xl"
                                    fullWidth
                                    disabled={quizStatus?.state !== 'LOBBY'}
                                    icon={<Play size={24} fill="currentColor" />}
                                    className={cn("h-[12vh]", (quizStatus?.state !== 'LOBBY') && "opacity-50 grayscale cursor-not-allowed")}
                                >
                                    {t('remote.startQuiz')}
                                </Button>

                                <Button 
                                    onClick={() => sendCommand('NEXT')}
                                    variant="outline"
                                    size="xl"
                                    fullWidth
                                    disabled={quizStatus?.state === 'LOBBY' || quizStatus?.state === 'FINAL_RESULTS' || quizStatus?.state === undefined}
                                    icon={<SkipForward size={24} fill="currentColor" />}
                                    className={cn("h-[12vh]", (quizStatus?.state === 'LOBBY' || quizStatus?.state === 'FINAL_RESULTS' || quizStatus?.state === undefined) && "opacity-50 grayscale cursor-not-allowed")}
                                >
                                    {quizStatus?.state === 'QUESTION' ? t('remote.skipTimer') : t('remote.nextQuestion')}
                                </Button>

                                <Button 
                                    onClick={() => sendCommand('PAUSE')}
                                    variant="primary"
                                    size="xl"
                                    fullWidth
                                    disabled={quizStatus?.state === 'LOBBY' || quizStatus?.state === 'FINAL_RESULTS' || quizStatus?.state === undefined}
                                    icon={isPaused ? <Play size={20} fill="currentColor" /> : <Pause size={20} fill="currentColor" />}
                                    className={cn("h-[12vh]", (quizStatus?.state === 'LOBBY' || quizStatus?.state === 'FINAL_RESULTS' || quizStatus?.state === undefined) && "opacity-50 grayscale cursor-not-allowed")}
                                >
                                    {isPaused ? t('remote.resume') : t('remote.pause')}
                                </Button>

                                <Button 
                                    onClick={quizStatus?.state === 'FINAL_RESULTS' ? onExit : () => setIsTerminateModalOpen(true)}
                                    variant={quizStatus?.state === 'FINAL_RESULTS' ? "secondary" : "danger"}
                                    size="xl"
                                    fullWidth
                                    disabled={quizStatus?.state === 'LOBBY' || quizStatus?.state === undefined}
                                    icon={quizStatus?.state === 'FINAL_RESULTS' ? <CheckCircle2 size={18} /> : <XCircle size={18} />}
                                    className={cn("h-[12vh]", (quizStatus?.state === 'LOBBY' || quizStatus?.state === undefined) && "opacity-50 grayscale cursor-not-allowed")}
                                >
                                    {quizStatus?.state === 'FINAL_RESULTS' ? t('remote.exitDashboard') : t('remote.terminateBtn')}
                                </Button>
                            </div>
                        </div>
                    )}

                    {remoteTab === 'PLAYERS' && (
                        <div className="space-y-4 animate-in slide-in-from-bottom-4 duration-500">
                            {(quizStatus?.players || []).length === 0 ? (
                                <div className="text-center py-20 bg-white/5 rounded-4xl border border-white/10 border-dashed">
                                    <Users className="mx-auto text-white/10 mb-4" size={48} />
                                    <p className="text-white/40 text-[10px] font-black uppercase tracking-widest">{t('remote.waitingPlayers')}</p>
                                </div>
                            ) : (
                                <div className="grid grid-cols-1 gap-3">
                                    {(quizStatus?.players || [])
                                        .sort((a, b) => (b.score || 0) - (a.score || 0))
                                        .map((player, idx) => (
                                        <div key={player.id} className="bg-white/5 border border-white/10 p-4 rounded-3xl flex items-center justify-between group hover:bg-white/10 transition-all">
                                            <div className="flex items-center gap-4">
                                                <div className="w-10 h-10 rounded-full bg-custom-purple/20 flex items-center justify-center font-black text-xs text-custom-purple border border-custom-purple/30">
                                                    {idx + 1}
                                                </div>
                                                <img src={player.avatar} className="w-10 h-10 rounded-full border-2 border-white/10" alt="" />
                                                <span className="font-black uppercase text-sm">{player.name}</span>
                                            </div>
                                            <div className="bg-emerald-500/10 px-4 py-2 rounded-2xl border border-emerald-500/20">
                                                <span className="text-emerald-500 font-black tabular-nums">{player.score || 0} PTS</span>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    )}

                    {remoteTab === 'AUDIO' && (
                        <div className="space-y-6 animate-in slide-in-from-bottom-4 duration-500">
                            <div className="bg-white/5 border border-white/10 p-8 rounded-2xl space-y-8">
                                <div className="space-y-4">
                                    <div className="flex justify-between items-center">
                                        <div className="flex items-center gap-2 font-black uppercase text-[10px]">
                                            <Volume2 size={16} className="text-custom-cyan" />
                                            {t('remote.audioVolume')}
                                        </div>
                                        <div className="flex items-center gap-4">
                                            <button onClick={() => sendCommand('MUTE')} className="text-white/40 hover:text-white transition-colors">
                                                {quizStatus?.isMuted ? <VolumeX size={20} className="text-red-500" /> : <Volume2 size={20} />}
                                            </button>
                                            <span className="text-custom-cyan font-black tabular-nums text-sm">{remoteVolume}%</span>
                                        </div>
                                    </div>
                                    <input type="range" min="0" max="100" value={remoteVolume} onChange={e => { setRemoteVolume(parseInt(e.target.value)); sendCommand('VOLUME', parseInt(e.target.value)); }} className="w-full h-2 bg-white/10 rounded-full appearance-none accent-custom-cyan cursor-pointer" />
                                </div>

                                <div className="space-y-4 pt-4 border-t border-white/5">
                                    <div className="flex justify-between items-center">
                                        <div className="flex items-center gap-2 font-black uppercase text-[10px]">
                                            <Activity size={16} className="text-custom-pink" />
                                            {t('remote.fxVolume')}
                                        </div>
                                        <div className="flex items-center gap-2">
                                            <span className="text-custom-pink font-black tabular-nums text-sm">{remoteFxVolume}%</span>
                                        </div>
                                    </div>
                                    <input type="range" min="0" max="100" value={remoteFxVolume} onChange={e => { setRemoteFxVolume(parseInt(e.target.value)); sendCommand('FX_VOLUME', parseInt(e.target.value)); }} className="w-full h-2 bg-white/10 rounded-full appearance-none accent-custom-pink cursor-pointer" />
                                </div>
                            </div>
                        </div>
                    )}

                    {remoteTab === 'TEAMS' && (
                        <div className="flex flex-col items-center justify-center py-20 animate-in slide-in-from-bottom-4 duration-500">
                            <div className="w-20 h-20 bg-emerald-500/10 rounded-3xl flex items-center justify-center border border-emerald-500/20 mb-6">
                                <Activity className="text-emerald-500" size={32} />
                            </div>
                            <h3 className="font-black uppercase tracking-tighter text-xl mb-2">{t('remote.teamMode')}</h3>
                            <p className="text-white/40 text-xs text-center px-10 italic">
                                {t('remote.teamComingSoon')}
                            </p>
                        </div>
                    )}
                </main>

                <div className="fixed bottom-6 left-6 right-6 bg-[#0f172a]/80 backdrop-blur-2xl border border-white/10 rounded-lg p-4 flex justify-around shadow-2xl z-50 shadow-black/50 overflow-hidden">
                    <button onClick={() => setRemoteTab('GAME')} className={cn("p-4 rounded-2xl transition-all duration-300 relative", remoteTab === 'GAME' ? "bg-custom-cyan/10 text-custom-cyan scale-110" : "text-white/20 hover:text-white/40")}>
                        <Gamepad2 size={24} />
                        {remoteTab === 'GAME' && <div className="absolute -bottom-1 left-1/2 -translate-x-1/2 w-1 h-1 bg-custom-cyan rounded-full" />}
                    </button>
                    <button onClick={() => setRemoteTab('PLAYERS')} className={cn("p-4 rounded-2xl transition-all duration-300 relative", remoteTab === 'PLAYERS' ? "bg-custom-purple/10 text-custom-purple scale-110" : "text-white/20 hover:text-white/40")}>
                        <Users size={24} />
                        {remoteTab === 'PLAYERS' && <div className="absolute -bottom-1 left-1/2 -translate-x-1/2 w-1 h-1 bg-custom-purple rounded-full" />}
                    </button>
                    <button onClick={() => setRemoteTab('AUDIO')} className={cn("p-4 rounded-2xl transition-all duration-300 relative", remoteTab === 'AUDIO' ? "bg-custom-pink/10 text-custom-pink scale-110" : "text-white/20 hover:text-white/40")}>
                        <Volume2 size={24} />
                        {remoteTab === 'AUDIO' && <div className="absolute -bottom-1 left-1/2 -translate-x-1/2 w-1 h-1 bg-custom-pink rounded-full" />}
                    </button>
                    <button onClick={() => setRemoteTab('TEAMS')} className={cn("p-4 rounded-2xl transition-all duration-300 relative", remoteTab === 'TEAMS' ? "bg-emerald-500/10 text-emerald-500 scale-110" : "text-white/20 hover:text-white/40")}>
                        <Activity size={24} />
                        {remoteTab === 'TEAMS' && <div className="absolute -bottom-1 left-1/2 -translate-x-1/2 w-1 h-1 bg-emerald-500 rounded-full" />}
                    </button>
                </div>

                {isTerminateModalOpen && (
                    <div className="fixed inset-0 z-200 flex items-center justify-center p-6 bg-custom-dark/80 backdrop-blur-md animate-in fade-in duration-300">
                        <div className="bg-[#1e293b] border border-white/10 w-full max-w-sm rounded-[2.5rem] p-8 space-y-6 shadow-2xl animate-in zoom-in-95 duration-300">
                            <div className="w-16 h-16 bg-red-500/10 rounded-2xl flex items-center justify-center border border-red-500/20 mx-auto">
                                <XCircle className="text-red-500" size={32} />
                            </div>
                            <div className="text-center space-y-2">
                                <h3 className="text-xl font-black uppercase tracking-tighter">{t('remote.confirmTerminateTitle')}</h3>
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
            </div>
        </div>
    );
}

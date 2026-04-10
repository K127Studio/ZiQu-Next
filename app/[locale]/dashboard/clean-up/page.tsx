'use client';

import { useState, useEffect } from 'react';
import { useTranslations } from 'next-intl';
import {
    Trash2,
    AlertTriangle,
    Users,
    Calendar,
    Database,
    Loader2,
    CheckCircle2
} from 'lucide-react';
import { Button } from '@/components/common/button';
import { Accordion, AccordionToggle, AccordionBody } from '@/components/common/accordion';
import { OtpVerificationModal } from '@/components/superadmin/clean-up/OtpVerificationModal';
import { AuraCard } from '@/components/special-effects/aura-card';

interface StaleHost {
    id: string;
    userId: string;
    updatedAt: string;
    user: {
        name: string | null;
        email: string | null;
    };
    _count: {
        quizzes: number;
    };
}

export default function CleanUpPage() {
    const t = useTranslations('HostsAdmin');
    const tDashboard = useTranslations('Dashboard');
    const tClean = useTranslations('CleanUp');

    const [hosts, setHosts] = useState<StaleHost[]>([]);
    const [loading, setLoading] = useState(true);
    const [isOtpModalOpen, setIsOtpModalOpen] = useState(false);
    const [isExecuting, setIsExecuting] = useState(false);
    const [cleaningProgress, setCleaningProgress] = useState<{ current: number, total: number } | null>(null);
    const [expandedHost, setExpandedHost] = useState<string | null>(null);
    const [successMessage, setSuccessMessage] = useState<string | null>(null);

    const fetchStaleHosts = async () => {
        setLoading(true);
        try {
            const res = await fetch('/api/superuser/clean-up');
            if (res.ok) {
                const data = await res.json();
                setHosts(data);
            }
        } catch (error) {
            console.error("Failed to fetch stale hosts", error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchStaleHosts();
    }, []);

    const handleStartCleanup = () => {
        setIsOtpModalOpen(true);
    };

    const executeCleanup = async (otpCode: string) => {
        setIsExecuting(true);
        setSuccessMessage(null);
        let totalDeleted = 0;
        const totalToClean = hosts.length;
        setCleaningProgress({ current: 0, total: totalToClean });

        try {
            let hasMore = true;
            while (hasMore) {
                const res = await fetch('/api/superuser/clean-up', {
                    method: 'POST',
                    body: JSON.stringify({ otpCode }),
                });

                if (!res.ok) {
                    const errorData = await res.json();
                    throw new Error(errorData.error || "Cleanup failed");
                }

                const data = await res.json();
                totalDeleted += data.deletedCount;
                setCleaningProgress(prev => prev ? { ...prev, current: totalDeleted } : null);

                hasMore = data.remainingPossible && totalDeleted < totalToClean;

                if (data.deletedCount === 0) hasMore = false;
            }

            setSuccessMessage(tClean('successMessage', { count: totalDeleted }));
            setIsOtpModalOpen(false);
            fetchStaleHosts();
        } catch (error: any) {
            throw error;
        } finally {
            setIsExecuting(false);
            setCleaningProgress(null);
        }
    };

    return (
        <div className="space-y-10 animate-in fade-in duration-700 pb-20">
            {/* Header / Hero */}
            <AuraCard
                className="p-8 md:p-12 bg-slate-900 border border-white/5"
                colors={['#ef4444', '#000000', '#f97316']}
                borderRadius="rounded-4xl"
            >
                <div className="absolute top-0 right-0 w-1/2 h-full bg-linear-to-l from-red-500/10 to-transparent pointer-events-none" />

                <div className="relative z-10 flex flex-col md:flex-row justify-between items-start md:items-center gap-8">
                    <div className="space-y-4">
                        <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-red-500/10 border border-red-500/20 text-red-500 text-[10px] font-black uppercase tracking-widest">
                            <Database size={12} />
                            {tClean('maintenance')}
                        </div>
                        <h1 className="text-4xl md:text-5xl font-black text-white uppercase tracking-tighter leading-none">
                            {tClean('title')}
                        </h1>
                        <p className="text-slate-400 font-medium max-w-xl text-sm leading-relaxed">
                            {tClean('subtitle')}
                        </p>
                    </div>

                    <div className="flex flex-col items-center gap-4 bg-white/5 backdrop-blur-xl p-8 rounded-3xl border border-white/10 shadow-xl min-w-[240px]">
                        <div className="text-[10px] font-black uppercase tracking-widest text-slate-500">{tClean('staleFound')}</div>
                        <div className="text-6xl font-black text-white tracking-widest">
                            {loading ? <Loader2 className="animate-spin" size={40} /> : hosts.length}
                        </div>
                        <Button
                            variant="danger"
                            size="lg"
                            fullWidth
                            disabled={hosts.length === 0 || loading || isExecuting}
                            onClick={handleStartCleanup}
                            className="h-14 mt-2 font-black uppercase tracking-widest text-xs"
                            icon={<Trash2 size={16} />}
                        >
                            {tClean('execute')}
                        </Button>
                    </div>
                </div>
            </AuraCard>

            {/* Success Message */}
            {successMessage && (
                <div className="bg-emerald-500/10 border border-emerald-500/20 p-6 rounded-3xl flex items-center gap-4 animate-in zoom-in-95">
                    <CheckCircle2 className="text-emerald-500" size={32} />
                    <div>
                        <h4 className="font-black text-emerald-500 uppercase text-xs tracking-widest">{tClean('successTitle')}</h4>
                        <p className="text-emerald-500/70 text-sm font-bold">{successMessage}</p>
                    </div>
                </div>
            )}

            {/* List Section */}
            <div className="space-y-6">
                <div className="flex items-center justify-between px-2">
                    <h2 className="text-xl font-black text-custom-dark dark:text-custom-cream uppercase tracking-tight">
                        {tClean('listTitle')}
                    </h2>
                    <span className="text-[10px] font-black uppercase tracking-widest text-custom-dark/40 dark:text-custom-cream/40 px-4 py-1.5 rounded-full bg-slate-100 dark:bg-white/5">
                        {tClean('criteria')}
                    </span>
                </div>

                <div className="bg-white dark:bg-custom-dark p-6 rounded-[40px] shadow-sm border border-custom-dark/10 dark:border-custom-cream/10 transition-colors">
                    {loading ? (
                        <div className="py-32 flex flex-col items-center justify-center gap-4 text-custom-dark/20">
                            <Loader2 size={48} className="animate-spin text-custom-purple" />
                            <span className="text-[10px] font-black uppercase tracking-[0.2em]">{tClean('searching')}</span>
                        </div>
                    ) : hosts.length > 0 ? (
                        <div className="space-y-4">
                            {hosts.map((host) => (
                                <Accordion
                                    key={host.id}
                                    isOpen={expandedHost === host.id}
                                    onToggle={() => setExpandedHost(expandedHost === host.id ? null : host.id)}
                                >
                                    <AccordionToggle>
                                        <div className="flex items-center gap-4 w-full md:col-span-6">
                                            <div className="w-12 h-12 rounded-xl bg-red-500/10 border border-red-500/20 flex items-center justify-center text-red-500 font-black">
                                                <Users size={20} />
                                            </div>
                                            <div className="flex flex-col min-w-0">
                                                <span className="text-sm font-black text-custom-dark dark:text-custom-cream truncate">
                                                    {host.user?.name || 'Anonymous User'}
                                                </span>
                                                <span className="text-[10px] font-bold text-custom-dark/40 dark:text-custom-cream/40 italic truncate">
                                                    {host.user?.email || 'No email provided'}
                                                </span>
                                            </div>
                                        </div>
                                        <div className="hidden md:flex justify-center items-center gap-2 md:col-span-3 text-custom-dark/60 dark:text-custom-cream/60">
                                            <Calendar size={14} className="opacity-40" />
                                            <span className="text-[10px] font-black uppercase tracking-widest">
                                                {tClean('inactiveSince', { date: new Date(host.updatedAt).toLocaleDateString() })}
                                            </span>
                                        </div>
                                        <div className="hidden md:flex flex-col items-center justify-center md:col-span-3">
                                            <span className="text-[10px] font-black uppercase tracking-widest text-custom-dark/20 dark:text-custom-cream/20 mb-1">{tClean('dataLeftover')}</span>
                                            <span className="text-sm font-black text-custom-dark dark:text-custom-cream">{tClean('quizzesCount', { count: host._count.quizzes })}</span>
                                        </div>
                                    </AccordionToggle>
                                    <AccordionBody>
                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-4 bg-slate-50 dark:bg-slate-900/40 rounded-2xl border border-custom-dark/5 dark:border-white/5">
                                            <div className="flex items-center gap-3">
                                                <div className="w-8 h-8 rounded-lg bg-orange-500/10 flex items-center justify-center text-orange-500">
                                                    <AlertTriangle size={16} />
                                                </div>
                                                <div>
                                                    <p className="text-[9px] font-black text-slate-500 uppercase tracking-widest">{tClean('hostId')}</p>
                                                    <p className="text-[11px] font-mono font-bold text-slate-700 dark:text-slate-300">{host.id}</p>
                                                </div>
                                            </div>
                                            <div className="flex items-center gap-3 justify-end">
                                                <div className="text-right">
                                                    <p className="text-[9px] font-black text-slate-500 uppercase tracking-widest">{tClean('deletionImpact')}</p>
                                                    <p className="text-[11px] font-bold text-red-500 uppercase tracking-widest italic">{tClean('impactMessage')}</p>
                                                </div>
                                            </div>
                                        </div>
                                    </AccordionBody>
                                </Accordion>
                            ))}
                        </div>
                    ) : (
                        <div className="py-24 flex flex-col items-center justify-center text-center px-6">
                            <AuraCard
                                className="w-20 h-20 bg-emerald-500/10 flex items-center justify-center text-emerald-500 border border-emerald-500/20"
                                colors={['#10b981', '#000000', '#34d399']}
                                borderRadius="rounded-full"
                            >
                                <CheckCircle2 size={40} />
                            </AuraCard>
                            <h3 className="text-xl font-black text-custom-dark dark:text-custom-cream uppercase tracking-tight mb-2 mt-6">{tClean('isCleanTitle')}</h3>
                            <p className="text-slate-500 font-medium text-sm">{tClean('isCleanMessage')}</p>
                        </div>
                    )}
                </div>
            </div>

            {/* OTP Modal */}
            <OtpVerificationModal
                isOpen={isOtpModalOpen}
                onClose={() => setIsOtpModalOpen(false)}
                onVerified={executeCleanup}
                isExecuting={isExecuting}
            />

            {/* Execution Progress Overlay */}
            {isExecuting && cleaningProgress && (
                <div className="fixed inset-0 z-200 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-6 transition-all duration-500 animate-in fade-in">
                    <div className="w-full max-w-md space-y-8 text-center">
                        <div className="relative inline-block">
                            <div className="w-32 h-32 rounded-full border-4 border-red-500/20 flex items-center justify-center">
                                <Loader2 className="animate-spin text-red-500" size={64} strokeWidth={3} />
                            </div>
                            <div className="absolute inset-0 flex items-center justify-center">
                                <span className="text-lg font-black text-white">{Math.round((cleaningProgress.current / cleaningProgress.total) * 100)}%</span>
                            </div>
                        </div>

                        <div className="space-y-2">
                            <h3 className="text-2xl font-black text-white uppercase tracking-tighter">{tClean('cleaningTitle')}</h3>
                            <p className="text-slate-400 font-bold uppercase text-[10px] tracking-[0.3em]">
                                {tClean('cleaningSubtitle')}
                            </p>
                        </div>

                        <div className="w-full bg-white/5 h-3 rounded-full overflow-hidden border border-white/10 p-0.5">
                            <div
                                className="h-full bg-linear-to-r from-red-600 to-orange-500 rounded-full transition-all duration-700"
                                style={{ width: `${(cleaningProgress.current / cleaningProgress.total) * 100}%` }}
                            />
                        </div>

                        <p className="text-white/60 font-black text-xs uppercase tracking-widest">
                            {tClean('removedProgress', { current: cleaningProgress.current, total: cleaningProgress.total })}
                        </p>
                    </div>
                </div>
            )}
        </div>
    );
}

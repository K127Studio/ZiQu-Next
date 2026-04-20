'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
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

export interface StaleHost {
    id: string;
    userId: string;
    updatedAt: string;
    user: {
        name: string | null;
        email: string | null;
    } | null;
    _count: {
        quizzes: number;
    } | null;
}


interface CleanUpClientWrapperProps {
    initialHosts: StaleHost[];
}

export function CleanUpClientWrapper({ initialHosts }: CleanUpClientWrapperProps) {
    const router = useRouter();
    const tClean = useTranslations('CleanUp');
    const [isPending, startTransition] = useTransition();

    const [isOtpModalOpen, setIsOtpModalOpen] = useState(false);
    const [isExecuting, setIsExecuting] = useState(false);
    const [cleaningProgress, setCleaningProgress] = useState<{ current: number, total: number } | null>(null);
    const [expandedHost, setExpandedHost] = useState<string | null>(null);
    const [successMessage, setSuccessMessage] = useState<string | null>(null);

    const handleStartCleanup = () => {
        setIsOtpModalOpen(true);
    };

    const executeCleanup = async (otpCode: string) => {
        setIsExecuting(true);
        setSuccessMessage(null);
        let totalDeleted = 0;
        const totalToClean = initialHosts.length;
        setCleaningProgress({ current: 0, total: totalToClean });

        try {
            let hasMore = true;
            while (hasMore) {
                const res = await fetch('/api/superadmin/clean-up', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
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
            
            // Refresh to load the new empty list
            startTransition(() => {
                router.refresh();
            });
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
                            {isPending ? <Loader2 className="animate-spin" size={40} /> : initialHosts.length}
                        </div>
                        <Button
                            variant="danger"
                            size="lg"
                            fullWidth
                            disabled={initialHosts.length === 0 || isPending || isExecuting}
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
                    {initialHosts.length > 0 ? (
                        <div className="space-y-4">
                            {initialHosts.map((host) => (
                                <Accordion
                                    key={host.id}
                                    isOpen={expandedHost === host.id}
                                    onToggle={() => setExpandedHost(expandedHost === host.id ? null : host.id)}
                                >
                                    <AccordionToggle>
                                        <div className="flex items-center gap-4 w-full">
                                            <div className="w-12 h-12 shrink-0 rounded-xl bg-red-500/10 border border-red-500/20 flex items-center justify-center text-red-500 font-black">
                                                <Users size={20} />
                                            </div>
                                            <div className="flex flex-col">
                                                <span className="text-sm font-black text-custom-dark dark:text-custom-cream">
                                                    {host.user?.name || 'Anonymous User'}
                                                </span>
                                                <span className="text-[10px] font-bold text-custom-dark/40 dark:text-custom-cream/40 italic">
                                                    {host.user?.email || 'No email provided'}
                                                </span>
                                            </div>
                                        </div>
                                    </AccordionToggle>
                                    <AccordionBody>
                                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 p-4 bg-slate-50 dark:bg-slate-900/40 rounded-2xl border border-custom-dark/5 dark:border-white/5">
                                            {/* Data Leftover */}
                                            <div className="flex items-center gap-3">
                                                <div className="w-8 h-8 rounded-lg bg-orange-500/10 flex items-center justify-center text-orange-500">
                                                    <Database size={16} />
                                                </div>
                                                <div>
                                                    <p className="text-[9px] font-black text-slate-500 uppercase tracking-widest">{tClean('dataLeftover')}</p>
                                                    <p className="text-[11px] font-mono font-bold text-slate-700 dark:text-slate-300">{tClean('quizzesCount', { count: host._count?.quizzes || 0 })}</p>
                                                </div>
                                            </div>
                                            {/* Inactive Since */}
                                            <div className="flex items-center gap-3">
                                                <div className="w-8 h-8 rounded-lg bg-red-500/10 flex items-center justify-center text-red-500">
                                                    <Calendar size={16} />
                                                </div>
                                                <div>
                                                    <p className="text-[9px] font-black text-slate-500 uppercase tracking-widest">{tClean('inactiveSince', { date: new Date(host.updatedAt).toLocaleDateString() })}</p>
                                                    <p className="text-[9px] font-bold text-slate-700 dark:text-slate-300 uppercase truncate">ID: {host.id.substring(0, 8)}</p>
                                                </div>
                                            </div>
                                            {/* Deletion Impact */}
                                            <div className="flex items-center gap-3 justify-start md:justify-end">
                                                <div className="text-left md:text-right">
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

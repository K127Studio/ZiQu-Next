'use client';

import { useState, useEffect, useTransition } from 'react';
import { useRouter, usePathname, useSearchParams } from 'next/navigation';
import { ChevronDown, ChevronUp, Search, Loader2, Trash2 } from 'lucide-react';
import { ImpersonateButton } from '@/components/ImpersonateButton';
import { cn } from '@/lib/utils';
import { useTranslations } from 'next-intl';
import { SubscriptionPlanModal } from './SubscriptionPlanModal';
import { ConfirmationModal } from './ConfirmationModal';
import { HostEditForm } from './HostEditForm';

// Format revenue entries with correct currency symbol
const formatRevenue = (entries: { amount: number; currency: string }[]) => {
    if (!entries || entries.length === 0) return '—';
    return entries.map(e => {
        const symbol = e.currency === 'EUR' ? '€' : '$';
        return `${symbol}${e.amount.toFixed(2)}`;
    }).join(' + ');
};

interface Host {
    id: string;
    userId: string;
    logo: string | null;
    totalPlayers: number;
    createdAt: string;
    user: { name: string | null; email: string | null; lastSession: string | null; };
    subscription: { name: string; } | null;
    stripeCustomerId: string | null;
    stripeSubscriptionId: string | null;
    revenue: { amount: number; currency: string }[];
    _count: { quizzes: number; };
}

interface Subscription {
    id: string;
    name: string;
}

interface HostsClientWrapperProps {
    initialHosts: Host[];
    currentPage: number;
    totalPages: number;
    totalItems: number;
    currentLimit: number;
    currentSearch: string;
    subscriptions: Subscription[];
}

export function HostsClientWrapper({ 
    initialHosts, 
    currentPage, 
    totalPages, 
    totalItems, 
    currentLimit, 
    currentSearch,
    subscriptions 
}: HostsClientWrapperProps) {
    const router = useRouter();
    const pathname = usePathname();
    const searchParams = useSearchParams();
    const [isPending, startTransition] = useTransition();

    const [searchTerm, setSearchTerm] = useState(currentSearch);
    const [expandedHost, setExpandedHost] = useState<string | null>(null);
    const [modifyingHost, setModifyingHost] = useState<Host | null>(null);
    const [hostToDelete, setHostToDelete] = useState<{ id: string, name: string } | null>(null);
    const [editingHostId, setEditingHostId] = useState<string | null>(null);
    const [isDeleting, setIsDeleting] = useState(false);
    const t = useTranslations('HostsAdmin');

    // Debounce search
    useEffect(() => {
        const timer = setTimeout(() => {
            if (searchTerm !== currentSearch) {
                updateUrl(1, currentLimit, searchTerm);
            }
        }, 500);
        return () => clearTimeout(timer);
    }, [searchTerm]);

    const updateUrl = (page: number, limit: number, search: string) => {
        const params = new URLSearchParams(searchParams);
        params.set('page', page.toString());
        params.set('limit', limit.toString());
        
        if (search) {
            params.set('q', search);
        } else {
            params.delete('q');
        }

        startTransition(() => {
            router.replace(`${pathname}?${params.toString()}`);
        });
    };

    const toggleAccordion = (hostId: string) => {
        setExpandedHost(prev => prev === hostId ? null : hostId);
    };

    const handleDeleteHost = async () => {
        if (!hostToDelete) return;

        setIsDeleting(true);
        try {
            const res = await fetch(`/api/host/${hostToDelete.id}`, {
                method: 'DELETE'
            });

            if (!res.ok) {
                const data = await res.json();
                throw new Error(data.error || 'Failed to delete');
            }

            setHostToDelete(null);
            // Refresh the page
            startTransition(() => {
                router.refresh();
            });
        } catch (err: any) {
            alert(err.message);
        } finally {
            setIsDeleting(false);
        }
    };

    const getPlanStyle = (planName?: string) => {
        const name = planName?.toLowerCase() || 'unassigned';
        switch (name) {
            case 'ultimate':
                return 'bg-red-500/10 text-red-500 border-red-500/20 hover:bg-red-500/20 dark:bg-red-500/20 dark:text-red-400';
            case 'premium':
                return 'bg-custom-yellow/10 text-custom-yellow border-custom-yellow/20 hover:bg-custom-yellow/20 dark:bg-custom-yellow/20 dark:text-custom-yellow';
            case 'free':
                return 'bg-blue-500/10 text-blue-500 border-blue-500/20 hover:bg-blue-500/20 dark:bg-blue-500/20 dark:text-blue-400';
            default: // Unassigned
                return 'bg-slate-500/10 text-slate-500 border-slate-500/20 hover:bg-slate-500/20 dark:bg-slate-500/20 dark:text-slate-400';
        }
    };

    return (
        <div className="space-y-6">
            {/* Controls Bar */}
            <div className="flex flex-col md:flex-row justify-between items-center gap-4 bg-white dark:bg-custom-dark p-6 rounded-4xl shadow-sm border border-custom-dark/10 dark:border-custom-cream/10 transition-colors">
                <div className="relative w-full md:w-96">
                    <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-custom-dark/40 dark:text-custom-cream/40" size={18} />
                    <input
                        type="text"
                        placeholder={t('searchPlaceholder')}
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="w-full bg-custom-dark/5 dark:bg-custom-cream/5 border-none rounded-2xl pl-12 pr-6 py-3 font-bold text-sm text-custom-dark dark:text-white focus:ring-4 focus:ring-custom-purple/20 transition-all outline-none"
                    />
                    {isPending && (
                        <Loader2 className="absolute right-4 top-1/2 -translate-y-1/2 text-custom-purple animate-spin" size={16} />
                    )}
                </div>

                <div className="flex items-center gap-4 w-full md:w-auto">
                    <span className="text-xs font-bold uppercase tracking-widest text-custom-dark/40 dark:text-custom-cream/40 whitespace-nowrap">
                        {t('show')}
                    </span>
                    <select
                        value={currentLimit}
                        onChange={(e) => updateUrl(1, Number(e.target.value), searchTerm)}
                        className="bg-custom-dark/5 dark:bg-custom-cream/5 border-none rounded-xl px-4 py-2 font-bold text-sm text-custom-dark dark:text-white outline-none cursor-pointer"
                    >
                        <option className='dark:bg-custom-dark dark:text-white' value={12}>12</option>
                        <option className='dark:bg-custom-dark dark:text-white' value={24}>24</option>
                        <option className='dark:bg-custom-dark dark:text-white' value={48}>48</option>
                    </select>
                </div>
            </div>

            {/* List */}
            <div className="bg-white dark:bg-custom-dark p-2 md:p-6 rounded-4xl shadow-sm border border-custom-dark/10 dark:border-custom-cream/10 transition-colors">
                <div className="space-y-2">
                    {initialHosts.map((host) => (
                        <div key={host.id} className="border border-custom-dark/10 dark:border-custom-cream/10 rounded-2xl overflow-hidden transition-all duration-300">
                            {/* Header (Always visible) */}
                            <div 
                                onClick={() => toggleAccordion(host.id)}
                                className={`flex flex-col md:flex-row items-center justify-between p-4 cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-900/50 transition-colors gap-4 ${expandedHost === host.id ? 'bg-slate-50 dark:bg-slate-900/50' : ''}`}
                            >
                                <div className="flex items-center gap-4 w-full md:w-1/3">
                                    <div className="w-12 h-12 rounded-xl overflow-hidden bg-slate-100 dark:bg-slate-800 shrink-0 border border-slate-200 dark:border-slate-700 items-center justify-center flex">
                                        {host.logo ? (
                                            <img src={`/api/host/image?type=logo&userId=${host.userId}`} className="w-full h-full object-cover" alt="Logo" />
                                        ) : (
                                            <span className="text-xs font-bold uppercase text-slate-400">{host.user?.name?.substring(0,2) || 'NA'}</span>
                                        )}
                                    </div>
                                    <div className="flex flex-col min-w-0">
                                        <span className="text-sm font-black text-custom-dark dark:text-white truncate">
                                            {host.user?.name || 'Anonymous User'}
                                        </span>
                                        <span className="text-[10px] font-bold text-custom-dark/40 dark:text-custom-cream/40 truncate italic">
                                            {host.user?.email || 'No email provided'}
                                        </span>
                                    </div>
                                </div>

                                <div className="flex items-center gap-6 w-full md:w-auto md:flex-1 justify-between md:justify-center px-4">
                                     <div className="hidden md:flex flex-col items-center gap-1 w-1/4 group">
                                        <div className="flex items-center gap-2">
                                            <button 
                                                onClick={(e) => { e.stopPropagation(); setModifyingHost(host); }}
                                                className={`w-24 h-8 text-center border rounded-lg text-[10px] font-black uppercase tracking-widest whitespace-nowrap transition-all shadow-sm flex items-center gap-2 group-hover:scale-105 ${getPlanStyle(host.subscription?.name)}`}
                                            >
                                                <span className="group-hover:hidden mx-auto">{host.subscription?.name || t('unassigned')}</span>
                                                <span className="hidden group-hover:block mx-auto">{t('modify')}</span>
                                            </button>
                                        </div>
                                    </div>      <div className="text-center hidden sm:block">
                                        <div className="text-[10px] uppercase font-bold text-custom-dark/40 dark:text-custom-cream/40 tracking-widest mb-1">{t('revenue')}</div>
                                        <div className="font-bold text-emerald-600 dark:text-emerald-400 text-sm">{formatRevenue(host.revenue)}</div>
                                    </div>
                                </div>

                                <div className="flex items-center justify-end w-full md:w-auto gap-4">
                                    {expandedHost === host.id ? <ChevronUp className="text-custom-dark/40 dark:text-custom-cream/40" /> : <ChevronDown className="text-custom-dark/40 dark:text-custom-cream/40" />}
                                </div>
                            </div>

                            {/* Expanded Content */}
                            {expandedHost === host.id && (
                                <div className="p-6 bg-slate-50/50 dark:bg-slate-900/30 border-t border-custom-dark/5 dark:border-custom-cream/5 animate-in slide-in-from-top-2 duration-200">
                                    <div className="grid grid-cols-2 lg:grid-cols-4 gap-6">
                                        <div className="bg-white dark:bg-custom-dark p-4 rounded-xl border border-custom-dark/5 dark:border-custom-cream/5 shadow-sm text-center">
                                            <div className="text-[10px] uppercase font-bold text-custom-dark/40 dark:text-custom-cream/40 tracking-widest mb-2">{t('registeredOn')}</div>
                                            <div className="text-xl font-black text-custom-dark dark:text-white">
                                                {new Date(host.createdAt).toLocaleDateString()}
                                            </div>
                                        </div>
                                        <div className="bg-white dark:bg-custom-dark p-4 rounded-xl border border-custom-dark/5 dark:border-custom-cream/5 shadow-sm text-center">
                                            <div className="text-[10px] uppercase font-bold text-custom-dark/40 dark:text-custom-cream/40 tracking-widest mb-2">{t('lastSession')}</div>
                                            <div className="text-xl font-black text-custom-dark dark:text-white">
                                                {host.user.lastSession ? new Date(host.user.lastSession).toLocaleDateString() : 'N/A'}
                                            </div>
                                        </div>
                                        <div className="bg-white dark:bg-custom-dark p-4 rounded-xl border border-custom-dark/5 dark:border-custom-cream/5 shadow-sm text-center">
                                            <div className="text-[10px] uppercase font-bold text-custom-dark/40 dark:text-custom-cream/40 tracking-widest mb-2">{t('quizzesPlayed')}</div>
                                            <div className="text-3xl font-black text-custom-dark dark:text-white">{host._count.quizzes}</div>
                                        </div>
                                        <div className="bg-white dark:bg-custom-dark p-4 rounded-xl border border-custom-dark/5 dark:border-custom-cream/5 shadow-sm text-center">
                                            <div className="text-[10px] uppercase font-bold text-custom-dark/40 dark:text-custom-cream/40 tracking-widest mb-2">{t('totalPlayers')}</div>
                                            <div className="text-3xl font-black text-custom-dark dark:text-white">{host.totalPlayers}</div>
                                        </div>
                                        <div className="col-span-2 lg:col-span-4 flex flex-col sm:flex-row justify-end items-center gap-4 mt-2">
                                            <button
                                                onClick={() => setEditingHostId(editingHostId === host.id ? null : host.id)}
                                                className={cn(
                                                    "w-full sm:w-auto px-6 py-3 rounded-xl font-black text-xs uppercase tracking-widest transition-all text-center border-2",
                                                    editingHostId === host.id 
                                                        ? "bg-custom-dark text-white border-custom-dark" 
                                                        : "bg-custom-dark/5 dark:bg-custom-cream/5 text-custom-dark dark:text-white border-transparent hover:bg-custom-dark/10"
                                                )}
                                            >
                                                {editingHostId === host.id ? t('closeEditor') : t('modifyHostInfo')}
                                            </button>
                                            <div className="w-full sm:w-auto">
                                                <ImpersonateButton hostId={host.userId} hostName={host.user?.name || 'Unknown'} />
                                            </div>
                                            <button
                                                onClick={() => setHostToDelete({ id: host.id, name: host.user?.name || 'Unknown' })}
                                                className="w-full sm:w-auto px-6 py-3 bg-red-500/10 text-red-500 rounded-xl font-black text-xs uppercase tracking-widest hover:bg-red-500 hover:text-white transition-all flex items-center justify-center gap-2"
                                            >
                                                <Trash2 size={16} />
                                                {t('deleteUser')}
                                            </button>
                                        </div>

                                        {editingHostId === host.id && (
                                            <div className="col-span-2 lg:col-span-4 transition-all animate-in fade-in slide-in-from-top-2">
                                                <HostEditForm 
                                                    hostId={host.id} 
                                                    onSuccess={() => {
                                                        setEditingHostId(null);
                                                        startTransition(() => {
                                                            router.refresh();
                                                        });
                                                    }}
                                                    onCancel={() => setEditingHostId(null)}
                                                />
                                            </div>
                                        )}
                                    </div>
                                </div>
                            )}
                        </div>
                    ))}

                    {initialHosts.length === 0 && (
                        <div className="text-center py-12 text-custom-dark/60 dark:text-custom-cream/60 font-medium">
                            {t('noHosts')}
                        </div>
                    )}
                </div>

                {/* Pagination */}
                {totalPages > 1 && (
                    <div className="mt-8 flex items-center justify-between border-t border-custom-dark/10 dark:border-custom-cream/10 pt-6">
                        <div className="text-xs font-bold text-custom-dark/40 dark:text-custom-cream/40">
                            {t('showing', { from: Math.min((currentPage - 1) * currentLimit + 1, totalItems), to: Math.min(currentPage * currentLimit, totalItems), total: totalItems })}
                        </div>
                        <div className="flex gap-2">
                            <button
                                onClick={() => updateUrl(currentPage - 1, currentLimit, searchTerm)}
                                disabled={currentPage === 1 || isPending}
                                className="px-4 py-2 rounded-xl bg-custom-dark/5 dark:bg-custom-cream/5 text-custom-dark dark:text-white font-bold text-xs uppercase tracking-widest hover:bg-custom-dark/10 dark:hover:bg-custom-cream/10 disabled:opacity-50 transition-all"
                            >
                                {t('prev')}
                            </button>
                            <button
                                onClick={() => updateUrl(currentPage + 1, currentLimit, searchTerm)}
                                disabled={currentPage === totalPages || isPending}
                                className="px-4 py-2 rounded-xl bg-custom-dark/5 dark:bg-custom-cream/5 text-custom-dark dark:text-white font-bold text-xs uppercase tracking-widest hover:bg-custom-dark/10 dark:hover:bg-custom-cream/10 disabled:opacity-50 transition-all"
                            >
                                {t('next')}
                            </button>
                        </div>
                    </div>
                )}
            </div>

            {/* Modals */}
            {modifyingHost && (
                <SubscriptionPlanModal
                    isOpen={!!modifyingHost}
                    onClose={() => setModifyingHost(null)}
                    hostId={modifyingHost.id}
                    hostName={modifyingHost.user?.name || modifyingHost.user?.email || 'Unknown'}
                    subscriptions={subscriptions}
                    onSaveSuccess={() => {
                        startTransition(() => {
                            router.refresh();
                        });
                    }}
                />
            )}

            <ConfirmationModal 
                isOpen={!!hostToDelete}
                onClose={() => setHostToDelete(null)}
                onConfirm={handleDeleteHost}
                title={t('deleteUserTitle')}
                message={t('deleteUserMessage', { name: hostToDelete?.name || '' })}
                isLoading={isDeleting}
            />
        </div>
    );
}

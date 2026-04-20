'use client';

import { useState, useEffect, useTransition } from 'react';
import { useRouter, usePathname, useSearchParams } from 'next/navigation';
import { Search, Trash2, Loader2 } from 'lucide-react';
import { ImpersonateButton } from '@/components/superadmin/hosts/ImpersonateButton';
import { cn } from '@/lib/utils';
import { useTranslations } from 'next-intl';
import { Button } from '@/components/common/button';
import { formatPrice, cleanAmount } from '@/lib/currencies';

// Modals & Forms
import { HostSubscriptionPlanEditModal } from '@/components/superadmin/hosts/HostSubscriptionPlanEditModal';
import { ConfirmationModal } from '@/components/ConfirmationModal';
import { HostEditForm } from '@/components/superadmin/hosts/HostEditForm';

// Componenti riutilizzabili
import { ControlBar } from '@/components/common/control-bar';
import { Accordion, AccordionToggle, AccordionBody } from '@/components/common/accordion';
import { Pagination } from '@/components/common/pagination';

// Importiamo l'interfaccia Subscription generica, la estendiamo o usiamo quella base
import { Subscription } from '@/types';

const formatRevenue = (amount: number) => {
    if (!amount || amount === 0) return '—';

    // Arrotonda a 2 decimali per evitare residui matematici come 15.7789...
    const cleanPaidAmount = cleanAmount(amount, 'usd');

    // Ora formatPrice userà Intl.NumberFormat correttamente
    return formatPrice(cleanPaidAmount, 'usd');
};

// Definiamo il tipo dell'Host che ci arriva dall'API (più leggero dell'oggetto DB intero)
export interface HostListItem {
    id: string;
    userId: string;
    hasLogo: boolean;
    user: { 
        name: string | null; 
        email: string | null; 
    };
    subscription: { name: string; } | null;
    stripeCustomerId: string | null;
    stripeSubscriptionId: string | null;
    revenue: number;
}

interface HostsClientWrapperProps {
    initialHosts: HostListItem[];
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

    // Lazy Loading States
    // Tieni l'any qui perché l'API di dettaglio `/api/host/[id]` restituisce un oggetto profondo e complesso
    const [hostDetails, setHostDetails] = useState<Record<string, any>>({});
    const [isLoadingDetails, setIsLoadingDetails] = useState<Record<string, boolean>>({});

    const [modifyingHost, setModifyingHost] = useState<HostListItem | null>(null);
    const [hostToDelete, setHostToDelete] = useState<{ id: string, name: string } | null>(null);
    const [editingHostId, setEditingHostId] = useState<string | null>(null);
    const [isDeleting, setIsDeleting] = useState(false);

    const t = useTranslations('HostsAdmin');
    const tCommon = useTranslations('Common');

    // Debounce search input to avoid hitting the server on every keystroke
    useEffect(() => {
        const timer = setTimeout(() => {
            if (searchTerm !== currentSearch) {
                updateUrl(1, currentLimit, searchTerm);
            }
        }, 500);
        return () => clearTimeout(timer);
    }, [searchTerm, currentSearch, currentLimit]);

    const updateUrl = (page: number, limit: number, search: string) => {
        const params = new URLSearchParams(searchParams.toString());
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

    // FETCH AL CLICK USANDO L'API ESISTENTE
    const toggleAccordion = async (hostId: string) => {
        if (expandedHost === hostId) {
            setExpandedHost(null);
            return;
        }

        setExpandedHost(hostId);

        // Fetch details if not already loaded
        if (!hostDetails[hostId]) {
            setIsLoadingDetails(prev => ({ ...prev, [hostId]: true }));
            try {
                // Punta alla TUA api esistente
                const res = await fetch(`/api/host/${hostId}`);
                if (res.ok) {
                    const data = await res.json();
                    setHostDetails(prev => ({ ...prev, [hostId]: data }));
                }
            } catch (error) {
                console.error("Failed to fetch host details", error);
            } finally {
                setIsLoadingDetails(prev => ({ ...prev, [hostId]: false }));
            }
        }
    };

    const handleDeleteHost = async () => {
        if (!hostToDelete) return;
        setIsDeleting(true);
        try {
            const res = await fetch(`/api/host/${hostToDelete.id}`, { method: 'DELETE' });
            if (!res.ok) throw new Error('Failed to delete');
            setHostToDelete(null);
            startTransition(() => { router.refresh(); });
        } catch (err: any) {
            alert(err.message);
        } finally {
            setIsDeleting(false);
        }
    };

    const getPlanStyle = (planName?: string) => {
        const name = planName?.toLowerCase() || 'unassigned';
        switch (name) {
            case 'ultimate': return 'bg-red-500/10 text-red-500 border-red-500/20 hover:bg-red-500/20 dark:bg-red-500/20 dark:text-red-400';
            case 'premium': return 'bg-custom-yellow/10 text-custom-yellow border-custom-yellow/20 hover:bg-custom-yellow/20 dark:bg-custom-yellow/20 dark:text-custom-yellow';
            case 'free': return 'bg-blue-500/10 text-blue-500 border-blue-500/20 hover:bg-blue-500/20 dark:bg-blue-500/20 dark:text-blue-400';
            default: return 'bg-slate-500/10 text-slate-500 border-slate-500/20 hover:bg-slate-500/20 dark:bg-slate-500/20 dark:text-slate-400';
        }
    };

    return (
        <div className="space-y-6 animate-in fade-in duration-700">
            <ControlBar
                searchTerm={searchTerm}
                onSearchChange={setSearchTerm}
                searchPlaceholder={tCommon('searchPlaceholder')}
                isPending={isPending}
                currentLimit={currentLimit}
                onLimitChange={(limit) => updateUrl(1, limit, searchTerm)}
                showLabel={tCommon('show')}
            />

            <div className="bg-white dark:bg-custom-dark p-2 md:p-6 rounded-4xl shadow-sm border border-custom-dark/10 dark:border-custom-cream/10 transition-colors">
                <div className="space-y-2">
                    {initialHosts.map((host) => (
                        <Accordion
                            key={host.id}
                            isOpen={expandedHost === host.id}
                            onToggle={() => toggleAccordion(host.id)}
                        >
                            <AccordionToggle>
                                <div className="flex items-center gap-4 md:col-span-5 w-full">
                                    <div className="w-12 h-12 rounded-xl overflow-hidden bg-slate-100 dark:bg-slate-800 shrink-0 border border-slate-200 dark:border-slate-700 items-center justify-center flex">
                                        {/* Modificato: Usa hasLogo invece di logo e aggiunge Date.now() */}
                                        {host.hasLogo ? (
                                            <img
                                                src={`/api/host/image?type=logo&userId=${host.userId}&t=${Date.now()}`}
                                                className="w-full h-full object-cover"
                                                alt={`Logo di ${host.user?.name || 'Host'}`}
                                            />
                                        ) : (
                                            <span className="text-xs font-bold uppercase text-slate-400">
                                                {host.user?.name?.substring(0, 2) || 'NA'}
                                            </span>
                                        )}
                                    </div>
                                    
                                    <div className="flex flex-col min-w-0">
                                        <span className="text-sm font-black text-custom-dark dark:text-custom-cream truncate">
                                            {host.user?.name || 'Anonymous User'}
                                        </span>
                                        <span className="text-[10px] font-bold text-custom-dark/40 dark:text-custom-cream/40 truncate italic">
                                            {host.user?.email || 'No email provided'}
                                        </span>
                                    </div>
                                </div>

                                <div className="hidden md:flex justify-center md:col-span-3 group w-full">
                                    <button
                                        onClick={(e) => { e.stopPropagation(); setModifyingHost(host); }}
                                        className={`w-28 h-8 text-center border rounded-lg text-[10px] font-black uppercase tracking-widest whitespace-nowrap transition-all shadow-sm flex items-center justify-center group-hover:scale-105 ${getPlanStyle(host.subscription?.name)}`}
                                    >
                                        <span className="group-hover:hidden truncate px-2">{host.subscription?.name || t('unassigned')}</span>
                                        <span className="hidden group-hover:block truncate px-2">{t('modify')}</span>
                                    </button>
                                </div>

                                <div className="text-center hidden sm:block md:col-span-3 w-full">
                                    <div className="text-[10px] uppercase font-bold text-custom-dark/40 dark:text-custom-cream/40 tracking-widest mb-1">{t('revenue')}</div>
                                    <div className="font-bold text-emerald-600 dark:text-emerald-400 text-sm truncate">{formatRevenue(host.revenue)}</div>
                                </div>
                            </AccordionToggle>

                            <AccordionBody>
                                {isLoadingDetails[host.id] ? (
                                    <div className="flex flex-col items-center justify-center py-16 w-full gap-4">
                                        <Loader2 size={32} className="animate-spin text-custom-purple" />
                                        <span className="text-[10px] font-black uppercase tracking-widest text-custom-dark/30 dark:text-custom-cream/30">{tCommon('loading') || 'LOADING...'}</span>
                                    </div>
                                ) : hostDetails[host.id] ? (
                                    <div className="grid grid-cols-2 lg:grid-cols-4 gap-6">
                                        <div className="bg-white dark:bg-custom-dark p-4 rounded-xl border border-custom-dark/5 dark:border-custom-cream/5 shadow-sm text-center">
                                            <div className="text-[10px] uppercase font-bold text-custom-dark/40 dark:text-custom-cream/40 tracking-widest mb-2">{t('registeredOn')}</div>
                                            <div className="text-xl font-black text-custom-dark dark:text-custom-cream">
                                                {hostDetails[host.id].createdAt ? new Date(hostDetails[host.id].createdAt).toLocaleDateString() : '—'}
                                            </div>
                                        </div>
                                        <div className="bg-white dark:bg-custom-dark p-4 rounded-xl border border-custom-dark/5 dark:border-custom-cream/5 shadow-sm text-center">
                                            <div className="text-[10px] uppercase font-bold text-custom-dark/40 dark:text-custom-cream/40 tracking-widest mb-2">{t('lastSession')}</div>
                                            <div className="text-xl font-black text-custom-dark dark:text-custom-cream">
                                                {hostDetails[host.id].user?.lastActiveSession ? new Date(hostDetails[host.id].user.lastActiveSession).toLocaleDateString() : 'N/A'}
                                            </div>
                                        </div>
                                        <div className="bg-white dark:bg-custom-dark p-4 rounded-xl border border-custom-dark/5 dark:border-custom-cream/5 shadow-sm text-center">
                                            <div className="text-[10px] uppercase font-bold text-custom-dark/40 dark:text-custom-cream/40 tracking-widest mb-2">{t('quizzesPlayed')}</div>
                                            <div className="text-3xl font-black text-custom-dark dark:text-custom-cream">{hostDetails[host.id]._count?.quizzes || 0}</div>
                                        </div>
                                        <div className="bg-white dark:bg-custom-dark p-4 rounded-xl border border-custom-dark/5 dark:border-custom-cream/5 shadow-sm text-center">
                                            <div className="text-[10px] uppercase font-bold text-custom-dark/40 dark:text-custom-cream/40 tracking-widest mb-2">{t('totalPlayers')}</div>
                                            <div className="text-3xl font-black text-custom-dark dark:text-custom-cream">{hostDetails[host.id].totalPlayers || 0}</div>
                                        </div>

                                        <div className="col-span-2 lg:col-span-4 flex flex-col sm:flex-row justify-end items-center gap-4 mt-2">
                                            <Button
                                                onClick={() => setEditingHostId(editingHostId === host.id ? null : host.id)}
                                                variant="outline"
                                                size="md"
                                                className={cn(
                                                    "w-full sm:w-auto px-6 py-3 rounded-xl font-black text-xs uppercase tracking-widest transition-all text-center border-2",
                                                    editingHostId === host.id
                                                        ? "bg-custom-dark text-white border-custom-dark"
                                                        : "bg-custom-dark/5 dark:bg-custom-cream/5 text-custom-dark dark:text-custom-cream border-transparent hover:bg-custom-dark/10"
                                                )}
                                            >
                                                {editingHostId === host.id ? t('closeEditor') : t('modifyHostInfo')}
                                            </Button>
                                            <div className="w-full sm:w-auto">
                                                <ImpersonateButton hostId={host.userId} hostName={host.user?.name || 'Unknown'} />
                                            </div>
                                            <Button
                                                onClick={() => setHostToDelete({ id: host.id, name: host.user?.name || 'Unknown' })}
                                                variant="danger"
                                                size="md"
                                                icon={<Trash2 size={14} />}
                                            >
                                                {tCommon('delete')}
                                            </Button>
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
                                ) : null}
                            </AccordionBody>
                        </Accordion>
                    ))}

                    {initialHosts.length === 0 && (
                        <div className="bg-slate-50 dark:bg-slate-900/40 rounded-3xl py-32 flex flex-col items-center justify-center text-center px-6">
                            <Search size={48} className="text-custom-dark/10 mb-4" />
                            <h3 className="text-lg font-black text-custom-dark dark:text-custom-cream uppercase tracking-tight">{t('noHosts')}</h3>
                        </div>
                    )}
                </div>

                <Pagination
                    currentPage={currentPage}
                    totalPages={totalPages}
                    isPending={isPending}
                    showingText={t('showing', {
                        from: Math.min((currentPage - 1) * currentLimit + 1, totalItems),
                        to: Math.min(currentPage * currentLimit, totalItems),
                        total: totalItems
                    })}
                    prevText={t('prev')}
                    nextText={t('next')}
                    onPageChange={(page) => updateUrl(page, currentLimit, searchTerm)}
                />
            </div>

            {modifyingHost && (
                <HostSubscriptionPlanEditModal
                    isOpen={!!modifyingHost}
                    onClose={() => setModifyingHost(null)}
                    hostId={modifyingHost.id}
                    hostName={modifyingHost.user?.name || modifyingHost.user?.email || 'Unknown'}
                    subscriptions={subscriptions}
                    onSaveSuccess={() => {
                        startTransition(() => { router.refresh(); });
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
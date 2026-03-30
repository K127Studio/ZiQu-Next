'use client';

import React, { useState, useEffect, useTransition } from 'react';
import { useRouter, usePathname, useSearchParams } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { 
    Plus, 
    Search, 
    Edit2, 
    Trash2, 
    CheckCircle2, 
    XCircle,
    Loader2,
    Copy,
    Check,
    ChevronDown,
    ChevronUp,
    Ticket,
    Calendar,
    DollarSign,
    Users
} from 'lucide-react';
import { PromoterFormModal } from './PromoterFormModal';
import { ConfirmationModal } from './ConfirmationModal';
import { cn } from '@/lib/utils';

interface Promoter {
    id: string;
    name: string;
    type: string;
    email?: string;
    commissionRate?: number;
    active: boolean;
    createdAt: string;
}

interface PromoterDetails {
    promoCodes: any[];
    totalOwed: number;
    plansCount: number;
    createdAt: string;
}

interface PromotersClientWrapperProps {
    initialPromoters: Promoter[];
    totalItems: number;
    totalPages: number;
    currentPage: number;
    currentLimit: number;
    currentSearch: string;
    title: string;
    subtitle: string;
}

export function PromotersClientWrapper({
    initialPromoters,
    totalItems,
    totalPages,
    currentPage,
    currentLimit,
    currentSearch,
    title,
    subtitle
}: PromotersClientWrapperProps) {
    const router = useRouter();
    const pathname = usePathname();
    const searchParams = useSearchParams();
    const [isPending, startTransition] = useTransition();

    const t = useTranslations('Promoters');
    const tCommon = useTranslations('Common');

    const [searchTerm, setSearchTerm] = useState(currentSearch);
    const [expandedPromoter, setExpandedPromoter] = useState<string | null>(null);
    const [promoterDetails, setPromoterDetails] = useState<Record<string, PromoterDetails>>({});
    const [isLoadingDetails, setIsLoadingDetails] = useState<Record<string, boolean>>({});

    const [isFormOpen, setIsFormOpen] = useState(false);
    const [selectedPromoter, setSelectedPromoter] = useState<Promoter | null>(null);
    const [isDeleteOpen, setIsDeleteOpen] = useState(false);
    const [promoterToDelete, setPromoterToDelete] = useState<Promoter | null>(null);
    const [isDeleting, setIsDeleting] = useState(false);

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

    const toggleAccordion = async (promoterId: string) => {
        if (expandedPromoter === promoterId) {
            setExpandedPromoter(null);
            return;
        }

        setExpandedPromoter(promoterId);

        // Fetch details if not already loaded
        if (!promoterDetails[promoterId]) {
            setIsLoadingDetails(prev => ({ ...prev, [promoterId]: true }));
            try {
                const res = await fetch(`/api/superuser/promoters/${promoterId}/details`);
                if (res.ok) {
                    const data = await res.json();
                    setPromoterDetails(prev => ({ ...prev, [promoterId]: data }));
                }
            } catch (error) {
                console.error("Failed to fetch promoter details", error);
            } finally {
                setIsLoadingDetails(prev => ({ ...prev, [promoterId]: false }));
            }
        }
    };

    const handleDelete = async () => {
        if (!promoterToDelete) return;
        setIsDeleting(true);
        try {
            const res = await fetch(`/api/superuser/promoters?id=${promoterToDelete.id}`, {
                method: 'DELETE'
            });
            if (res.ok) {
                setPromoterToDelete(null);
                setIsDeleteOpen(false);
                startTransition(() => {
                    router.refresh();
                });
            }
        } catch (error) {
            console.error("Failed to delete promoter", error);
        } finally {
            setIsDeleting(false);
        }
    };

    return (
        <div className="space-y-8 animate-in fade-in duration-700">
            {/* Page Header */}
            <div className="flex justify-between items-end">
                <div>
                    <h1 className="text-3xl font-black text-custom-dark dark:text-white uppercase transition-colors tracking-tight">
                        {title}
                    </h1>
                    <p className="text-custom-dark/60 dark:text-custom-cream/60 font-medium italic transition-colors">
                        {subtitle}
                    </p>
                </div>
                <button
                    onClick={() => {
                        setSelectedPromoter(null);
                        setIsFormOpen(true);
                    }}
                    className="bg-custom-purple text-white px-6 py-3 rounded-lg font-black uppercase text-xs tracking-widest hover:bg-custom-cyan transition-all shadow-lg active:scale-95 flex items-center gap-2"
                >
                    <Plus size={16} /> {t('createBtn')}
                </button>
            </div>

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
            <div className="bg-white dark:bg-custom-dark p-4 rounded-4xl shadow-sm border border-custom-dark/10 dark:border-custom-cream/10 transition-colors">
                <div className="space-y-3">
                    {initialPromoters.map((promoter) => (
                        <div key={promoter.id} className="border border-custom-dark/10 dark:border-custom-cream/10 rounded-2xl overflow-hidden transition-all duration-300">
                            {/* Header (Always visible) */}
                            <div 
                                onClick={() => toggleAccordion(promoter.id)}
                                className={cn(
                                    "grid grid-cols-1 md:grid-cols-12 items-center p-4 cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-900/50 transition-colors gap-4",
                                    expandedPromoter === promoter.id ? 'bg-slate-50 dark:bg-slate-900/50' : ''
                                )}
                            >
                                <div className="flex items-center gap-4 md:col-span-4">
                                     <div className="w-10 h-10 rounded-xl bg-custom-purple/10 dark:bg-custom-purple/20 flex items-center justify-center text-custom-purple shrink-0">
                                        <Users size={18} />
                                    </div>
                                    <div className="flex flex-col min-w-0">
                                        <span className="text-sm font-black text-custom-dark dark:text-white truncate uppercase tracking-tight">
                                            {promoter.name}
                                        </span>
                                        <span className="text-[10px] font-bold text-custom-dark/40 dark:text-custom-cream/40 truncate italic lowercase">
                                            {promoter.email || t('noEmail')}
                                        </span>
                                    </div>
                                </div>

                                <div className="hidden md:flex justify-center md:col-span-2">
                                     <span className="inline-flex px-3 py-1 rounded-lg bg-custom-dark/5 dark:bg-custom-cream/5 text-custom-dark/60 dark:text-custom-cream/60 text-[10px] font-black uppercase tracking-wider border border-custom-dark/10 dark:border-custom-cream/10">
                                        {t(`types.${promoter.type}`)}
                                    </span>
                                </div>

                                <div className="text-center hidden sm:block md:col-span-3">
                                    <div className="text-[10px] uppercase font-bold text-custom-dark/40 dark:text-custom-cream/40 tracking-widest mb-1">{t('table.commission')}</div>
                                    <div className="font-black text-custom-purple text-lg">{promoter.commissionRate}%</div>
                                </div>

                                <div className="text-center hidden sm:block md:col-span-2">
                                     <div className="text-[10px] uppercase font-bold text-custom-dark/40 dark:text-custom-cream/40 tracking-widest mb-1">{t('table.status')}</div>
                                     {promoter.active ? (
                                        <span className="text-emerald-500 font-black text-[10px] uppercase tracking-widest flex items-center justify-center gap-1"><CheckCircle2 size={12}/> {t('table.active')}</span>
                                     ) : (
                                        <span className="text-red-500/50 font-black text-[10px] uppercase tracking-widest flex items-center justify-center gap-1"><XCircle size={12}/> {t('table.inactive')}</span>
                                     )}
                                </div>

                                <div className="flex items-center justify-end md:col-span-1">
                                    {expandedPromoter === promoter.id ? <ChevronUp className="text-custom-dark/40 dark:text-custom-cream/40" /> : <ChevronDown className="text-custom-dark/40 dark:text-custom-cream/40" />}
                                </div>
                            </div>

                            {/* Expanded Content */}
                            {expandedPromoter === promoter.id && (
                                <div className="p-6 bg-slate-50/50 dark:bg-slate-900/30 border-t border-custom-dark/5 dark:border-custom-cream/5 animate-in slide-in-from-top-2 duration-300">
                                    {isLoadingDetails[promoter.id] ? (
                                        <div className="flex items-center justify-center py-10 gap-3">
                                            <Loader2 size={24} className="animate-spin text-custom-purple" />
                                            <span className="text-xs font-black uppercase tracking-widest text-custom-dark/40">{tCommon('loading')}</span>
                                        </div>
                                    ) : (
                                        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
                                            {/* Info Column */}
                                            <div className="lg:col-span-8 grid grid-cols-1 md:grid-cols-2 gap-4">
                                                <div className="bg-white dark:bg-custom-dark p-6 rounded-lg border border-custom-dark/5 dark:border-custom-cream/5 shadow-sm space-y-4">
                                                     <div className="flex items-center gap-3">
                                                        <Ticket size={20} className="text-custom-purple" />
                                                        <h4 className="text-xs font-black uppercase tracking-widest text-custom-dark dark:text-white">{t('promoCodes')}</h4>
                                                     </div>
                                                     <div className="flex flex-wrap gap-2">
                                                        {promoterDetails[promoter.id]?.promoCodes.length > 0 ? (
                                                            promoterDetails[promoter.id].promoCodes.map((pc: any) => (
                                                                <span key={pc.id} className={cn(
                                                                    "px-3 py-1.5 rounded-xl text-[10px] font-black uppercase tracking-widest border transition-all hover:scale-105",
                                                                    pc.active 
                                                                        ? "bg-custom-purple/5 border-custom-purple/20 text-custom-purple" 
                                                                        : "bg-red-500/5 border-red-500/10 text-red-500/50"
                                                                )}>
                                                                    {pc.code} ({pc.discountRule.percentOff}%)
                                                                </span>
                                                            ))
                                                        ) : (
                                                            <span className="text-[10px] font-bold text-custom-dark/40 italic">{t('noPromoCodes')}</span>
                                                        )}
                                                     </div>
                                                </div>

                                                <div className="bg-white dark:bg-custom-dark p-6 rounded-lg border border-custom-dark/5 dark:border-custom-cream/5 shadow-sm space-y-4">
                                                     <div className="flex items-center gap-3">
                                                        <Calendar size={20} className="text-custom-purple" />
                                                        <h4 className="text-xs font-black uppercase tracking-widest text-custom-dark dark:text-white">{t('collaboratesSince')}</h4>
                                                     </div>
                                                     <p className="text-xl text-center font-black text-custom-dark dark:text-white uppercase">
                                                        {new Date(promoter.createdAt).toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' })}
                                                     </p>
                                                </div>
                                            </div>

                                            {/* Earnings Column */}
                                            <div className="lg:col-span-4 bg-custom-purple/5 dark:bg-custom-purple/10 p-6 rounded-lg border border-custom-purple/20 flex flex-col justify-between min-h-[160px]">
                                                <div>
                                                    <div className="flex items-center gap-2 mb-1">
                                                        <DollarSign size={20} className="text-custom-purple" />
                                                        <span className="text-[10px] font-black uppercase tracking-[0.2em] text-custom-purple">{t('amountOwed')}</span>
                                                    </div>
                                                    <div className="text-4xl mt-4 text-center font-black text-custom-dark dark:text-white">
                                                        {promoterDetails[promoter.id]?.totalOwed.toFixed(2)}
                                                    </div>
                                                </div>
                                                <div className="flex items-center gap-2 mt-4 text-[10px] font-bold text-custom-dark/40 dark:text-custom-cream/40 uppercase tracking-widest">
                                                    <CheckCircle2 size={12} className="text-emerald-500" />
                                                    {t('subscriptionCount', { count: promoterDetails[promoter.id]?.plansCount || 0 })}
                                                </div>
                                            </div>

                                            {/* Actions */}
                                            <div className="lg:col-span-12 flex justify-end gap-3 pt-4">
                                                <button
                                                    onClick={() => {
                                                        setSelectedPromoter(promoter);
                                                        setIsFormOpen(true);
                                                    }}
                                                    className="flex items-center justify-center gap-2 px-6 py-3 bg-custom-dark/5 dark:bg-custom-cream/5 text-custom-dark dark:text-white rounded-xl font-black text-xs uppercase tracking-widest hover:bg-custom-dark/10 transition-all border border-transparent hover:border-custom-dark/10"
                                                >
                                                    <Edit2 size={16} />
                                                    {tCommon('edit')}
                                                </button>
                                                <button
                                                    onClick={() => {
                                                        setPromoterToDelete(promoter);
                                                        setIsDeleteOpen(true);
                                                    }}
                                                    className="flex items-center justify-center gap-2 px-6 py-3 bg-red-500/10 text-red-500 rounded-xl font-black text-xs uppercase tracking-widest hover:bg-red-500 hover:text-white transition-all"
                                                >
                                                    <Trash2 size={16} />
                                                    {tCommon('delete')}
                                                </button>
                                            </div>
                                        </div>
                                    )}
                                </div>
                            )}
                        </div>
                    ))}

                    {initialPromoters.length === 0 && (
                        <div className="bg-slate-50 dark:bg-slate-900/40 rounded-3xl py-32 flex flex-col items-center justify-center text-center px-6">
                            <Search size={48} className="text-custom-dark/10 mb-4" />
                            <h3 className="text-lg font-black text-custom-dark dark:text-white uppercase tracking-tight">{t('messages.noPromoters')}</h3>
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

            <PromoterFormModal
                isOpen={isFormOpen}
                onClose={() => setIsFormOpen(false)}
                onSave={() => {
                    startTransition(() => {
                        router.refresh();
                    });
                }}
                promoter={selectedPromoter}
            />

            <ConfirmationModal
                isOpen={isDeleteOpen}
                onClose={() => setIsDeleteOpen(false)}
                onConfirm={handleDelete}
                isLoading={isDeleting}
                title={t('messages.deleteConfirm')}
                message={promoterToDelete ? `${promoterToDelete.name}` : ''}
            />
        </div>
    );
}

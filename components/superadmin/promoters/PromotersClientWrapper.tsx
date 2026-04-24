'use client';

import { useState, useEffect, useTransition } from 'react';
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
    Ticket,
    Calendar,
    DollarSign,
    Users
} from 'lucide-react';
import { PromoterFormModal } from '@/components/superadmin/promoters/PromoterFormModal'
import { ConfirmationModal } from '@/components/ConfirmationModal';
import { cn } from '@/lib/utils';
import { Button } from '@/components/common/button';
import { Promoter } from '@/types';

// Nuovi import dei componenti riutilizzabili
import  DashboardTabHeading  from '@/components/common/dashboard-tab-heading';
import { ControlBar } from '@/components/common/control-bar';
import { Accordion, AccordionToggle, AccordionBody } from '@/components/common/accordion';
import { Pagination } from '@/components/common/pagination';
import { formatPrice, cleanAmount } from '@/lib/currencies';

interface PromoterDetails {
    promoCodes: {
        id: string;
        code: string;
        active: boolean;
        discountRule: {
            percentOff: number;
        };
    }[];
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
                const res = await fetch(`/api/superadmin/promoters/${promoterId}/details`);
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
            const res = await fetch(`/api/superadmin/promoters?id=${promoterToDelete.id}`, {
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
            <DashboardTabHeading
                title={title}
                subtitle={subtitle}
                sticky={false}
            >
                <Button
                    onClick={() => {
                        setSelectedPromoter(null);
                        setIsFormOpen(true);
                    }}
                    variant="primary"
                    size="md"
                    icon={<Plus size={16} />}
                >
                    {t('createBtn')}
                </Button>
            </DashboardTabHeading>

            {/* Control Bar Component */}
            <ControlBar
                searchTerm={searchTerm}
                onSearchChange={setSearchTerm}
                searchPlaceholder={tCommon('searchPlaceholder')}
                isPending={isPending}
                currentLimit={currentLimit}
                onLimitChange={(limit) => updateUrl(1, limit, searchTerm)}
                showLabel={tCommon('show')}
            />

            {/* List */}
            <div className="bg-white dark:bg-custom-dark p-4 rounded-4xl shadow-sm border border-custom-dark/10 dark:border-custom-cream/10 transition-colors">
                <div className="space-y-3">
                    {initialPromoters.map((promoter) => (
                        <Accordion
                            key={promoter.id}
                            isOpen={expandedPromoter === promoter.id}
                            onToggle={() => toggleAccordion(promoter.id)}
                        >
                            <AccordionToggle>
                                <div className="flex items-center gap-4 md:col-span-4 w-full">
                                    <div className="w-10 h-10 rounded-xl bg-custom-purple/10 dark:bg-custom-purple/20 flex items-center justify-center text-custom-purple shrink-0">
                                        <Users size={18} />
                                    </div>
                                    <div className="flex flex-col min-w-0">
                                        <span className="text-sm font-black text-custom-dark dark:text-custom-cream truncate uppercase tracking-tight">
                                            {promoter.name}
                                        </span>
                                        <span className="text-[10px] font-bold text-custom-dark/40 dark:text-custom-cream/40 truncate italic lowercase">
                                            {promoter.email || t('noEmail')}
                                        </span>
                                    </div>
                                </div>

                                <div className="hidden md:flex justify-center md:col-span-2 w-full">
                                    <span className="inline-flex px-3 py-1 rounded-lg bg-custom-dark/5 dark:bg-custom-cream/5 text-custom-dark/60 dark:text-custom-cream/60 text-[10px] font-black uppercase tracking-wider border border-custom-dark/10 dark:border-custom-cream/10">
                                        {t(`types.${promoter.type}`)}
                                    </span>
                                </div>

                                <div className="text-center hidden sm:block md:col-span-3 w-full">
                                    <div className="text-[10px] uppercase font-bold text-custom-dark/40 dark:text-custom-cream/40 tracking-widest mb-1">{t('table.commission')}</div>
                                    <div className="font-black text-custom-purple text-lg">{promoter.commissionRate}%</div>
                                </div>

                                <div className="text-center hidden sm:block md:col-span-2 w-full">
                                    <div className="text-[10px] uppercase font-bold text-custom-dark/40 dark:text-custom-cream/40 tracking-widest mb-1">{t('table.status')}</div>
                                    {promoter.active ? (
                                        <span className="text-emerald-500 font-black text-[10px] uppercase tracking-widest flex items-center justify-center gap-1"><CheckCircle2 size={12} /> {t('table.active')}</span>
                                    ) : (
                                        <span className="text-red-500/50 font-black text-[10px] uppercase tracking-widest flex items-center justify-center gap-1"><XCircle size={12} /> {t('table.inactive')}</span>
                                    )}
                                </div>
                            </AccordionToggle>

                            <AccordionBody>
                                {isLoadingDetails[promoter.id] ? (
                                    <div className="flex flex-col items-center justify-center py-16 w-full gap-4">
                                        <Loader2 size={32} className="animate-spin text-custom-purple" />
                                        <span className="text-[10px] font-black uppercase tracking-widest text-custom-dark/30 dark:text-custom-cream/30">{tCommon('loading')}</span>
                                    </div>
                                ) : (
                                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
                                        {/* Info Column */}
                                        <div className="lg:col-span-8 grid grid-cols-1 md:grid-cols-2 gap-4">
                                            <div className="bg-white dark:bg-custom-dark p-6 rounded-lg border border-custom-dark/5 dark:border-custom-cream/5 shadow-sm space-y-4">
                                                <div className="flex items-center gap-3">
                                                    <Ticket size={20} className="text-custom-purple" />
                                                    <h4 className="text-xs font-black uppercase tracking-widest text-custom-dark dark:text-custom-cream">{t('promoCodes')}</h4>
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
                                                    <h4 className="text-xs font-black uppercase tracking-widest text-custom-dark dark:text-custom-cream">{t('collaboratesSince')}</h4>
                                                </div>
                                                <p className="text-xl text-center font-black text-custom-dark dark:text-custom-cream uppercase">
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
                                                <div className="text-4xl mt-4 text-center font-black text-custom-dark dark:text-custom-cream">
                                                    {formatPrice(
                                                        cleanAmount(promoterDetails[promoter.id]?.totalOwed || 0, 'usd'),
                                                        'usd'
                                                    )}
                                                </div>
                                            </div>
                                            <div className="flex items-center gap-2 mt-4 text-[10px] font-bold text-custom-dark/40 dark:text-custom-cream/40 uppercase tracking-widest">
                                                <CheckCircle2 size={12} className="text-emerald-500" />
                                                {t('subscriptionCount', { count: promoterDetails[promoter.id]?.plansCount || 0 })}
                                            </div>
                                        </div>

                                        {/* Actions */}
                                        <div className="lg:col-span-12 flex justify-end gap-3 pt-4">
                                            <Button
                                                onClick={() => {
                                                    setSelectedPromoter(promoter);
                                                    setIsFormOpen(true);
                                                }}
                                                variant="outline"
                                                size="md"
                                                icon={<Edit2 size={16} />}
                                            >
                                                {tCommon('edit')}
                                            </Button>
                                            <Button
                                                onClick={() => {
                                                    setPromoterToDelete(promoter);
                                                    setIsDeleteOpen(true);
                                                }}
                                                variant="danger"
                                                size="md"
                                                icon={<Trash2 size={16} />}
                                            >
                                                {tCommon('delete')}
                                            </Button>
                                        </div>
                                    </div>
                                )}
                            </AccordionBody>
                        </Accordion>
                    ))}

                    {initialPromoters.length === 0 && (
                        <div className="bg-slate-50 dark:bg-slate-900/40 rounded-3xl py-32 flex flex-col items-center justify-center text-center px-6">
                            <Search size={48} className="text-custom-dark/10 mb-4" />
                            <h3 className="text-lg font-black text-custom-dark dark:text-custom-cream uppercase tracking-tight">{t('messages.noPromoters')}</h3>
                        </div>
                    )}
                </div>

                {/* Pagination Component */}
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

            <PromoterFormModal
                isOpen={isFormOpen}
                onClose={() => setIsFormOpen(false)}
                onSave={() => {
                    startTransition(() => {
                        if (selectedPromoter) {
                            setSelectedPromoter(prev => prev ? { ...prev, active: !prev.active } : null);
                        }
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
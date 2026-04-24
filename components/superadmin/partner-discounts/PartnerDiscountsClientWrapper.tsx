'use client';

import { useState, useEffect, useTransition } from 'react';
import { useRouter, usePathname, useSearchParams } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { Search, Plus, Edit2, Trash2, Loader2, ExternalLink, Calendar, Lock } from 'lucide-react';
import { PartnerDiscount } from '@/types/templates/dashboard/partner-discounts';
import { ControlBar } from '@/components/common/control-bar';
import { Accordion, AccordionToggle, AccordionBody } from '@/components/common/accordion';
import { Button } from '@/components/common/button';
import DashboardTabHeading from '@/components/common/dashboard-tab-heading';
import { ConfirmationModal } from '@/components/ConfirmationModal';
import { PartnerDiscountFormModal } from '@/components/superadmin/partner-discounts/PartnerDiscountFormModal';
import { Pagination } from '@/components/common/pagination';

export interface PartnerDiscountsClientWrapperProps {
    initialDiscounts: PartnerDiscount[];
    currentPage: number;
    totalPages: number;
    totalItems: number;
    currentLimit: number;
    currentSearch: string;
}

export function PartnerDiscountsClientWrapper({
    initialDiscounts,
    currentPage,
    totalPages,
    totalItems,
    currentLimit,
    currentSearch
}: PartnerDiscountsClientWrapperProps) {
    const router = useRouter();
    const pathname = usePathname();
    const searchParams = useSearchParams();
    const [isPending, startTransition] = useTransition();

    const t = useTranslations('PartnerDiscounts');
    const tCommon = useTranslations('Common');

    const [searchTerm, setSearchTerm] = useState(currentSearch);
    const [expandedId, setExpandedId] = useState<string | null>(null);

    // Modal States
    const [isFormOpen, setIsFormOpen] = useState(false);
    const [editingDiscount, setEditingDiscount] = useState<PartnerDiscount | null>(null);
    const [discountToDelete, setDiscountToDelete] = useState<PartnerDiscount | null>(null);
    const [isDeleting, setIsDeleting] = useState(false);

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

    const handleDelete = async () => {
        if (!discountToDelete) return;
        setIsDeleting(true);
        try {
            const res = await fetch(`/api/superadmin/partner-discounts/${discountToDelete.id}`, {
                method: 'DELETE'
            });
            if (res.ok) {
                setDiscountToDelete(null);
                startTransition(() => {
                    router.refresh();
                });
            }
        } catch (error) {
            console.error(error);
        } finally {
            setIsDeleting(false);
        }
    };

    return (
        <div className="space-y-10 animate-in fade-in duration-700">
            {/* Header */}
            <DashboardTabHeading
                title={t('title')}
                subtitle={t('subtitle')}
                sticky={false}
            >
                <Button
                    variant="primary"
                    size="md"
                    onClick={() => { setEditingDiscount(null); setIsFormOpen(true); }}
                    icon={<Plus size={18} />}
                >
                    {t('createPartnerDiscount')}
                </Button>
            </DashboardTabHeading>

            {/* Controls */}
            <ControlBar
                searchTerm={searchTerm}
                onSearchChange={setSearchTerm}
                searchPlaceholder={tCommon('searchPlaceholder') || tCommon('search')}
                showLabel={tCommon('show') || 'Show'}
                currentLimit={currentLimit}
                onLimitChange={(limit) => updateUrl(1, limit, searchTerm)}
                isPending={isPending}
            />

            {/* List */}
            <div className="bg-white dark:bg-custom-dark p-2 md:p-6 rounded-4xl shadow-sm border border-custom-dark/10 dark:border-custom-cream/10 transition-colors">
                {initialDiscounts.length === 0 ? (
                    <div className="py-20 text-center space-y-4">
                        <div className="w-20 h-20 bg-custom-dark/5 dark:bg-white/5 rounded-3xl flex items-center justify-center mx-auto">
                            <Search className="w-10 h-10 text-custom-dark/20 dark:text-custom-cream/20" />
                        </div>
                        <p className="text-lg font-bold text-custom-dark/40 dark:text-custom-cream/40 italic">
                            {t('noDiscounts')}
                        </p>
                    </div>
                ) : (
                    <div className="space-y-3 mb-6">
                        {initialDiscounts.map((discount) => (
                            <Accordion
                                key={discount.id}
                                isOpen={expandedId === discount.id}
                                onToggle={() => setExpandedId(expandedId === discount.id ? null : discount.id)}
                            >
                                <AccordionToggle>
                                    {/* Offer Section: 8 columns */}
                                    <div className="flex items-center gap-4 md:col-span-8 w-full">
                                        <div className="w-12 h-12 rounded-2xl bg-custom-dark/5 dark:bg-white/10 flex items-center justify-center overflow-hidden shrink-0 border border-custom-dark/10 transition-transform group-hover:scale-105 shadow-inner">
                                            {discount.logo ? (
                                                <img
                                                    src={`/api/partner-discount/image?id=${discount.id}`}
                                                    alt=""
                                                    className="w-full h-full object-contain p-2"
                                                />
                                            ) : (
                                                <Lock className="w-5 h-5 text-custom-dark/20" />
                                            )}
                                        </div>
                                        <div className="flex flex-col min-w-0 flex-1">
                                            <span className="text-sm font-black text-custom-dark dark:text-custom-cream uppercase tracking-tight truncate">
                                                {discount.title}
                                            </span>
                                            <div className="flex items-center gap-2">
                                                <span className={`text-[9px] font-black uppercase px-2 py-0.5 rounded-md tracking-widest ${discount.isActive ? 'bg-green-500/10 text-green-500' : 'bg-red-500/10 text-red-500'}`}>
                                                    {discount.isActive ? t('statusActive') : t('statusInactive')}
                                                </span>
                                                <span className="text-[9px] font-bold text-custom-dark/40 dark:text-custom-cream/40 uppercase tracking-widest">
                                                    ID: {discount.id.substring(0, 8)}
                                                </span>
                                            </div>
                                        </div>
                                    </div>

                                    {/* Info Section: 3 columns */}
                                    <div className="hidden md:flex items-center justify-center md:col-span-3 w-full border-l border-custom-dark/5 dark:border-custom-cream/5 px-2">
                                        <div className="flex flex-col items-center">
                                            <span className="text-[9px] font-black text-custom-dark/30 dark:text-custom-cream/30 uppercase tracking-widest leading-none mb-1">{t('monthsPrefix')}</span>
                                            <span className="text-sm font-black text-custom-purple uppercase tracking-tight whitespace-nowrap">
                                                {discount.requiredMonths} {t('monthsSuffix')}
                                            </span>
                                        </div>
                                    </div>
                                </AccordionToggle>
                                <AccordionBody>
                                    <div className="space-y-6 p-1">
                                        {/* Description: Top full width */}
                                        <div className="space-y-2">
                                            <span className="text-[10px] font-black uppercase text-custom-dark/40 dark:text-custom-cream/40 tracking-widest">Description</span>
                                            <p className="text-sm font-medium text-custom-dark/80 dark:text-custom-cream/80 italic leading-relaxed">
                                                {discount.description || 'No description provided.'}
                                            </p>
                                        </div>

                                        {/* Bottom Row: Info Boxes + Buttons sharing height */}
                                        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 lg:gap-8">
                                            {/* Info Boxes (2/3 width) */}
                                            <div className="lg:col-span-2 grid grid-cols-1 sm:grid-cols-2 gap-4">
                                                <div className="bg-custom-dark/3 dark:bg-white/3 p-4 rounded-2xl border border-custom-dark/5 dark:border-custom-cream/5 transition-colors">
                                                    <span className="text-[9px] font-black uppercase text-custom-dark/30 dark:text-custom-cream/30 tracking-widest block mb-2">Affiliate URL</span>
                                                    <a href={discount.affiliateUrl} target="_blank" className="text-xs font-bold text-custom-purple hover:underline break-all flex items-center gap-2 group/link">
                                                        {discount.affiliateUrl} <ExternalLink size={12} className="transition-transform group-hover/link:translate-x-0.5 group-hover/link:-translate-y-0.5" />
                                                    </a>
                                                </div>
                                                <div className="bg-custom-dark/3 dark:bg-white/3 p-4 rounded-2xl border border-custom-dark/5 dark:border-custom-cream/5 transition-colors">
                                                    <span className="text-[9px] font-black uppercase text-custom-dark/30 dark:text-custom-cream/30 tracking-widest block mb-2">Discount Code</span>
                                                    <span className="text-xs font-black font-mono text-custom-dark dark:text-custom-cream bg-white/50 dark:bg-black/20 px-2 py-1 rounded-md border border-custom-dark/5">
                                                        {discount.discountCode || '—'}
                                                    </span>
                                                </div>
                                            </div>

                                            {/* Buttons (1/3 width) */}
                                            <div className="flex flex-col gap-3 h-full">
                                                <Button
                                                    variant="outline"
                                                    fullWidth
                                                    onClick={() => { setEditingDiscount(discount); setIsFormOpen(true); }}
                                                    className="flex-1 rounded-xl font-black text-xs uppercase tracking-widest border-2"
                                                    icon={<Edit2 size={16} />}
                                                >
                                                    {tCommon('edit') || 'Edit'}
                                                </Button>
                                                <Button
                                                    variant="danger"
                                                    fullWidth
                                                    onClick={() => setDiscountToDelete(discount)}
                                                    className="flex-1 rounded-xl font-black text-xs uppercase tracking-widest border-2"
                                                    icon={<Trash2 size={16} />}
                                                >
                                                    {tCommon('delete') || 'Delete'}
                                                </Button>
                                            </div>
                                        </div>
                                    </div>
                                    <div className="mt-6 pt-4 border-t border-custom-dark/5 dark:border-custom-cream/5 flex justify-between items-center text-[10px] font-bold text-custom-dark/40 dark:text-custom-cream/40 tracking-widest uppercase">
                                        <div className="flex items-center gap-2">
                                            <Calendar size={12} />
                                            Created: {new Date(discount.createdAt).toLocaleDateString()}
                                        </div>
                                    </div>
                                </AccordionBody>
                            </Accordion>
                        ))}
                    </div>
                )}

                <Pagination
                    currentPage={currentPage}
                    totalPages={totalPages}
                    isPending={isPending}
                    showingText={t('showing', {
                        from: Math.min((currentPage - 1) * currentLimit + 1, totalItems),
                        to: Math.min(currentPage * currentLimit, totalItems),
                        total: totalItems
                    })}
                    prevText={t('prev') || tCommon('prev')}
                    nextText={t('next') || tCommon('next')}
                    onPageChange={(page) => updateUrl(page, currentLimit, searchTerm)}
                />
            </div>

            {/* Multi-purpose Form View */}
            <PartnerDiscountFormModal
                isOpen={isFormOpen}
                initialData={editingDiscount}
                onClose={() => setIsFormOpen(false)}
                onSave={() => {
                    setIsFormOpen(false);
                    startTransition(() => {
                        router.refresh();
                    });
                }}
            />

            {/* Confirmation Delete */}
            <ConfirmationModal
                isOpen={!!discountToDelete}
                onClose={() => setDiscountToDelete(null)}
                onConfirm={handleDelete}
                isLoading={isDeleting}
                title={t('deleteDiscountTitle')}
                message={discountToDelete ? t('deleteDiscountConfirm', { title: discountToDelete.title }) : ''}
            />
        </div>
    );
}

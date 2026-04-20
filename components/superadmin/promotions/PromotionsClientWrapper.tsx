'use client';

import React, { useState, useEffect, useTransition } from 'react';
import { useRouter, usePathname, useSearchParams } from 'next/navigation';
import { useTranslations } from 'next-intl';
import {
    Plus,
    Trash2,
    Loader2,
    Calendar,
    Users,
    Ticket,
    Check,
    Copy,
    Tag,
    Edit2,
    Search
} from 'lucide-react';
import { ConfirmationModal } from '@/components/ConfirmationModal';
import { PromotionEditModal } from '@/components/superadmin/promotions/PromotionEditModal'
import { Card, CardHeader, CardBody, CardFooter } from '@/components/common/card';
import { Button } from '@/components/common/button';
import DashboardTabHeading from '@/components/common/dashboard-tab-heading';
import { ControlBar } from '@/components/common/control-bar';
import { Pagination } from '@/components/common/pagination';

interface PromoCode {
    id: string;
    code: string;
    stripePromotionCodeId: string;
    active: boolean;
    expiresAt?: string;
    maxRedemptions?: number;
    firstTimeTransaction: boolean;
    createdAt: string;
    promoter: {
        name: string;
        email: string;
        type: string;
    };
    discountRule: {
        name: string;
        percentOff: number;
        duration: string;
        durationInMonths?: number;
    };
}

function CopyButton({ value }: { value: string }) {
    const [copied, setCopied] = useState(false);

    const handleCopy = (e: React.MouseEvent) => {
        e.preventDefault();
        e.stopPropagation();
        if (!value) return;
        navigator.clipboard.writeText(value);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
    };

    return (
        <button
            onClick={handleCopy}
            className="p-1 px-3 bg-white/10 dark:bg-custom-dark/20 text-custom-dark/40 dark:text-custom-cream/40 backdrop-blur-md rounded-lg flex items-center gap-2 hover:bg-custom-purple hover:text-custom-dark/80 dark:hover:text-custom-cream/80 transition-all text-[10px] font-black uppercase tracking-widest border border-white/20 dark:border-custom-cream/5"
            title="Copy Code"
        >
            {copied ? <Check size={10} /> : <Copy size={10} />}
            {copied ? 'COPIED' : 'COPY'}
        </button>
    );
}

interface PromotionsClientWrapperProps {
    title: string;
    subtitle: string;
    initialPromotions: PromoCode[];
    totalItems: number;
    totalPages: number;
    currentPage: number;
    currentLimit: number;
    currentSearch: string;
}

export function PromotionsClientWrapper({ 
    title, 
    subtitle,
    initialPromotions,
    totalItems,
    totalPages,
    currentPage,
    currentLimit,
    currentSearch,
}: PromotionsClientWrapperProps) {
    const router = useRouter();
    const pathname = usePathname();
    const searchParams = useSearchParams();
    const [isPending, startTransition] = useTransition();

    const t = useTranslations('Promotions');
    const tCommon = useTranslations('Common');
    const tRules = useTranslations('DiscountRules');

    const [searchTerm, setSearchTerm] = useState(currentSearch);
    const [isDeleteOpen, setIsDeleteOpen] = useState(false);
    const [promoToDelete, setPromoToDelete] = useState<PromoCode | null>(null);
    const [isDeleting, setIsDeleting] = useState(false);

    const [isEditOpen, setIsEditOpen] = useState(false);
    const [promoToEdit, setPromoToEdit] = useState<PromoCode | null>(null);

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
        if (!promoToDelete) return;
        setIsDeleting(true);
        try {
            const res = await fetch(`/api/superadmin/promo-codes?id=${promoToDelete.id}`, {
                method: 'DELETE'
            });
            if (res.ok) {
                setIsDeleteOpen(false);
                setPromoToDelete(null);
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
        <div className="space-y-10">
            {/* Page Header */}
            <DashboardTabHeading
                title={title}
                subtitle={subtitle}
                sticky={false}
            >
                <Button
                    href="/dashboard/promotions/new"
                    variant="primary"
                    size="md"
                    icon={<Plus size={16} />}
                >
                    {t('createBtn')}
                </Button>
            </DashboardTabHeading>

            {/* Content Control Bar */}
            <ControlBar
                searchTerm={searchTerm}
                onSearchChange={setSearchTerm}
                searchPlaceholder={t('searchPlaceholder')}
                isPending={isPending}
                currentLimit={currentLimit}
                onLimitChange={(limit) => updateUrl(1, limit, searchTerm)}
                showLabel={tCommon('show')}
            />

            {initialPromotions.length === 0 ? (
                <div className="bg-white/40 dark:bg-custom-dark/40 backdrop-blur-3xl rounded-[3rem] border-2 border-dashed border-custom-dark/10 dark:border-custom-cream/10 py-32 flex flex-col items-center justify-center text-center px-8 animate-in fade-in duration-700">
                    <div className="w-24 h-24 bg-custom-purple/5 rounded-[2.5rem] flex items-center justify-center mb-8 rotate-12">
                        <Ticket size={48} className="text-custom-purple/30 -rotate-12" />
                    </div>
                    <h3 className="text-2xl font-black text-custom-dark dark:text-custom-cream uppercase tracking-tight">{t('messages.noPromotions')}</h3>
                    <p className="max-w-xs text-sm font-medium text-custom-dark/40 dark:text-custom-cream/40 mt-3 italic">Non ci sono ancora codici attivi pertinenti.</p>
                </div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 mb-6 animate-in slide-in-from-bottom-10 duration-700">
                    {initialPromotions.map((p) => (
                        <Card
                            key={p.id}
                            className="relative"
                            hoverable={true}
                        >
                            <CardHeader>
                                <div className="absolute top-6 left-6 z-10">
                                    {p.active ? (
                                        <div className="px-3 py-1 bg-green-500/10 text-green-500 rounded-full flex items-center gap-2 border border-green-500/20">
                                            <div className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse" />
                                            <span className="text-[10px] font-black uppercase tracking-widest leading-none">ACTIVE</span>
                                        </div>
                                    ) : (
                                        <div className="px-3 py-1 bg-red-500/10 text-red-500 rounded-full flex items-center gap-2 border border-red-500/20">
                                            <div className="w-1.5 h-1.5 rounded-full bg-red-500" />
                                            <span className="text-[10px] font-black uppercase tracking-widest leading-none">EXPIRED</span>
                                        </div>
                                    )}
                                </div>

                                {/* Copy Button - TOP RIGHT */}
                                <div className="absolute top-6 right-6 z-10">
                                    <CopyButton value={p.code} />
                                </div>

                                {/* Card Header: PROMO CODE */}
                                <div className="pt-16 pb-0 flex flex-col gap-4">
                                    <div className="flex flex-col gap-1">
                                        <span className="text-[10px] font-black uppercase tracking-widest text-custom-dark/30 dark:text-custom-cream/30">PROMO CODE</span>
                                        <h2 className="text-4xl font-black text-custom-dark dark:text-custom-cream underline decoration-custom-purple/20 decoration-4 underline-offset-8 tracking-tight break-all">{p.code}</h2>
                                    </div>
                                </div>
                            </CardHeader>
                            <CardBody>
                                {/* Card Body: Details */}
                                <div className="flex flex-col gap-6 flex-1">
                                    <div className="h-0.5 w-full" />

                                    {/* Info Grid */}
                                    <div className="grid grid-cols-1 gap-5">
                                        {/* Promoter */}
                                        <div className="flex items-center gap-4 group/item">
                                            <div className="w-12 h-12 rounded-2xl bg-custom-purple/5 flex items-center justify-center text-custom-purple group-hover/item:scale-110 transition-transform duration-300">
                                                <Users size={20} />
                                            </div>
                                            <div className="flex flex-col">
                                                <span className="text-[9px] font-black uppercase tracking-widest text-custom-dark/30">{t('table.promoter')}</span>
                                                <span className="font-bold text-sm text-custom-dark dark:text-custom-cream truncate max-w-[150px]">{p.promoter.name}</span>
                                            </div>
                                        </div>

                                        {/* Rule */}
                                        <div className="flex items-center gap-4 group/item">
                                            <div className="w-12 h-12 rounded-2xl bg-custom-purple/5 flex items-center justify-center text-custom-purple group-hover/item:scale-110 transition-transform duration-300">
                                                <Tag size={20} />
                                            </div>
                                            <div className="flex flex-col">
                                                <span className="text-[9px] font-black uppercase tracking-widest text-custom-dark/30">{t('table.rule')}</span>
                                                <span className="font-bold text-sm text-custom-dark dark:text-custom-cream">
                                                    {p.discountRule.percentOff}% {p.discountRule.duration === 'REPEATING' ? tRules('durations.REPEATING', { months: p.discountRule.durationInMonths || 0 }) : tRules(`durations.${p.discountRule.duration}`)}
                                                </span>
                                            </div>
                                        </div>

                                        {/* Expiry */}
                                        <div className="flex items-center gap-4 group/item">
                                            <div className="w-12 h-12 rounded-2xl bg-custom-purple/5 flex items-center justify-center text-custom-purple group-hover/item:scale-110 transition-transform duration-300">
                                                <Calendar size={20} />
                                            </div>
                                            <div className="flex flex-col">
                                                <span className="text-[9px] font-black uppercase tracking-widest text-custom-dark/30">{t('table.expires')}</span>
                                                <span className="font-bold text-sm text-custom-dark dark:text-custom-cream">
                                                    {p.expiresAt ? new Date(p.expiresAt).toLocaleDateString() : 'NO EXPIRY'}
                                                </span>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </CardBody>

                            <CardFooter>
                                {/* Card Footer: Actions */}
                                <div className="flex items-center justify-between gap-2">
                                    <div className="flex flex-col min-w-0">
                                        <span className="text-[8px] font-black uppercase tracking-widest text-custom-dark/30">CREATED</span>
                                        <span className="text-[10px] font-bold text-custom-dark/60 truncate">{new Date(p.createdAt).toLocaleDateString()}</span>
                                    </div>

                                    <div className="flex items-center gap-2 shrink-0">
                                        <Button
                                            onClick={() => {
                                                setPromoToEdit(p);
                                                setIsEditOpen(true);
                                            }}
                                            variant="outline"
                                            size="xs"
                                            icon={<Edit2 size={16} />}
                                        ></Button>
                                        <Button
                                            onClick={() => {
                                                setPromoToDelete(p);
                                                setIsDeleteOpen(true);
                                            }}
                                            variant="danger"
                                            size="xs"
                                            icon={<Trash2 size={16} />}
                                        >
                                        </Button>
                                    </div>
                                </div>

                                {/* Background Glow */}
                                <div className="absolute -bottom-20 -right-20 w-40 h-40 bg-custom-purple/5 rounded-full blur-3xl group-hover:bg-custom-purple/20 transition-all duration-700" />
                            </CardFooter>
                        </Card>
                    ))}
                </div>
            )}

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
                prevText={tCommon('prev')}
                nextText={tCommon('next')}
                onPageChange={(page) => updateUrl(page, currentLimit, searchTerm)}
            />

            <PromotionEditModal
                isOpen={isEditOpen}
                onClose={() => setIsEditOpen(false)}
                onSave={() => {
                    startTransition(() => {
                        router.refresh();
                    });
                }}
                promo={promoToEdit}
            />

            <ConfirmationModal
                isOpen={isDeleteOpen}
                onClose={() => setIsDeleteOpen(false)}
                onConfirm={handleDelete}
                isLoading={isDeleting}
                title={t('messages.deleteConfirm')}
                message={promoToDelete ? `${promoToDelete.code} (${promoToDelete.promoter.name})` : ''}
            />
        </div>
    );
}

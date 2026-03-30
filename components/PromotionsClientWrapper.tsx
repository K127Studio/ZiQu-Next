'use client';

import React, { useState, useEffect } from 'react';
import { useTranslations } from 'next-intl';
import { 
    Plus, 
    Search, 
    Trash2, 
    CheckCircle2, 
    XCircle,
    Loader2,
    Calendar,
    Users,
    Ticket,
    Check,
    Copy,
    Tag,
    ChevronRight,
    MousePointer2,
    Edit2
} from 'lucide-react';
import { Link } from '@/lib/navigation';
import { ConfirmationModal } from './ConfirmationModal';
import { PromoCodeEditModal } from './PromoCodeEditModal';
import { cn } from '@/lib/utils';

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
}

export function PromotionsClientWrapper({ title, subtitle }: PromotionsClientWrapperProps) {
    const t = useTranslations('Promotions');
    const tCommon = useTranslations('Common');
    const tRules = useTranslations('DiscountRules');

    const [promotions, setPromotions] = useState<PromoCode[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [searchQuery, setSearchQuery] = useState('');
    const [isDeleteOpen, setIsDeleteOpen] = useState(false);
    const [promoToDelete, setPromoToDelete] = useState<PromoCode | null>(null);
    const [isDeleting, setIsDeleting] = useState(false);
    
    const [isEditOpen, setIsEditOpen] = useState(false);
    const [promoToEdit, setPromoToEdit] = useState<PromoCode | null>(null);

    const fetchPromotions = async () => {
        setIsLoading(true);
        try {
            const res = await fetch(`/api/superuser/promo-codes?q=${encodeURIComponent(searchQuery)}`);
            if (res.ok) {
                setPromotions(await res.json());
            }
        } catch (error) {
            console.error(error);
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => {
        const timer = setTimeout(fetchPromotions, 300);
        return () => clearTimeout(timer);
    }, [searchQuery]);

    const handleDelete = async () => {
        if (!promoToDelete) return;
        setIsDeleting(true);
        try {
            const res = await fetch(`/api/superuser/promo-codes?id=${promoToDelete.id}`, {
                method: 'DELETE'
            });
            if (res.ok) {
                fetchPromotions();
                setIsDeleteOpen(false);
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
            <div className="flex justify-between items-end">
                <div>
                    <h1 className="text-3xl font-black text-custom-dark dark:text-white uppercase transition-colors tracking-tight">
                        {title}
                    </h1>
                    <p className="text-custom-dark/60 dark:text-custom-cream/60 font-medium italic transition-colors">
                        {subtitle}
                    </p>
                </div>
                <Link
                    href="/dashboard/promotions/new"
                    className="bg-custom-purple text-white px-6 py-3 rounded-lg font-black uppercase text-xs tracking-widest hover:bg-custom-cyan transition-all shadow-lg active:scale-95 flex items-center gap-2"
                >
                    <Plus size={16} /> {t('createBtn')}
                </Link>
            </div>

            {/* Control Bar */}
            <div className="flex flex-col md:flex-row gap-6 items-center justify-between">
                <div className="relative w-full max-w-md group">
                    <Search className="absolute left-6 top-1/2 -translate-y-1/2 text-custom-dark/30 dark:text-custom-cream/40 group-focus-within:text-custom-purple transition-all duration-300 z-10" size={20} />
                    <input
                        type="text"
                        placeholder={t('searchPlaceholder')}
                        value={searchQuery}
                        onChange={e => setSearchQuery(e.target.value)}
                        className="w-full bg-white/40 dark:bg-custom-dark/40 backdrop-blur-3xl border border-custom-dark/5 dark:border-custom-cream/5 rounded-2xl pl-16 pr-8 py-4 font-bold text-base text-custom-dark dark:text-white outline-none focus:ring-4 focus:ring-custom-purple/10 transition-all shadow-xl shadow-custom-dark/5"
                    />
                </div>
            </div>

            {isLoading ? (
                <div className="flex flex-col items-center justify-center py-32 gap-6">
                    <div className="relative">
                        <div className="w-16 h-16 border-4 border-custom-purple/20 rounded-full animate-ping" />
                        <Loader2 size={40} className="absolute inset-0 m-auto animate-spin text-custom-purple" />
                    </div>
                    <p className="text-[10px] font-black uppercase tracking-[0.3em] text-custom-dark/40 dark:text-custom-cream/30">
                        {tCommon('loading')}
                    </p>
                </div>
            ) : promotions.length === 0 ? (
                <div className="bg-white/40 dark:bg-custom-dark/40 backdrop-blur-3xl rounded-[3rem] border-2 border-dashed border-custom-dark/10 dark:border-custom-cream/10 py-32 flex flex-col items-center justify-center text-center px-8 animate-in fade-in duration-700">
                    <div className="w-24 h-24 bg-custom-purple/5 rounded-[2.5rem] flex items-center justify-center mb-8 rotate-12">
                        <Ticket size={48} className="text-custom-purple/30 -rotate-12" />
                    </div>
                    <h3 className="text-2xl font-black text-custom-dark dark:text-white uppercase tracking-tight">{t('messages.noPromotions')}</h3>
                    <p className="max-w-xs text-sm font-medium text-custom-dark/40 dark:text-custom-cream/40 mt-3 italic">Non ci sono ancora codici attivi. Clicca su "Nuova Promozione" per iniziare.</p>
                </div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 animate-in slide-in-from-bottom-10 duration-700">
                    {promotions.map((p) => (
                        <div 
                            key={p.id} 
                            className="group relative flex flex-col bg-white/70 dark:bg-custom-dark/70 backdrop-blur-3xl rounded-2xl border border-white/20 dark:border-custom-cream/10 overflow-hidden hover:shadow-2xl hover:shadow-custom-purple/10 transition-all duration-500 hover:-translate-y-2"
                        >
                            {/* Card Status Indicator - TOP LEFT */}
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
                            <div className="p-8 pt-16 pb-0 flex flex-col gap-4">
                                <div className="flex flex-col gap-1">
                                    <span className="text-[10px] font-black uppercase tracking-widest text-custom-dark/30 dark:text-custom-cream/30">PROMO CODE</span>
                                    <h2 className="text-4xl font-black text-custom-dark dark:text-white underline decoration-custom-purple/20 decoration-4 underline-offset-8 tracking-tight break-all">{p.code}</h2>
                                </div>
                            </div>

                            {/* Card Body: Details */}
                            <div className="p-8 flex flex-col gap-6 flex-1">
                                <div className="h-0.5 w-full bg-custom-dark/5 dark:bg-custom-cream/5 rounded-full" />
                                
                                {/* Info Grid */}
                                <div className="grid grid-cols-1 gap-5">
                                    {/* Promoter */}
                                    <div className="flex items-center gap-4 group/item">
                                        <div className="w-12 h-12 rounded-2xl bg-custom-purple/5 flex items-center justify-center text-custom-purple group-hover/item:scale-110 transition-transform duration-300">
                                            <Users size={20} />
                                        </div>
                                        <div className="flex flex-col">
                                            <span className="text-[9px] font-black uppercase tracking-widest text-custom-dark/30">{t('table.promoter')}</span>
                                            <span className="font-bold text-sm text-custom-dark dark:text-white truncate max-w-[150px]">{p.promoter.name}</span>
                                        </div>
                                    </div>

                                    {/* Rule */}
                                    <div className="flex items-center gap-4 group/item">
                                        <div className="w-12 h-12 rounded-2xl bg-custom-purple/5 flex items-center justify-center text-custom-purple group-hover/item:scale-110 transition-transform duration-300">
                                            <Tag size={20} />
                                        </div>
                                        <div className="flex flex-col">
                                            <span className="text-[9px] font-black uppercase tracking-widest text-custom-dark/30">{t('table.rule')}</span>
                                            <span className="font-bold text-sm text-custom-dark dark:text-white">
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
                                            <span className="font-bold text-sm text-custom-dark dark:text-white">
                                                {p.expiresAt ? new Date(p.expiresAt).toLocaleDateString() : 'NO EXPIRY'}
                                            </span>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {/* Card Footer: Actions */}
                            <div className="p-6 py-4 bg-custom-dark/3 dark:bg-custom-cream/3 flex items-center justify-between border-t border-custom-dark/5 dark:border-custom-cream/5 gap-2">
                                <div className="flex flex-col min-w-0">
                                    <span className="text-[8px] font-black uppercase tracking-widest text-custom-dark/30">CREATED</span>
                                    <span className="text-[10px] font-bold text-custom-dark/60 truncate">{new Date(p.createdAt).toLocaleDateString()}</span>
                                </div>
                                
                                <div className="flex items-center gap-2 shrink-0">
                                    <button
                                        onClick={() => {
                                            setPromoToEdit(p);
                                            setIsEditOpen(true);
                                        }}
                                        className="p-2.5 rounded-xl bg-white dark:bg-custom-dark/50 border border-custom-dark/10 dark:border-custom-cream/10 text-custom-purple hover:bg-custom-purple hover:text-white transition-all shadow-sm"
                                        title={tCommon('edit')}
                                    >
                                        <Edit2 size={16} />
                                    </button>
                                    <button
                                        onClick={() => {
                                            setPromoToDelete(p);
                                            setIsDeleteOpen(true);
                                        }}
                                        className="p-2.5 rounded-xl bg-white dark:bg-custom-dark/50 border border-custom-dark/10 dark:border-custom-cream/10 text-red-500 hover:bg-red-500 hover:text-white transition-all shadow-sm"
                                        title={tCommon('delete')}
                                    >
                                        <Trash2 size={16} />
                                    </button>
                                </div>
                            </div>

                            {/* Background Glow */}
                            <div className="absolute -bottom-20 -right-20 w-40 h-40 bg-custom-purple/5 rounded-full blur-3xl group-hover:bg-custom-purple/20 transition-all duration-700" />
                        </div>
                    ))}
                </div>
            )}

            <PromoCodeEditModal
                isOpen={isEditOpen}
                onClose={() => setIsEditOpen(false)}
                onSave={fetchPromotions}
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

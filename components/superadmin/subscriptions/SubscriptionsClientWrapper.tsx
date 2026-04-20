'use client';

import React, { useState, useEffect, useTransition } from 'react';
import { useRouter, usePathname, useSearchParams } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { Plus, Edit2, CheckCircle2, XCircle } from "lucide-react";
import DashboardTabHeading from "@/components/common/dashboard-tab-heading";
import DeleteSubscriptionButton from "@/components/superadmin/subscriptions/DeleteSubscriptionButton";
import { getCurrencySymbol } from "@/lib/currencies";
import { Card, CardHeader, CardBody, CardFooter } from "@/components/common/card";
import { Button } from "@/components/common/button";
import { ControlBar } from '@/components/common/control-bar';
import { Pagination } from '@/components/common/pagination';

interface StripePrice {
    label: string;
    amount: number;
    currency: string;
}

interface SubscriptionPlan {
    id: string;
    name: string;
    maxQuizzes: number | null;
    maxSessionsPerMonth: number | null;
    hasAiAssistant: boolean;
    stripePrices: StripePrice[];
}

interface SubscriptionsClientWrapperProps {
    initialSubscriptions: SubscriptionPlan[];
    totalItems: number;
    totalPages: number;
    currentPage: number;
    currentLimit: number;
    currentSearch: string;
    locale: string;
}

function FeatureRow({ label, value }: { label: string, value: string }) {
    return (
        <div className="flex items-center justify-between text-sm">
            <span className="font-bold text-custom-dark/60 dark:text-custom-cream/60">{label}</span>
            <span className="font-black text-custom-dark dark:text-custom-cream bg-custom-dark/5 dark:bg-custom-cream/5 px-3 py-1 rounded-lg text-xs uppercase tracking-widest">
                {value}
            </span>
        </div>
    );
}

export function SubscriptionsClientWrapper({
    initialSubscriptions,
    totalItems,
    totalPages,
    currentPage,
    currentLimit,
    currentSearch,
    locale
}: SubscriptionsClientWrapperProps) {
    const router = useRouter();
    const pathname = usePathname();
    const searchParams = useSearchParams();
    const [isPending, startTransition] = useTransition();

    const t = useTranslations('SuperAdmin');
    const tCommon = useTranslations('Common');

    const [searchTerm, setSearchTerm] = useState(currentSearch);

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

    return (
        <div className="space-y-10">
            <DashboardTabHeading
                title={t('subscriptionsTitle')}
                subtitle={t('subscriptionsSubtitle')}
                sticky={false}
            >
                <Button
                    href={`/dashboard/subscriptions/create`}
                    icon={<Plus size={16} />}
                    variant="primary"
                    size="md"
                >
                    {t('createPlan')}
                </Button>
            </DashboardTabHeading>

            {/* Content Control Bar */}
            <ControlBar
                searchTerm={searchTerm}
                onSearchChange={setSearchTerm}
                searchPlaceholder={tCommon('searchPlaceholder') || 'Search...'}
                isPending={isPending}
                currentLimit={currentLimit}
                onLimitChange={(limit) => updateUrl(1, limit, searchTerm)}
                showLabel={tCommon('show')}
            />

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-6">
                {initialSubscriptions.map((plan) => {
                    const hasStripe = plan.stripePrices.length > 0;
                    return (
                        <Card key={plan.id}>
                            <CardHeader>
                                <div className="flex justify-between items-start">
                                    <div>
                                        <h3 className="text-2xl font-black uppercase tracking-tight text-custom-dark dark:text-custom-cream mb-2">{plan.name}</h3>
                                        {hasStripe && (
                                            <p className="text-[10px] font-bold text-emerald-500 uppercase tracking-widest">
                                                {t('activeInStripe')}
                                            </p>
                                        )}
                                    </div>
                                    <div className="flex items-center gap-2">
                                        <Button
                                            href={`/dashboard/subscriptions/edit/${plan.id}`}
                                            icon={<Edit2 size={16} />}
                                            variant="outline"
                                            size="xs"
                                        ></Button>
                                        <DeleteSubscriptionButton id={plan.id} />
                                    </div>
                                </div>
                            </CardHeader>

                            <CardBody>
                                <div className="grid grid-cols-1 gap-2">
                                    {plan.stripePrices.map((price) => (
                                        <div
                                            key={price.label}
                                            className="flex flex-col items-center bg-custom-purple/5 dark:bg-custom-purple/10 border border-custom-purple/20 rounded-2xl py-3 px-2 text-center"
                                        >
                                            <span className="text-[10px] font-bold uppercase tracking-widest text-custom-dark/50 dark:text-custom-cream/50 mb-1">{price.label}</span>
                                            <span className="text-lg font-black text-custom-purple">
                                                {getCurrencySymbol(price.currency)}{price.amount.toFixed(2)}
                                            </span>
                                        </div>
                                    ))}
                                </div>
                            </CardBody>
                            <CardFooter>
                                <div className="space-y-4 flex-1">
                                    <FeatureRow
                                        label={t('maxQuizzes')}
                                        value={plan.maxQuizzes === null ? t('unlimited') : plan.maxQuizzes.toString()}
                                    />
                                    <FeatureRow
                                        label={t('maxSessions')}
                                        value={plan.maxSessionsPerMonth === null ? t('unlimited') : plan.maxSessionsPerMonth.toString()}
                                    />
                                    <div className="flex items-center gap-3 text-sm font-bold text-custom-dark/80 dark:text-custom-cream/80">
                                        {plan.hasAiAssistant ?
                                            <CheckCircle2 size={18} className="text-emerald-500" /> :
                                            <XCircle size={18} className="text-slate-300 dark:text-slate-600" />
                                        }
                                        {t('aiAssistant')}
                                    </div>
                                </div>
                            </CardFooter>
                        </Card>
                    );
                })}
            </div>

            {initialSubscriptions.length === 0 && (
                <div className="text-center py-20 bg-white/50 dark:bg-custom-dark/50 rounded-4xl border border-dashed border-custom-dark/20 dark:border-custom-cream/20 font-medium">
                    {t('noPlans')}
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
        </div>
    );
}

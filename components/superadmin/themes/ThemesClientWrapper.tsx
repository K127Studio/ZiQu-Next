'use client';

import React, { useState, useEffect, useTransition } from 'react';
import { useRouter, usePathname, useSearchParams } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { Plus, Edit2 } from "lucide-react";
import DashboardTabHeading from "@/components/common/dashboard-tab-heading";
import DeleteThemeButton from "@/components/superadmin/themes/DeleteThemeButton";
import { Card, CardBody, CardFooter } from "@/components/common/card";
import { Button } from "@/components/common/button";
import { ControlBar } from '@/components/common/control-bar';
import { Pagination } from '@/components/common/pagination';

interface Theme {
    id: string;
    name: string;
    primaryColor: string | null;
    secondaryColor: string | null;
    createdAt: Date;
    hasBgImage: boolean;
    isVideo: boolean;
}

interface ThemesClientWrapperProps {
    initialThemes: Theme[];
    totalItems: number;
    totalPages: number;
    currentPage: number;
    currentLimit: number;
    currentSearch: string;
}

export function ThemesClientWrapper({
    initialThemes,
    totalItems,
    totalPages,
    currentPage,
    currentLimit,
    currentSearch
}: ThemesClientWrapperProps) {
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
        <div className="space-y-8">
            <DashboardTabHeading
                title={t('themesTitle')}
                subtitle={t('themesSubtitle')}
                sticky={false}
            >
                <Button
                    href={`/dashboard/themes/create`}
                    icon={<Plus size={16} />}
                    variant="primary"
                    size="md"
                >
                    {t('createTheme')}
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
                {initialThemes.map((theme) => (
                    <Card key={theme.id}>
                        <CardBody className="p-0">
                            <div
                                className="h-32 w-full relative overflow-hidden"
                                style={{
                                    backgroundColor: theme.primaryColor || '#c27aff',
                                    backgroundImage: (theme.hasBgImage && !theme.isVideo) ? `url(/api/theme/media?type=bgImage&themeId=${theme.id})` : 'none',
                                    backgroundSize: 'cover',
                                    backgroundPosition: 'center'
                                }}
                            >
                                {theme.hasBgImage && theme.isVideo && (
                                    <video
                                        src={`/api/theme/media?type=bgImage&themeId=${theme.id}`}
                                        muted
                                        playsInline
                                        preload="metadata"
                                        className="absolute inset-0 w-full h-full object-cover"
                                    />
                                )}
                                <div className="absolute inset-0 bg-linear-to-t from-black/60 to-transparent" />
                                <div className="absolute bottom-4 left-6">
                                    <h3 className="text-white text-2xl font-black uppercase tracking-tight">
                                        {theme.name}
                                    </h3>
                                </div>
                            </div>
                            <div className="px-6 py-4 space-y-4">
                                <div className="flex justify-between items-center text-xs uppercase font-black tracking-widest text-custom-dark/40 dark:text-custom-cream/40">
                                    <span>{t('primary')}</span>
                                    <div className="flex items-center gap-2">
                                        <span className="w-4 h-4 rounded-full border border-custom-dark/10 shadow-inner" style={{ backgroundColor: theme.primaryColor || '#ccc' }}></span>
                                        {theme.primaryColor}
                                    </div>
                                </div>
                                <div className="flex justify-between items-center text-xs uppercase font-black tracking-widest text-custom-dark/40 dark:text-custom-cream/40">
                                    <span>{t('secondary')}</span>
                                    <div className="flex items-center gap-2">
                                        <span className="w-4 h-4 rounded-full border border-custom-dark/10 shadow-inner" style={{ backgroundColor: theme.secondaryColor || '#ccc' }}></span>
                                        {theme.secondaryColor}
                                    </div>
                                </div>
                            </div>
                        </CardBody>
                        <CardFooter>
                            <div className="flex justify-end items-center">
                                <div className="flex items-center gap-2">
                                    <Button
                                        href={`/dashboard/themes/edit/${theme.id}`}
                                        icon={<Edit2 size={16} />}
                                        variant="outline"
                                        size="xs"
                                    ></Button>
                                    <DeleteThemeButton id={theme.id} />
                                </div>
                            </div>
                        </CardFooter>
                    </Card>
                ))}
            </div>

            {initialThemes.length === 0 && (
                <div className="text-center py-20 bg-white/50 dark:bg-custom-dark/50 rounded-4xl border border-dashed border-custom-dark/20 dark:border-custom-cream/20 font-medium">
                    {t('noThemes')}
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

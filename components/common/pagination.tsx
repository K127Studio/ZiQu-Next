'use client';

import React from 'react';

interface PaginationProps {
    currentPage: number;
    totalPages: number;
    isPending?: boolean;
    showingText: string;
    prevText: string;
    nextText: string;
    onPageChange: (newPage: number) => void;
}

export function Pagination({
    currentPage,
    totalPages,
    isPending = false,
    showingText,
    prevText,
    nextText,
    onPageChange
}: PaginationProps) {
    if (totalPages <= 1) return null;

    return (
        <div className="mt-8 flex items-center justify-between border-t border-custom-dark/10 dark:border-custom-cream/10 pt-6">
            <div className="text-xs font-bold text-custom-dark/40 dark:text-custom-cream/40">
                {showingText}
            </div>
            <div className="flex gap-2">
                <button
                    onClick={() => onPageChange(currentPage - 1)}
                    disabled={currentPage === 1 || isPending}
                    className="px-4 py-2 rounded-xl bg-custom-dark/5 dark:bg-custom-cream/5 text-custom-dark dark:text-custom-cream font-bold text-xs uppercase tracking-widest hover:bg-custom-dark/10 dark:hover:bg-custom-cream/10 disabled:opacity-50 transition-all"
                >
                    {prevText}
                </button>
                <button
                    onClick={() => onPageChange(currentPage + 1)}
                    disabled={currentPage === totalPages || isPending}
                    className="px-4 py-2 rounded-xl bg-custom-dark/5 dark:bg-custom-cream/5 text-custom-dark dark:text-custom-cream font-bold text-xs uppercase tracking-widest hover:bg-custom-dark/10 dark:hover:bg-custom-cream/10 disabled:opacity-50 transition-all"
                >
                    {nextText}
                </button>
            </div>
        </div>
    );
}
'use client';

import React from 'react';
import { Loader2 } from 'lucide-react';
import { Select, SelectOption } from './select';
import SearchBar from './search-bar'; // Importazione di default

interface ControlBarProps {
    searchTerm: string;
    onSearchChange: (value: string) => void;
    searchPlaceholder: string;
    isPending?: boolean;
    currentLimit: number;
    onLimitChange: (limit: number) => void;
    showLabel: string;
}

export function ControlBar({
    searchTerm,
    onSearchChange,
    searchPlaceholder,
    isPending = false,
    currentLimit,
    onLimitChange,
    showLabel
}: ControlBarProps) {
    return (
        <div className="flex flex-col md:flex-row justify-between items-center gap-4 shadow-sm transition-colors">
            <div className="relative w-full md:w-96 flex items-center">
                <SearchBar
                    value={searchTerm}
                    // LA CORREZIONE È QUI: Prendiamo l'evento standard e passiamo solo la stringa alla tua funzione
                    onChange={(e: React.ChangeEvent<HTMLInputElement>) => onSearchChange(e.target.value)}
                    placeholder={searchPlaceholder}
                    containerClassName="w-full max-w-none m-0" // Rimuoviamo il limite di larghezza per adattarlo a questo container
                />

                {/* Posizioniamo il Loader sopra il SearchBar se isPending è true */}
                {isPending && (
                    <div className="absolute right-6 top-1/2 -translate-y-1/2 z-20 pointer-events-none">
                        <Loader2 className="text-custom-purple animate-spin" size={16} />
                    </div>
                )}
            </div>

            <div className="flex items-center gap-4 w-full md:w-auto">
                <span className="text-xs font-bold uppercase tracking-widest text-custom-dark/40 dark:text-custom-cream/40 whitespace-nowrap">
                    {showLabel}
                </span>
                <Select
                    value={currentLimit.toString()}
                    onChange={(val) => onLimitChange(Number(val))}
                    size='sm'
                    fullWidth={false}
                >
                    <SelectOption value="12">12</SelectOption>
                    <SelectOption value="24">24</SelectOption>
                    <SelectOption value="48">48</SelectOption>
                </Select>
            </div>
        </div>
    );
}
"use client";

import React from 'react';
import { AlertTriangle, Loader2 } from 'lucide-react';
import { BaseModal } from './BaseModal';
import { cn } from '@/lib/utils';

interface ConfirmationModalProps {
    isOpen: boolean;
    onClose: () => void;
    onConfirm: () => void;
    title: string;
    message: string;
    confirmLabel?: string;
    cancelLabel?: string;
    loadingLabel?: string;
    isLoading?: boolean;
    variant?: 'danger' | 'info' | 'warning';
}

export function ConfirmationModal({
    isOpen,
    onClose,
    onConfirm,
    title,
    message,
    confirmLabel = "Confirm",
    cancelLabel = "Cancel",
    loadingLabel = "Processing...",
    isLoading = false,
    variant = 'danger'
}: ConfirmationModalProps) {
    const isDanger = variant === 'danger';

    return (
        <BaseModal
            isOpen={isOpen}
            onClose={onClose}
            maxWidth="max-w-md"
            preventClickOutside={isLoading}
        >
            <div className="flex flex-col items-center text-center">
                <div className={cn(
                    "w-16 h-16 rounded-2xl flex items-center justify-center mb-6 animate-bounce",
                    isDanger ? "bg-red-500/10 text-red-500" : "bg-custom-purple/10 text-custom-purple"
                )}>
                    <AlertTriangle size={32} />
                </div>

                <h2 className="text-2xl font-black text-custom-dark dark:text-white uppercase mb-3 px-4">
                    {title}
                </h2>
                
                <p className="text-sm font-bold text-custom-dark/60 dark:text-custom-cream/60 mb-8 leading-relaxed">
                    {message}
                </p>

                <div className="flex flex-col w-full gap-3 mt-2">
                    <button
                        onClick={onConfirm}
                        disabled={isLoading}
                        className={cn(
                            "w-full px-8 py-4 rounded-2xl font-black uppercase tracking-widest text-xs active:scale-95 transition-all shadow-lg flex items-center justify-center gap-2",
                            isDanger 
                                ? "bg-red-500 text-white hover:bg-red-600 shadow-red-500/20" 
                                : "bg-custom-purple text-white hover:bg-custom-purple/90 shadow-custom-purple/20"
                        )}
                    >
                        {isLoading ? <Loader2 size={16} className="animate-spin" /> : null}
                        {isLoading ? loadingLabel : confirmLabel}
                    </button>
                    
                    <button
                        onClick={onClose}
                        disabled={isLoading}
                        className="w-full bg-custom-dark/5 dark:bg-custom-cream/5 text-custom-dark/60 dark:text-custom-cream/60 px-8 py-4 rounded-2xl font-black uppercase tracking-widest text-xs hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors disabled:opacity-50"
                    >
                        {cancelLabel}
                    </button>
                </div>
            </div>
        </BaseModal>
    );
}

export default ConfirmationModal;

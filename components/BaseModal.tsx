"use client";

import React from 'react';
import { X } from 'lucide-react';
import { cn } from '@/lib/utils';

interface BaseModalProps {
    isOpen: boolean;
    onClose: () => void;
    title?: string;
    subtitle?: string;
    children: React.ReactNode;
    footer?: React.ReactNode;
    maxWidth?: string;
    showCloseButton?: boolean;
    preventClickOutside?: boolean;
    className?: string;
}

export function BaseModal({
    isOpen,
    onClose,
    title,
    subtitle,
    children,
    footer,
    maxWidth = "max-w-md",
    showCloseButton = true,
    preventClickOutside = false,
    className
}: BaseModalProps) {
    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 overflow-y-auto">
            {/* Backdrop */}
            <div 
                className="fixed inset-0 bg-custom-dark/60 backdrop-blur-md animate-in fade-in duration-300" 
                onClick={!preventClickOutside ? onClose : undefined} 
            />
            
            {/* Modal Container */}
            <div className={cn(
                "relative w-full bg-white dark:bg-custom-dark rounded-[2.5rem] shadow-2xl border border-custom-dark/10 dark:border-custom-cream/10 animate-in zoom-in-95 duration-200 overflow-hidden flex flex-col",
                maxWidth,
                className
            )}>
                {showCloseButton && (
                    <button 
                        onClick={onClose}
                        className="absolute top-6 right-6 p-2 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 transition-colors z-10"
                    >
                        <X size={20} />
                    </button>
                )}

                <div className="p-8 flex-1">
                    {(title || subtitle) && (
                        <div className="mb-6 pr-8">
                            {title && (
                                <h2 className="text-2xl font-black text-custom-dark dark:text-white uppercase tracking-tight">
                                    {title}
                                </h2>
                            )}
                            {subtitle && (
                                <p className="text-sm font-bold text-custom-dark/60 dark:text-custom-cream/60 mt-1">
                                    {subtitle}
                                </p>
                            )}
                        </div>
                    )}

                    <div className="relative">
                        {children}
                    </div>
                </div>

                {footer && (
                    <div className="p-8 pt-0 border-t border-transparent">
                        {footer}
                    </div>
                )}
            </div>
        </div>
    );
}

export default BaseModal;

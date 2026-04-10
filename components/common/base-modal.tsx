"use client";

import React from 'react';
import { X } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from './button';
import Portal from './portal';

// ==========================================
// 1. BASE MODAL (Contenitore principale)
// ==========================================
interface BaseModalProps {
    isOpen: boolean;
    onClose: () => void;
    children?: React.ReactNode;
    maxWidth?: string;
    showCloseButton?: boolean;
    preventClickOutside?: boolean;
    className?: string;
}

export function BaseModal({
    isOpen,
    onClose,
    children,
    maxWidth = "max-w-md",
    showCloseButton = true,
    preventClickOutside = false,
    className
}: BaseModalProps) {
    if (!isOpen) return null;

    return (
        <Portal>
            <div className="fixed inset-0 z-999 flex items-center justify-center p-4 sm:p-6 overflow-hidden">
                {/* Backdrop */}
                <div
                    className="fixed inset-0 bg-custom-dark/80 backdrop-blur-md animate-in fade-in duration-300"
                    onClick={!preventClickOutside ? onClose : undefined}
                />

                {/* Modal Container */}
                <div className={cn(
                    "relative w-full max-h-[90vh] bg-white dark:bg-custom-dark rounded-[2.5rem] shadow-2xl border border-custom-dark/10 dark:border-custom-cream/10 animate-in zoom-in-95 duration-200 flex flex-col overflow-hidden",
                    maxWidth,
                    className
                )}>
                    {showCloseButton && (
                        <Button
                            onClick={onClose}
                            variant="danger"
                            size="xs"
                            icon={<X size={20} />}
                            className="absolute top-6 right-6 p-2 z-10"
                        />
                    )}

                    {children}
                </div>
            </div>
        </Portal>
    );
}

// ==========================================
// 2. BASE MODAL HEADER
// ==========================================
interface BaseModalHeaderProps {
    title?: string;
    subtitle?: string;
    children?: React.ReactNode;
    className?: string;
}

export function BaseModalHeader({ title, subtitle, children, className }: BaseModalHeaderProps) {
    return (
        <div className={cn("px-8 pt-8 pb-6 pr-16 shrink-0", className)}>
            {title && (
                <h2 className="text-2xl font-black text-custom-dark dark:text-custom-cream uppercase tracking-tight">
                    {title}
                </h2>
            )}
            {subtitle && (
                <p className="text-sm font-bold text-custom-dark/60 dark:text-custom-cream/60 mt-1">
                    {subtitle}
                </p>
            )}
            {children}
        </div>
    );
}

// ==========================================
// 3. BASE MODAL BODY
// ==========================================
interface BaseModalBodyProps {
    children?: React.ReactNode;
    className?: string;
}

export function BaseModalBody({ children, className }: BaseModalBodyProps) {
    return (
        <div className={cn("px-8 pb-8 flex-1 overflow-y-auto custom-scrollbar relative", className)}>
            {children}
        </div>
    );
}

// ==========================================
// 4. BASE MODAL FOOTER
// ==========================================
interface BaseModalFooterProps {
    children?: React.ReactNode;
    className?: string;
}

export function BaseModalFooter({ children, className }: BaseModalFooterProps) {
    return (
        <div className={cn("px-8 pb-8 pt-0 shrink-0 border-t border-transparent", className)}>
            {children}
        </div>
    );
}

export default BaseModal;
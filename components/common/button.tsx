'use client';

import { Link } from "@/lib/navigation";
import { Loader2 } from "lucide-react";
import React, { ReactNode } from "react";

type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger' | 'success';
type ButtonSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl';

interface ButtonProps {
    children?: ReactNode;
    onClick?: (e: React.MouseEvent<any>) => void;
    href?: string;
    variant?: ButtonVariant;
    size?: ButtonSize;
    fullWidth?: boolean;
    isLoading?: boolean;
    disabled?: boolean;
    type?: 'button' | 'submit' | 'reset';
    icon?: ReactNode;
    iconPosition?: 'left' | 'right';
    className?: string;
}

export function Button({
    children,
    onClick,
    href,
    variant = 'primary',
    size = 'md',
    fullWidth = false,
    isLoading = false,
    disabled = false,
    type = 'button',
    icon,
    iconPosition = 'left',
    className = '',
}: ButtonProps) {

    // Base styles
    const baseStyles = "inline-flex items-center justify-center rounded-lg font-black uppercase tracking-wide transition-all duration-300 active:scale-95 disabled:opacity-50 disabled:pointer-events-none group";

    // Variant styles
    const variants: Record<ButtonVariant, string> = {
        primary: "bg-custom-purple text-white hover:bg-custom-cyan hover:shadow-lg hover:shadow-custom-purple/20",
        secondary: "bg-custom-dark dark:bg-custom-cream text-white dark:text-custom-dark hover:scale-105 active:scale-95 shadow-xl shadow-custom-purple/10",
        outline: "border-2 border-custom-purple/30 text-custom-purple dark:text-custom-purple hover:border-custom-purple hover:bg-custom-purple/5",
        ghost: "text-custom-dark/60 dark:text-custom-cream/60 hover:text-custom-purple dark:hover:text-custom-cyan hover:bg-custom-purple/10",
        danger: "bg-red-500 text-white hover:bg-red-600 hover:shadow-lg hover:shadow-red-500/20",
        success: "bg-emerald-500 text-white hover:bg-emerald-600 hover:shadow-lg hover:shadow-emerald-500/20",
    };

    // Size styles
    const sizes: Record<ButtonSize, string> = {
        xs: "p-2 text-[8px]",
        sm: "px-4 py-2 text-[10px]",
        md: "px-6 py-3 text-xs",
        lg: "px-8 py-4 text-sm",
        xl: "px-10 py-5 text-base",
    };

    const combinedStyles = `
        ${baseStyles} 
        ${variants[variant]} 
        ${sizes[size]} 
        ${fullWidth ? 'w-full' : ''} 
        ${className}
    `.trim();

    const content = (
        <>
            {isLoading && <Loader2 size={16} className="mr-2 animate-spin" />}
            {!isLoading && icon && iconPosition === 'left' && (
                <span className={`${children ? 'mr-2 group-hover:-translate-x-1 transition-transform' : ''}`}>{icon}</span>
            )}
            {children &&

                <span>{children}</span>
            }
            {!isLoading && icon && iconPosition === 'right' && (
                <span className={`${children ? 'ml-2 group-hover:translate-x-1 transition-transform' : ''}`}>{icon}</span>
            )}
        </>
    );

    if (href) {
        return (
            <Link href={href} className={combinedStyles} onClick={onClick as any}>
                {content}
            </Link>
        );
    }

    return (
        <button
            type={type}
            onClick={onClick}
            disabled={disabled || isLoading}
            className={combinedStyles}
        >
            {content}
        </button>
    );
}

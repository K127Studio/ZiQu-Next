'use client';

import React from 'react';
import { Search } from 'lucide-react';
import { cn } from '@/lib/utils';

interface SearchBarProps extends React.InputHTMLAttributes<HTMLInputElement> {
    containerClassName?: string;
}

/**
 * Generic SearchBar component with consistent dashboard styling.
 */
export default function SearchBar({ 
    className, 
    containerClassName, 
    placeholder, 
    value, 
    onChange, 
    ...props 
}: SearchBarProps) {
    return (
        <div className={cn("relative w-full max-w-md group", containerClassName)}>
            <Search 
                className="absolute left-6 top-1/2 -translate-y-1/2 text-custom-dark/30 dark:text-custom-cream/40 group-focus-within:text-custom-purple transition-all duration-300 z-10" 
                size={20} 
            />
            <input
                type="text"
                placeholder={placeholder}
                value={value}
                onChange={onChange}
                className={cn(
                    "w-full bg-white/40 dark:bg-custom-dark/40 backdrop-blur-3xl border border-custom-dark/5 dark:border-custom-cream/5 rounded-2xl pl-16 pr-8 py-4 font-bold text-base text-custom-dark dark:text-white outline-none focus:ring-4 focus:ring-custom-purple/10 transition-all shadow-xl shadow-custom-dark/5",
                    className
                )}
                {...props}
            />
        </div>
    );
}

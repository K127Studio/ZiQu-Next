'use client';

import React, { ReactNode } from 'react';
import { cn } from '@/lib/utils';

interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
    children?: ReactNode;
    className?: string;
    onClick?: () => void;
    hoverable?: boolean;
}

/**
 * Main Card Component
 */
export function Card({ children, className, onClick, hoverable = false, ...props }: CardProps) {
    const isInteractive = onClick || hoverable;

return (
      <div 
        onClick={onClick}
        {...props}
        className={cn(
          // AGGIUNTO 'isolate' e 'transform-gpu' QUI SOTTO
          "bg-white dark:bg-custom-dark rounded-2xl border border-custom-dark/10 dark:border-custom-cream/10 shadow-sm transition-all duration-300 overflow-hidden isolate transform-gpu",
          isInteractive && "cursor-pointer hover:border-custom-purple/30 hover:shadow-2xl hover:shadow-custom-purple/10 active:scale-[0.99] hover:-translate-y-2",
          className
        )}
      >
        {children}
      </div>
    );
}

interface CardHeaderProps extends React.HTMLAttributes<HTMLDivElement> {
    children?: ReactNode;
    className?: string;
    title?: string;
    subtitle?: string;
    icon?: ReactNode;
}

/**
 * Card Header Component
 * Can be used with children or with title/subtitle/icon props.
 */
export function CardHeader({ children, className, title, subtitle, icon, ...props }: CardHeaderProps) {
    return (
      <div 
        {...props}
        className={cn(
        "px-6 py-5 border-b border-custom-dark/6 dark:border-custom-cream/6 bg-custom-dark/2 dark:bg-custom-cream/2",
        className
      )}>
        {children || (
          <div className="flex items-center gap-4">
            {icon && (
                <div className="w-10 h-10 rounded-xl bg-custom-purple/10 flex items-center justify-center text-custom-purple shrink-0">
                    {icon}
                </div>
            )}
            <div className="min-w-0">
              {title && (
                  <h3 className="text-sm font-black uppercase tracking-widest text-custom-dark dark:text-white leading-tight truncate">
                      {title}
                  </h3>
              )}
              {subtitle && (
                  <p className="text-[10px] font-bold text-custom-dark/40 dark:text-custom-cream/40 uppercase tracking-widest mt-1 truncate">
                      {subtitle}
                  </p>
              )}
            </div>
          </div>
        )}
      </div>
    );
}

interface CardBodyProps extends React.HTMLAttributes<HTMLDivElement> {
    children?: ReactNode;
    className?: string;
    noPadding?: boolean;
}

/**
 * Card Body Component
 */
export function CardBody({ children, className, noPadding = false, ...props }: CardBodyProps) {
    return (
      <div 
        {...props}
        className={cn(
        !noPadding && "p-6", 
        className
      )}>
        {children}
      </div>
    );
}

interface CardFooterProps extends React.HTMLAttributes<HTMLDivElement> {
    children?: ReactNode;
    className?: string;
}

/**
 * Card Footer Component
 */
export function CardFooter({ children, className, ...props }: CardFooterProps) {
    return (
      <div 
        {...props}
        className={cn(
        "px-6 py-5 border-t border-custom-dark/6 dark:border-custom-cream/6 bg-custom-dark/2 dark:bg-custom-cream/2",
        className
      )}>
        {children}
      </div>
    );
}

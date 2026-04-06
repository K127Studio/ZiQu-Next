'use client';

import React from 'react';
import { cn } from '@/lib/utils';
import ColorBends from '@/components/special-effects/color-bends'; // Assicurati che il path sia corretto

interface ColorBendsCardProps extends React.HTMLAttributes<HTMLDivElement> {
    children: React.ReactNode;
    className?: string; // Classi per il contenuto interno
    containerClassName?: string; // Classi per il contenitore esterno (es. larghezza/altezza)
    borderWidth?: string; // Spessore del bordo (es. 'p-1', 'p-[2px]', 'p-2')
    
    // Props opzionali da passare a ColorBends
    colors?: string[];
    rotation?: number;
    speed?: number;
    scale?: number;
    frequency?: number;
    warpStrength?: number;
    mouseInfluence?: number;
    parallax?: number;
    noise?: number;
    transparent?: boolean;
    autoRotate?: number;
}

export function ColorBendsCard({
    children,
    className,
    containerClassName,
    borderWidth = "p-[2px]", // Spessore di default del bordo animato
    
    // Default ColorBends props
    colors = ["#ff5c7a", "#8a5cff", "#00ffd1"],
    rotation = 0,
    speed = 0.2,
    scale = 1,
    frequency = 1,
    warpStrength = 1,
    mouseInfluence = 1,
    parallax = 0.5,
    noise = 0.1,
    transparent = true,
    autoRotate = 0,
    ...props
}: ColorBendsCardProps) {
    return (
        <div 
            className={cn(
                "relative overflow-hidden rounded-2xl group transition-all duration-300",
                borderWidth,
                containerClassName
            )}
            {...props}
        >
            {/* BACKGROUND SHADER (Diventa il nostro bordo) */}
            {/* Opzionale: ho messo un effetto che intensifica il colore all'hover */}
            <div className="absolute inset-0 z-0 opacity-70 group-hover:opacity-100 transition-opacity duration-500">
                <ColorBends 
                    colors={colors}
                    rotation={rotation}
                    speed={speed}
                    scale={scale}
                    frequency={frequency}
                    warpStrength={warpStrength}
                    mouseInfluence={mouseInfluence}
                    parallax={parallax}
                    noise={noise}
                    transparent={transparent}
                    autoRotate={autoRotate}
                />
            </div>

            {/* CONTENUTO INTERNO (Copre il centro, lascia scoperto il padding) */}
            <div className={cn(
                "relative z-10 w-full h-full bg-white dark:bg-custom-dark rounded-[calc(1rem-2px)] flex flex-col overflow-hidden",
                className
            )}>
                {children}
            </div>
        </div>
    );
}
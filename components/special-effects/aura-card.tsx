'use client';

import React, { useId, useMemo } from 'react';
import { cn } from '@/lib/utils';

export interface AuraCardProps extends React.HTMLAttributes<HTMLDivElement> {
    children: React.ReactNode;
    
    // Contenitori
    className?: string; 
    containerClassName?: string; 
    
    // Colori
    colors?: string[]; 
    
    // Animazioni e Tempi
    spinSpeed?: number; 
    pulseSpeed?: number; 
    
    // Organicità / Onde Solari
    randomness?: number; 
    waveIntensity?: number; // 0 = circolare, 50 = onde medie, 100+ = tempesta solare!
    waveSpeed?: number; // Velocità di "ebollizione" del plasma (in secondi)
    
    // Aspetto dell'Aura
    blurBase?: string; 
    blurHover?: string; 
    saturate?: string; 
    opacityBase?: string; 
    opacityHover?: string; 
    
    // Geometria
    insetBase?: string; 
    insetHover?: string; 
    borderRadius?: string; 
    auraRadius?: string; 
}

export function AuraCard({
    children,
    className,
    containerClassName,
    
    colors = ['var(--color-custom-purple)', 'var(--color-custom-cyan)'],
    spinSpeed = 6,
    pulseSpeed = 3,
    randomness = 0.5, 
    
    // Nuovi defaults per le onde
    waveIntensity = 40, // Un bel valore per vedere le "creste solari"
    waveSpeed = 4,
    
    blurBase = 'blur-2xl',
    blurHover = 'group-hover:blur-xl',
    saturate = 'saturate-200',
    opacityBase = 'opacity-60',
    opacityHover = 'group-hover:opacity-100',
    
    insetBase = '-inset-3',
    insetHover = 'group-hover:-inset-4',
    borderRadius = 'rounded-[2.8rem]',
    auraRadius = 'rounded-[3rem]',
    
    ...props
}: AuraCardProps) {
    
    // Generiamo un ID univoco per il filtro, così se hai più card non si rubano i filtri a vicenda
    const rawId = useId();
    const filterId = `aura-waves-${rawId.replace(/:/g, '')}`;
    
    const conicGradient = useMemo(() => {
        const safeColors = colors.length === 1 ? [colors[0], colors[0]] : colors;
        const loopColors = [...safeColors, safeColors[0]];
        const stops = loopColors.map((color, index) => {
            const percentage = (index / (loopColors.length - 1)) * 100;
            return `${color} ${percentage}%`;
        });
        return `conic-gradient(from 0deg, ${stops.join(', ')})`;
    }, [colors]);

    const { spinEasing, pulseEasing } = useMemo(() => {
        if (randomness <= 0) return { spinEasing: 'linear', pulseEasing: 'ease-in-out' };
        const tension = Math.min(Math.max(randomness, 0), 1);
        const p1 = 0.5 - (tension * 0.4); 
        const p2 = 0.5 + (tension * 0.4);
        return {
            spinEasing: `cubic-bezier(${p1}, -${tension * 0.2}, ${p2}, ${1 + tension * 0.2})`,
            pulseEasing: `cubic-bezier(${p2}, 0, ${p1}, 1)`
        };
    }, [randomness]);

    return (
        <div className={cn("relative group", containerClassName)} {...props}>
            
            {/* ─── SVG FILTER (INVISIBILE) PER LE ONDE SOLARI ─── */}
            {waveIntensity > 0 && (
                <svg width="0" height="0" className="absolute hidden">
                    <filter id={filterId}>
                        <feTurbulence 
                            type="fractalNoise" 
                            baseFrequency={0.015 + (randomness * 0.01)} 
                            numOctaves="2" 
                            result="noise"
                        >
                            {/* Fa "bollire" il rumore nel tempo */}
                            <animate 
                                attributeName="baseFrequency" 
                                values="0.015; 0.025; 0.015" 
                                dur={`${waveSpeed}s`} 
                                repeatCount="indefinite" 
                            />
                        </feTurbulence>
                        <feDisplacementMap 
                            in="SourceGraphic" 
                            in2="noise" 
                            scale={waveIntensity} 
                            xChannelSelector="R" 
                            yChannelSelector="G" 
                        />
                    </filter>
                </svg>
            )}

            {/* ─── AURA ROTANTE, PULSANTE E ONDULATA ─── */}
            <div className={cn(
                "absolute transition-all duration-1000 overflow-hidden flex items-center justify-center z-0 pointer-events-none",
                insetBase, insetHover, 
                auraRadius, 
                blurBase, blurHover, 
                opacityBase, opacityHover, 
                saturate
            )}>
                <div 
                    className="absolute inset-0 flex items-center justify-center animate-pulse"
                    style={{ 
                        animationDuration: `${pulseSpeed}s`,
                        animationTimingFunction: pulseEasing,
                        animationDirection: 'alternate' // <-- EFFETTO PENDOLO PER LA LUCE
                    }}
                >
                    <div 
                        className="w-[200%] aspect-square rounded-full animate-spin"
                        style={{
                            backgroundImage: conicGradient,
                            animationDuration: `${spinSpeed}s`,
                            animationTimingFunction: spinEasing,
                            animationDirection: 'alternate', // <-- EFFETTO PENDOLO PER LA ROTAZIONE
                            filter: waveIntensity > 0 ? `url(#${filterId})` : undefined
                        }}
                    />
                </div>
            </div>

            {/* ─── CONTENUTO DELLA CARD ─── */}
            <div className={cn(
                "relative z-10 w-full overflow-hidden shadow-2xl",
                "bg-white dark:bg-custom-dark border border-custom-dark/5 dark:border-white/5",
                borderRadius,
                className
            )}>
                {children}
            </div>
        </div>
    );
}
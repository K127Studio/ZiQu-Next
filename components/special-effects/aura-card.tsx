'use client';

import React, { useId, useMemo } from 'react';
import { cn } from '@/lib/utils';

export interface AuraCardProps extends React.HTMLAttributes<HTMLDivElement> {
    children: React.ReactNode;
    className?: string; 
    containerClassName?: string; 
    colors?: string[]; 
    spinSpeed?: number; 
    pulseSpeed?: number; 
    randomness?: number; 
    waveIntensity?: number; 
    waveSpeed?: number; 
    blurBase?: string; 
    blurHover?: string; 
    saturate?: string; 
    opacityBase?: string; 
    opacityHover?: string; 
    insetBase?: string; 
    insetHover?: string; 
    borderRadius?: string; 
}

export function AuraCard({
    children,
    className,
    containerClassName,
    colors = ['var(--color-custom-purple)', 'var(--color-custom-cyan)'],
    spinSpeed = 6,
    pulseSpeed = 3,
    randomness = 0.5, 
    waveIntensity = 40, 
    waveSpeed = 4,
    blurBase = 'blur-2xl',
    blurHover = 'group-hover:blur-3xl',
    saturate = 'saturate-200',
    opacityBase = 'opacity-60',
    opacityHover = 'group-hover:opacity-100',
    insetBase = '-inset-2', // Ridotto leggermente per precisione
    insetHover = 'group-hover:-inset-3',
    borderRadius = 'rounded-[2rem]', // Assicurati che combaci con la card
    ...props
}: AuraCardProps) {
    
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
            
            {/* SVG FILTER PER LE ONDE */}
            {waveIntensity > 0 && (
                <svg width="0" height="0" className="absolute hidden">
                    <filter id={filterId}>
                        <feTurbulence 
                            type="fractalNoise" 
                            baseFrequency={0.015 + (randomness * 0.01)} 
                            numOctaves="2" 
                            result="noise"
                        >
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

            {/* ─── AURA CHE SEGUE LA FORMA ─── */}
            <div className={cn(
                "absolute transition-all duration-700 z-0 pointer-events-none",
                insetBase, insetHover, 
                borderRadius, // <--- Fondamentale: segue la card
                blurBase, blurHover, 
                opacityBase, opacityHover, 
                saturate,
                "overflow-hidden" // <--- Fondamentale: ritaglia il gradiente rotante
            )}>
                <div 
                    className="absolute inset-0 animate-pulse"
                    style={{ 
                        animationDuration: `${pulseSpeed}s`,
                        animationTimingFunction: pulseEasing,
                        animationDirection: 'alternate'
                    }}
                >
                    {/* Il gradiente è un quadrato gigante che ruota, ma viene ritagliato dal contenitore sopra */}
                    <div 
                        className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[250%] aspect-square animate-spin"
                        style={{
                            backgroundImage: conicGradient,
                            animationDuration: `${spinSpeed}s`,
                            animationTimingFunction: spinEasing,
                            animationDirection: 'alternate',
                            filter: waveIntensity > 0 ? `url(#${filterId})` : undefined
                        }}
                    />
                </div>
            </div>

            {/* ─── CONTENUTO DELLA CARD ─── */}
            <div className={cn(
                "relative z-10 w-full overflow-hidden shadow-2xl ",
                borderRadius,
                className
            )}>
                {children}
            </div>
        </div>
    );
}
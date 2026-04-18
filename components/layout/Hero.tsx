'use client';

import { ReactNode } from "react";

interface HeroProps {
    children: ReactNode;
    pt?: string; // Top padding, e.g., "pt-40"
    bgImage?: string;
    darkModeBgImage?: string;
}

export default function Hero({ 
    children, 
    pt = "pt-40 md:pt-48",
    bgImage = "/images/hero/bg-light.png",
    darkModeBgImage = "/images/hero/bg-dark.png"
}: HeroProps) {
    return (
        <div className="relative">
            {/* Container Sfondo - Altezza fissa di 900px */}
            <div className="absolute top-0 left-0 w-full h-[900px] pointer-events-none overflow-hidden z-0 bg-custom-cyan dark:bg-custom-pink transition-colors duration-1000">
                
                {/* Light Background */}
                <img 
                    src={bgImage} 
                    alt="Hero Background" 
                    className="absolute inset-0 w-full h-full object-cover object-[60%_top] md:object-top transition-opacity duration-1000 ease-in-out opacity-100 dark:opacity-0"
                />
                
                {/* Dark Background */}
                <img 
                    src={darkModeBgImage} 
                    alt="Hero Background Dark" 
                    className="absolute inset-0 w-full h-full object-cover object-[60%_top] md:object-top transition-opacity duration-1000 ease-in-out opacity-0 dark:opacity-100"
                />
                
                {/* Overlay Gradiente */}
                <div className="absolute inset-0 bg-linear-to-b from-transparent via-custom-cream/40 to-custom-cream dark:via-custom-dark/40 dark:to-custom-dark transition-colors duration-1000" />
            </div>

            {/* Hero Content */}
            <section className={`relative z-10 max-w-7xl mx-auto px-6 ${pt} pb-32 text-center transition-all duration-700`}>
                {children}
            </section>
        </div>
    );
}
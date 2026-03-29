'use client';

import { ReactNode } from "react";

interface HeroProps {
    children: ReactNode;
    pt?: string; // Top padding, e.g., "pt-40"
}

export default function Hero({ children, pt = "pt-40 md:pt-48" }: HeroProps) {
    return (
        <div className="relative">
            {/* Hero Background Image */}
            <div className="absolute top-0 left-0 w-full h-[900px] pointer-events-none overflow-hidden overflow-x-hidden z-0">
                <img 
                    src="/hero-bg.png" 
                    alt="Hero Background" 
                    className="w-full h-full object-cover scale-105 animate-in fade-in duration-1000"
                />
                <div className="absolute inset-0 bg-linear-to-b from-transparent via-custom-cream/40 to-custom-cream dark:via-custom-dark/40 dark:to-custom-dark" />
            </div>


            {/* Hero Content */}
            <section className={`relative z-10 max-w-7xl mx-auto px-6 ${pt} pb-32 text-center transition-all duration-700`}>
                {children}
            </section>
        </div>
    );
}

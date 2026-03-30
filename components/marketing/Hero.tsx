'use client';

import { useTheme } from 'next-themes';
import { ReactNode, useEffect, useState } from "react";

interface HeroProps {
    children: ReactNode;
    pt?: string; // Top padding, e.g., "pt-40"
}

export default function Hero({ children, pt = "pt-40 md:pt-48" }: HeroProps) {
    const { theme, resolvedTheme } = useTheme();
    const [mounted, setMounted] = useState(false);

    // Ensure we are on the client before rendering theme-dependent classes
    useEffect(() => {
        setMounted(true);
    }, []);

    // If not mounted, we default to the light theme to avoid hydration mismatch
    const isDark = mounted && (resolvedTheme === 'dark' || theme === 'dark');

    return (
        <div className="relative">
            {/* Hero Background Image Container */}
            <div className="absolute top-0 left-0 w-full h-[900px] pointer-events-none overflow-hidden overflow-x-hidden z-0">
                {/* Light Background */}
                <img 
                    src="/hero-bg.png" 
                    alt="Hero Background" 
                    className={`absolute inset-0 w-full h-full object-cover scale-105 transition-opacity duration-1000 ease-in-out ${
                        isDark ? 'opacity-0' : 'opacity-100'
                    }`}
                />
                
                {/* Dark Background */}
                <img 
                    src="/hero-bg-dark.png" 
                    alt="Hero Background Dark" 
                    className={`absolute inset-0 w-full h-full object-cover scale-105 transition-opacity duration-1000 ease-in-out ${
                        isDark ? 'opacity-100' : 'opacity-0'
                    }`}
                />
                
                <div className="absolute inset-0 bg-linear-to-b from-transparent via-custom-cream/40 to-custom-cream dark:via-custom-dark/40 dark:to-custom-dark transition-colors duration-1000" />
            </div>


            {/* Hero Content */}
            <section className={`relative z-10 max-w-7xl mx-auto px-6 ${pt} pb-32 text-center transition-all duration-700`}>
                {children}
            </section>
        </div>
    );
}

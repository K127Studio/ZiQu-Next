'use client';

import React, { createContext, useContext } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';
import { cn } from '@/lib/utils';

// 1. Creiamo il Context per condividere lo stato tra i sotto-componenti
interface AccordionContextType {
    isOpen: boolean;
    onToggle: () => void;
}

const AccordionContext = createContext<AccordionContextType | undefined>(undefined);

// Hook personalizzato per usare il context in modo sicuro
function useAccordion() {
    const context = useContext(AccordionContext);
    if (!context) {
        throw new Error('I componenti AccordionToggle e AccordionBody devono essere usati dentro un <Accordion>');
    }
    return context;
}

// 2. Componente Wrapper (Padre)
interface AccordionProps {
    isOpen: boolean;
    onToggle: () => void;
    children: React.ReactNode;
    className?: string;
}

export function Accordion({ isOpen, onToggle, children, className }: AccordionProps) {
    return (
        <AccordionContext.Provider value={{ isOpen, onToggle }}>
            <div className={cn(
                "border border-custom-dark/10 dark:border-custom-cream/10 rounded-2xl overflow-hidden transition-all duration-300", 
                className
            )}>
                {children}
            </div>
        </AccordionContext.Provider>
    );
}

// 3. Componente Toggle (Intestazione cliccabile)
interface AccordionToggleProps {
    children: React.ReactNode;
    className?: string;
}

export function AccordionToggle({ children, className }: AccordionToggleProps) {
    const { isOpen, onToggle } = useAccordion();

    return (
        <div 
            onClick={onToggle}
            className={cn(
                "grid grid-cols-1 md:grid-cols-12 items-center p-4 cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-900/50 transition-colors gap-4",
                isOpen ? 'bg-slate-50 dark:bg-slate-900/50' : '',
                className
            )}
        >
            {/* L'area dei children occupa 11 colonne su 12 */}
            <div className="md:col-span-11 flex flex-col md:grid md:grid-cols-11 items-center gap-4 w-full">
                {children}
            </div>
            
            {/* L'icona occupa l'ultima colonna a destra */}
            <div className="flex items-center justify-end md:col-span-1">
                {isOpen ? (
                    <ChevronUp className="text-custom-dark/40 dark:text-custom-cream/40 shrink-0" />
                ) : (
                    <ChevronDown className="text-custom-dark/40 dark:text-custom-cream/40 shrink-0" />
                )}
            </div>
        </div>
    );
}

// 4. Componente Body (Contenuto espandibile)
interface AccordionBodyProps {
    children: React.ReactNode;
    className?: string;
}

export function AccordionBody({ children, className }: AccordionBodyProps) {
    const { isOpen } = useAccordion();

    // Se non è aperto, non renderizza nulla
    if (!isOpen) return null;

    return (
        <div className={cn(
            "p-6 bg-slate-50/50 dark:bg-slate-900/30 border-t border-custom-dark/5 dark:border-custom-cream/5 animate-in slide-in-from-top-2 duration-200",
            className
        )}>
            {children}
        </div>
    );
}
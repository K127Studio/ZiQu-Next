import React, { ReactNode } from 'react';
import { cn } from "@/lib/utils"; // Assicurati di avere l'utility cn o usa una stringa semplice

interface DashboardTabHeadingProps {
  title: string | ReactNode;
  subtitle?: string | ReactNode;
  children?: ReactNode;
  sticky?: boolean;
  className?: string;
  /** Se true, adatta i colori per essere visualizzato sopra un banner scuro o un background colorato */
  invertColors?: boolean;
}

const DashboardTabHeading: React.FC<DashboardTabHeadingProps> = ({ 
  title, 
  subtitle, 
  children, 
  sticky = true, 
  className = "",
  invertColors = false
}) => {
  return (
    <div className={cn(
      "flex justify-between items-end transition-all duration-300",
      sticky && "sticky top-0 z-50 backdrop-blur-md py-4 border-b border-custom-dark/10 dark:border-custom-cream/10",
      className
    )}>
      <div className="flex flex-col">
        <h1 className={cn(
          "text-4xl font-black uppercase tracking-tight transition-colors",
          invertColors 
            ? "text-white" 
            : "text-custom-dark dark:text-custom-cream"
        )}>
          {title}
        </h1>
        
        {subtitle && (
          <p className={cn(
            "font-medium italic transition-colors",
            invertColors 
              ? "text-white/70" // Usato white/70 invece di dark/10 per leggibilità su banner
              : "text-custom-dark/60 dark:text-custom-cream/60"
          )}>
            {subtitle}
          </p>
        )}
      </div>

      {/* Container per i bottoni (actions) */}
      <div className="flex gap-4 justify-end items-center">
        {children}
      </div>
    </div>
  );
};

export default DashboardTabHeading;
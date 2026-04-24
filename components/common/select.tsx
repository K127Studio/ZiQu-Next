"use client";

import React, { useState, useRef, useEffect, createContext, useContext } from 'react';
import { ChevronDown } from 'lucide-react';
import { cn } from "@/lib/utils";

// --- TIPI ---
interface OptionProps {
  value: string;
  children: React.ReactNode;
  icon?: React.ReactNode;
}

type SelectSize = 'sm' | 'md' | 'lg';

interface SelectContextProps {
  selectedValue: string;
  onSelect: (value: string) => void;
  size: SelectSize;
}

const SelectContext = createContext<SelectContextProps | undefined>(undefined);

// --- COMPONENTE SELECT (PADRE) ---
interface SelectProps {
  children: React.ReactNode;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  className?: string;
  size?: SelectSize;
  fullWidth?: boolean; // Nuova prop: controlla se il div deve essere w-full o w-fit
  disabled?: boolean;   // Nuova prop: per gestire lo stato disabilitato
}

export function Select({ 
  children, 
  value, 
  onChange, 
  placeholder = "Seleziona...", 
  className = "",
  size = "lg",
  fullWidth = true,
  disabled = false
}: SelectProps) {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };

    if (isOpen) {
      document.addEventListener("click", handleClickOutside);
    }
    return () => document.removeEventListener("click", handleClickOutside);
  }, [isOpen]);

  const childrenArray = React.Children.toArray(children) as React.ReactElement<OptionProps>[];
  
  const selectedChild = childrenArray.find(
    (child) => React.isValidElement(child) && child.props.value === value
  );

  const displayContent = selectedChild ? (
    <div className="flex items-center gap-2">
      {selectedChild.props.children}
      {selectedChild.props.icon}
    </div>
  ) : (
    <span className="opacity-50">{placeholder}</span>
  );

  const handleToggle = (e: React.MouseEvent) => {
    if (disabled) return;
    e.preventDefault();
    e.stopPropagation();
    setIsOpen((prev) => !prev);
  };

  // Classi base per il trigger
  const triggerBase = "flex items-center justify-between cursor-pointer transition-all outline-none select-none";
  
  const sizeClasses = {
    lg: "px-6 py-4 rounded-2xl font-black border-2 bg-custom-cream dark:bg-white/5",
    md: "px-4 py-2.5 rounded-xl font-bold text-sm border border-custom-dark/10 dark:border-custom-cream/10 bg-white dark:bg-custom-dark",
    sm: "px-4 py-2 rounded-xl font-bold text-sm border-none bg-custom-dark/5 dark:bg-custom-cream/5"
  };

  return (
    <SelectContext.Provider value={{ 
      selectedValue: value, 
      onSelect: (val) => { onChange(val); setIsOpen(false); }, 
      size 
    }}>
      <div 
        ref={containerRef} 
        className={cn(
          "relative transition-opacity",
          fullWidth ? "w-full" : "w-fit min-w-[100px]",
          disabled && "opacity-50 cursor-not-allowed pointer-events-none",
          className
        )}
      >
        {/* TRIGGER */}
        <div
          onClick={handleToggle}
          className={cn(
            triggerBase,
            sizeClasses[size],
            size === 'lg' && (isOpen ? 'border-custom-purple' : 'border-transparent'),
            "text-custom-dark dark:text-custom-cream"
          )}
        >
          <div className="flex items-center gap-2 truncate pointer-events-none pr-2">
            {displayContent}
          </div>
          <ChevronDown 
            className={cn(
              "transition-transform duration-300 pointer-events-none shrink-0",
              isOpen ? "rotate-180" : "",
              size === 'sm' ? "w-4 h-4 opacity-50" : "w-5 h-5"
            )}
          />
        </div>

        {/* DROPDOWN MENU */}
        {isOpen && (
          <ul className={cn(
            "absolute z-50 mt-2 bg-custom-cream dark:bg-[#1a1a1a] border-2 border-white/5 shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-150",
            fullWidth ? "w-full" : "min-w-full w-max", // w-max permette al menu di essere più largo del trigger se serve
            size === 'sm' ? "mt-1 rounded-xl" : "rounded-2xl"
          )}>
            {children}
          </ul>
        )}
      </div>
    </SelectContext.Provider>
  );
}

// --- COMPONENTE OPTION (FIGLIO) ---
export function SelectOption({ value, children, icon }: OptionProps) {
  const context = useContext(SelectContext);
  if (!context) throw new Error("SelectOption must be used inside Select");

  const isSelected = context.selectedValue === value;

  const handleClick = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    context.onSelect(value);
  };

  const optionPadding = {
    sm: "px-4 py-2 text-sm",
    md: "px-4 py-2.5 text-sm",
    lg: "px-6 py-4 text-lg"
  }[context.size];

  return (
    <li
      onClick={handleClick}
      className={cn(
        "flex items-center justify-between cursor-pointer transition-all font-bold whitespace-nowrap",
        optionPadding,
        isSelected
          ? 'bg-custom-purple text-white'
          : 'hover:bg-custom-purple/10 dark:hover:bg-white/5 text-custom-dark dark:text-custom-cream/80'
      )}
    >
      <span className="flex items-center gap-2 w-full pr-4">
        {children}
      </span>
      {icon && <span className="ml-auto shrink-0">{icon}</span>}
    </li>
  );
}
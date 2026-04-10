import React from 'react';
import { Link } from '@/lib/navigation';
import { cn } from "@/lib/utils"; // Assicurati di avere questa utility
import { LucideIcon } from 'lucide-react';

type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'gradient' | 'ghost' | 'cyan' | 'purple' | 'pink' | 'disabled';
type ButtonSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl';

interface ActionButtonProps {
  children: React.ReactNode;
  href?: string;
  onClick?: () => void;
  variant?: ButtonVariant;
  size?: ButtonSize;
  icon?: LucideIcon;
  iconPosition?: 'left' | 'right';
  iconAnimation?: 'slide' | 'bounce' | 'none';
  iconRotate?: boolean; // Per il tuo "hack" della freccia ruotata
  className?: string;
  disabled?: boolean;
  fullWidth?: boolean;
  type?: 'button' | 'submit' | 'reset'; // Aggiungi questa riga
}

const ActionButton = ({
  children,
  href,
  onClick,
  variant = 'primary',
  size = 'md',
  icon: Icon,
  iconPosition = 'right',
  iconAnimation = 'slide',
  iconRotate = false,
  className,
  disabled = false,
  fullWidth = false,
  type = 'button',
}: ActionButtonProps) => {

  // 1. Classi Base (comuni a tutti)
  const baseStyles = "inline-flex items-center justify-center font-black uppercase tracking-widest transition-all duration-500 active:scale-95 group shrink-0";

  // 2. Mappatura Varianti
  const variants: Record<ButtonVariant, string> = {
    primary: "bg-custom-dark dark:bg-custom-cream text-white dark:text-custom-dark hover:bg-custom-purple dark:hover:bg-custom-purple dark:hover:text-white shadow-2xl shadow-black/10",
    secondary: "bg-white dark:bg-custom-dark text-custom-dark dark:text-custom-cream hover:bg-custom-purple hover:text-white shadow-2xl",
    gradient: "bg-linear-to-r from-custom-purple to-custom-cyan text-white hover:shadow-custom-purple/40 hover:-translate-y-1",
    outline: "border border-custom-dark/10 dark:border-custom-cream/10 text-custom-dark/60 dark:text-custom-cream/60 hover:border-custom-pink/40 hover:text-custom-pink dark:hover:border-custom-cyan/40 dark:hover:text-custom-cyan",
    ghost: "text-custom-dark/50 dark:text-custom-cream/50 hover:text-custom-purple",
    purple: "bg-custom-purple text-white hover:bg-custom-cyan shadow-lg shadow-custom-purple/20",
    cyan: "bg-custom-cyan text-custom-dark hover:bg-custom-purple hover:text-white hover:shadow-custom-purple/30",
    pink: "bg-custom-pink text-white hover:bg-custom-cyan hover:text-white hover:shadow-custom-cyan/30",
    disabled: "bg-slate-100 dark:bg-white/5 text-custom-dark/40 dark:text-custom-cream/40 cursor-default shadow-none active:scale-100"
  };

  // 3. Mappatura Dimensioni
  const sizes: Record<ButtonSize, string> = {
    xs: "px-4 py-2 text-[10px] rounded-xl",
    sm: "px-6 py-2.5 text-[10px] rounded-2xl",
    md: "px-8 py-4 text-xs rounded-3xl",
    lg: "px-10 py-5 text-xs rounded-3xl",
    xl: "px-12 py-6 text-sm rounded-[2.5rem] md:tracking-[0.2em]"
  };

  // 4. Animazioni Icona
  const iconAnimations = {
    slide: "group-hover:translate-x-2 transition-transform",
    bounce: "group-hover:animate-bounce",
    none: ""
  };

  const combinedClasses = cn(
    baseStyles,
    variants[disabled ? 'disabled' : variant],
    sizes[size],
    fullWidth && "w-full",
    variant === 'primary' && "hover:scale-105 hover:rotate-1", // Effetto speciale del variant 1
    className
  );

  const IconElement = Icon && (
    <div className={cn("flex items-center justify-center", iconRotate && "rotate-90")}>
      <Icon
        className={cn(iconAnimations[iconAnimation])}
        size={size === 'xl' ? 20 : 16}
        strokeWidth={size === 'xl' ? 3 : 2}
      />
    </div>
  );

  const content = (
    <>
      {iconPosition === 'left' && IconElement}
      <span className={cn(Icon && (iconPosition === 'right' ? "mr-2" : "ml-2"))}>
        {children}
      </span>
      {iconPosition === 'right' && IconElement}
    </>
  );

  if (href && !disabled) {
    return (
      <Link href={href} className={combinedClasses}>
        {content}
      </Link>
    );
  }

  return (
    <button onClick={onClick} disabled={disabled} className={combinedClasses} type={type}>
      {content}
    </button>
  );
};

export default ActionButton;
"use client";

import { Ref, MouseEventHandler, useEffect, useState, forwardRef, ElementType, ComponentProps, ReactNode } from "react";
import { useTheme } from "next-themes";
import "./switch.css";
import { cn } from "@/lib/utils";

// --- Types ---
export type ReactTag = ElementType;

export interface BaseToggleProps<TTag extends ReactTag> {
    toggled?: boolean;
    as?: TTag;
    onToggle?: (toggled: boolean) => void;
    duration?: number;
    reversed?: boolean;
    forceMotion?: boolean;
    idPrefix?: string;
    svgProps?: ComponentProps<"svg">;
    onClick?: MouseEventHandler<TTag>;
    className?: string;
    title?: string;
    type?: string;
    children?: ReactNode;
    "aria-label"?: string;
}

export type ToggleProps<TTag extends ReactTag> = BaseToggleProps<TTag> & ComponentProps<TTag>;

// --- Component ---
const Switch = forwardRef<any, ToggleProps<any>>(function Switch<
    TTag extends ReactTag = "button"
>(props: ToggleProps<TTag>, ref: Ref<any>) {
    const { setTheme, resolvedTheme } = useTheme();
    const [mounted, setMounted] = useState(false);

    useEffect(() => setMounted(true), []);

    const {
        onToggle,
        toggled: propsToggled,
        duration = 750, // Increased default duration for smoother feel
        reversed = false,
        title = "Toggle theme",
        forceMotion = false,
        onClick,
        style = {},
        idPrefix = "theme-toggle-",
        as: Component = "button",
        "aria-label": ariaLabel = "Toggle theme",
        className,
        children,
        ...rest
    } = props;

    const isDark = mounted ? (resolvedTheme === 'dark') : false;
    const toggled = propsToggled !== undefined ? propsToggled : isDark;

    const classes = [
        "theme-toggle",
        toggled ? "theme-toggle--toggled" : "theme-toggle--untoggled",
        forceMotion ? "theme-toggle--force-motion" : undefined,
        reversed ? "theme-toggle--reversed" : undefined,
        className,
    ].filter(Boolean).join(" ");

    style["--theme-toggle-duration"] = `${duration}ms`;

    if (Component === "button" && !rest.type) (rest as any).type = "button";

    const handleClick: MouseEventHandler<TTag> = (e) => {
        const nextState = !toggled;
        if (onToggle) {
            onToggle(nextState);
        } else {
            setTheme(nextState ? 'dark' : 'light');
        }
        onClick && onClick(e);
    };

    if (!mounted) {
       return (
            <Component
                ref={ref}
                className={classes}
                aria-label={ariaLabel}
                title={title}
                style={style}
                {...rest}
                type={Component === "button" ? "button" : undefined}
            >
                <div className="w-6 h-6" />
            </Component>
       );
    }

    return (
        <Component
            ref={ref}
            className={classes}
            aria-label={ariaLabel}
            title={title}
            onClick={handleClick}
            style={style}
            {...rest}
            type={Component === "button" ? "button" : undefined}
        >
            {children}
            <svg
                xmlns="http://www.w3.org/2000/svg"
                width="1em"
                height="1em"
                fill="currentColor"
                aria-hidden="true"
                className="theme-toggle__simple text-2xl"
                viewBox="0 0 32 32"
                {...props.svgProps}
            >
                <clipPath id={`${idPrefix}a`}>
                    <path d="M0-5h55v37H0zM32 7a1 1 0 0 0 25 0 1 1 0 0 0-25 0" />
                </clipPath>
                <g clipPath={`url(#${idPrefix}a)`}>
                    <circle cx={16} cy={16} r={15} />
                </g>
            </svg>
        </Component>
    );
});

export default Switch;

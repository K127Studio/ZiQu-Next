'use client';

import { SessionProvider } from "next-auth/react";
import { ThemeProvider } from "./ThemeProvider";

import { NextIntlClientProvider } from 'next-intl';

export function Providers({ children, locale, messages }: { children: React.ReactNode; locale: string, messages: any }) {
    return (
        <NextIntlClientProvider locale={locale} messages={messages}>
            <ThemeProvider attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange>
                <SessionProvider>{children}</SessionProvider>
            </ThemeProvider>
        </NextIntlClientProvider>
    );
}

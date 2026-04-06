'use client';

import { NextIntlClientProvider } from 'next-intl';
import { ThemeProvider } from './ThemeProvider';
import { SessionProvider } from 'next-auth/react'; // <-- IMPORTA QUESTO

export function Providers({ 
  children, 
  locale, 
  messages 
}: { 
  children: React.ReactNode; 
  locale: string; 
  messages: any; 
}) {
  return (
    <SessionProvider> {/* <-- AVVOLGI TUTTO QUI */}
      <NextIntlClientProvider 
        locale={locale} 
        messages={messages}
        timeZone="Europe/Rome"
      >
        <ThemeProvider 
          attribute="class" 
          defaultTheme="system" 
          enableSystem 
          disableTransitionOnChange
        >
          {children}
        </ThemeProvider>
      </NextIntlClientProvider>
    </SessionProvider>
  );
}
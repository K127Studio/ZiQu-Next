'use client';

import * as React from 'react';
import { ThemeProvider as NextThemesProvider } from 'next-themes';

export function ThemeProvider({ children, ...props }: React.ComponentProps<typeof NextThemesProvider>) {
  // Aggiungiamo un controllo di montaggio per sicurezza, 
  // anche se next-themes dovrebbe gestirlo
  const [mounted, setMounted] = React.useState(false);

  React.useEffect(() => {
    setMounted(true);
  }, []);

  // Se non è montato, rendiamo un frammento per evitare discrepanze iniziali 
  // o lasciamo che next-themes gestisca il server-side
  return (
    <NextThemesProvider 
      attribute="class" 
      defaultTheme="system" 
      enableSystem 
      disableTransitionOnChange // Consigliato per evitare glitch visivi
      {...props}
    >
      {children}
    </NextThemesProvider>
  );
}
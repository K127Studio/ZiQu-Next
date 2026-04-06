// lib/navigation.ts (o il path dove tieni questo file)
import { createNavigation } from 'next-intl/navigation';
import { locales } from '../i18n/request'; // Verifica che il file sia request.ts senza la 's'

export const { Link, redirect, usePathname, useRouter } = createNavigation({
  locales,
  
  // 'always' aggiunge sempre il locale (es. /en/plans)
  // 'as-needed' lo aggiunge solo se diverso dalla lingua di default
  localePrefix: 'always' 
});
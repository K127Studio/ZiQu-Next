import createMiddleware from 'next-intl/middleware';
import { locales } from './i18n/request';
import { NextRequest, NextResponse } from 'next/server';

const intlMiddleware = createMiddleware({
    locales: locales,
    defaultLocale: 'en',
    localeDetection: false 
});

export default function middleware(request: NextRequest) {
    const { pathname } = request.nextUrl;

    // --- BYPASS API ROUTES ---
    if (pathname.startsWith('/api')) {
        return NextResponse.next();
    }

    // --- LOGICA DI DETEZIONE FORZATA SOLO PER LA ROOT "/" ---
    if (pathname === '/') {
        const cookieLocale = request.cookies.get('NEXT_LOCALE')?.value;
        const acceptLanguage = request.headers.get('accept-language');
        const browserLocale = acceptLanguage?.split(',')?.[0].split('-')?.[0];
        const cfCountry = request.headers.get('cf-ipcountry');

        const countryToLocale: Record<string, string> = {
            IT: 'it', DE: 'de', FR: 'fr', ES: 'es', JP: 'ja', CN: 'zh', KR: 'ko'
        };

        const detectedLocale = cookieLocale || (cfCountry ? countryToLocale[cfCountry] : null) || browserLocale || 'en';

        // Se rileviamo una lingua supportata che NON è il default ('en'),
        // facciamo il redirect forzato alla home localizzata (es: /it)
        if (locales.includes(detectedLocale as any) && detectedLocale !== 'en') {
            return NextResponse.redirect(new URL(`/${detectedLocale}`, request.url));
        }
    }

    // --- PER TUTTI GLI ALTRI CASI ---
    // (Inclusi i link interni come /it/plans o /en/about)
    // Lasciamo che next-intl faccia il suo lavoro standard senza interferenze.
    return intlMiddleware(request);
}

export const config = {
    // Mantieni il tuo matcher originale
    matcher: ['/', '/(it|en|es|fr|de|ja|zh|ko)/:path*', '/((?!api|_next|_vercel|.*\\..*).*)']
};
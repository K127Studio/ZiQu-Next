export const localeCurrencyMap: Record<string, string> = {
    en: "usd",
    it: "eur",
    fr: "eur",
    es: "eur",
    de: "eur",
    zh: "cny",
    ja: "jpy",
    ko: "krw",
};

/**
 * Static conversion rates (Base: 1 USD)
 */
export const EXCHANGE_RATES: Record<string, number> = {
    usd: 1,
    eur: 0.95,
    jpy: 153.0,
    cny: 7.25,
    krw: 1385.0
};

/**
 * Zero-decimal currencies (no cents/subunits)
 */
const ZERO_DECIMAL_CURRENCIES = new Set([
    'bif', 'clp', 'djf', 'gnf', 'jpy', 'kmf', 'krw', 'mga', 
    'pyg', 'rwf', 'ugx', 'vnd', 'vuv', 'xaf', 'xof', 'xpf'
]);


export const isZeroDecimal = (currency: string): boolean => {
    return ZERO_DECIMAL_CURRENCIES.has(currency.toLowerCase());
}


/**
 * Maps country codes to their corresponding locale.
 * Used after login to redirect the user to the correct locale.
 */
export const countryToLocale: Record<string, string> = {
    IT: 'it', DE: 'de', FR: 'fr', ES: 'es',
    JP: 'ja', CN: 'zh', KR: 'ko',
    // Eurozone countries that share a language-specific locale
    AT: 'de', CH: 'de', BE: 'fr',
};

/**
 * Ritorna la valuta associata a un locale. 
 * Se il locale non è mappato, ritorna la valuta di default (USD).
 */
export function getCurrencyFromLocale(locale: string): string {
    return localeCurrencyMap[locale] || "usd";
}

const eurozone = ['AT', 'BE', 'CY', 'EE', 'FI', 'FR', 'DE', 'GR', 'IE', 'IT', 'LV', 'LT', 'LU', 'MT', 'NL', 'PT', 'SK', 'SI', 'ES', 'HR'];

/**
 * Prioritizes host country for currency. 
 * If country is not in the Eurozone, CN, JP, KR, defaults to USD.
 */
export function getCurrencyForHost(countryCode?: string | null, fallbackLocale: string = 'en'): string {
    if (countryCode) {
        const code = countryCode.toUpperCase();
        if (eurozone.includes(code)) return 'eur';
        if (code === 'CN') return 'cny';
        if (code === 'JP') return 'jpy';
        if (code === 'KR') return 'krw';
        if (code === 'US') return 'usd';
        return 'usd'; // Fallback to USD for unsupported countries (like UK -> gbp not supported)
    }
    return getCurrencyFromLocale(fallbackLocale);
}

/**
 * Ritorna il simbolo della valuta.
 */
export function getCurrencySymbol(currency: string): string {
    switch (currency.toLowerCase()) {
        case "eur":
            return "€";
        case "cny":
            return "¥";
        case "jpy":
            return "¥";
        case "krw":
            return "₩";
        case "usd":
        default:
            return "$";
    }
}

/**
 * Formats a price with the correct symbol and decimal handling.
 * Zero-decimal currencies (KRW, JPY) are displayed without decimals.
 * Example: formatPrice(13850, 'krw') => '₩13,850'
 *          formatPrice(9.99, 'usd') => '$9.99'
 */
export function formatPrice(amount: number, currency: string): string {
    const symbol = getCurrencySymbol(currency);
    const isZero = isZeroDecimal(currency);

    // Usiamo Intl.NumberFormat per gestire virgole e punti in base alla valuta
    const formatter = new Intl.NumberFormat('en-US', {
        minimumFractionDigits: isZero ? 0 : 2,
        maximumFractionDigits: isZero ? 0 : 2,
    });

    return `${symbol}${formatter.format(amount)}`;
}

/**
 * Converte un importo da una valuta all'altra usando i tassi statici.
 */
export function convertAmount(amount: number, fromCurrency: string, toCurrency: string): number {
    const from = fromCurrency.toLowerCase();
    const to = toCurrency.toLowerCase();

    if (from === to) return amount;

    // Se la valuta è zero-decimal (KRW, JPY) e il numero ha dei decimali (es. 379.99),
    // è quasi certamente un errore di salvataggio nel DB (diviso per 100 per errore).
    // Lo riportiamo all'unità intera prima di convertire.
    let normalizedAmount = amount;
    if (isZeroDecimal(from) && !Number.isInteger(amount)) {
        // Se vedi 379.99 KRW, probabilmente sono 37.999 o comunque vanno trattati come interi
        normalizedAmount = Math.round(amount); 
    }

    const rateFrom = EXCHANGE_RATES[from];
    const rateTo = EXCHANGE_RATES[to];

    if (!rateFrom || !rateTo) {
        console.warn(`[CurrencyConversion] Rate not found for ${from} or ${to}.`);
        return amount;
    }

    // Passiamo per il dollaro (base 1)
    const amountInUsd = normalizedAmount / rateFrom;
    const converted = amountInUsd * rateTo;

    // IMPORTANTE: Arrotondiamo a 2 decimali per evitare i residui matematici (es. .000000004)
    // Se la valuta di destinazione è zero-decimal, arrotondiamo all'intero.
    if (isZeroDecimal(to)) {
        return Math.round(converted);
    }
    
    return Math.round(converted * 100) / 100;
}

/**
 * Converte un importo nella valuta target in USD.
 */
export function convertToUsd(amount: number, fromCurrency: string): number {
    // Se la valuta è vuota (come visto nel debug), assumiamo USD o 0
    if (!fromCurrency) return 0;
    return convertAmount(amount, fromCurrency, "usd");
}

// lib/currencies.ts

/**
 * Arrotonda un valore numerico alla precisione corretta della valuta.
 */
export function cleanAmount(amount: number, currency: string): number {
    return isZeroDecimal(currency) 
        ? Math.round(amount) 
        : Math.round(amount * 100) / 100;
}

// lib/currencies.ts

/**
 * Normalizza l'importo ricevuto da Stripe (in centesimi o unità minime)
 * trasformandolo nel valore decimale corretto per il database.
 */
export function normalizeStripeAmount(amount: number, currency: string): number {
    const divisor = isZeroDecimal(currency) ? 1 : 100;
    const rawValue = amount / divisor;
    
    // Se è una valuta con decimali, arrotondiamo a 2 cifre per sicurezza
    // Se è zero-decimal, Math.round pulisce eventuali anomalie
    return cleanAmount(rawValue, currency);
}

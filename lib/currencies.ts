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
 * Converte un importo da una valuta all'altra usando i tassi statici.
 */
export function convertAmount(amount: number, fromCurrency: string, toCurrency: string): number {
    const from = fromCurrency.toLowerCase();
    const to = toCurrency.toLowerCase();

    if (from === to) return amount;

    const rateFrom = EXCHANGE_RATES[from];
    const rateTo = EXCHANGE_RATES[to];

    if (!rateFrom || !rateTo) {
        console.warn(`[CurrencyConversion] Rate not found for ${from} or ${to}. Returning original amount.`);
        return amount;
    }

    // Passiamo prima per il dollaro (base 1) e poi convertiamo nella valuta target
    const amountInUsd = amount / rateFrom;
    return amountInUsd * rateTo;
}

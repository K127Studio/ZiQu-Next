// @/lib/api-server.ts
import { cookies } from 'next/headers';

/**
 * Helper per chiamate API lato server con caching configurabile.
 * @param path - L'endpoint relativo (es. /api/host/[id])
 * @param cacheSeconds - Opzionale. Secondi per la revalidazione. Se omesso, usa no-store.
 */
export async function fetchInternal<T>(path: string, cacheSeconds?: number): Promise<T | null> {
    const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:3000';

    // Configurazione dinamica: se cacheSeconds è presente, usa ISR (revalidate)
    // altrimenti forza il caricamento dinamico (no-store)
    const fetchOptions: RequestInit = cacheSeconds
        ? { next: { revalidate: cacheSeconds } }
        : { cache: 'no-store' };

    try {
        const cookieStore = await cookies();
        const cookieString = cookieStore.getAll().map(c => `${c.name}=${c.value}`).join('; ');

        const res = await fetch(`${baseUrl}${path}`, {
            ...fetchOptions,
            headers: {
                'Content-Type': 'application/json',
                'Cookie': cookieString,
            }
        });

        if (!res.ok) {
            console.warn(`[FetchInternal Warning] ${path} returned status ${res.status}`);
            return null;
        }

        return await res.json() as T;
    } catch (error) {
        console.error(`[FetchInternal Error] ${path}:`, error);
        return null;
    }
}
// @/lib/dal/generic-service.ts
import { prisma } from "@/lib/prisma";
import { unstable_cache, revalidateTag } from "next/cache";

/**
 * Profili per la durata della cache (TTL)
 */
export const CACHE_PROFILES = {
  ADMIN: { seconds: 0, tagSuffix: 'admin' },
  HOST: { seconds: 86400, tagSuffix: 'host' },
  PUBLIC: { seconds: 604800, tagSuffix: 'public' }
};

/**
 * Factory per creare servizi CRUD con caching integrato.
 * @param modelName - Nome del modello Prisma
 * @param baseTag - Tag principale per la cache
 * @param revalidateProfile - Il profilo richiesto da revalidateTag (es. 'default')
 */
export function createGenericService<T>(
  modelName: keyof typeof prisma,
  baseTag: string,
  revalidateProfile: string = 'default' // Default per Next.js 15+
) {
  const model = prisma[modelName] as any;

  return {
    findMany: async (
      context = CACHE_PROFILES.PUBLIC,
      overrides?: { seconds?: number; tags?: string[] },
      options: any = {}
    ): Promise<T[]> => {
      const finalSeconds = overrides?.seconds ?? context.seconds;
      const finalTags = [
        baseTag,
        `${baseTag}-${context.tagSuffix}`,
        ...(overrides?.tags ?? [])
      ];

      // Assicuriamo che la chiave sia string[] per unstable_cache
      const cacheKey = [
        baseTag,
        context.tagSuffix,
        JSON.stringify(options),
        String(finalSeconds)
      ];

      return unstable_cache(
        async () => await model.findMany(options),
        cacheKey,
        { revalidate: finalSeconds, tags: finalTags }
      )();
    },

    getById: async (
      id: string,
      context = CACHE_PROFILES.PUBLIC,
      overrides?: { seconds?: number },
      options: any = {}
    ): Promise<T | null> => {
      const finalSeconds = overrides?.seconds ?? context.seconds;
      
      return unstable_cache(
        async () => await model.findUnique({ ...options, where: { id } }),
        [`${baseTag}-${id}`, context.tagSuffix, JSON.stringify(options), String(finalSeconds)],
        { 
          revalidate: finalSeconds, 
          tags: [`${baseTag}-${id}`, baseTag] 
        }
      )();
    },

    create: async (data: any) => {
      const result = await model.create({ data });
      // Passiamo il secondo argomento richiesto
      revalidateTag(baseTag, revalidateProfile);
      return result as T;
    },

    update: async (id: string, data: any) => {
      const result = await model.update({ where: { id }, data });
      // Passiamo il secondo argomento richiesto ad ogni chiamata
      revalidateTag(baseTag, revalidateProfile);
      revalidateTag(`${baseTag}-${id}`, revalidateProfile);
      return result as T;
    }
  };
}
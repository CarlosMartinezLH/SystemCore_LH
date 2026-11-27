import { PrismaClient } from '@prisma/client';

declare global {
  // eslint-disable-next-line no-var
  var __prismaClient: PrismaClient | undefined;
}

export const prisma: PrismaClient | null = (() => {
  if (!process.env.DATABASE_URL) {
    return null;
  }
  if (!globalThis.__prismaClient) {
    globalThis.__prismaClient = new PrismaClient({
      log: process.env.NODE_ENV === 'development' ? ['error', 'warn'] : ['error'],
    });
  }
  return globalThis.__prismaClient;
})();

/**
 * Helper seguro que ejecuta una operación Prisma sin tumbar la API
 * si PostgreSQL está apagado temporalmente o durante prerenderizado.
 */
export async function withPrismaSafe<T>(
  fn: (db: PrismaClient) => Promise<T>,
  fallback: T
): Promise<T> {
  if (!prisma) return fallback;
  try {
    return await fn(prisma);
  } catch (err) {
    console.warn('[Prisma PostgreSQL warn]:', (err as Error).message);
    return fallback;
  }
}

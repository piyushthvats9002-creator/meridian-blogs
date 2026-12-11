import { PrismaClient } from '@prisma/client';

const globalForPrisma = globalThis;

/** @type {import('@prisma/client').PrismaClient} */
export const prisma =
  globalForPrisma.__meridianPrisma ??
  new PrismaClient({
    log: process.env.NODE_ENV === 'development' ? ['warn', 'error'] : ['error'],
  });

if (process.env.NODE_ENV !== 'production') {
  globalForPrisma.__meridianPrisma = prisma;
}

export default prisma;

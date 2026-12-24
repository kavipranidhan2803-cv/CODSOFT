import { PrismaClient } from '@prisma/client';
import { env } from './env.js';

const globalForPrisma = globalThis;

export const prisma =
  globalForPrisma.__jobBoardPrisma ??
  new PrismaClient({
    log: env.nodeEnv === 'development' ? ['warn', 'error'] : ['error'],
  });

if (env.nodeEnv !== 'production') {
  globalForPrisma.__jobBoardPrisma = prisma;
}

export async function connectDB() {
  await prisma.$connect();
  await prisma.$queryRaw`SELECT 1`;
  console.log('[db] Connected to PostgreSQL via Prisma');
  return prisma;
}

export async function disconnectDB() {
  await prisma.$disconnect();
  console.log('[db] Disconnected from PostgreSQL');
}

export async function checkDBHealth() {
  try {
    await prisma.$queryRaw`SELECT 1`;
    return 'connected';
  } catch {
    return 'disconnected';
  }
}

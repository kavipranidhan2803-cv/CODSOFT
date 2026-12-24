import { PrismaClient } from '@prisma/client';

const globalForPrisma = globalThis;

export const prisma =
  globalForPrisma.__quizMakerPrisma ||
  new PrismaClient({
    log: process.env.NODE_ENV === 'development' ? ['warn', 'error'] : ['error'],
  });

if (process.env.NODE_ENV !== 'production') {
  globalForPrisma.__quizMakerPrisma = prisma;
}

export async function connectDB() {
  await prisma.$connect();
  return prisma;
}

export async function disconnectDB() {
  await prisma.$disconnect();
}

export async function checkDBHealth() {
  try {
    await prisma.$queryRaw`SELECT 1`;
    const [users, quizzes, questions, attempts] = await Promise.all([
      prisma.user.count(),
      prisma.quiz.count(),
      prisma.question.count(),
      prisma.attempt.count(),
    ]);

    return {
      connected: true,
      counts: { users, quizzes, questions, attempts },
    };
  } catch (error) {
    return {
      connected: false,
      counts: { users: 0, quizzes: 0, questions: 0, attempts: 0 },
      error: error.message,
    };
  }
}

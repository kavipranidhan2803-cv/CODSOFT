import crypto from 'node:crypto';
import { prisma } from '../config/db.js';

// Uppercase alphanumeric characters excluding visually confusing 0, O, 1, I
const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

function generateCandidate() {
  const bytes = crypto.randomBytes(4);
  let suffix = '';
  for (let i = 0; i < 4; i += 1) {
    suffix += ALPHABET[bytes[i] % ALPHABET.length];
  }
  return `QZ-${suffix}`;
}

export async function generateUniqueShareCode(db = prisma, maxAttempts = 20) {
  for (let attempt = 0; attempt < maxAttempts; attempt += 1) {
    const code = generateCandidate();
    const existing = await db.quiz.findUnique({
      where: { shareCode: code },
      select: { id: true },
    });
    if (!existing) {
      return code;
    }
  }
  throw new Error('Unable to generate a unique quiz share code. Please try again.');
}

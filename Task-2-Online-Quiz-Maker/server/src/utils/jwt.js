import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';

function getJwtSecret() {
  if (!env.jwtSecret) {
    throw new Error('JWT_SECRET is not configured in environment variables.');
  }
  return env.jwtSecret;
}

export function signToken(payload) {
  return jwt.sign(payload, getJwtSecret(), {
    expiresIn: env.jwtExpiresIn,
  });
}

export function verifyToken(token) {
  return jwt.verify(token, getJwtSecret());
}

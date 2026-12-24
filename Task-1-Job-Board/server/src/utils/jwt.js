import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';

function getJwtSecret() {
  if (!env.jwtSecret) {
    throw new Error('JWT_SECRET is not configured in server/.env');
  }
  return env.jwtSecret;
}

export function signToken(user) {
  return jwt.sign(
    {
      sub: user.id,
      role: user.role,
      email: user.email,
    },
    getJwtSecret(),
    { expiresIn: env.jwtExpiresIn }
  );
}

export function verifyToken(token) {
  return jwt.verify(token, getJwtSecret());
}

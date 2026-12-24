import { prisma } from '../config/db.js';
import { verifyToken } from '../utils/jwt.js';
import { PUBLIC_USER_SELECT } from '../utils/userSerializer.js';

export async function requireAuth(req, res, next) {
  try {
    const authHeader = req.headers.authorization || '';
    if (!authHeader.startsWith('Bearer ')) {
      return res.status(401).json({
        error: 'Unauthorized',
        message: 'Authentication token is missing or malformed.',
      });
    }

    const token = authHeader.slice(7).trim();
    if (!token) {
      return res.status(401).json({
        error: 'Unauthorized',
        message: 'Authentication token is missing.',
      });
    }

    let payload;
    try {
      payload = verifyToken(token);
    } catch (err) {
      const message =
        err.name === 'TokenExpiredError'
          ? 'Your session has expired. Please log in again.'
          : 'Invalid authentication token.';
      return res.status(401).json({ error: 'Unauthorized', message });
    }

    const user = await prisma.user.findUnique({
      where: { id: payload.sub },
      select: PUBLIC_USER_SELECT,
    });

    if (!user) {
      return res.status(401).json({
        error: 'Unauthorized',
        message: 'Account associated with this token no longer exists.',
      });
    }

    req.user = user;
    return next();
  } catch (err) {
    return next(err);
  }
}

export async function optionalAuth(req, _res, next) {
  try {
    const authHeader = req.headers.authorization || '';
    if (!authHeader.startsWith('Bearer ')) {
      req.user = null;
      return next();
    }

    const token = authHeader.slice(7).trim();
    if (!token) {
      req.user = null;
      return next();
    }

    let payload;
    try {
      payload = verifyToken(token);
    } catch {
      req.user = null;
      return next();
    }

    const user = await prisma.user.findUnique({
      where: { id: payload.sub },
      select: PUBLIC_USER_SELECT,
    });

    req.user = user || null;
    return next();
  } catch {
    req.user = null;
    return next();
  }
}

export function requireRole(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        error: 'Unauthorized',
        message: 'Authentication is required.',
      });
    }

    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        error: 'Forbidden',
        message: `Access denied. Required role: ${allowedRoles.join(' or ')}.`,
      });
    }

    return next();
  };
}

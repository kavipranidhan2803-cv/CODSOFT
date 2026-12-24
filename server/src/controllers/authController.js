import bcrypt from 'bcryptjs';
import { UserRole } from '@prisma/client';
import { prisma } from '../config/db.js';
import { signToken } from '../utils/jwt.js';
import { PUBLIC_USER_SELECT, sanitizeUser } from '../utils/userSerializer.js';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const ALLOWED_ROLES = new Set([UserRole.EMPLOYER, UserRole.CANDIDATE]);

export async function register(req, res, next) {
  try {
    const { name, email, password, role, companyName } = req.body ?? {};

    const cleanName = typeof name === 'string' ? name.trim() : '';
    const cleanEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
    const cleanPassword = typeof password === 'string' ? password : '';
    const cleanRole = typeof role === 'string' ? role.trim().toUpperCase() : '';
    const cleanCompany = typeof companyName === 'string' ? companyName.trim() : '';

    if (!cleanName || cleanName.length < 2) {
      return res.status(400).json({
        error: 'ValidationError',
        message: 'Name must be at least 2 characters.',
      });
    }

    if (!cleanEmail || !EMAIL_REGEX.test(cleanEmail)) {
      return res.status(400).json({
        error: 'ValidationError',
        message: 'Please provide a valid email address.',
      });
    }

    if (cleanPassword.length < 8) {
      return res.status(400).json({
        error: 'ValidationError',
        message: 'Password must be at least 8 characters.',
      });
    }

    if (!ALLOWED_ROLES.has(cleanRole)) {
      return res.status(400).json({
        error: 'ValidationError',
        message: 'Role must be EMPLOYER or CANDIDATE.',
      });
    }

    const existing = await prisma.user.findUnique({
      where: { email: cleanEmail },
      select: { id: true },
    });

    if (existing) {
      return res.status(409).json({
        error: 'Conflict',
        message: 'An account with this email already exists.',
      });
    }

    const passwordHash = await bcrypt.hash(cleanPassword, 10);

    const user = await prisma.user.create({
      data: {
        name: cleanName,
        email: cleanEmail,
        passwordHash,
        role: cleanRole,
        companyName: cleanRole === UserRole.EMPLOYER ? cleanCompany : '',
      },
      select: PUBLIC_USER_SELECT,
    });

    const token = signToken(user);

    return res.status(201).json({
      token,
      user,
    });
  } catch (err) {
    if (err.code === 'P2002') {
      return res.status(409).json({
        error: 'Conflict',
        message: 'An account with this email already exists.',
      });
    }
    return next(err);
  }
}

export async function login(req, res, next) {
  try {
    const { email, password } = req.body ?? {};

    const cleanEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
    const cleanPassword = typeof password === 'string' ? password : '';

    if (!cleanEmail || !EMAIL_REGEX.test(cleanEmail)) {
      return res.status(400).json({
        error: 'ValidationError',
        message: 'Please provide a valid email address.',
      });
    }

    if (!cleanPassword) {
      return res.status(400).json({
        error: 'ValidationError',
        message: 'Password is required.',
      });
    }

    const user = await prisma.user.findUnique({
      where: { email: cleanEmail },
      select: {
        ...PUBLIC_USER_SELECT,
        passwordHash: true,
      },
    });

    if (!user) {
      return res.status(401).json({
        error: 'Unauthorized',
        message: 'Invalid email or password.',
      });
    }

    const isValidPassword = await bcrypt.compare(cleanPassword, user.passwordHash);
    if (!isValidPassword) {
      return res.status(401).json({
        error: 'Unauthorized',
        message: 'Invalid email or password.',
      });
    }

    const safeUser = sanitizeUser(user);
    const token = signToken(safeUser);

    return res.status(200).json({
      token,
      user: safeUser,
    });
  } catch (err) {
    return next(err);
  }
}

export function getMe(req, res) {
  return res.status(200).json({
    user: req.user,
  });
}

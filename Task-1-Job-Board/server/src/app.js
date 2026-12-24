import path from 'node:path';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import { env } from './config/env.js';
import { checkDBHealth } from './config/db.js';
import { UPLOADS_DIR } from './middleware/upload.js';
import authRoutes from './routes/authRoutes.js';
import jobRoutes from './routes/jobRoutes.js';
import employerRoutes from './routes/employerRoutes.js';
import candidateRoutes from './routes/candidateRoutes.js';

export function createApp() {
  const app = express();

  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'cross-origin' },
    })
  );
  app.use(
    cors({
      origin: env.clientUrl,
      credentials: true,
    })
  );
  app.use(express.json({ limit: '1mb' }));

  if (env.nodeEnv !== 'test') {
    app.use(morgan('dev'));
  }

  // Static resume uploads with safe headers & explicit MIME handling
  app.use(
    '/uploads',
    express.static(UPLOADS_DIR, {
      dotfiles: 'ignore',
      index: false,
      fallthrough: false,
      setHeaders: (res, filePath) => {
        res.setHeader('X-Content-Type-Options', 'nosniff');
        const ext = path.extname(filePath).toLowerCase();
        if (ext === '.pdf') {
          res.setHeader('Content-Type', 'application/pdf');
          res.setHeader('Content-Disposition', 'inline');
        } else if (ext === '.docx') {
          res.setHeader(
            'Content-Type',
            'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
          );
          res.setHeader('Content-Disposition', 'attachment');
        } else if (ext === '.doc') {
          res.setHeader('Content-Type', 'application/msword');
          res.setHeader('Content-Disposition', 'attachment');
        }
      },
    })
  );

  // Health check endpoint (verifies PostgreSQL via Prisma)
  app.get('/api/health', async (_req, res) => {
    const dbStatus = await checkDBHealth();
    const isHealthy = dbStatus === 'connected';

    res.status(isHealthy ? 200 : 503).json({
      status: isHealthy ? 'ok' : 'degraded',
      phase: 6,
      service: 'job-board-api',
      database: dbStatus,
      orm: 'prisma',
      timestamp: new Date().toISOString(),
    });
  });

  // Auth & RBAC routes (Phase 2)
  app.use('/api/auth', authRoutes);

  // Employer dashboard & applicant management routes (Phase 4)
  app.use('/api/employer', employerRoutes);

  // Candidate dashboard, saved jobs & profile routes (Phase 5)
  app.use('/api/candidate', candidateRoutes);

  // Public job discovery, CRUD, save & apply routes (Phases 3, 4 & 5)
  app.use('/api/jobs', jobRoutes);

  // 404 handler
  app.use((req, res) => {
    res.status(404).json({
      error: 'Not Found',
      message: `Route ${req.method} ${req.originalUrl} does not exist`,
    });
  });

  // Global error handler
  app.use((err, _req, res, _next) => {
    if (err.status === 404 && _req.originalUrl?.startsWith('/uploads/')) {
      return res.status(404).json({ error: 'Not Found', message: 'Uploaded file not found.' });
    }
    console.error('[server] Unhandled error:', err);
    return res.status(err.status || 500).json({
      error: err.name || 'InternalServerError',
      message: env.nodeEnv === 'production' ? 'Something went wrong' : err.message,
    });
  });

  return app;
}

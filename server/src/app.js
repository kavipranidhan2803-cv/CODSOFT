import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import { env } from './config/env.js';
import { checkDBHealth } from './config/db.js';
import authRoutes from './routes/authRoutes.js';
import jobRoutes from './routes/jobRoutes.js';
import employerRoutes from './routes/employerRoutes.js';

export function createApp() {
  const app = express();

  app.use(helmet());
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

  // Health check endpoint (verifies PostgreSQL via Prisma)
  app.get('/api/health', async (_req, res) => {
    const dbStatus = await checkDBHealth();
    const isHealthy = dbStatus === 'connected';

    res.status(isHealthy ? 200 : 503).json({
      status: isHealthy ? 'ok' : 'degraded',
      phase: 4,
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

  // Public job discovery, CRUD & candidate bookmark routes (Phases 3 & 4)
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
    console.error('[server] Unhandled error:', err);
    res.status(err.status || 500).json({
      error: err.name || 'InternalServerError',
      message: env.nodeEnv === 'production' ? 'Something went wrong' : err.message,
    });
  });

  return app;
}

import express from 'express';
import cors from 'cors';
import { env } from './config/env.js';
import { checkDBHealth } from './config/db.js';
import attemptRoutes from './routes/attemptRoutes.js';
import authRoutes from './routes/authRoutes.js';
import quizRoutes from './routes/quizRoutes.js';

const app = express();

app.use(
  cors({
    origin: [env.clientUrl, 'http://localhost:5173', 'http://127.0.0.1:5173'],
    credentials: true,
  })
);
app.use(express.json({ limit: '1mb' }));

app.get('/api/health', async (_req, res) => {
  const health = await checkDBHealth();
  const statusCode = health.connected ? 200 : 503;

  res.status(statusCode).json({
    status: health.connected ? 'ok' : 'degraded',
    phase: 6,
    service: 'quiz-maker-api',
    database: health.connected ? 'connected' : 'disconnected',
    orm: 'prisma',
    counts: health.counts,
    timestamp: new Date().toISOString(),
  });
});

app.use('/api/auth', authRoutes);
app.use('/api/quizzes', quizRoutes);
app.use('/api/attempts', attemptRoutes);

app.use((req, res) => {
  res.status(404).json({
    error: 'Not Found',
    message: `Route ${req.method} ${req.originalUrl} does not exist.`,
  });
});

app.use((err, _req, res, _next) => {
  const status = err.statusCode || err.status || 500;
  console.error('[API Error]', err);
  res.status(status).json({
    error: status >= 500 ? 'Internal Server Error' : err.name || 'Request Error',
    message: err.message || 'An unexpected error occurred.',
  });
});

export default app;

import app from './app.js';
import { env } from './config/env.js';
import { connectDB, disconnectDB } from './config/db.js';

let server;

async function startServer() {
  try {
    await connectDB();
    console.log('[DB] Connected to PostgreSQL via Prisma');
  } catch (error) {
    console.error('[DB] Initial connection failed:', error.message);
  }

  server = app.listen(env.port, () => {
    console.log(`[API] Quiz Maker server running at http://localhost:${env.port}`);
    console.log(`[API] Health check available at http://localhost:${env.port}/api/health`);
  });
}

async function shutdown(signal) {
  console.log(`\n[API] Received ${signal}. Shutting down gracefully...`);
  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }
  await disconnectDB();
  process.exit(0);
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));

startServer();

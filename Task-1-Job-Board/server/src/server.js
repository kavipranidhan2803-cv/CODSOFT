import { env } from './config/env.js';
import { connectDB, disconnectDB } from './config/db.js';
import { createApp } from './app.js';

const app = createApp();
let server;

async function startServer() {
  try {
    await connectDB();
  } catch (err) {
    console.error(`[db] Connection failed: ${err.message}`);
    if (env.nodeEnv === 'production') {
      process.exit(1);
    }
    console.warn(
      '[db] Continuing in development mode without DB. Start PostgreSQL or update DATABASE_URL in server/.env.'
    );
  }

  server = app.listen(env.port, () => {
    console.log(`[server] Running on http://localhost:${env.port} (${env.nodeEnv})`);
    console.log(`[server] Health check: http://localhost:${env.port}/api/health`);
  });
}

async function shutdown(signal) {
  console.log(`\n[server] Received ${signal}. Shutting down gracefully...`);
  if (server) {
    server.close(async () => {
      await disconnectDB();
      process.exit(0);
    });
  } else {
    await disconnectDB();
    process.exit(0);
  }
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));

startServer();

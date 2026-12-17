import { createApp } from './app.js';
import { config } from './config.js';
import { closePool } from './db.js';

const app = createApp();

const server = app.listen(config.port, () => {
  console.log(`Todo List API listening on http://localhost:${config.port}`);
  console.log(`Health check: http://localhost:${config.port}/api/v1/health`);
  console.log(`Database: ${config.db.user}@${config.db.host}:${config.db.port}/${config.db.database}`);
});

let shuttingDown = false;
async function shutdown(signal) {
  if (shuttingDown) return;
  shuttingDown = true;
  console.log(`\nReceived ${signal}, shutting down gracefully...`);
  const forceTimer = setTimeout(() => process.exit(1), 10_000);
  forceTimer.unref();
  server.close(async () => {
    try {
      await closePool();
    } finally {
      process.exit(0);
    }
  });
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));

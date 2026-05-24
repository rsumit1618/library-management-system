import { createServer } from 'node:http';
import { createApp } from './app.js';
import { env } from './config/env.js';
import { logger } from './config/logger.js';
import { store } from './db/jsonStore.js';

const app = createApp();
const server = createServer(app);

await store.ensureReady();

server.listen(env.PORT, () => {
  logger.info({ port: env.PORT }, `API listening on port ${env.PORT}`);
});

function shutdown(signal) {
  logger.info({ signal }, 'Shutdown requested');
  server.close(() => {
    logger.info('HTTP server closed');
    process.exit(0);
  });
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);

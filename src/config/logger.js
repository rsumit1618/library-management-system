import pino from 'pino';
import { env } from './env.js';

export const logger = pino({
  level: env.NODE_ENV === 'test' ? 'silent' : 'info',
  base: {
    service: env.APP_NAME,
    environment: env.NODE_ENV
  },
  timestamp: pino.stdTimeFunctions.isoTime
});

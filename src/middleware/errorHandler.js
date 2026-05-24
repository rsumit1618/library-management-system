import { ZodError } from 'zod';
import { logger } from '../config/logger.js';
import { HttpError } from '../shared/httpErrors.js';

export function notFoundHandler(req, _res, next) {
  next(new HttpError(404, `Route not found: ${req.method} ${req.originalUrl}`));
}

export function errorHandler(error, _req, res, _next) {
  if (error instanceof ZodError) {
    return res.status(400).json({
      error: {
        message: 'Validation failed',
        details: error.flatten()
      }
    });
  }

  if (error instanceof SyntaxError && 'body' in error) {
    return res.status(400).json({ error: { message: 'Invalid JSON body' } });
  }

  const statusCode = error instanceof HttpError ? error.statusCode : 500;

  if (statusCode >= 500) {
    logger.error({ error }, 'Unhandled application error');
  }

  return res.status(statusCode).json({
    error: {
      message: statusCode >= 500 ? 'Internal server error' : error.message
    }
  });
}

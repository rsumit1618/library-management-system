import dotenv from 'dotenv';
import { z } from 'zod';

dotenv.config();

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(3000),
  APP_NAME: z.string().min(1).default('node-express-docker-json-api'),
  API_PREFIX: z.string().startsWith('/').default('/api/v1'),
  CORS_ORIGIN: z.string().default('*'),
  JSON_DB_PATH: z.string().min(1).default('./data/library-working.json'),
  MASTER_JSON_DB_PATH: z.string().min(1).default('./data/library-master.json'),
  DATABASE_URL: z.string().url().default('postgres://lms_user:lms_password@localhost:5432/library_management'),
  JWT_SECRET: z.string().min(16).default('change-this-to-a-long-random-production-secret'),
  JWT_EXPIRES_IN: z.string().min(1).default('8h'),
  ADMIN_EMAIL: z.string().email().default('admin@library.local'),
  ADMIN_PASSWORD: z.string().min(8).default('Admin@12345'),
  STUDENT_DEFAULT_PASSWORD: z.string().min(8).default('Student@123'),
  RATE_LIMIT_WINDOW_MS: z.coerce.number().int().positive().default(60000),
  RATE_LIMIT_MAX: z.coerce.number().int().positive().default(120)
});

export const env = envSchema.parse(process.env);

import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import pg from 'pg';

dotenv.config();

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const migrationPath = path.resolve(__dirname, '../../src/db/migrations/001_library_management.sql');
const { Pool } = pg;
const pool = new Pool({
  connectionString: process.env.DATABASE_URL || 'postgres://lms_user:lms_password@localhost:5432/library_management'
});

try {
  const sql = await readFile(migrationPath, 'utf8');
  await pool.query(sql);
  console.log('Database migration completed.');
} finally {
  await pool.end();
}

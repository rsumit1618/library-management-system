import { z } from 'zod';

export const loginSchema = z.object({
  identifier: z.string().trim().min(3),
  password: z.string().min(6)
});

export const createStudentSchema = z.object({
  firstName: z.string().trim().min(2).max(80),
  lastName: z.string().trim().min(2).max(80),
  email: z.string().trim().email(),
  department: z.string().trim().min(2).max(80),
  year: z.coerce.number().int().min(1).max(6),
  password: z.string().min(8).optional()
});

export const createBookSchema = z.object({
  title: z.string().trim().min(2).max(200),
  author: z.string().trim().min(2).max(160),
  isbn: z.string().trim().min(8).max(32),
  categoryId: z.coerce.number().int().positive(),
  totalCopies: z.coerce.number().int().min(1).max(100).default(1),
  shelfCode: z.string().trim().min(2).max(40)
});

export const allotBookSchema = z.object({
  studentId: z.string().trim().min(6),
  bookId: z.coerce.number().int().positive(),
  dueDate: z.string().trim().min(8)
});

export const bookQuerySchema = z.object({
  search: z.string().trim().optional(),
  categoryId: z.coerce.number().int().positive().optional(),
  availability: z.enum(['available', 'unavailable']).optional()
});

export const studentQuerySchema = z.object({
  search: z.string().trim().optional(),
  department: z.string().trim().optional(),
  year: z.coerce.number().int().min(1).max(6).optional()
});

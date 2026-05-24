import { z } from 'zod';

export const libraryQuerySchema = z.object({
  search: z.string().trim().optional(),
  category: z.string().trim().optional(),
  status: z.enum(['available', 'checked_out', 'maintenance', 'lost']).optional(),
  branchId: z.string().trim().optional(),
  author: z.string().trim().optional()
});

export const loanCreateSchema = z.object({
  bookId: z.string().trim().min(1),
  memberId: z.string().trim().min(1),
  dueDate: z.string().trim().min(8)
});

export const memberCreateSchema = z.object({
  name: z.string().trim().min(2).max(120),
  email: z.string().trim().email(),
  membershipTier: z.enum(['standard', 'premium', 'student', 'senior']).default('standard')
});

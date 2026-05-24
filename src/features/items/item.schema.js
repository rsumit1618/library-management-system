import { z } from 'zod';

export const itemCreateSchema = z.object({
  name: z.string().trim().min(2).max(120),
  description: z.string().trim().max(500).default(''),
  status: z.enum(['active', 'archived']).default('active')
});

export const itemUpdateSchema = itemCreateSchema.partial().refine(
  (value) => Object.keys(value).length > 0,
  'At least one field is required'
);

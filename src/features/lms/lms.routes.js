import { Router } from 'express';
import { authenticate, requireRole } from '../../middleware/authenticate.js';
import { validateBody } from '../../middleware/validateBody.js';
import {
  allotBook,
  availableBooks,
  categoryStats,
  createBook,
  createStudent,
  dashboard,
  departmentStats,
  getStudent,
  listBooks,
  listCategories,
  listLoans,
  listStudents,
  login,
  notReturnedForMonths,
  overdueLoans,
  resetStudentPassword,
  returnBook,
  studentLoans,
  studentsWithBooks,
  studentsWithMoreThanThreeBooks,
  studentsWithoutBooks,
  topBorrowedBooks
} from './lms.service.js';
import {
  allotBookSchema,
  bookQuerySchema,
  createBookSchema,
  createStudentSchema,
  loginSchema,
  studentQuerySchema
} from './lms.schema.js';

export const lmsRouter = Router();

lmsRouter.post('/auth/login', validateBody(loginSchema), async (req, res) => {
  res.json({ data: await login(req.body) });
});

lmsRouter.get('/auth/me', authenticate, async (req, res) => {
  res.json({ data: req.user });
});

lmsRouter.get('/admin/dashboard', authenticate, requireRole('ADMIN'), async (_req, res) => {
  res.json({ data: await dashboard() });
});

lmsRouter.get('/students', authenticate, requireRole('ADMIN'), async (req, res) => {
  const filters = studentQuerySchema.parse(req.query);
  res.json({ data: await listStudents(filters) });
});

lmsRouter.post('/students', authenticate, requireRole('ADMIN'), validateBody(createStudentSchema), async (req, res) => {
  res.status(201).json({ data: await createStudent(req.body) });
});

lmsRouter.get('/students/:studentId', authenticate, requireRole('ADMIN'), async (req, res) => {
  res.json({ data: await getStudent(req.params.studentId) });
});

lmsRouter.get('/students/:studentId/loans', authenticate, requireRole('ADMIN'), async (req, res) => {
  res.json({ data: await studentLoans(req.params.studentId) });
});

lmsRouter.post('/students/:studentId/password/reset', authenticate, requireRole('ADMIN'), async (req, res) => {
  res.json({ data: await resetStudentPassword(req.params.studentId) });
});

lmsRouter.get('/me/loans', authenticate, requireRole('STUDENT'), async (req, res) => {
  res.json({ data: await studentLoans(req.user.studentId) });
});

lmsRouter.get('/categories', authenticate, async (_req, res) => {
  res.json({ data: await listCategories() });
});

lmsRouter.get('/books', authenticate, async (req, res) => {
  const filters = bookQuerySchema.parse(req.query);
  res.json({ data: await listBooks(filters) });
});

lmsRouter.post('/books', authenticate, requireRole('ADMIN'), validateBody(createBookSchema), async (req, res) => {
  res.status(201).json({ data: await createBook(req.body) });
});

lmsRouter.get('/books/available', authenticate, async (_req, res) => {
  res.json({ data: await availableBooks() });
});

lmsRouter.get('/loans', authenticate, requireRole('ADMIN'), async (req, res) => {
  res.json({ data: await listLoans(req.query.status) });
});

lmsRouter.post('/loans', authenticate, requireRole('ADMIN'), validateBody(allotBookSchema), async (req, res) => {
  res.status(201).json({ data: await allotBook(req.body) });
});

lmsRouter.post('/loans/:loanId/return', authenticate, requireRole('ADMIN'), async (req, res) => {
  res.json({ data: await returnBook(req.params.loanId) });
});

lmsRouter.get('/reports/students-with-books', authenticate, requireRole('ADMIN'), async (_req, res) => {
  res.json({ data: await studentsWithBooks() });
});

lmsRouter.get('/reports/students-without-books', authenticate, requireRole('ADMIN'), async (_req, res) => {
  res.json({ data: await studentsWithoutBooks() });
});

lmsRouter.get('/reports/students-more-than-3-books', authenticate, requireRole('ADMIN'), async (_req, res) => {
  res.json({ data: await studentsWithMoreThanThreeBooks() });
});

lmsRouter.get('/reports/overdue', authenticate, requireRole('ADMIN'), async (req, res) => {
  res.json({ data: await overdueLoans(Number(req.query.days || 0)) });
});

lmsRouter.get('/reports/not-returned-3-months', authenticate, requireRole('ADMIN'), async (_req, res) => {
  res.json({ data: await notReturnedForMonths(3) });
});

lmsRouter.get('/reports/category-stats', authenticate, requireRole('ADMIN'), async (_req, res) => {
  res.json({ data: await categoryStats() });
});

lmsRouter.get('/reports/top-borrowed-books', authenticate, requireRole('ADMIN'), async (_req, res) => {
  res.json({ data: await topBorrowedBooks() });
});

lmsRouter.get('/reports/department-stats', authenticate, requireRole('ADMIN'), async (_req, res) => {
  res.json({ data: await departmentStats() });
});

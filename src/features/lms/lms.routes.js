import { Router } from 'express';
import { authenticate, requireRole } from '../../middleware/authenticate.js';
import { validateBody } from '../../middleware/validateBody.js';
import {
  allotBookController,
  availableBooksController,
  categoryStatsController,
  createBookController,
  createStudentController,
  dashboardController,
  departmentStatsController,
  getStudentController,
  listBooksController,
  listCategoriesController,
  listLoansController,
  listStudentsController,
  loginController,
  meController,
  myLoansController,
  notReturnedForMonthsController,
  overdueLoansController,
  resetStudentPasswordController,
  returnBookController,
  studentLoansController,
  studentsWithBooksController,
  studentsWithMoreThanThreeBooksController,
  studentsWithoutBooksController,
  topBorrowedBooksController
} from './lms.controller.js';
import {
  allotBookSchema,
  createBookSchema,
  createStudentSchema,
  loginSchema
} from './lms.schema.js';

export const lmsRouter = Router();
const adminOnly = [authenticate, requireRole('ADMIN')];

lmsRouter.post('/auth/login', validateBody(loginSchema), loginController);
lmsRouter.get('/auth/me', authenticate, meController);

lmsRouter.get('/admin/dashboard', ...adminOnly, dashboardController);

lmsRouter.get('/students', ...adminOnly, listStudentsController);
lmsRouter.post('/students', ...adminOnly, validateBody(createStudentSchema), createStudentController);
lmsRouter.get('/students/:studentId', ...adminOnly, getStudentController);
lmsRouter.get('/students/:studentId/loans', ...adminOnly, studentLoansController);
lmsRouter.post('/students/:studentId/password/reset', ...adminOnly, resetStudentPasswordController);

lmsRouter.get('/me/loans', authenticate, requireRole('STUDENT'), myLoansController);

lmsRouter.get('/categories', authenticate, listCategoriesController);
lmsRouter.get('/books', authenticate, listBooksController);
lmsRouter.post('/books', ...adminOnly, validateBody(createBookSchema), createBookController);
lmsRouter.get('/books/available', authenticate, availableBooksController);

lmsRouter.get('/loans', ...adminOnly, listLoansController);
lmsRouter.post('/loans', ...adminOnly, validateBody(allotBookSchema), allotBookController);
lmsRouter.post('/loans/:loanId/return', ...adminOnly, returnBookController);

lmsRouter.get('/reports/students-with-books', ...adminOnly, studentsWithBooksController);
lmsRouter.get('/reports/students-without-books', ...adminOnly, studentsWithoutBooksController);
lmsRouter.get('/reports/students-more-than-3-books', ...adminOnly, studentsWithMoreThanThreeBooksController);
lmsRouter.get('/reports/overdue', ...adminOnly, overdueLoansController);
lmsRouter.get('/reports/not-returned-3-months', ...adminOnly, notReturnedForMonthsController);
lmsRouter.get('/reports/category-stats', ...adminOnly, categoryStatsController);
lmsRouter.get('/reports/top-borrowed-books', ...adminOnly, topBorrowedBooksController);
lmsRouter.get('/reports/department-stats', ...adminOnly, departmentStatsController);

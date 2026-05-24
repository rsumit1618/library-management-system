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
import { bookQuerySchema, studentQuerySchema } from './lms.schema.js';

export async function loginController(req, res) {
  res.json({ data: await login(req.body) });
}

export async function meController(req, res) {
  res.json({ data: req.user });
}

export async function dashboardController(_req, res) {
  res.json({ data: await dashboard() });
}

export async function listStudentsController(req, res) {
  const filters = studentQuerySchema.parse(req.query);
  res.json({ data: await listStudents(filters) });
}

export async function createStudentController(req, res) {
  res.status(201).json({ data: await createStudent(req.body) });
}

export async function getStudentController(req, res) {
  res.json({ data: await getStudent(req.params.studentId) });
}

export async function studentLoansController(req, res) {
  res.json({ data: await studentLoans(req.params.studentId) });
}

export async function resetStudentPasswordController(req, res) {
  res.json({ data: await resetStudentPassword(req.params.studentId) });
}

export async function myLoansController(req, res) {
  res.json({ data: await studentLoans(req.user.studentId) });
}

export async function listCategoriesController(_req, res) {
  res.json({ data: await listCategories() });
}

export async function listBooksController(req, res) {
  const filters = bookQuerySchema.parse(req.query);
  res.json({ data: await listBooks(filters) });
}

export async function createBookController(req, res) {
  res.status(201).json({ data: await createBook(req.body) });
}

export async function availableBooksController(_req, res) {
  res.json({ data: await availableBooks() });
}

export async function listLoansController(req, res) {
  res.json({ data: await listLoans(req.query.status) });
}

export async function allotBookController(req, res) {
  res.status(201).json({ data: await allotBook(req.body) });
}

export async function returnBookController(req, res) {
  res.json({ data: await returnBook(req.params.loanId) });
}

export async function studentsWithBooksController(_req, res) {
  res.json({ data: await studentsWithBooks() });
}

export async function studentsWithoutBooksController(_req, res) {
  res.json({ data: await studentsWithoutBooks() });
}

export async function studentsWithMoreThanThreeBooksController(_req, res) {
  res.json({ data: await studentsWithMoreThanThreeBooks() });
}

export async function overdueLoansController(req, res) {
  res.json({ data: await overdueLoans(Number(req.query.days || 0)) });
}

export async function notReturnedForMonthsController(_req, res) {
  res.json({ data: await notReturnedForMonths(3) });
}

export async function categoryStatsController(_req, res) {
  res.json({ data: await categoryStats() });
}

export async function topBorrowedBooksController(_req, res) {
  res.json({ data: await topBorrowedBooks() });
}

export async function departmentStatsController(_req, res) {
  res.json({ data: await departmentStats() });
}

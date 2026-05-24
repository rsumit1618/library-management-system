import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { randomInt } from 'node:crypto';
import { env } from '../../config/env.js';
import { transaction } from '../../db/postgres.js';
import { HttpError, NotFoundError } from '../../shared/httpErrors.js';
import * as lmsRepository from './lms.repository.js';

function signUser(user) {
  return jwt.sign(
    {
      sub: user.id,
      role: user.role,
      email: user.email,
      studentId: user.student_id || null,
      name: user.display_name
    },
    env.JWT_SECRET,
    { expiresIn: env.JWT_EXPIRES_IN }
  );
}

function studentIdFromName(count, firstName) {
  return `STU-2026-${String(count + 1).padStart(3, '0')}-${firstName.slice(0, 3).toUpperCase()}`;
}

function generateTemporaryPassword() {
  const words = ['Library', 'Shelf', 'Reader', 'Campus', 'Pages', 'Study', 'Novel', 'Index'];
  return `${words[randomInt(words.length)]}-${words[randomInt(words.length)]}-${randomInt(1000, 9999)}`;
}

export async function login({ identifier, password }) {
  const user = await lmsRepository.findUserByIdentifier(identifier);

  if (!user || !(await bcrypt.compare(password, user.password_hash))) {
    throw new HttpError(401, 'Invalid credentials');
  }

  return {
    token: signUser(user),
    user: {
      id: user.id,
      role: user.role,
      email: user.email,
      name: user.display_name,
      studentId: user.student_id
    }
  };
}

export function dashboard() {
  return lmsRepository.getDashboardCounts();
}

export function listStudents(filters = {}) {
  return lmsRepository.findStudents(filters);
}

export async function createStudent(payload) {
  return transaction(async (client) => {
    const count = await lmsRepository.countStudents(client);
    const studentId = studentIdFromName(count, payload.firstName);
    const password = payload.password || env.STUDENT_DEFAULT_PASSWORD;
    const passwordHash = await bcrypt.hash(password, 12);
    const displayName = `${payload.firstName} ${payload.lastName}`;
    const user = await lmsRepository.createUser({
      role: 'STUDENT',
      email: payload.email,
      passwordHash,
      displayName,
      studentId
    }, client);

    await lmsRepository.createStudent({
      studentId,
      userId: user.id,
      firstName: payload.firstName,
      lastName: payload.lastName,
      email: payload.email,
      department: payload.department,
      year: payload.year
    }, client);

    return {
      studentId,
      temporaryPassword: password,
      firstName: payload.firstName,
      lastName: payload.lastName,
      email: payload.email,
      department: payload.department,
      year: payload.year
    };
  });
}

export async function getStudent(studentId) {
  const student = await lmsRepository.findStudentById(studentId);

  if (!student) {
    throw new NotFoundError('Student not found');
  }

  return student;
}

export async function resetStudentPassword(studentId) {
  const temporaryPassword = generateTemporaryPassword();
  const passwordHash = await bcrypt.hash(temporaryPassword, 12);
  const user = await lmsRepository.updateStudentPassword(studentId, passwordHash);

  if (!user) {
    throw new NotFoundError('Student login not found');
  }

  return {
    studentId: user.student_id,
    name: user.display_name,
    email: user.email,
    temporaryPassword
  };
}

export function listCategories() {
  return lmsRepository.findCategories();
}

export function listBooks(filters = {}) {
  return lmsRepository.findBooks(filters);
}

export function createBook(payload) {
  return lmsRepository.insertBook(payload);
}

export async function allotBook(payload) {
  return transaction(async (client) => {
    const student = await lmsRepository.findStudentStatus(payload.studentId, client);
    if (!student) throw new NotFoundError('Student not found');
    if (student.status !== 'ACTIVE') throw new HttpError(409, 'Student is not active');

    const activeCount = await lmsRepository.countActiveLoansForStudent(payload.studentId, client);
    if (activeCount >= 5) throw new HttpError(409, 'Student has reached the 5 book limit');

    const book = await lmsRepository.findBookForUpdate(payload.bookId, client);
    if (!book) throw new NotFoundError('Book not found');
    if (book.available_copies < 1) throw new HttpError(409, 'No copies available');

    const loan = await lmsRepository.insertLoan(payload, client);
    await lmsRepository.decrementAvailableCopies(payload.bookId, client);
    return loan;
  });
}

export async function returnBook(loanId) {
  return transaction(async (client) => {
    const loan = await lmsRepository.findLoanForUpdate(loanId, client);
    if (!loan) throw new NotFoundError('Loan not found');
    if (loan.status !== 'ISSUED') throw new HttpError(409, 'Loan is already closed');

    const returnedLoan = await lmsRepository.closeLoanAsReturned(loanId, client);
    await lmsRepository.incrementAvailableCopies(loan.book_id, client);
    return returnedLoan;
  });
}

export function listLoans(status) {
  return lmsRepository.findLoans(status);
}

export function studentLoans(studentId) {
  return lmsRepository.findLoansByStudent(studentId);
}

export function availableBooks() {
  return lmsRepository.findAvailableBooks();
}

export function studentsWithBooks() {
  return lmsRepository.findStudentsWithBooks();
}

export function studentsWithoutBooks() {
  return lmsRepository.findStudentsWithoutBooks();
}

export function studentsWithMoreThanThreeBooks() {
  return lmsRepository.findStudentsWithMoreThanThreeBooks();
}

export function overdueLoans(days = 0) {
  return lmsRepository.findOverdueLoans(days);
}

export function notReturnedForMonths(months = 3) {
  return lmsRepository.findNotReturnedForMonths(months);
}

export function categoryStats() {
  return lmsRepository.findCategoryStats();
}

export function topBorrowedBooks() {
  return lmsRepository.findTopBorrowedBooks();
}

export function departmentStats() {
  return lmsRepository.findDepartmentStats();
}

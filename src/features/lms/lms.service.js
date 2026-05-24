import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { randomInt } from 'node:crypto';
import { env } from '../../config/env.js';
import { query, transaction } from '../../db/postgres.js';
import { HttpError, NotFoundError } from '../../shared/httpErrors.js';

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
  const first = words[randomInt(words.length)];
  const second = words[randomInt(words.length)];
  const digits = String(randomInt(1000, 9999));
  return `${first}-${second}-${digits}`;
}

export async function login({ identifier, password }) {
  const result = await query(
    `SELECT id, role, email, password_hash, display_name, student_id
     FROM users
     WHERE lower(email) = lower($1) OR student_id = $1`,
    [identifier]
  );
  const user = result.rows[0];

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

export async function dashboard() {
  const [students, books, loans, overdue, heavyBorrowers] = await Promise.all([
    query('SELECT count(*)::int AS count FROM students'),
    query('SELECT count(*)::int AS count, COALESCE(sum(available_copies), 0)::int AS available FROM books WHERE status = $1', ['ACTIVE']),
    query('SELECT count(*)::int AS count FROM loans WHERE status = $1', ['ISSUED']),
    query('SELECT count(*)::int AS count FROM loans WHERE status = $1 AND due_date < current_date', ['ISSUED']),
    query(`SELECT count(*)::int AS count FROM (
      SELECT student_id FROM loans WHERE status = 'ISSUED' GROUP BY student_id HAVING count(*) > 3
    ) heavy`)
  ]);

  return {
    students: students.rows[0].count,
    books: books.rows[0].count,
    availableCopies: books.rows[0].available,
    activeLoans: loans.rows[0].count,
    overdueLoans: overdue.rows[0].count,
    studentsWithMoreThanThreeBooks: heavyBorrowers.rows[0].count
  };
}

export async function listStudents(filters = {}) {
  const params = [];
  const clauses = [];

  if (filters.search) {
    params.push(`%${filters.search.toLowerCase()}%`);
    clauses.push(`(lower(student_id) LIKE $${params.length} OR lower(first_name || ' ' || last_name) LIKE $${params.length} OR lower(email) LIKE $${params.length})`);
  }

  if (filters.department) {
    params.push(filters.department);
    clauses.push(`department = $${params.length}`);
  }

  if (filters.year) {
    params.push(filters.year);
    clauses.push(`year = $${params.length}`);
  }

  const where = clauses.length ? `WHERE ${clauses.join(' AND ')}` : '';
  const result = await query(
    `SELECT student_id, first_name, last_name, email, department, year, status, created_at
     FROM students ${where}
     ORDER BY created_at DESC
     LIMIT 200`,
    params
  );

  return result.rows;
}

export async function createStudent(payload) {
  return transaction(async (client) => {
    const count = await client.query('SELECT count(*)::int AS count FROM students');
    const sid = studentIdFromName(count.rows[0].count, payload.firstName);
    const password = payload.password || env.STUDENT_DEFAULT_PASSWORD;
    const passwordHash = await bcrypt.hash(password, 12);
    const displayName = `${payload.firstName} ${payload.lastName}`;

    const user = await client.query(
      `INSERT INTO users (role, email, password_hash, display_name, student_id)
       VALUES ('STUDENT', $1, $2, $3, $4)
       RETURNING id`,
      [payload.email, passwordHash, displayName, sid]
    );

    await client.query(
      `INSERT INTO students (student_id, user_id, first_name, last_name, email, department, year)
       VALUES ($1, $2, $3, $4, $5, $6, $7)`,
      [sid, user.rows[0].id, payload.firstName, payload.lastName, payload.email, payload.department, payload.year]
    );

    return {
      studentId: sid,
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
  const result = await query(
    `SELECT student_id, first_name, last_name, email, department, year, status, created_at
     FROM students WHERE student_id = $1`,
    [studentId]
  );

  if (!result.rows[0]) {
    throw new NotFoundError('Student not found');
  }

  return result.rows[0];
}

export async function resetStudentPassword(studentId) {
  const temporaryPassword = generateTemporaryPassword();
  const passwordHash = await bcrypt.hash(temporaryPassword, 12);
  const result = await query(
    `UPDATE users
     SET password_hash = $1
     WHERE student_id = $2 AND role = 'STUDENT'
     RETURNING student_id, email, display_name`,
    [passwordHash, studentId]
  );

  if (!result.rows[0]) {
    throw new NotFoundError('Student login not found');
  }

  return {
    studentId: result.rows[0].student_id,
    name: result.rows[0].display_name,
    email: result.rows[0].email,
    temporaryPassword
  };
}

export async function listCategories() {
  const result = await query('SELECT id, name FROM categories ORDER BY name');
  return result.rows;
}

export async function listBooks(filters = {}) {
  const params = [];
  const clauses = [`b.status = 'ACTIVE'`];

  if (filters.search) {
    params.push(`%${filters.search.toLowerCase()}%`);
    clauses.push(`(lower(b.title) LIKE $${params.length} OR lower(b.author) LIKE $${params.length} OR lower(b.isbn) LIKE $${params.length})`);
  }

  if (filters.categoryId) {
    params.push(filters.categoryId);
    clauses.push(`b.category_id = $${params.length}`);
  }

  if (filters.availability === 'available') {
    clauses.push('b.available_copies > 0');
  }

  if (filters.availability === 'unavailable') {
    clauses.push('b.available_copies = 0');
  }

  const result = await query(
    `SELECT b.id, b.title, b.author, b.isbn, c.name AS category, b.total_copies, b.available_copies, b.shelf_code
     FROM books b
     JOIN categories c ON c.id = b.category_id
     WHERE ${clauses.join(' AND ')}
     ORDER BY b.title
     LIMIT 300`,
    params
  );

  return result.rows;
}

export async function createBook(payload) {
  const result = await query(
    `INSERT INTO books (title, author, isbn, category_id, total_copies, available_copies, shelf_code)
     VALUES ($1, $2, $3, $4, $5, $5, $6)
     RETURNING id, title, author, isbn, category_id, total_copies, available_copies, shelf_code`,
    [payload.title, payload.author, payload.isbn, payload.categoryId, payload.totalCopies, payload.shelfCode]
  );
  return result.rows[0];
}

export async function allotBook(payload) {
  return transaction(async (client) => {
    const student = await client.query('SELECT student_id, status FROM students WHERE student_id = $1', [payload.studentId]);
    if (!student.rows[0]) throw new NotFoundError('Student not found');
    if (student.rows[0].status !== 'ACTIVE') throw new HttpError(409, 'Student is not active');

    const activeCount = await client.query('SELECT count(*)::int AS count FROM loans WHERE student_id = $1 AND status = $2', [payload.studentId, 'ISSUED']);
    if (activeCount.rows[0].count >= 5) throw new HttpError(409, 'Student has reached the 5 book limit');

    const book = await client.query('SELECT id, available_copies FROM books WHERE id = $1 AND status = $2 FOR UPDATE', [payload.bookId, 'ACTIVE']);
    if (!book.rows[0]) throw new NotFoundError('Book not found');
    if (book.rows[0].available_copies < 1) throw new HttpError(409, 'No copies available');

    const loan = await client.query(
      `INSERT INTO loans (student_id, book_id, due_date)
       VALUES ($1, $2, $3)
       RETURNING id, student_id, book_id, issued_at, due_date, status`,
      [payload.studentId, payload.bookId, payload.dueDate]
    );
    await client.query('UPDATE books SET available_copies = available_copies - 1, updated_at = now() WHERE id = $1', [payload.bookId]);

    return loan.rows[0];
  });
}

export async function returnBook(loanId) {
  return transaction(async (client) => {
    const loan = await client.query('SELECT * FROM loans WHERE id = $1 FOR UPDATE', [loanId]);
    if (!loan.rows[0]) throw new NotFoundError('Loan not found');
    if (loan.rows[0].status !== 'ISSUED') throw new HttpError(409, 'Loan is already closed');

    const result = await client.query(
      `UPDATE loans
       SET status = 'RETURNED', returned_at = now(),
           fine_amount = GREATEST((current_date - due_date), 0) * 5
       WHERE id = $1
       RETURNING *`,
      [loanId]
    );
    await client.query('UPDATE books SET available_copies = available_copies + 1, updated_at = now() WHERE id = $1', [loan.rows[0].book_id]);
    return result.rows[0];
  });
}

export async function listLoans(status) {
  const params = [];
  const where = status ? 'WHERE l.status = $1' : '';
  if (status) params.push(status);

  const result = await query(
    `SELECT l.id, l.student_id, s.first_name || ' ' || s.last_name AS student_name,
            l.book_id, b.title AS book_title, c.name AS category,
            l.issued_at, l.due_date, l.returned_at, l.status, l.fine_amount
     FROM loans l
     JOIN students s ON s.student_id = l.student_id
     JOIN books b ON b.id = l.book_id
     JOIN categories c ON c.id = b.category_id
     ${where}
     ORDER BY l.issued_at DESC
     LIMIT 500`,
    params
  );

  return result.rows;
}

export async function studentLoans(studentId) {
  const result = await query(
    `SELECT l.id, l.book_id, b.title, b.author, c.name AS category, l.issued_at, l.due_date, l.returned_at, l.status, l.fine_amount
     FROM loans l
     JOIN books b ON b.id = l.book_id
     JOIN categories c ON c.id = b.category_id
     WHERE l.student_id = $1
     ORDER BY l.issued_at DESC`,
    [studentId]
  );
  return result.rows;
}

export async function availableBooks() {
  const result = await query(
    `SELECT b.id, b.title, b.author, c.name AS category, b.available_copies
     FROM books b JOIN categories c ON c.id = b.category_id
     WHERE b.available_copies > 0 AND b.status = 'ACTIVE'
     ORDER BY b.title`
  );
  return result.rows;
}

export async function studentsWithBooks() {
  const result = await query(
    `SELECT s.student_id, s.first_name, s.last_name, s.department, count(l.id)::int AS active_books
     FROM students s
     JOIN loans l ON l.student_id = s.student_id AND l.status = 'ISSUED'
     GROUP BY s.student_id
     ORDER BY active_books DESC, s.student_id`
  );
  return result.rows;
}

export async function studentsWithoutBooks() {
  const result = await query(
    `SELECT s.student_id, s.first_name, s.last_name, s.department
     FROM students s
     WHERE NOT EXISTS (SELECT 1 FROM loans l WHERE l.student_id = s.student_id AND l.status = 'ISSUED')
     ORDER BY s.student_id`
  );
  return result.rows;
}

export async function studentsWithMoreThanThreeBooks() {
  const result = await query(
    `SELECT s.student_id, s.first_name, s.last_name, s.department, count(l.id)::int AS active_books
     FROM students s
     JOIN loans l ON l.student_id = s.student_id AND l.status = 'ISSUED'
     GROUP BY s.student_id
     HAVING count(l.id) > 3
     ORDER BY active_books DESC`
  );
  return result.rows;
}

export async function overdueLoans(days = 0) {
  const result = await query(
    `SELECT l.id, l.student_id, s.first_name || ' ' || s.last_name AS student_name,
            b.title AS book_title, l.issued_at, l.due_date,
            (current_date - l.due_date)::int AS overdue_days
     FROM loans l
     JOIN students s ON s.student_id = l.student_id
     JOIN books b ON b.id = l.book_id
     WHERE l.status = 'ISSUED' AND l.due_date < current_date - ($1::int)
     ORDER BY overdue_days DESC`,
    [days]
  );
  return result.rows;
}

export async function notReturnedForMonths(months = 3) {
  const result = await query(
    `SELECT l.id, l.student_id, s.first_name || ' ' || s.last_name AS student_name,
            b.title AS book_title, l.issued_at, l.due_date
     FROM loans l
     JOIN students s ON s.student_id = l.student_id
     JOIN books b ON b.id = l.book_id
     WHERE l.status = 'ISSUED' AND l.issued_at < now() - ($1::int * interval '1 month')
     ORDER BY l.issued_at`,
    [months]
  );
  return result.rows;
}

export async function categoryStats() {
  const result = await query(
    `SELECT c.name AS category, count(b.id)::int AS books, COALESCE(sum(b.total_copies), 0)::int AS total_copies,
            COALESCE(sum(b.available_copies), 0)::int AS available_copies
     FROM categories c
     LEFT JOIN books b ON b.category_id = c.id
     GROUP BY c.id
     ORDER BY c.name`
  );
  return result.rows;
}

export async function topBorrowedBooks() {
  const result = await query(
    `SELECT b.id, b.title, b.author, count(l.id)::int AS borrow_count
     FROM books b
     LEFT JOIN loans l ON l.book_id = b.id
     GROUP BY b.id
     ORDER BY borrow_count DESC, b.title
     LIMIT 10`
  );
  return result.rows;
}

export async function departmentStats() {
  const result = await query(
    `SELECT s.department, count(DISTINCT s.student_id)::int AS students, count(l.id)::int AS active_loans
     FROM students s
     LEFT JOIN loans l ON l.student_id = s.student_id AND l.status = 'ISSUED'
     GROUP BY s.department
     ORDER BY s.department`
  );
  return result.rows;
}

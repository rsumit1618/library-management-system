import { query } from '../../db/postgres.js';

function whereFromFilters(filters, mappings) {
  const params = [];
  const clauses = [];

  for (const mapping of mappings) {
    if (filters[mapping.key] === undefined || filters[mapping.key] === '') {
      continue;
    }

    params.push(mapping.value(filters[mapping.key]));
    clauses.push(mapping.clause(params.length));
  }

  return {
    params,
    where: clauses.length ? `WHERE ${clauses.join(' AND ')}` : ''
  };
}

export async function findUserByIdentifier(identifier, db = { query }) {
  const result = await db.query(
    `SELECT id, role, email, password_hash, display_name, student_id
     FROM users
     WHERE lower(email) = lower($1) OR student_id = $1`,
    [identifier]
  );
  return result.rows[0];
}

export async function countStudents(db = { query }) {
  const result = await db.query('SELECT count(*)::int AS count FROM students');
  return result.rows[0].count;
}

export async function getDashboardCounts(db = { query }) {
  const [students, books, loans, overdue, heavyBorrowers] = await Promise.all([
    db.query('SELECT count(*)::int AS count FROM students'),
    db.query('SELECT count(*)::int AS count, COALESCE(sum(available_copies), 0)::int AS available FROM books WHERE status = $1', ['ACTIVE']),
    db.query('SELECT count(*)::int AS count FROM loans WHERE status = $1', ['ISSUED']),
    db.query('SELECT count(*)::int AS count FROM loans WHERE status = $1 AND due_date < current_date', ['ISSUED']),
    db.query(`SELECT count(*)::int AS count FROM (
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

export async function findStudents(filters = {}, db = { query }) {
  const { params, where } = whereFromFilters(filters, [
    {
      key: 'search',
      value: (value) => `%${value.toLowerCase()}%`,
      clause: (index) => `(lower(student_id) LIKE $${index} OR lower(first_name || ' ' || last_name) LIKE $${index} OR lower(email) LIKE $${index})`
    },
    {
      key: 'department',
      value: (value) => value,
      clause: (index) => `department = $${index}`
    },
    {
      key: 'year',
      value: (value) => value,
      clause: (index) => `year = $${index}`
    }
  ]);

  const result = await db.query(
    `SELECT student_id, first_name, last_name, email, department, year, status, created_at
     FROM students ${where}
     ORDER BY created_at DESC
     LIMIT 200`,
    params
  );
  return result.rows;
}

export async function createUser(user, db = { query }) {
  const result = await db.query(
    `INSERT INTO users (role, email, password_hash, display_name, student_id)
     VALUES ($1, $2, $3, $4, $5)
     RETURNING id`,
    [user.role, user.email, user.passwordHash, user.displayName, user.studentId]
  );
  return result.rows[0];
}

export async function createStudent(student, db = { query }) {
  await db.query(
    `INSERT INTO students (student_id, user_id, first_name, last_name, email, department, year)
     VALUES ($1, $2, $3, $4, $5, $6, $7)`,
    [student.studentId, student.userId, student.firstName, student.lastName, student.email, student.department, student.year]
  );
}

export async function findStudentById(studentId, db = { query }) {
  const result = await db.query(
    `SELECT student_id, first_name, last_name, email, department, year, status, created_at
     FROM students WHERE student_id = $1`,
    [studentId]
  );
  return result.rows[0];
}

export async function updateStudentPassword(studentId, passwordHash, db = { query }) {
  const result = await db.query(
    `UPDATE users
     SET password_hash = $1
     WHERE student_id = $2 AND role = 'STUDENT'
     RETURNING student_id, email, display_name`,
    [passwordHash, studentId]
  );
  return result.rows[0];
}

export async function findCategories(db = { query }) {
  const result = await db.query('SELECT id, name FROM categories ORDER BY name');
  return result.rows;
}

export async function findBooks(filters = {}, db = { query }) {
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

  const result = await db.query(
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

export async function insertBook(payload, db = { query }) {
  const result = await db.query(
    `INSERT INTO books (title, author, isbn, category_id, total_copies, available_copies, shelf_code)
     VALUES ($1, $2, $3, $4, $5, $5, $6)
     RETURNING id, title, author, isbn, category_id, total_copies, available_copies, shelf_code`,
    [payload.title, payload.author, payload.isbn, payload.categoryId, payload.totalCopies, payload.shelfCode]
  );
  return result.rows[0];
}

export async function findStudentStatus(studentId, db = { query }) {
  const result = await db.query('SELECT student_id, status FROM students WHERE student_id = $1', [studentId]);
  return result.rows[0];
}

export async function countActiveLoansForStudent(studentId, db = { query }) {
  const result = await db.query(
    'SELECT count(*)::int AS count FROM loans WHERE student_id = $1 AND status = $2',
    [studentId, 'ISSUED']
  );
  return result.rows[0].count;
}

export async function findBookForUpdate(bookId, db = { query }) {
  const result = await db.query(
    'SELECT id, available_copies FROM books WHERE id = $1 AND status = $2 FOR UPDATE',
    [bookId, 'ACTIVE']
  );
  return result.rows[0];
}

export async function insertLoan(payload, db = { query }) {
  const result = await db.query(
    `INSERT INTO loans (student_id, book_id, due_date)
     VALUES ($1, $2, $3)
     RETURNING id, student_id, book_id, issued_at, due_date, status`,
    [payload.studentId, payload.bookId, payload.dueDate]
  );
  return result.rows[0];
}

export async function decrementAvailableCopies(bookId, db = { query }) {
  await db.query('UPDATE books SET available_copies = available_copies - 1, updated_at = now() WHERE id = $1', [bookId]);
}

export async function incrementAvailableCopies(bookId, db = { query }) {
  await db.query('UPDATE books SET available_copies = available_copies + 1, updated_at = now() WHERE id = $1', [bookId]);
}

export async function findLoanForUpdate(loanId, db = { query }) {
  const result = await db.query('SELECT * FROM loans WHERE id = $1 FOR UPDATE', [loanId]);
  return result.rows[0];
}

export async function closeLoanAsReturned(loanId, db = { query }) {
  const result = await db.query(
    `UPDATE loans
     SET status = 'RETURNED', returned_at = now(),
         fine_amount = GREATEST((current_date - due_date), 0) * 5
     WHERE id = $1
     RETURNING *`,
    [loanId]
  );
  return result.rows[0];
}

export async function findLoans(status, db = { query }) {
  const params = [];
  const where = status ? 'WHERE l.status = $1' : '';
  if (status) params.push(status);

  const result = await db.query(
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

export async function findLoansByStudent(studentId, db = { query }) {
  const result = await db.query(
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

export async function findAvailableBooks(db = { query }) {
  const result = await db.query(
    `SELECT b.id, b.title, b.author, c.name AS category, b.available_copies
     FROM books b JOIN categories c ON c.id = b.category_id
     WHERE b.available_copies > 0 AND b.status = 'ACTIVE'
     ORDER BY b.title`
  );
  return result.rows;
}

export async function findStudentsWithBooks(db = { query }) {
  const result = await db.query(
    `SELECT s.student_id, s.first_name, s.last_name, s.department, count(l.id)::int AS active_books
     FROM students s
     JOIN loans l ON l.student_id = s.student_id AND l.status = 'ISSUED'
     GROUP BY s.student_id
     ORDER BY active_books DESC, s.student_id`
  );
  return result.rows;
}

export async function findStudentsWithoutBooks(db = { query }) {
  const result = await db.query(
    `SELECT s.student_id, s.first_name, s.last_name, s.department
     FROM students s
     WHERE NOT EXISTS (SELECT 1 FROM loans l WHERE l.student_id = s.student_id AND l.status = 'ISSUED')
     ORDER BY s.student_id`
  );
  return result.rows;
}

export async function findStudentsWithMoreThanThreeBooks(db = { query }) {
  const result = await db.query(
    `SELECT s.student_id, s.first_name, s.last_name, s.department, count(l.id)::int AS active_books
     FROM students s
     JOIN loans l ON l.student_id = s.student_id AND l.status = 'ISSUED'
     GROUP BY s.student_id
     HAVING count(l.id) > 3
     ORDER BY active_books DESC`
  );
  return result.rows;
}

export async function findOverdueLoans(days = 0, db = { query }) {
  const result = await db.query(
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

export async function findNotReturnedForMonths(months = 3, db = { query }) {
  const result = await db.query(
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

export async function findCategoryStats(db = { query }) {
  const result = await db.query(
    `SELECT c.name AS category, count(b.id)::int AS books, COALESCE(sum(b.total_copies), 0)::int AS total_copies,
            COALESCE(sum(b.available_copies), 0)::int AS available_copies
     FROM categories c
     LEFT JOIN books b ON b.category_id = c.id
     GROUP BY c.id
     ORDER BY c.name`
  );
  return result.rows;
}

export async function findTopBorrowedBooks(db = { query }) {
  const result = await db.query(
    `SELECT b.id, b.title, b.author, count(l.id)::int AS borrow_count
     FROM books b
     LEFT JOIN loans l ON l.book_id = b.id
     GROUP BY b.id
     ORDER BY borrow_count DESC, b.title
     LIMIT 10`
  );
  return result.rows;
}

export async function findDepartmentStats(db = { query }) {
  const result = await db.query(
    `SELECT s.department, count(DISTINCT s.student_id)::int AS students, count(l.id)::int AS active_loans
     FROM students s
     LEFT JOIN loans l ON l.student_id = s.student_id AND l.status = 'ISSUED'
     GROUP BY s.department
     ORDER BY s.department`
  );
  return result.rows;
}

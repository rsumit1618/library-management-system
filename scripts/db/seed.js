import bcrypt from 'bcryptjs';
import dotenv from 'dotenv';
import pg from 'pg';

dotenv.config();

const { Pool } = pg;
const pool = new Pool({
  connectionString: process.env.DATABASE_URL || 'postgres://lms_user:lms_password@localhost:5432/library_management'
});

const adminEmail = process.env.ADMIN_EMAIL || 'admin@library.local';
const adminPassword = process.env.ADMIN_PASSWORD || 'Admin@12345';
const studentPassword = process.env.STUDENT_DEFAULT_PASSWORD || 'Student@123';
const departments = ['Computer Science', 'Information Technology', 'Electronics', 'Mechanical', 'Civil'];
const firstNames = [
  'Aarav', 'Ananya', 'Kabir', 'Meera', 'Rohan', 'Sara', 'Vihaan', 'Zoya', 'Ishaan', 'Kavya',
  'Aditya', 'Nisha', 'Dev', 'Priya', 'Arjun', 'Tara', 'Kiran', 'Neha', 'Yash', 'Riya',
  'Vivaan', 'Diya', 'Om', 'Aisha', 'Reyansh', 'Ira', 'Atharv', 'Mira', 'Shaurya', 'Sana',
  'Krish', 'Anika', 'Manav', 'Pooja', 'Harsh', 'Tanvi', 'Rudra', 'Siya', 'Nikhil', 'Myra',
  'Varun', 'Avni', 'Rahul', 'Jiya', 'Samar', 'Kiara', 'Ayaan', 'Navya', 'Parth', 'Ahana'
];
const lastNames = ['Sharma', 'Rao', 'Khan', 'Iyer', 'Kapoor', 'Thomas', 'Nair', 'Fernandes', 'Mehta', 'Patel'];
const categories = [
  'Software Engineering',
  'Programming',
  'Database',
  'Distributed Systems',
  'DevOps',
  'Computer Science',
  'API Design',
  'Software Architecture'
];
const books = [
  ['Clean Code', 'Robert C. Martin', '9780132350884', 1, 8, 'SE-A1'],
  ['Design Patterns', 'Erich Gamma', '9780201633610', 1, 6, 'SE-A2'],
  ['Refactoring', 'Martin Fowler', '9780134757599', 1, 7, 'SE-A3'],
  ['The Pragmatic Programmer', 'David Thomas', '9780135957059', 2, 8, 'PG-P1'],
  ['Effective Java', 'Joshua Bloch', '9780134685991', 2, 5, 'PG-J1'],
  ['You Do Not Know JS', 'Kyle Simpson', '9781491904244', 2, 5, 'PG-JS1'],
  ['Database Internals', 'Alex Petrov', '9781492052203', 3, 6, 'DB-F1'],
  ['SQL Antipatterns', 'Bill Karwin', '9781934356555', 3, 4, 'DB-F2'],
  ['Designing Data-Intensive Applications', 'Martin Kleppmann', '9781491950296', 4, 7, 'DS-B1'],
  ['Monolith to Microservices', 'Sam Newman', '9781492043454', 4, 4, 'DS-B2'],
  ['Kubernetes Up and Running', 'Brendan Burns', '9781492078005', 5, 6, 'DO-K1'],
  ['Docker in Action', 'Jeff Nickoloff', '9781617294433', 5, 6, 'DO-D1'],
  ['Introduction to Algorithms', 'Thomas H. Cormen', '9780262033848', 6, 10, 'CS-G1'],
  ['Computer Networking', 'James Kurose', '9780133594140', 6, 5, 'CS-N1'],
  ['API Design Patterns', 'JJ Geewax', '9781617295850', 7, 5, 'API-A1'],
  ['RESTful Web APIs', 'Leonard Richardson', '9781449358068', 7, 4, 'API-R1'],
  ['Clean Architecture', 'Robert C. Martin', '9780134494166', 8, 5, 'SA-D1'],
  ['Learning Domain-Driven Design', 'Vlad Khononov', '9781098113161', 8, 4, 'SA-D2'],
  ['Release It', 'Michael Nygard', '9781680502398', 5, 4, 'PE-R1'],
  ['Node.js Design Patterns', 'Mario Casciaro', '9781839214110', 2, 6, 'BD-N1']
];

function studentId(index, firstName) {
  return `STU-2026-${String(index + 1).padStart(3, '0')}-${firstName.slice(0, 3).toUpperCase()}`;
}

async function seed() {
  const client = await pool.connect();

  try {
    await client.query('BEGIN');
    await client.query('TRUNCATE loans, books, categories, students, users RESTART IDENTITY CASCADE');

    const adminHash = await bcrypt.hash(adminPassword, 12);
    await client.query(
      'INSERT INTO users (role, email, password_hash, display_name) VALUES ($1, $2, $3, $4)',
      ['ADMIN', adminEmail, adminHash, 'Library Admin']
    );

    for (const name of categories) {
      await client.query('INSERT INTO categories (name) VALUES ($1)', [name]);
    }

    for (const [title, author, isbn, categoryId, totalCopies, shelfCode] of books) {
      await client.query(
        `INSERT INTO books (title, author, isbn, category_id, total_copies, available_copies, shelf_code)
         VALUES ($1, $2, $3, $4, $5, $5, $6)`,
        [title, author, isbn, categoryId, totalCopies, shelfCode]
      );
    }

    const studentHash = await bcrypt.hash(studentPassword, 12);
    for (let index = 0; index < 50; index += 1) {
      const firstName = firstNames[index];
      const lastName = lastNames[index % lastNames.length];
      const sid = studentId(index, firstName);
      const email = `${firstName}.${lastName}.${index + 1}@student.local`.toLowerCase();
      const department = departments[index % departments.length];
      const year = (index % 4) + 1;

      const user = await client.query(
        `INSERT INTO users (role, email, password_hash, display_name, student_id)
         VALUES ($1, $2, $3, $4, $5)
         RETURNING id`,
        ['STUDENT', email, studentHash, `${firstName} ${lastName}`, sid]
      );

      await client.query(
        `INSERT INTO students (student_id, user_id, first_name, last_name, email, department, year)
         VALUES ($1, $2, $3, $4, $5, $6, $7)`,
        [sid, user.rows[0].id, firstName, lastName, email, department, year]
      );
    }

    const seededLoans = [
      ['STU-2026-001-AAR', 1, 140],
      ['STU-2026-001-AAR', 2, 110],
      ['STU-2026-001-AAR', 3, 95],
      ['STU-2026-001-AAR', 4, 10],
      ['STU-2026-002-ANA', 5, 20],
      ['STU-2026-003-KAB', 6, 125],
      ['STU-2026-004-MEE', 7, 5],
      ['STU-2026-005-ROH', 8, 100],
      ['STU-2026-006-SAR', 9, 30],
      ['STU-2026-007-VIH', 10, 15],
      ['STU-2026-008-ZOY', 11, 91],
      ['STU-2026-009-ISH', 12, 7]
    ];

    for (const [sid, bookId, ageDays] of seededLoans) {
      const issuedAt = new Date(Date.now() - ageDays * 24 * 60 * 60 * 1000);
      const dueDate = new Date(issuedAt.getTime() + 30 * 24 * 60 * 60 * 1000);
      await client.query(
        `INSERT INTO loans (student_id, book_id, issued_at, due_date, status)
         VALUES ($1, $2, $3, $4, 'ISSUED')`,
        [sid, bookId, issuedAt.toISOString(), dueDate.toISOString().slice(0, 10)]
      );
      await client.query('UPDATE books SET available_copies = available_copies - 1 WHERE id = $1', [bookId]);
    }

    await client.query('COMMIT');
    console.log('Database seed completed.');
    console.log(`Admin login: ${adminEmail} / ${adminPassword}`);
    console.log(`Student login example: STU-2026-001-AAR / ${studentPassword}`);
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
    await pool.end();
  }
}

await seed();

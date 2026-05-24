import React, { useEffect, useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';
import './styles.css';

const apiBase = '/api/v1/lms';
const reportButtons = [
  ['All students', '/students'],
  ['Students with books', '/reports/students-with-books'],
  ['Students without books', '/reports/students-without-books'],
  ['More than 3 books', '/reports/students-more-than-3-books'],
  ['Overdue books', '/reports/overdue'],
  ['Not returned 3 months', '/reports/not-returned-3-months'],
  ['Category stats', '/reports/category-stats'],
  ['Top borrowed books', '/reports/top-borrowed-books'],
  ['Department stats', '/reports/department-stats'],
  ['All active loans', '/loans?status=ISSUED']
];

function readSession() {
  try {
    return JSON.parse(localStorage.getItem('lms-session')) || null;
  } catch {
    return null;
  }
}

function writeSession(session) {
  if (session) {
    localStorage.setItem('lms-session', JSON.stringify(session));
  } else {
    localStorage.removeItem('lms-session');
  }
}

async function request(path, token, options = {}) {
  const response = await fetch(`${apiBase}${path}`, {
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {})
    },
    credentials: 'same-origin',
    ...options
  });
  const payload = await response.json();

  if (!response.ok) {
    throw Object.assign(new Error(payload.error?.message || 'Request failed'), { payload });
  }

  return payload;
}

function Button({ children, variant = 'primary', ...props }) {
  const variants = {
    primary: 'bg-blue-600 text-white hover:bg-blue-700',
    secondary: 'bg-slate-200 text-slate-950 hover:bg-slate-300',
    danger: 'bg-red-700 text-white hover:bg-red-800'
  };

  return (
    <button className={`min-h-10 rounded-md px-4 font-bold transition ${variants[variant]} disabled:opacity-60`} type="button" {...props}>
      {children}
    </button>
  );
}

function Panel({ title, children }) {
  return (
    <section className="rounded-lg border border-slate-200 bg-white p-5">
      <h2 className="mb-4 text-lg font-bold text-slate-950">{title}</h2>
      {children}
    </section>
  );
}

function Field({ label, children }) {
  return <label className="grid gap-2 text-sm font-bold text-slate-700">{label}{children}</label>;
}

function Stat({ label, value }) {
  return (
    <article className="rounded-lg border border-slate-200 bg-white p-4">
      <strong className="block text-3xl text-slate-950">{value ?? '-'}</strong>
      <span className="text-sm font-semibold text-slate-500">{label}</span>
    </article>
  );
}

function Login({ onLogin }) {
  const [form, setForm] = useState({ identifier: 'admin@library.local', password: 'Admin@12345' });
  const [error, setError] = useState('');

  async function submit(event) {
    event.preventDefault();
    setError('');

    try {
      const payload = await request('/auth/login', null, {
        method: 'POST',
        body: JSON.stringify(form)
      });
      onLogin(payload.data);
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <main className="mx-auto grid min-h-screen max-w-md place-items-center px-5">
      <Panel title="Library Login">
        <form className="grid gap-4" onSubmit={submit}>
          <Field label="Email or student ID">
            <input className="input" onChange={(e) => setForm({ ...form, identifier: e.target.value })} required value={form.identifier} />
          </Field>
          <Field label="Password">
            <input className="input" onChange={(e) => setForm({ ...form, password: e.target.value })} required type="password" value={form.password} />
          </Field>
          {error ? <p className="rounded-md bg-red-50 p-3 text-sm font-semibold text-red-700">{error}</p> : null}
          <Button type="submit">Login</Button>
          <p className="text-sm text-slate-500">Admin: admin@library.local / Admin@12345</p>
          <p className="text-sm text-slate-500">Student: STU-2026-001-AAR / Student@123</p>
        </form>
      </Panel>
    </main>
  );
}

function AdminApp({ session, onLogout }) {
  const [dashboard, setDashboard] = useState(null);
  const [categories, setCategories] = useState([]);
  const [books, setBooks] = useState([]);
  const [students, setStudents] = useState([]);
  const [result, setResult] = useState({});
  const [studentForm, setStudentForm] = useState({ firstName: '', lastName: '', email: '', department: 'Computer Science', year: 1 });
  const [loanForm, setLoanForm] = useState({ studentId: '', bookId: '', dueDate: '' });
  const [bookForm, setBookForm] = useState({ title: '', author: '', isbn: '', categoryId: '', totalCopies: 1, shelfCode: '' });

  const availableBooks = useMemo(() => books.filter((book) => book.available_copies > 0), [books]);

  async function run(path, options) {
    try {
      const payload = await request(path, session.token, options);
      setResult(payload);
      return payload;
    } catch (error) {
      setResult(error.payload || { error: { message: error.message } });
      return null;
    }
  }

  async function refresh() {
    const [dash, cats, bookList, studentList] = await Promise.all([
      request('/admin/dashboard', session.token),
      request('/categories', session.token),
      request('/books', session.token),
      request('/students', session.token)
    ]);
    setDashboard(dash.data);
    setCategories(cats.data);
    setBooks(bookList.data);
    setStudents(studentList.data);
    setResult({ data: { dashboard: dash.data, students: studentList.data.length, books: bookList.data.length } });
  }

  useEffect(() => {
    refresh();
  }, []);

  async function createStudent(event) {
    event.preventDefault();
    const payload = await run('/students', { method: 'POST', body: JSON.stringify(studentForm) });
    if (payload) {
      setStudentForm({ firstName: '', lastName: '', email: '', department: 'Computer Science', year: 1 });
      await refresh();
    }
  }

  async function createBook(event) {
    event.preventDefault();
    const payload = await run('/books', { method: 'POST', body: JSON.stringify(bookForm) });
    if (payload) {
      setBookForm({ title: '', author: '', isbn: '', categoryId: '', totalCopies: 1, shelfCode: '' });
      await refresh();
    }
  }

  async function allotBook(event) {
    event.preventDefault();
    const payload = await run('/loans', { method: 'POST', body: JSON.stringify(loanForm) });
    if (payload) {
      setLoanForm({ studentId: '', bookId: '', dueDate: '' });
      await refresh();
    }
  }

  async function resetStudentPassword(studentId) {
    await run(`/students/${studentId}/password/reset`, { method: 'POST' });
  }

  return (
    <main className="mx-auto max-w-7xl px-5 py-7">
      <header className="mb-5 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="mb-1 text-sm font-extrabold uppercase text-slate-500">Production Library Management</p>
          <h1 className="text-4xl font-bold text-slate-950">Admin Dashboard</h1>
        </div>
        <div className="grid gap-2 sm:flex">
          <Button onClick={refresh} variant="secondary">Refresh</Button>
          <Button onClick={onLogout} variant="danger">Logout</Button>
        </div>
      </header>

      <section className="mb-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-6">
        <Stat label="Students" value={dashboard?.students} />
        <Stat label="Books" value={dashboard?.books} />
        <Stat label="Available Copies" value={dashboard?.availableCopies} />
        <Stat label="Active Loans" value={dashboard?.activeLoans} />
        <Stat label="Overdue" value={dashboard?.overdueLoans} />
        <Stat label="> 3 Books" value={dashboard?.studentsWithMoreThanThreeBooks} />
      </section>

      <section className="grid gap-4 lg:grid-cols-4">
        <Panel title="Add Student">
          <form className="grid gap-3" onSubmit={createStudent}>
            <Field label="First name"><input className="input" required value={studentForm.firstName} onChange={(e) => setStudentForm({ ...studentForm, firstName: e.target.value })} /></Field>
            <Field label="Last name"><input className="input" required value={studentForm.lastName} onChange={(e) => setStudentForm({ ...studentForm, lastName: e.target.value })} /></Field>
            <Field label="Email"><input className="input" required type="email" value={studentForm.email} onChange={(e) => setStudentForm({ ...studentForm, email: e.target.value })} /></Field>
            <Field label="Department"><input className="input" required value={studentForm.department} onChange={(e) => setStudentForm({ ...studentForm, department: e.target.value })} /></Field>
            <Field label="Year"><input className="input" min="1" max="6" required type="number" value={studentForm.year} onChange={(e) => setStudentForm({ ...studentForm, year: Number(e.target.value) })} /></Field>
            <Button type="submit">Create Student</Button>
          </form>
        </Panel>

        <Panel title="Allot Book">
          <form className="grid gap-3" onSubmit={allotBook}>
            <Field label="Student">
              <select className="input" required value={loanForm.studentId} onChange={(e) => setLoanForm({ ...loanForm, studentId: e.target.value })}>
                <option value="">Select student</option>
                {students.map((student) => <option key={student.student_id} value={student.student_id}>{student.student_id} - {student.first_name} {student.last_name}</option>)}
              </select>
            </Field>
            <Field label="Book">
              <select className="input" required value={loanForm.bookId} onChange={(e) => setLoanForm({ ...loanForm, bookId: e.target.value })}>
                <option value="">Select available book</option>
                {availableBooks.map((book) => <option key={book.id} value={book.id}>{book.title} ({book.category})</option>)}
              </select>
            </Field>
            <Field label="Due date"><input className="input" required type="date" value={loanForm.dueDate} onChange={(e) => setLoanForm({ ...loanForm, dueDate: e.target.value })} /></Field>
            <Button type="submit">Allot Book</Button>
          </form>
        </Panel>

        <Panel title="Add Book">
          <form className="grid gap-3" onSubmit={createBook}>
            <Field label="Title"><input className="input" required value={bookForm.title} onChange={(e) => setBookForm({ ...bookForm, title: e.target.value })} /></Field>
            <Field label="Author"><input className="input" required value={bookForm.author} onChange={(e) => setBookForm({ ...bookForm, author: e.target.value })} /></Field>
            <Field label="ISBN"><input className="input" required value={bookForm.isbn} onChange={(e) => setBookForm({ ...bookForm, isbn: e.target.value })} /></Field>
            <Field label="Category">
              <select className="input" required value={bookForm.categoryId} onChange={(e) => setBookForm({ ...bookForm, categoryId: Number(e.target.value) })}>
                <option value="">Select category</option>
                {categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}
              </select>
            </Field>
            <Field label="Copies"><input className="input" min="1" required type="number" value={bookForm.totalCopies} onChange={(e) => setBookForm({ ...bookForm, totalCopies: Number(e.target.value) })} /></Field>
            <Field label="Shelf"><input className="input" required value={bookForm.shelfCode} onChange={(e) => setBookForm({ ...bookForm, shelfCode: e.target.value })} /></Field>
            <Button type="submit">Add Book</Button>
          </form>
        </Panel>

        <Panel title="One Click Queries">
          <div className="grid gap-2">
            {reportButtons.map(([label, path]) => <Button key={path} onClick={() => run(path)} variant="secondary">{label}</Button>)}
          </div>
        </Panel>
      </section>

      <section className="mt-4 grid gap-4 lg:grid-cols-[1fr_1fr]">
        <Panel title="Students">
          <div className="max-h-96 overflow-auto">
            {students.slice(0, 80).map((student) => (
              <article className="record" key={student.student_id}>
                <div>
                  <h3 className="font-bold">{student.student_id} - {student.first_name} {student.last_name}</h3>
                  <p className="text-sm text-slate-600">{student.department} | Year {student.year}</p>
                </div>
                <div className="grid gap-2 sm:flex">
                  <Button onClick={() => run(`/students/${student.student_id}/loans`)} variant="secondary">Loans</Button>
                  <Button onClick={() => resetStudentPassword(student.student_id)} variant="secondary">New Password</Button>
                </div>
              </article>
            ))}
          </div>
        </Panel>

        <Panel title="API Result">
          <pre className="min-h-96 overflow-auto rounded-lg bg-slate-950 p-4 text-sm text-cyan-100">{JSON.stringify(result, null, 2)}</pre>
        </Panel>
      </section>
    </main>
  );
}

function StudentApp({ session, onLogout }) {
  const [loans, setLoans] = useState([]);
  const [books, setBooks] = useState([]);

  async function refresh() {
    const [loanPayload, bookPayload] = await Promise.all([
      request('/me/loans', session.token),
      request('/books/available', session.token)
    ]);
    setLoans(loanPayload.data);
    setBooks(bookPayload.data);
  }

  useEffect(() => {
    refresh();
  }, []);

  return (
    <main className="mx-auto max-w-5xl px-5 py-7">
      <header className="mb-5 flex justify-between gap-4">
        <div>
          <p className="text-sm font-extrabold uppercase text-slate-500">{session.user.studentId}</p>
          <h1 className="text-4xl font-bold">Student Portal</h1>
        </div>
        <Button onClick={onLogout} variant="danger">Logout</Button>
      </header>
      <section className="grid gap-4 lg:grid-cols-2">
        <Panel title="My Loans">
          <div className="grid gap-3">
            {loans.map((loan) => (
              <article className="record" key={loan.id}>
                <div>
                  <h3 className="font-bold">{loan.title}</h3>
                  <p className="text-sm text-slate-600">{loan.author} | due {loan.due_date}</p>
                </div>
                <span className="badge">{loan.status}</span>
              </article>
            ))}
          </div>
        </Panel>
        <Panel title="Available Books">
          <div className="grid gap-3">
            {books.map((book) => (
              <article className="record" key={book.id}>
                <div>
                  <h3 className="font-bold">{book.title}</h3>
                  <p className="text-sm text-slate-600">{book.author} | {book.category}</p>
                </div>
                <span className="badge">{book.available_copies}</span>
              </article>
            ))}
          </div>
        </Panel>
      </section>
    </main>
  );
}

function App() {
  const [session, setSession] = useState(readSession());

  function handleLogin(nextSession) {
    writeSession(nextSession);
    setSession(nextSession);
  }

  function logout() {
    writeSession(null);
    setSession(null);
  }

  if (!session) return <Login onLogin={handleLogin} />;
  if (session.user.role === 'ADMIN') return <AdminApp onLogout={logout} session={session} />;
  return <StudentApp onLogout={logout} session={session} />;
}

createRoot(document.querySelector('#root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);

import React, { useEffect, useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';
import './styles.css';

const apiBase = '/api/v1/library';
const emptyQuery = { search: '', category: '', status: '', branchId: '' };
const emptyMember = { name: '', email: '', membershipTier: 'standard' };
const emptyLoan = { bookId: '', memberId: '', dueDate: '' };
const categories = [
  'API Design',
  'Backend Development',
  'Computer Science',
  'Database',
  'DevOps',
  'Distributed Systems',
  'Production Engineering',
  'Programming',
  'Software Architecture',
  'Software Engineering'
];
const branches = [
  ['br-central', 'Central Library'],
  ['br-north', 'North Campus Library'],
  ['br-west', 'West Research Library']
];

async function apiRequest(path, options = {}) {
  const response = await fetch(`${apiBase}${path}`, {
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    credentials: 'same-origin',
    ...options
  });
  const payload = await response.json();

  if (!response.ok) {
    throw Object.assign(new Error(payload.error?.message || 'Request failed'), { payload });
  }

  return payload;
}

function cleanPayload(payload) {
  return Object.fromEntries(Object.entries(payload).filter(([, value]) => value !== ''));
}

function StatCard({ label, value }) {
  return (
    <article className="rounded-lg border border-slate-200 bg-white p-4">
      <strong className="block text-3xl font-bold text-slate-950">{value}</strong>
      <span className="text-sm font-semibold text-slate-500">{label}</span>
    </article>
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
  return (
    <label className="grid gap-2 text-sm font-bold text-slate-700">
      {label}
      {children}
    </label>
  );
}

function Button({ children, variant = 'primary', ...props }) {
  const classes = variant === 'danger'
    ? 'bg-red-700 text-white hover:bg-red-800'
    : variant === 'secondary'
      ? 'bg-slate-200 text-slate-950 hover:bg-slate-300'
      : 'bg-blue-600 text-white hover:bg-blue-700';

  return (
    <button
      className={`min-h-10 rounded-md px-4 font-bold transition ${classes} disabled:cursor-not-allowed disabled:opacity-60`}
      type="button"
      {...props}
    >
      {children}
    </button>
  );
}

function App() {
  const [stats, setStats] = useState(null);
  const [books, setBooks] = useState([]);
  const [loans, setLoans] = useState([]);
  const [query, setQuery] = useState(emptyQuery);
  const [member, setMember] = useState(emptyMember);
  const [loan, setLoan] = useState(emptyLoan);
  const [response, setResponse] = useState({});
  const [isLoading, setIsLoading] = useState(false);

  const openLoans = useMemo(() => loans.filter((entry) => entry.status === 'open'), [loans]);

  async function runAndShow(work) {
    setIsLoading(true);
    try {
      const payload = await work();
      setResponse(payload);
      return payload;
    } catch (error) {
      setResponse(error.payload || { error: { message: error.message } });
      return null;
    } finally {
      setIsLoading(false);
    }
  }

  async function loadStats() {
    const payload = await apiRequest('/stats');
    setStats(payload.data);
    return payload;
  }

  async function runBookQuery(nextQuery = query) {
    const queryString = new URLSearchParams(cleanPayload(nextQuery)).toString();
    const payload = await apiRequest(`/books${queryString ? `?${queryString}` : ''}`);
    setBooks(payload.data);
    return payload;
  }

  async function loadLoans() {
    const payload = await apiRequest('/loans');
    setLoans(payload.data);
    return payload;
  }

  async function refreshAll() {
    const [statsPayload, booksPayload, loansPayload] = await Promise.all([
      loadStats(),
      runBookQuery(),
      loadLoans()
    ]);

    return {
      data: {
        stats: statsPayload.data,
        books: booksPayload.meta,
        loans: { count: loansPayload.data.length }
      }
    };
  }

  useEffect(() => {
    runAndShow(refreshAll);
  }, []);

  function updateQuery(event) {
    setQuery({ ...query, [event.target.name]: event.target.value });
  }

  function updateMember(event) {
    setMember({ ...member, [event.target.name]: event.target.value });
  }

  function updateLoan(event) {
    setLoan({ ...loan, [event.target.name]: event.target.value });
  }

  async function handleQuery(event) {
    event.preventDefault();
    await runAndShow(() => runBookQuery());
  }

  async function handleMember(event) {
    event.preventDefault();
    const payload = await runAndShow(() => apiRequest('/members', {
      method: 'POST',
      body: JSON.stringify(cleanPayload(member))
    }));

    if (payload) {
      setMember(emptyMember);
      await runAndShow(refreshAll);
    }
  }

  async function handleLoan(event) {
    event.preventDefault();
    const payload = await runAndShow(() => apiRequest('/loans', {
      method: 'POST',
      body: JSON.stringify(cleanPayload(loan))
    }));

    if (payload) {
      setLoan(emptyLoan);
      await runAndShow(refreshAll);
    }
  }

  async function returnLoan(id) {
    const payload = await runAndShow(() => apiRequest(`/loans/${encodeURIComponent(id)}/return`, {
      method: 'POST'
    }));

    if (payload) {
      await runAndShow(refreshAll);
    }
  }

  async function resetAll() {
    const payload = await runAndShow(() => apiRequest('/reset', { method: 'POST' }));

    if (payload) {
      setQuery(emptyQuery);
      await runAndShow(refreshAll);
    }
  }

  return (
    <main className="mx-auto max-w-7xl px-5 py-7">
      <section className="mb-5 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="mb-1 text-sm font-extrabold uppercase text-slate-500">React Production API Console</p>
          <h1 className="text-4xl font-bold leading-tight text-slate-950">Library Management System</h1>
        </div>
        <div className="grid gap-2 sm:flex">
          <Button disabled={isLoading} onClick={() => runAndShow(refreshAll)} variant="secondary">Refresh</Button>
          <Button disabled={isLoading} onClick={resetAll} variant="danger">Reset All Work</Button>
        </div>
      </section>

      <section className="mb-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        <StatCard label="Books" value={stats?.books ?? '-'} />
        <StatCard label="Available" value={stats?.availableBooks ?? '-'} />
        <StatCard label="Members" value={stats?.members ?? '-'} />
        <StatCard label="Open Loans" value={stats?.openLoans ?? '-'} />
        <StatCard label="Branches" value={stats?.branches ?? '-'} />
      </section>

      <section className="grid gap-4 lg:grid-cols-4">
        <Panel title="Run Book Query">
          <form className="grid gap-3" onSubmit={handleQuery}>
            <Field label="Search">
              <input className="input" name="search" onChange={updateQuery} placeholder="title, ISBN, author" value={query.search} />
            </Field>
            <Field label="Category">
              <select className="input" name="category" onChange={updateQuery} value={query.category}>
                <option value="">All categories</option>
                {categories.map((category) => <option key={category}>{category}</option>)}
              </select>
            </Field>
            <Field label="Status">
              <select className="input" name="status" onChange={updateQuery} value={query.status}>
                <option value="">Any status</option>
                <option value="available">available</option>
                <option value="checked_out">checked_out</option>
                <option value="maintenance">maintenance</option>
                <option value="lost">lost</option>
              </select>
            </Field>
            <Field label="Branch">
              <select className="input" name="branchId" onChange={updateQuery} value={query.branchId}>
                <option value="">All branches</option>
                {branches.map(([id, name]) => <option key={id} value={id}>{name}</option>)}
              </select>
            </Field>
            <Button disabled={isLoading} type="submit">Run Query</Button>
          </form>
        </Panel>

        <Panel title="Create Member">
          <form className="grid gap-3" onSubmit={handleMember}>
            <Field label="Name">
              <input className="input" minLength="2" name="name" onChange={updateMember} placeholder="Member name" required value={member.name} />
            </Field>
            <Field label="Email">
              <input className="input" name="email" onChange={updateMember} placeholder="member@example.com" required type="email" value={member.email} />
            </Field>
            <Field label="Tier">
              <select className="input" name="membershipTier" onChange={updateMember} value={member.membershipTier}>
                <option value="standard">standard</option>
                <option value="premium">premium</option>
                <option value="student">student</option>
                <option value="senior">senior</option>
              </select>
            </Field>
            <Button disabled={isLoading} type="submit">Create Member</Button>
          </form>
        </Panel>

        <Panel title="Issue Loan">
          <form className="grid gap-3" onSubmit={handleLoan}>
            <Field label="Book ID">
              <input className="input" name="bookId" onChange={updateLoan} placeholder="book-1001" required value={loan.bookId} />
            </Field>
            <Field label="Member ID">
              <input className="input" name="memberId" onChange={updateLoan} placeholder="mem-2001" required value={loan.memberId} />
            </Field>
            <Field label="Due Date">
              <input className="input" name="dueDate" onChange={updateLoan} required type="date" value={loan.dueDate} />
            </Field>
            <Button disabled={isLoading} type="submit">Issue Book</Button>
          </form>
        </Panel>

        <Panel title="API Response">
          <pre className="min-h-72 overflow-auto rounded-lg bg-slate-950 p-4 text-sm text-cyan-100">{JSON.stringify(response, null, 2)}</pre>
        </Panel>
      </section>

      <section className="mt-4 grid gap-4 lg:grid-cols-[1.25fr_1fr]">
        <Panel title="Books">
          <div className="grid gap-3">
            {books.length === 0 ? <p className="text-slate-500">No books match this query.</p> : books.map((book) => (
              <article className="record" key={book.id}>
                <div>
                  <h3 className="mb-1 font-bold text-slate-950">{book.title}</h3>
                  <p className="text-sm text-slate-600">{book.authors.join(', ')} | {book.category}</p>
                  <small className="text-sm text-slate-500">{book.id} | {book.branchId} | shelf {book.shelf}</small>
                </div>
                <span className="badge">{book.status}</span>
              </article>
            ))}
          </div>
        </Panel>

        <Panel title="Open Loans">
          <div className="grid gap-3">
            {openLoans.length === 0 ? <p className="text-slate-500">No open loans.</p> : openLoans.map((entry) => (
              <article className="record" key={entry.id}>
                <div>
                  <h3 className="mb-1 font-bold text-slate-950">{entry.book?.title || entry.bookId}</h3>
                  <p className="text-sm text-slate-600">{entry.member?.name || entry.memberId} | due {entry.dueDate}</p>
                  <small className="text-sm text-slate-500">{entry.id}</small>
                </div>
                <Button disabled={isLoading} onClick={() => returnLoan(entry.id)} variant="secondary">Return</Button>
              </article>
            ))}
          </div>
        </Panel>
      </section>
    </main>
  );
}

createRoot(document.querySelector('#root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);

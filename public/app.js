const apiBase = '/api/v1/library';
const responseOutput = document.querySelector('#responseOutput');
const booksList = document.querySelector('#booksList');
const loansList = document.querySelector('#loansList');
const stats = document.querySelector('#stats');
const queryForm = document.querySelector('#queryForm');
const memberForm = document.querySelector('#memberForm');
const loanForm = document.querySelector('#loanForm');
const refreshBtn = document.querySelector('#refreshBtn');
const resetBtn = document.querySelector('#resetBtn');

function showResponse(payload) {
  responseOutput.textContent = JSON.stringify(payload, null, 2);
}

function formToPayload(form) {
  return Object.fromEntries([...new FormData(form).entries()].filter(([, value]) => value !== ''));
}

async function request(path, options = {}) {
  const response = await fetch(`${apiBase}${path}`, {
    headers: { 'Content-Type': 'application/json' },
    ...options
  });
  const payload = await response.json();
  showResponse(payload);

  if (!response.ok) {
    throw new Error(payload.error?.message || 'Request failed');
  }

  return payload;
}

function renderStats(data) {
  stats.innerHTML = `
    <article><strong>${data.books}</strong><span>Books</span></article>
    <article><strong>${data.availableBooks}</strong><span>Available</span></article>
    <article><strong>${data.members}</strong><span>Members</span></article>
    <article><strong>${data.openLoans}</strong><span>Open Loans</span></article>
    <article><strong>${data.branches}</strong><span>Branches</span></article>
  `;
}

function renderBooks(books) {
  booksList.innerHTML = '';

  if (books.length === 0) {
    booksList.innerHTML = '<p>No books match this query.</p>';
    return;
  }

  for (const book of books) {
    const record = document.createElement('article');
    record.className = 'record';
    record.innerHTML = `
      <div>
        <h3></h3>
        <p></p>
        <small></small>
      </div>
      <span class="badge"></span>
    `;
    record.querySelector('h3').textContent = book.title;
    record.querySelector('p').textContent = `${book.authors.join(', ')} | ${book.category}`;
    record.querySelector('small').textContent = `${book.id} | ${book.branchId} | shelf ${book.shelf}`;
    record.querySelector('.badge').textContent = book.status;
    booksList.append(record);
  }
}

function renderLoans(loans) {
  loansList.innerHTML = '';
  const openLoans = loans.filter((loan) => loan.status === 'open');

  if (openLoans.length === 0) {
    loansList.innerHTML = '<p>No open loans.</p>';
    return;
  }

  for (const loan of openLoans) {
    const record = document.createElement('article');
    record.className = 'record loan-record';
    record.innerHTML = `
      <div>
        <h3></h3>
        <p></p>
        <small></small>
      </div>
      <button type="button">Return</button>
    `;
    record.querySelector('h3').textContent = loan.book?.title || loan.bookId;
    record.querySelector('p').textContent = `${loan.member?.name || loan.memberId} | due ${loan.dueDate}`;
    record.querySelector('small').textContent = loan.id;
    record.querySelector('button').addEventListener('click', () => returnLoan(loan.id));
    loansList.append(record);
  }
}

async function loadStats() {
  const payload = await request('/stats');
  renderStats(payload.data);
}

async function runBookQuery() {
  const query = new URLSearchParams(formToPayload(queryForm)).toString();
  const payload = await request(`/books${query ? `?${query}` : ''}`);
  renderBooks(payload.data);
}

async function loadLoans() {
  const payload = await request('/loans');
  renderLoans(payload.data);
}

async function refreshAll() {
  await loadStats();
  await runBookQuery();
  await loadLoans();
}

async function returnLoan(id) {
  await request(`/loans/${id}/return`, { method: 'POST' });
  await refreshAll();
}

queryForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  await runBookQuery();
});

memberForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  await request('/members', {
    method: 'POST',
    body: JSON.stringify(formToPayload(memberForm))
  });
  memberForm.reset();
  await refreshAll();
});

loanForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  await request('/loans', {
    method: 'POST',
    body: JSON.stringify(formToPayload(loanForm))
  });
  loanForm.reset();
  await refreshAll();
});

refreshBtn.addEventListener('click', refreshAll);

resetBtn.addEventListener('click', async () => {
  await request('/reset', { method: 'POST' });
  await refreshAll();
});

refreshAll().catch((error) => showResponse({ error: { message: error.message } }));

import { nanoid } from 'nanoid';
import { libraryStore, resetWorkingLibrary } from './library.store.js';
import { NotFoundError, HttpError } from '../../shared/httpErrors.js';

function normalize(value = '') {
  return value.toLowerCase().trim();
}

export async function getLibrarySnapshot() {
  return libraryStore.read();
}

export async function getStats() {
  const state = await libraryStore.read();
  const openLoans = state.loans.filter((loan) => loan.status === 'open');

  return {
    books: state.books.length,
    availableBooks: state.books.filter((book) => book.status === 'available').length,
    members: state.members.length,
    openLoans: openLoans.length,
    branches: state.branches.length,
    lastResetAt: state.metadata.lastResetAt
  };
}

export async function queryBooks(filters) {
  const state = await libraryStore.read();
  const search = normalize(filters.search);
  const author = normalize(filters.author);

  return state.books.filter((book) => {
    const matchesSearch = !search || [
      book.title,
      book.isbn,
      book.category,
      book.shelf,
      ...book.authors
    ].some((value) => normalize(value).includes(search));

    const matchesAuthor = !author || book.authors.some((value) => normalize(value).includes(author));
    const matchesCategory = !filters.category || book.category === filters.category;
    const matchesStatus = !filters.status || book.status === filters.status;
    const matchesBranch = !filters.branchId || book.branchId === filters.branchId;

    return matchesSearch && matchesAuthor && matchesCategory && matchesStatus && matchesBranch;
  });
}

export async function listMembers() {
  const state = await libraryStore.read();
  return state.members;
}

export async function createMember(payload) {
  return libraryStore.update((state) => {
    if (state.members.some((member) => member.email === payload.email)) {
      throw new HttpError(409, 'Member email already exists');
    }

    const member = {
      id: `mem-${nanoid(8)}`,
      ...payload,
      status: 'active',
      joinedAt: new Date().toISOString()
    };

    state.members.push(member);
    state.auditLog.push({
      id: `audit-${nanoid(8)}`,
      type: 'member.created',
      message: `Created member ${member.name}`,
      createdAt: new Date().toISOString()
    });

    return member;
  });
}

export async function listLoans() {
  const state = await libraryStore.read();
  return state.loans.map((loan) => ({
    ...loan,
    book: state.books.find((book) => book.id === loan.bookId),
    member: state.members.find((member) => member.id === loan.memberId)
  }));
}

export async function createLoan(payload) {
  return libraryStore.update((state) => {
    const book = state.books.find((entry) => entry.id === payload.bookId);
    const member = state.members.find((entry) => entry.id === payload.memberId);

    if (!book) {
      throw new NotFoundError('Book not found');
    }

    if (!member) {
      throw new NotFoundError('Member not found');
    }

    if (book.status !== 'available') {
      throw new HttpError(409, 'Book is not available for loan');
    }

    const now = new Date().toISOString();
    const loan = {
      id: `loan-${nanoid(8)}`,
      bookId: book.id,
      memberId: member.id,
      issuedAt: now,
      dueDate: payload.dueDate,
      returnedAt: null,
      status: 'open'
    };

    book.status = 'checked_out';
    book.updatedAt = now;
    state.loans.push(loan);
    state.auditLog.push({
      id: `audit-${nanoid(8)}`,
      type: 'loan.created',
      message: `Issued ${book.title} to ${member.name}`,
      createdAt: now
    });

    return loan;
  });
}

export async function returnLoan(id) {
  return libraryStore.update((state) => {
    const loan = state.loans.find((entry) => entry.id === id);

    if (!loan) {
      throw new NotFoundError('Loan not found');
    }

    if (loan.status !== 'open') {
      throw new HttpError(409, 'Loan is already closed');
    }

    const book = state.books.find((entry) => entry.id === loan.bookId);
    const now = new Date().toISOString();

    loan.status = 'returned';
    loan.returnedAt = now;

    if (book) {
      book.status = 'available';
      book.updatedAt = now;
    }

    state.auditLog.push({
      id: `audit-${nanoid(8)}`,
      type: 'loan.returned',
      message: `Returned loan ${loan.id}`,
      createdAt: now
    });

    return loan;
  });
}

export async function resetLibrary() {
  return resetWorkingLibrary();
}

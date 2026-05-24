import { Router } from 'express';
import {
  createLoan,
  createMember,
  getLibrarySnapshot,
  getStats,
  listLoans,
  listMembers,
  queryBooks,
  resetLibrary,
  returnLoan
} from './library.service.js';
import { validateBody } from '../../middleware/validateBody.js';
import { libraryQuerySchema, loanCreateSchema, memberCreateSchema } from './library.schema.js';

export const libraryRouter = Router();

libraryRouter.get('/', async (_req, res) => {
  const snapshot = await getLibrarySnapshot();
  res.json({ data: snapshot });
});

libraryRouter.get('/stats', async (_req, res) => {
  const stats = await getStats();
  res.json({ data: stats });
});

libraryRouter.get('/books', async (req, res) => {
  const filters = libraryQuerySchema.parse(req.query);
  const books = await queryBooks(filters);
  res.json({ data: books, meta: { count: books.length } });
});

libraryRouter.get('/members', async (_req, res) => {
  const members = await listMembers();
  res.json({ data: members });
});

libraryRouter.post('/members', validateBody(memberCreateSchema), async (req, res) => {
  const member = await createMember(req.body);
  res.status(201).json({ data: member });
});

libraryRouter.get('/loans', async (_req, res) => {
  const loans = await listLoans();
  res.json({ data: loans });
});

libraryRouter.post('/loans', validateBody(loanCreateSchema), async (req, res) => {
  const loan = await createLoan(req.body);
  res.status(201).json({ data: loan });
});

libraryRouter.post('/loans/:id/return', async (req, res) => {
  const loan = await returnLoan(req.params.id);
  res.json({ data: loan });
});

libraryRouter.post('/reset', async (_req, res) => {
  const state = await resetLibrary();
  res.json({
    data: state,
    meta: {
      message: 'Working JSON database reset from master JSON database'
    }
  });
});

import { Router } from 'express';
import {
  createItem,
  deleteItem,
  getItem,
  listItems,
  updateItem
} from './item.service.js';
import { validateBody } from '../../middleware/validateBody.js';
import { itemCreateSchema, itemUpdateSchema } from './item.schema.js';

export const itemRouter = Router();

itemRouter.get('/', async (_req, res) => {
  const items = await listItems();
  res.json({ data: items });
});

itemRouter.get('/:id', async (req, res) => {
  const item = await getItem(req.params.id);
  res.json({ data: item });
});

itemRouter.post('/', validateBody(itemCreateSchema), async (req, res) => {
  const item = await createItem(req.body);
  res.status(201).json({ data: item });
});

itemRouter.patch('/:id', validateBody(itemUpdateSchema), async (req, res) => {
  const item = await updateItem(req.params.id, req.body);
  res.json({ data: item });
});

itemRouter.delete('/:id', async (req, res) => {
  const item = await deleteItem(req.params.id);
  res.json({ data: item });
});

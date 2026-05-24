import { Router } from 'express';
import { itemRouter } from '../features/items/item.routes.js';

export const apiRouter = Router();

apiRouter.get('/', (_req, res) => {
  res.json({
    data: {
      name: 'Node Express JSON API',
      version: '1.0.0',
      endpoints: ['/health', '/api/v1/items']
    }
  });
});

apiRouter.use('/items', itemRouter);

import { Router } from 'express';
import { itemRouter } from '../features/items/item.routes.js';
import { libraryRouter } from '../features/library/library.routes.js';
import { lmsRouter } from '../features/lms/lms.routes.js';

export const apiRouter = Router();

apiRouter.get('/', (_req, res) => {
  res.json({
    data: {
      name: 'Node Express JSON API',
      version: '1.0.0',
      endpoints: ['/health', '/api/v1/lms', '/api/v1/library', '/api/v1/items']
    }
  });
});

apiRouter.use('/library', libraryRouter);
apiRouter.use('/lms', lmsRouter);
apiRouter.use('/items', itemRouter);

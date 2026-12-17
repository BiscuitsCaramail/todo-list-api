import { Router } from 'express';
import healthRouter from './health.routes.js';
import todosRouter from './todos.routes.js';

const apiRouter = Router();

apiRouter.use('/health', healthRouter);
apiRouter.use('/todos', todosRouter);

export default apiRouter;

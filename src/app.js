import express from 'express';
import cors from 'cors';
import { config } from './config.js';
import apiRouter from './routes/index.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';
import { AppError } from './utils/errors.js';

export function createApp() {
  const app = express();

  app.disable('x-powered-by');

  // CORS — only origins listed in CORS_ORIGIN are allowed.
  app.use(
    cors({
      origin(origin, callback) {
        // Requests without an Origin header (curl, Postman, server-to-server) are allowed.
        if (!origin || config.corsOrigins.includes('*') || config.corsOrigins.includes(origin)) {
          return callback(null, true);
        }
        return callback(
          new AppError(403, 'CORS_NOT_ALLOWED', 'Origin นี้ไม่ได้รับอนุญาตให้เรียกใช้ API')
        );
      },
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization'],
      maxAge: 600,
    })
  );

  app.use(express.json({ limit: '100kb' }));

  // Lightweight request log (disabled while running tests).
  if (config.env !== 'test') {
    app.use((req, res, next) => {
      const startedAt = process.hrtime.bigint();
      res.on('finish', () => {
        const ms = Number(process.hrtime.bigint() - startedAt) / 1e6;
        console.log(`${req.method} ${req.originalUrl} -> ${res.statusCode} (${ms.toFixed(1)} ms)`);
      });
      next();
    });
  }

  app.get('/', (req, res) => {
    res.json({
      name: 'Todo List API',
      version: '1.0.0',
      documentation: '/api/v1/health',
      endpoints: {
        health: 'GET /api/v1/health',
        listTodos: 'GET /api/v1/todos',
        createTodo: 'POST /api/v1/todos',
        getTodo: 'GET /api/v1/todos/:id',
        replaceTodo: 'PUT /api/v1/todos/:id',
        updateTodo: 'PATCH /api/v1/todos/:id',
        deleteTodo: 'DELETE /api/v1/todos/:id',
        clearCompleted: 'DELETE /api/v1/todos/completed',
      },
    });
  });

  app.use('/api/v1', apiRouter);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}

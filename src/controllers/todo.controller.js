import { asyncHandler } from '../utils/asyncHandler.js';
import { todoNotFound } from '../utils/errors.js';
import {
  parseCreateTodo,
  parseReplaceTodo,
  parseUpdateTodo,
  parseListQuery,
  parseId,
} from '../validators/todo.validator.js';
import * as todoService from '../services/todo.service.js';

/** GET /api/v1/todos?status=all|active|completed&search=... */
export const listTodos = asyncHandler(async (req, res) => {
  const { status, search } = parseListQuery(req.query);
  const { todos, meta } = await todoService.listTodos({ status, search });
  res.status(200).json({ data: todos, meta });
});

/** GET /api/v1/todos/:id */
export const getTodo = asyncHandler(async (req, res) => {
  const id = parseId(req.params.id);
  const todo = await todoService.getTodoById(id);
  if (!todo) throw todoNotFound(id);
  res.status(200).json({ data: todo });
});

/** POST /api/v1/todos */
export const createTodo = asyncHandler(async (req, res) => {
  const payload = parseCreateTodo(req.body);
  const todo = await todoService.createTodo(payload);
  res.status(201).location(`/api/v1/todos/${todo.id}`).json({ data: todo });
});

/** PUT /api/v1/todos/:id — full update */
export const replaceTodo = asyncHandler(async (req, res) => {
  const id = parseId(req.params.id);
  const payload = parseReplaceTodo(req.body);
  const todo = await todoService.updateTodo(id, payload);
  if (!todo) throw todoNotFound(id);
  res.status(200).json({ data: todo });
});

/** PATCH /api/v1/todos/:id — partial update (title, description, completed) */
export const updateTodo = asyncHandler(async (req, res) => {
  const id = parseId(req.params.id);
  const patch = parseUpdateTodo(req.body);
  const todo = await todoService.updateTodo(id, patch);
  if (!todo) throw todoNotFound(id);
  res.status(200).json({ data: todo });
});

/** DELETE /api/v1/todos/:id */
export const deleteTodo = asyncHandler(async (req, res) => {
  const id = parseId(req.params.id);
  const deleted = await todoService.deleteTodo(id);
  if (!deleted) throw todoNotFound(id);
  res.status(204).send();
});

/** DELETE /api/v1/todos/completed — remove all completed todos */
export const clearCompleted = asyncHandler(async (req, res) => {
  const deleted = await todoService.deleteCompletedTodos();
  res.status(200).json({ data: { deleted } });
});

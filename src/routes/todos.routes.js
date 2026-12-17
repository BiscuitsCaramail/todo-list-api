import { Router } from 'express';
import * as todoController from '../controllers/todo.controller.js';

const router = Router();

router.get('/', todoController.listTodos);
router.post('/', todoController.createTodo);

// Static path must be declared before "/:id".
router.delete('/completed', todoController.clearCompleted);

router.get('/:id', todoController.getTodo);
router.put('/:id', todoController.replaceTodo);
router.patch('/:id', todoController.updateTodo);
router.delete('/:id', todoController.deleteTodo);

export default router;

import { getPool } from '../db.js';

const COLUMNS = 'id, title, description, completed, created_at, updated_at';

function toIso(value) {
  if (value === null || value === undefined) return null;
  const date = value instanceof Date ? value : new Date(`${value}Z`);
  return date.toISOString();
}

function mapTodo(row) {
  return {
    id: row.id,
    title: row.title,
    description: row.description ?? '',
    completed: Boolean(row.completed),
    createdAt: toIso(row.created_at),
    updatedAt: toIso(row.updated_at),
  };
}

function escapeLike(value) {
  return value.replace(/[\\%_]/g, '\\$&');
}

export async function listTodos({ status = 'all', search = '' } = {}) {
  const pool = getPool();
  const conditions = [];
  const params = [];

  if (status === 'active') conditions.push('completed = 0');
  if (status === 'completed') conditions.push('completed = 1');

  if (search) {
    const like = `%${escapeLike(search)}%`;
    conditions.push('(title LIKE ? OR description LIKE ?)');
    params.push(like, like);
  }

  const where = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

  const [rows] = await pool.query(
    `SELECT ${COLUMNS} FROM todos ${where} ORDER BY created_at DESC, id DESC`,
    params
  );

  const [[counts]] = await pool.query(
    `SELECT
       COUNT(*) AS total,
       COALESCE(SUM(completed = 0), 0) AS active,
       COALESCE(SUM(completed = 1), 0) AS completed
     FROM todos`
  );

  return {
    todos: rows.map(mapTodo),
    meta: {
      total: Number(counts.total),
      active: Number(counts.active),
      completed: Number(counts.completed),
      count: rows.length,
    },
  };
}

export async function getTodoById(id) {
  const [rows] = await getPool().query(
    `SELECT ${COLUMNS} FROM todos WHERE id = ? LIMIT 1`,
    [id]
  );
  return rows.length > 0 ? mapTodo(rows[0]) : null;
}

export async function createTodo({ title, description = '', completed = false }) {
  const [result] = await getPool().query(
    `INSERT INTO todos (title, description, completed) VALUES (?, ?, ?)`,
    [title, description, completed ? 1 : 0]
  );
  return getTodoById(result.insertId);
}

/**
 * Applies a partial update. Returns null when the todo does not exist.
 */
export async function updateTodo(id, patch) {
  const pool = getPool();
  const existing = await getTodoById(id);
  if (!existing) return null;

  const sets = [];
  const params = [];

  if (patch.title !== undefined) {
    sets.push('title = ?');
    params.push(patch.title);
  }
  if (patch.description !== undefined) {
    sets.push('description = ?');
    params.push(patch.description);
  }
  if (patch.completed !== undefined) {
    sets.push('completed = ?');
    params.push(patch.completed ? 1 : 0);
  }

  if (sets.length > 0) {
    sets.push('updated_at = UTC_TIMESTAMP(3)');
    params.push(id);
    await pool.query(`UPDATE todos SET ${sets.join(', ')} WHERE id = ?`, params);
  }

  return getTodoById(id);
}

export async function deleteTodo(id) {
  const [result] = await getPool().query(`DELETE FROM todos WHERE id = ?`, [id]);
  return result.affectedRows > 0;
}

export async function deleteCompletedTodos() {
  const [result] = await getPool().query(`DELETE FROM todos WHERE completed = 1`);
  return result.affectedRows;
}

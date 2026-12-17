import { describe, it, expect, beforeAll, beforeEach, afterAll } from 'vitest';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { getPool, closePool } from '../src/db.js';

const app = createApp();

beforeAll(async () => {
  await getPool().query('SELECT 1');
});

beforeEach(async () => {
  await getPool().query('TRUNCATE TABLE todos');
});

afterAll(async () => {
  await closePool();
});

const create = (payload) => request(app).post('/api/v1/todos').send(payload);

describe('Health & routing', () => {
  it('GET /api/v1/health reports API and database as healthy', async () => {
    const res = await request(app).get('/api/v1/health').expect(200);
    expect(res.body.status).toBe('ok');
    expect(res.body.database).toBe('connected');
    expect(typeof res.body.timestamp).toBe('string');
  });

  it('GET / returns API information', async () => {
    const res = await request(app).get('/').expect(200);
    expect(res.body.name).toBe('Todo List API');
    expect(res.body.endpoints.listTodos).toBe('GET /api/v1/todos');
  });

  it('unknown routes return 404 ROUTE_NOT_FOUND envelope', async () => {
    const res = await request(app).get('/api/v1/does-not-exist').expect(404);
    expect(res.body.error.code).toBe('ROUTE_NOT_FOUND');
    expect(res.body.error.message).toContain('/api/v1/does-not-exist');
  });
});

describe('POST /api/v1/todos — create', () => {
  it('creates a todo with defaults and returns 201 + Location', async () => {
    const before = Date.now();
    const res = await create({ title: 'อ่านหนังสือ Responsive' }).expect(201);

    expect(res.headers.location).toBe(`/api/v1/todos/${res.body.data.id}`);
    expect(res.body.data).toMatchObject({
      id: expect.any(Number),
      title: 'อ่านหนังสือ Responsive',
      description: '',
      completed: false,
    });
    expect(new Date(res.body.data.createdAt).getTime()).toBeGreaterThanOrEqual(before - 1000);
    expect(res.body.data.createdAt).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/);
    expect(res.body.data.updatedAt).toBe(res.body.data.createdAt);
  });

  it('stores Thai text correctly (utf8mb4) and trims title/description', async () => {
    const res = await create({
      title: '  ทำการบ้านคณิตศาสตร์ 🧮  ',
      description: '  บทที่ 1-3  ',
    }).expect(201);

    expect(res.body.data.title).toBe('ทำการบ้านคณิตศาสตร์ 🧮');
    expect(res.body.data.description).toBe('บทที่ 1-3');

    const fetched = await request(app).get(`/api/v1/todos/${res.body.data.id}`).expect(200);
    expect(fetched.body.data.title).toBe('ทำการบ้านคณิตศาสตร์ 🧮');
  });

  it('accepts completed: true on create', async () => {
    const res = await create({ title: 'ทำแล้ว', completed: true }).expect(201);
    expect(res.body.data.completed).toBe(true);
  });

  it.each([
    ['missing title', {}, 'title'],
    ['empty title', { title: '   ' }, 'title'],
    ['non-string title', { title: 123 }, 'title'],
    ['title longer than 200 chars', { title: 'a'.repeat(201) }, 'title'],
    ['non-string description', { title: 'ok', description: 42 }, 'description'],
    ['description longer than 1000 chars', { title: 'ok', description: 'b'.repeat(1001) }, 'description'],
    ['non-boolean completed', { title: 'ok', completed: 'yes' }, 'completed'],
  ])('rejects invalid payload: %s', async (_label, payload, field) => {
    const res = await create(payload).expect(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
    expect(res.body.error.details).toEqual(
      expect.arrayContaining([expect.objectContaining({ field })])
    );
  });

  it('accepts title of exactly 200 characters', async () => {
    const title = 'ก'.repeat(200);
    const res = await create({ title }).expect(201);
    expect(res.body.data.title).toBe(title);
  });

  it('returns 400 INVALID_JSON for malformed JSON', async () => {
    const res = await request(app)
      .post('/api/v1/todos')
      .set('Content-Type', 'application/json')
      .send('{"title": "broken"')
      .expect(400);
    expect(res.body.error.code).toBe('INVALID_JSON');
  });

  it('rejects non-object JSON bodies', async () => {
    const res = await request(app)
      .post('/api/v1/todos')
      .set('Content-Type', 'application/json')
      .send('["not", "an", "object"]')
      .expect(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
    expect(res.body.error.details[0].field).toBe('body');
  });
});

describe('GET /api/v1/todos — list, filter, search', () => {
  beforeEach(async () => {
    await create({ title: 'งานที่ 1', description: 'ซื้อนม' });
    await create({ title: 'งานที่ 2 (เสร็จแล้ว)', completed: true });
    await create({ title: 'งานที่ 3', description: 'ส่งอีเมลถึงลูกค้า' });
  });

  it('returns an empty list with zeroed meta when there are no todos', async () => {
    await getPool().query('TRUNCATE TABLE todos');
    const res = await request(app).get('/api/v1/todos').expect(200);
    expect(res.body.data).toEqual([]);
    expect(res.body.meta).toEqual({ total: 0, active: 0, completed: 0, count: 0 });
  });

  it('lists todos newest first with accurate meta counts', async () => {
    const res = await request(app).get('/api/v1/todos').expect(200);
    expect(res.body.data.map((t) => t.title)).toEqual([
      'งานที่ 3',
      'งานที่ 2 (เสร็จแล้ว)',
      'งานที่ 1',
    ]);
    expect(res.body.meta).toEqual({ total: 3, active: 2, completed: 1, count: 3 });
  });

  it('filters status=active', async () => {
    const res = await request(app).get('/api/v1/todos?status=active').expect(200);
    expect(res.body.data).toHaveLength(2);
    expect(res.body.data.every((t) => t.completed === false)).toBe(true);
    expect(res.body.meta).toEqual({ total: 3, active: 2, completed: 1, count: 2 });
  });

  it('filters status=completed', async () => {
    const res = await request(app).get('/api/v1/todos?status=completed').expect(200);
    expect(res.body.data).toHaveLength(1);
    expect(res.body.data[0].title).toBe('งานที่ 2 (เสร็จแล้ว)');
  });

  it('status=all returns everything', async () => {
    const res = await request(app).get('/api/v1/todos?status=all').expect(200);
    expect(res.body.data).toHaveLength(3);
  });

  it('rejects unsupported status values', async () => {
    const res = await request(app).get('/api/v1/todos?status=archived').expect(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
    expect(res.body.error.details[0].field).toBe('status');
  });

  it('searches title and description', async () => {
    const byTitle = await request(app).get('/api/v1/todos?search=งานที่ 3').expect(200);
    expect(byTitle.body.data.map((t) => t.title)).toEqual(['งานที่ 3']);

    const byDescription = await request(app).get('/api/v1/todos?search=ลูกค้า').expect(200);
    expect(byDescription.body.data.map((t) => t.title)).toEqual(['งานที่ 3']);
  });

  it('treats LIKE wildcards in search as literal characters', async () => {
    const res = await request(app).get('/api/v1/todos?search=%25').expect(200);
    expect(res.body.data).toEqual([]);
  });

  it('rejects search longer than 100 characters', async () => {
    const res = await request(app)
      .get(`/api/v1/todos?search=${'x'.repeat(101)}`)
      .expect(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });
});

describe('GET /api/v1/todos/:id', () => {
  it('returns a single todo', async () => {
    const created = await create({ title: 'รายการเดียว' });
    const res = await request(app).get(`/api/v1/todos/${created.body.data.id}`).expect(200);
    expect(res.body.data).toEqual(created.body.data);
  });

  it('returns 404 TODO_NOT_FOUND for a missing id', async () => {
    const res = await request(app).get('/api/v1/todos/999999').expect(404);
    expect(res.body.error.code).toBe('TODO_NOT_FOUND');
  });

  it.each(['abc', '0', '-1', '1.5'])('returns 400 for invalid id "%s"', async (id) => {
    const res = await request(app).get(`/api/v1/todos/${id}`).expect(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
    expect(res.body.error.details[0].field).toBe('id');
  });
});

describe('PUT /api/v1/todos/:id — replace', () => {
  it('replaces title/description/completed and bumps updatedAt', async () => {
    const created = await create({ title: 'ชื่อเดิม', description: 'รายละเอียดเดิม' });
    const id = created.body.data.id;

    const res = await request(app)
      .put(`/api/v1/todos/${id}`)
      .send({ title: 'ชื่อใหม่', completed: true })
      .expect(200);

    expect(res.body.data).toMatchObject({
      id,
      title: 'ชื่อใหม่',
      description: '',
      completed: true,
      createdAt: created.body.data.createdAt,
    });
    expect(new Date(res.body.data.updatedAt).getTime()).toBeGreaterThanOrEqual(
      new Date(created.body.data.updatedAt).getTime()
    );
  });

  it('requires title on PUT', async () => {
    const created = await create({ title: 'ต้องมีชื่อ' });
    const res = await request(app)
      .put(`/api/v1/todos/${created.body.data.id}`)
      .send({ completed: true })
      .expect(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('returns 404 when replacing a missing todo', async () => {
    const res = await request(app)
      .put('/api/v1/todos/424242')
      .send({ title: 'ไม่มีจริง' })
      .expect(404);
    expect(res.body.error.code).toBe('TODO_NOT_FOUND');
  });
});

describe('PATCH /api/v1/todos/:id — update & toggle status', () => {
  it('marks a todo as completed', async () => {
    const created = await create({ title: 'ทำความสะอาดบ้าน' });
    const res = await request(app)
      .patch(`/api/v1/todos/${created.body.data.id}`)
      .send({ completed: true })
      .expect(200);

    expect(res.body.data.completed).toBe(true);
    expect(res.body.data.title).toBe('ทำความสะอาดบ้าน');

    const fetched = await request(app).get(`/api/v1/todos/${created.body.data.id}`).expect(200);
    expect(fetched.body.data.completed).toBe(true);
  });

  it('reverts a completed todo back to active', async () => {
    const created = await create({ title: 'พลาดไปแล้ว', completed: true });
    const res = await request(app)
      .patch(`/api/v1/todos/${created.body.data.id}`)
      .send({ completed: false })
      .expect(200);
    expect(res.body.data.completed).toBe(false);
  });

  it('updates title and description partially', async () => {
    const created = await create({ title: 'ชื่อเดิม', description: 'คำอธิบายเดิม' });
    const res = await request(app)
      .patch(`/api/v1/todos/${created.body.data.id}`)
      .send({ description: 'คำอธิบายใหม่' })
      .expect(200);
    expect(res.body.data.title).toBe('ชื่อเดิม');
    expect(res.body.data.description).toBe('คำอธิบายใหม่');
  });

  it('rejects an empty patch body', async () => {
    const created = await create({ title: 'ไม่เปลี่ยนอะไร' });
    const res = await request(app)
      .patch(`/api/v1/todos/${created.body.data.id}`)
      .send({})
      .expect(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('rejects invalid field values', async () => {
    const created = await create({ title: 'ค่าผิด' });
    const res = await request(app)
      .patch(`/api/v1/todos/${created.body.data.id}`)
      .send({ title: '   ', completed: 'true' })
      .expect(400);
    expect(res.body.error.details).toHaveLength(2);
  });

  it('returns 404 when patching a missing todo', async () => {
    const res = await request(app)
      .patch('/api/v1/todos/777777')
      .send({ completed: true })
      .expect(404);
    expect(res.body.error.code).toBe('TODO_NOT_FOUND');
  });
});

describe('DELETE /api/v1/todos/:id', () => {
  it('deletes a todo and returns 204 with an empty body', async () => {
    const created = await create({ title: 'จะถูกลบ' });
    const id = created.body.data.id;

    const res = await request(app).delete(`/api/v1/todos/${id}`).expect(204);
    expect(res.text).toBe('');

    await request(app).get(`/api/v1/todos/${id}`).expect(404);
    const list = await request(app).get('/api/v1/todos').expect(200);
    expect(list.body.data).toHaveLength(0);
  });

  it('returns 404 when deleting an already-deleted todo', async () => {
    const created = await create({ title: 'ลบซ้ำ' });
    await request(app).delete(`/api/v1/todos/${created.body.data.id}`).expect(204);
    const res = await request(app).delete(`/api/v1/todos/${created.body.data.id}`).expect(404);
    expect(res.body.error.code).toBe('TODO_NOT_FOUND');
  });

  it('returns 400 for an invalid id', async () => {
    const res = await request(app).delete('/api/v1/todos/not-a-number').expect(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });
});

describe('DELETE /api/v1/todos/completed — clear completed', () => {
  it('deletes only completed todos and reports how many were removed', async () => {
    await create({ title: 'ค้าง 1' });
    await create({ title: 'เสร็จ 1', completed: true });
    await create({ title: 'ค้าง 2' });
    await create({ title: 'เสร็จ 2', completed: true });

    const res = await request(app).delete('/api/v1/todos/completed').expect(200);
    expect(res.body.data).toEqual({ deleted: 2 });

    const list = await request(app).get('/api/v1/todos').expect(200);
    expect(list.body.data.map((t) => t.title).sort()).toEqual(['ค้าง 1', 'ค้าง 2']);
  });

  it('returns deleted: 0 when nothing is completed', async () => {
    await create({ title: 'ยังไม่เสร็จ' });
    const res = await request(app).delete('/api/v1/todos/completed').expect(200);
    expect(res.body.data).toEqual({ deleted: 0 });
  });
});

describe('Persistence & data integrity', () => {
  it('todos survive across independent requests (reload flow)', async () => {
    await create({ title: 'ถาวร 1' });
    await create({ title: 'ถาวร 2', completed: true });

    // A brand-new request (like a page refresh) reads the same rows from MariaDB.
    const res = await request(app).get('/api/v1/todos').expect(200);
    expect(res.body.data).toHaveLength(2);
    expect(res.body.data.map((t) => t.title)).toEqual(['ถาวร 2', 'ถาวร 1']);

    const [rows] = await getPool().query('SELECT COUNT(*) AS count FROM todos');
    expect(Number(rows[0].count)).toBe(2);
  });
});

describe('CORS', () => {
  it('allows configured frontend origins', async () => {
    const res = await request(app)
      .get('/api/v1/todos')
      .set('Origin', 'http://localhost:5173')
      .expect(200);
    expect(res.headers['access-control-allow-origin']).toBe('http://localhost:5173');
  });

  it('rejects unknown origins with 403 CORS_NOT_ALLOWED', async () => {
    const res = await request(app)
      .get('/api/v1/todos')
      .set('Origin', 'http://evil.example.com')
      .expect(403);
    expect(res.body.error.code).toBe('CORS_NOT_ALLOWED');
  });
});

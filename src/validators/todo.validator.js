import { validationError } from '../utils/errors.js';

export const TITLE_MAX_LENGTH = 200;
export const DESCRIPTION_MAX_LENGTH = 1000;
export const SEARCH_MAX_LENGTH = 100;

function assertPlainObject(body) {
  if (body === undefined) return {};
  if (body === null || typeof body !== 'object' || Array.isArray(body)) {
    throw validationError([{ field: 'body', message: 'request body ต้องเป็น JSON object' }]);
  }
  return body;
}

function validateTitle(value, errors, { required }) {
  if (value === undefined) {
    if (required) errors.push({ field: 'title', message: 'ต้องระบุชื่อรายการ (title)' });
    return undefined;
  }
  if (typeof value !== 'string') {
    errors.push({ field: 'title', message: 'title ต้องเป็นข้อความ' });
    return undefined;
  }
  const trimmed = value.trim();
  if (trimmed.length === 0) {
    errors.push({ field: 'title', message: 'ชื่อรายการต้องไม่ว่างเปล่า' });
    return undefined;
  }
  if (trimmed.length > TITLE_MAX_LENGTH) {
    errors.push({
      field: 'title',
      message: `ชื่อรายการต้องไม่เกิน ${TITLE_MAX_LENGTH} ตัวอักษร`,
    });
    return undefined;
  }
  return trimmed;
}

function validateDescription(value, errors) {
  if (value === undefined || value === null) return '';
  if (typeof value !== 'string') {
    errors.push({ field: 'description', message: 'description ต้องเป็นข้อความ' });
    return undefined;
  }
  const trimmed = value.trim();
  if (trimmed.length > DESCRIPTION_MAX_LENGTH) {
    errors.push({
      field: 'description',
      message: `รายละเอียดต้องไม่เกิน ${DESCRIPTION_MAX_LENGTH} ตัวอักษร`,
    });
    return undefined;
  }
  return trimmed;
}

function validateCompleted(value, errors) {
  if (value === undefined) return undefined;
  if (typeof value !== 'boolean') {
    errors.push({ field: 'completed', message: 'completed ต้องเป็น true หรือ false' });
    return undefined;
  }
  return value;
}

function throwIfErrors(errors) {
  if (errors.length > 0) {
    throw validationError(errors);
  }
}

/** POST /todos */
export function parseCreateTodo(body) {
  const input = assertPlainObject(body);
  const errors = [];
  const title = validateTitle(input.title, errors, { required: true });
  const description = validateDescription(input.description, errors);
  const completed = validateCompleted(input.completed, errors);
  throwIfErrors(errors);
  return { title, description, completed: completed ?? false };
}

/** PUT /todos/:id — full replacement (description and completed fall back to defaults). */
export function parseReplaceTodo(body) {
  const input = assertPlainObject(body);
  const errors = [];
  const title = validateTitle(input.title, errors, { required: true });
  const description = validateDescription(input.description, errors);
  const completed = validateCompleted(input.completed, errors);
  throwIfErrors(errors);
  return { title, description, completed: completed ?? false };
}

/** PATCH /todos/:id — partial update, at least one supported field is required. */
export function parseUpdateTodo(body) {
  const input = assertPlainObject(body);
  const errors = [];
  const patch = {};

  const hasTitle = Object.prototype.hasOwnProperty.call(input, 'title');
  const hasDescription = Object.prototype.hasOwnProperty.call(input, 'description');
  const hasCompleted = Object.prototype.hasOwnProperty.call(input, 'completed');

  if (!hasTitle && !hasDescription && !hasCompleted) {
    throw validationError(
      [{ field: 'body', message: 'ต้องระบุอย่างน้อยหนึ่งฟิลด์: title, description หรือ completed' }],
      'ไม่มีข้อมูลสำหรับอัปเดต'
    );
  }

  if (hasTitle) {
    const title = validateTitle(input.title, errors, { required: true });
    if (title !== undefined) patch.title = title;
  }
  if (hasDescription) {
    const description = validateDescription(input.description, errors);
    if (description !== undefined) patch.description = description;
  }
  if (hasCompleted) {
    const completed = validateCompleted(input.completed, errors);
    if (completed !== undefined) patch.completed = completed;
  }

  throwIfErrors(errors);
  return patch;
}

/** GET /todos?status=&search= */
export function parseListQuery(query = {}) {
  const errors = [];
  const rawStatus = query.status;
  let status = 'all';

  if (rawStatus !== undefined && rawStatus !== '') {
    if (Array.isArray(rawStatus) || !['all', 'active', 'completed'].includes(rawStatus)) {
      errors.push({
        field: 'status',
        message: 'status ต้องเป็น all, active หรือ completed',
      });
    } else {
      status = rawStatus;
    }
  }

  let search = '';
  if (query.search !== undefined) {
    if (Array.isArray(query.search) || typeof query.search !== 'string') {
      errors.push({ field: 'search', message: 'search ต้องเป็นข้อความ' });
    } else {
      search = query.search.trim();
      if (search.length > SEARCH_MAX_LENGTH) {
        errors.push({
          field: 'search',
          message: `search ต้องไม่เกิน ${SEARCH_MAX_LENGTH} ตัวอักษร`,
        });
      }
    }
  }

  throwIfErrors(errors);
  return { status, search };
}

/** :id route param */
export function parseId(raw) {
  if (typeof raw !== 'string' || !/^[1-9]\d*$/.test(raw)) {
    throw validationError([
      { field: 'id', message: 'รหัส todo ต้องเป็นจำนวนเต็มบวก' },
    ]);
  }
  const id = Number(raw);
  if (!Number.isSafeInteger(id) || id > 4294967295) {
    throw validationError([
      { field: 'id', message: 'รหัส todo ต้องเป็นจำนวนเต็มบวก' },
    ]);
  }
  return id;
}

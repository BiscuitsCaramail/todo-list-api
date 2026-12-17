export class AppError extends Error {
  constructor(status, code, message, details = null) {
    super(message);
    this.name = 'AppError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export function validationError(details, message = 'ข้อมูลที่ส่งมาไม่ถูกต้อง') {
  return new AppError(400, 'VALIDATION_ERROR', message, details);
}

export function todoNotFound(id) {
  return new AppError(404, 'TODO_NOT_FOUND', `ไม่พบรายการ todo รหัส ${id}`);
}

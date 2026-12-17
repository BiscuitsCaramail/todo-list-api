import { AppError } from '../utils/errors.js';

const DATABASE_ERROR_CODES = new Set([
  'ECONNREFUSED',
  'ECONNRESET',
  'ETIMEDOUT',
  'ENOTFOUND',
  'ER_ACCESS_DENIED_ERROR',
  'ER_BAD_DB_ERROR',
  'ER_NO_SUCH_TABLE',
  'PROTOCOL_CONNECTION_LOST',
  'PROTOCOL_SEQUENCE_TIMEOUT',
]);

export function notFoundHandler(req, res, next) {
  next(
    new AppError(
      404,
      'ROUTE_NOT_FOUND',
      `ไม่พบ endpoint ${req.method} ${req.originalUrl}`
    )
  );
}

// eslint-disable-next-line no-unused-vars
export function errorHandler(err, req, res, next) {
  if (res.headersSent) {
    return next(err);
  }

  if (err instanceof AppError) {
    return res.status(err.status).json({
      error: {
        code: err.code,
        message: err.message,
        details: err.details ?? null,
      },
    });
  }

  // Malformed JSON body (thrown by express.json)
  if (err?.type === 'entity.parse.failed') {
    return res.status(400).json({
      error: {
        code: 'INVALID_JSON',
        message: 'รูปแบบ JSON ใน request body ไม่ถูกต้อง',
        details: null,
      },
    });
  }

  // Body larger than the configured limit
  if (err?.type === 'entity.too.large') {
    return res.status(413).json({
      error: {
        code: 'PAYLOAD_TOO_LARGE',
        message: 'request body มีขนาดใหญ่เกินกำหนด (สูงสุด 100KB)',
        details: null,
      },
    });
  }

  if (DATABASE_ERROR_CODES.has(err?.code)) {
    console.error('[error] database error:', err.code, err.message);
    return res.status(503).json({
      error: {
        code: 'DATABASE_UNAVAILABLE',
        message: 'ไม่สามารถเชื่อมต่อฐานข้อมูลได้ กรุณาลองใหม่อีกครั้ง',
        details: null,
      },
    });
  }

  console.error('[error] unhandled:', err);
  return res.status(500).json({
    error: {
      code: 'INTERNAL_ERROR',
      message: 'เกิดข้อผิดพลาดภายในเซิร์ฟเวอร์',
      details: null,
    },
  });
}

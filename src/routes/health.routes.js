import { Router } from 'express';
import { getPool } from '../db.js';

const router = Router();

/** GET /api/v1/health — liveness + database connectivity */
router.get('/', async (req, res) => {
  const timestamp = new Date().toISOString();
  try {
    await getPool().query('SELECT 1');
    res.status(200).json({
      status: 'ok',
      database: 'connected',
      uptimeSeconds: Math.round(process.uptime()),
      timestamp,
    });
  } catch {
    res.status(503).json({
      status: 'degraded',
      database: 'disconnected',
      uptimeSeconds: Math.round(process.uptime()),
      timestamp,
    });
  }
});

export default router;

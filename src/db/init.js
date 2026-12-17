import mysql from 'mysql2/promise';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { config } from '../config.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const schemaPath = path.resolve(__dirname, '../../db/schema.sql');

/**
 * Creates the database (if missing) and applies db/schema.sql.
 * Safe to run repeatedly — every statement is idempotent.
 */
export async function initDatabase({ database = config.db.database } = {}) {
  if (!/^[A-Za-z0-9_]+$/.test(database)) {
    throw new Error(`Invalid database name: ${database}`);
  }

  const base = {
    host: config.db.host,
    port: config.db.port,
    user: config.db.user,
    password: config.db.password,
    charset: 'utf8mb4',
  };

  const admin = await mysql.createConnection(base);
  try {
    await admin.query(
      `CREATE DATABASE IF NOT EXISTS \`${database}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`
    );
  } finally {
    await admin.end();
  }

  const schema = await fs.readFile(schemaPath, 'utf8');
  const connection = await mysql.createConnection({
    ...base,
    database,
    multipleStatements: true,
  });
  try {
    await connection.query(schema);
  } finally {
    await connection.end();
  }

  return database;
}

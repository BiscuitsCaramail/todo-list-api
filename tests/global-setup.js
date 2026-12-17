// Runs once before the test suite: create the test database and apply schema.sql.
export default async function globalSetup() {
  process.env.NODE_ENV = 'test';
  process.env.DB_NAME = process.env.TEST_DB_NAME || 'todo_list_test';
  const { initDatabase } = await import('../src/db/init.js');
  await initDatabase();
}

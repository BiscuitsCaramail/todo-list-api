// Runs before every test file: point the app at the dedicated test database.
process.env.NODE_ENV = 'test';
process.env.DB_NAME = process.env.TEST_DB_NAME || 'todo_list_test';

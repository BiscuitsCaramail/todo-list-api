import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node',
    include: ['tests/**/*.test.js'],
    setupFiles: ['./tests/setup-env.js'],
    globalSetup: ['./tests/global-setup.js'],
    // Tests share one database table, so run test files sequentially.
    fileParallelism: false,
    hookTimeout: 30_000,
  },
});

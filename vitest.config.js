import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['tests/**/*.test.js'],
    coverage: {
      provider: 'v8',
      include: ['src/core/**/*.js'],
      exclude: ['src/core/index.js'],
      reporter: ['text', 'json-summary', 'html'],
      reportsDirectory: 'reports/coverage',
    },
  },
});

/// <reference types="vitest" />
import { configDefaults } from 'vitest/config';
import { getViteConfig } from 'astro/config';

export default getViteConfig({
  test: {
    globals: true,
    // The tests render Astro components to HTML with the container API, which runs on Node
    // (its esbuild step fails under a simulated browser such as jsdom).
    environment: 'node',
    // Playwright specs run with `npm run test:e2e`, not Vitest.
    exclude: [...configDefaults.exclude, 'src/tests/e2e/**'],
  },
});

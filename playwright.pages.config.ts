import { defineConfig } from '@playwright/test';

const local = 'http://127.0.0.1:4173/';
export default defineConfig({
  testDir: './tests/pages',
  timeout: 60000,
  use: { baseURL: process.env.PAGES_URL || local, channel: process.env.PLAYWRIGHT_CHANNEL },
  webServer: process.env.PAGES_URL ? undefined : {
    command: 'vite preview --mode pages --outDir ../dist/pages --host 127.0.0.1 --port 4173 --strictPort',
    url: local,
  },
});

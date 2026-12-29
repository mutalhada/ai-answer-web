import { defineConfig } from 'cf/config';

export default defineConfig({
  worker: {
    name: 'web-pet',
    compatibilityDate: '2026-12-28',
    workersDev: false,
    previewUrls: false,
  },
});

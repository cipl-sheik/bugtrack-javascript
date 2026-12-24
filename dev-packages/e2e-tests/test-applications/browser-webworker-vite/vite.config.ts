import { bugtrackVitePlugin } from '@bugtrack/vite-plugin';
import { defineConfig } from 'vite';

export default defineConfig({
  build: {
    sourcemap: 'hidden',
    envPrefix: ['PUBLIC_'],
  },

  plugins: [
    bugtrackVitePlugin({
      org: process.env.E2E_TEST_BUGTRACK_ORG_SLUG,
      project: process.env.E2E_TEST_BUGTRACK_PROJECT,
      authToken: process.env.E2E_TEST_AUTH_TOKEN,
      applicationKey: 'browser-webworker-vite',
    }),
  ],

  worker: {
    plugins: () => [
      ...bugtrackVitePlugin({
        org: process.env.E2E_TEST_BUGTRACK_ORG_SLUG,
        project: process.env.E2E_TEST_BUGTRACK_PROJECT,
        authToken: process.env.E2E_TEST_AUTH_TOKEN,
        applicationKey: 'browser-webworker-vite',
      }),
    ],
  },

  envPrefix: ['PUBLIC_'],
});

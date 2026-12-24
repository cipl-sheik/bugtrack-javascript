import { bugtrackRollupPlugin } from '@bugtrack/rollup-plugin';
import { defineConfig } from 'rollup';

export default defineConfig({
  input: './src/app.js',
  external: ['@bugtrack/node'],
  plugins: [
    bugtrackRollupPlugin({
      org: process.env.E2E_TEST_BUGTRACK_ORG_SLUG,
      project: process.env.E2E_TEST_BUGTRACK_PROJECT,
      authToken: process.env.E2E_TEST_AUTH_TOKEN,
    }),
  ],
  output: {
    file: './dist/app.js',
    compact: true,
    format: 'cjs',
    sourcemap: 'hidden',
  },
});

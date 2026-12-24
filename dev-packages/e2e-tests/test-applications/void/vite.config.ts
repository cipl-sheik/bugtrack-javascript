import { bugtrackVitePlugin } from '@bugtrack/node/vite';
import { defineConfig } from 'vite';
import { voidPlugin } from 'void';

export default defineConfig({
  plugins: [
    voidPlugin(),
    // Void bundles Hono into the server build, so the BugTrack plugin instruments it at build time.
    // No auth token, so nothing is uploaded.
    bugtrackVitePlugin({
      telemetry: false,
      sourcemaps: { disable: true },
      release: { create: false, finalize: false, inject: false },
    }),
  ],
});

import { installGlobals } from '@remix-run/node';
import { vitePlugin as remix } from '@remix-run/dev';
import { bugtrackRemixVitePlugin } from '@bugtrack/remix/vite';
import { defineConfig } from 'vite';
import tsconfigPaths from 'vite-tsconfig-paths';

installGlobals();

export default defineConfig({
  // Late dependency optimization reloads pages while parallel tests are hydrating.
  optimizeDeps: {
    include: ['@bugtrack/remix', '@remix-run/css-bundle', '@remix-run/node'],
  },
  plugins: [
    remix(),
    bugtrackRemixVitePlugin({
      release: { name: 'create-remix-app-express-release', create: false },
    }),
    tsconfigPaths({
      // The dev server config errors are not relevant to this test app
      // https://github.com/aleclarson/vite-tsconfig-paths?tab=readme-ov-file#options
      ignoreConfigErrors: true,
    }),
  ],
});

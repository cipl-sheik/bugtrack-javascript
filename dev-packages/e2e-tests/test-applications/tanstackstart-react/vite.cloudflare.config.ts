import { defineConfig } from 'vite';
import tsConfigPaths from 'vite-tsconfig-paths';
import { tanstackStart } from '@tanstack/react-start/plugin/vite';
import viteReact from '@vitejs/plugin-react-swc';
import { cloudflare } from '@cloudflare/vite-plugin';
import { bugtrackCloudflareVitePlugin } from '@bugtrack/cloudflare/vite';
import { bugtrackTanstackStart } from '@bugtrack/tanstackstart-react/vite';

export default defineConfig({
  server: {
    port: 3000,
  },
  plugins: [
    cloudflare({ viteEnvironment: { name: 'ssr' } }),
    tsConfigPaths(),
    tanstackStart(),
    // react's vite plugin must come after start's vite plugin
    viteReact(),
    bugtrackTanstackStart({
      bugtrackUrl: 'http://localhost:3032',
      authToken: 'fake-auth-token',
      org: 'test-org',
      project: 'test-project',
      release: { name: 'test-release' },
      reactComponentAnnotation: { enabled: true },
      debug: true,
      tunnelRoute: '/monitoring',
      // Both BugTrack plugins inject the orchestrion snippet, and injecting it twice fails the build.
      buildTimeInstrumentation: false,
    }),
    bugtrackCloudflareVitePlugin(),
  ],
});

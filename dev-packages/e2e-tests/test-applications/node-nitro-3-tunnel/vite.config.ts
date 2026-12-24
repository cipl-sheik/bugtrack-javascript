import { bugtrackVitePlugin } from '@bugtrack/node/vite';
import { nitro } from 'nitro/vite';
import { defineConfig } from 'vite';

// The tunnel's base path comes from Nitro's `baseURL`: `serveTunnelIntegration()` in `bugtrack.server.config.ts` sets none.
export default defineConfig({
  plugins: [nitro({ serverDir: './server', baseURL: '/app/' }), bugtrackVitePlugin({ telemetry: false })],
});

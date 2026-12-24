import { cloudflare } from '@cloudflare/vite-plugin';
import { bugtrackCloudflareVitePlugin } from '@bugtrack/cloudflare/vite';
import { defineConfig } from 'vite';

export default defineConfig({
  // Auto-instrumentation is off so this suite exercises the orchestrion
  // transform alone — the worker entry stays untouched.
  plugins: [cloudflare(), bugtrackCloudflareVitePlugin({ autoInstrument: false })],
});

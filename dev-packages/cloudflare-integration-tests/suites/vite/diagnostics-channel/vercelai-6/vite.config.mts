import { cloudflare } from '@cloudflare/vite-plugin';
import { bugtrackCloudflareVitePlugin } from '@bugtrack/cloudflare/vite';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [cloudflare(), bugtrackCloudflareVitePlugin({ autoInstrument: false })],
});

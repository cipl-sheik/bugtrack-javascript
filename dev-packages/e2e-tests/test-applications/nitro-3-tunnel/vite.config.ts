import { withBugTrackConfig } from '@bugtrack/nitro';
import { nitro } from 'nitro/vite';
import { defineConfig } from 'vite';

export default defineConfig({
  // @ts-expect-error The Nitro plugin's types don't accept the config `withBugTrackConfig` returns
  plugins: [nitro(withBugTrackConfig({ serverDir: './server', baseURL: '/app/' }))],
});

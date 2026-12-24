import { withBugTrack } from '@bugtrack/solidstart/vite';
import { defineConfig } from '@solidjs/start/config';

export default defineConfig(
  withBugTrack(
    {
      ssr: false,
      middleware: './src/middleware.ts',
    },
    {
      release: { name: 'test-release' },
    },
  ),
);

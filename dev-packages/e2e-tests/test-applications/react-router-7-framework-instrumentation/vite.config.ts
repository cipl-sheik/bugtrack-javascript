import { reactRouter } from '@react-router/dev/vite';
import { bugtrackReactRouter } from '@bugtrack/react-router/vite';
import { defineConfig } from 'vite';

export default defineConfig(async config => ({
  plugins: [
    reactRouter(),
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    ...((await bugtrackReactRouter({ sourcemaps: { disable: true } }, config)) as any[]),
  ],
}));

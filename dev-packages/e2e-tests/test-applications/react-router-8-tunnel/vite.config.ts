import { reactRouter } from '@react-router/dev/vite';
import { bugtrackReactRouter } from '@bugtrack/react-router/vite';
import { defineConfig } from 'vite';

export default defineConfig(config => ({
  plugins: [reactRouter(), bugtrackReactRouter({ sourcemaps: { disable: true } }, config)],
}));

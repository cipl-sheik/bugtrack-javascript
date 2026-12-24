import { reactRouter } from '@react-router/dev/vite';
import { bugtrackReactRouter } from '@bugtrack/react-router/vite';
import { defineConfig } from 'vite';

export default defineConfig(config => {
  return {
    plugins: [
      reactRouter(),
      bugtrackReactRouter(
        { release: { name: 'react-router-7-framework-spa-e2e' }, sourcemaps: { disable: true } },
        config,
      ),
    ],
  };
});

import type { Config } from '@react-router/dev/config';
import { bugtrackOnBuildEnd } from '@bugtrack/react-router/vite';

export default {
  appDirectory: 'app',
  buildDirectory: 'dist',
  ssr: true,
  buildEnd: async ({ viteConfig, reactRouterConfig, buildManifest }) => {
    // ...
    // Call this at the end of the hook
    await bugtrackOnBuildEnd({ viteConfig, reactRouterConfig, buildManifest });
  },
} satisfies Config;

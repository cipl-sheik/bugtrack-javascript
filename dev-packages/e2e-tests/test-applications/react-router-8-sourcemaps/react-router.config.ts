import type { Config } from '@react-router/dev/config';
import { bugtrackOnBuildEnd } from '@bugtrack/react-router/vite';

export default {
  ssr: true,
  subResourceIntegrity: true,
  buildEnd: async ({ viteConfig, reactRouterConfig, buildManifest }) => {
    await bugtrackOnBuildEnd({ viteConfig, reactRouterConfig, buildManifest });
  },
} satisfies Config;

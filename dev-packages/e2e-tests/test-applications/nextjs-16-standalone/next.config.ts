import { withBugTrackConfig } from '@bugtrack/nextjs/config';
import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  output: 'standalone',
  serverExternalPackages: ['@bugtrack/node-native'],
  // Pin the tracing root to this app so the standalone server always ends up at
  // .next/standalone/server.js, even when the app runs inside the SDK monorepo.
  outputFileTracingRoot: __dirname,
};

export default withBugTrackConfig(nextConfig, {
  silent: true,
});

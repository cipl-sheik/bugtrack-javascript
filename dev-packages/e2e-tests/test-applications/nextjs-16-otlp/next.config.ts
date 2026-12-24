import { withBugTrackConfig } from '@bugtrack/nextjs/config';
import type { NextConfig } from 'next';

const nextConfig: NextConfig = {};

export default withBugTrackConfig(nextConfig, {
  silent: true,
});

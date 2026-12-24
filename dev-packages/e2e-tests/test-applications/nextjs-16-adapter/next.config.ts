import { withBugTrackConfig } from '@bugtrack/nextjs/config';
import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  adapterPath: require.resolve('./adapter.mjs'),
};

export default withBugTrackConfig(nextConfig, {
  silent: true,
  tunnelRoute: true,
});

// Deliberately `.mjs`: Next loads it through Node's own ESM loader rather than compiling it, which is the only
// config format that exercises `@bugtrack/nextjs/config` as a plain-Node ESM consumer.
// See https://github.com/bugtrack/bugtrack-javascript/issues/22791
import { withBugTrackConfig } from '@bugtrack/nextjs/config';

/** @type {import('next').NextConfig} */
const nextConfig = {
  trailingSlash: true,
};

export default withBugTrackConfig(nextConfig, {
  silent: true,
});

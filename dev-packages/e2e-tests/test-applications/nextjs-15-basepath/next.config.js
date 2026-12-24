const { withBugTrackConfig } = require('@bugtrack/nextjs/config');

/** @type {import('next').NextConfig} */
const nextConfig = {
  basePath: '/my-app',
};

module.exports = withBugTrackConfig(nextConfig, {
  silent: true,
});

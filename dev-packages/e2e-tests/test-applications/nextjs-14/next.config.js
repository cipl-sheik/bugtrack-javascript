const { withBugTrackConfig } = require('@bugtrack/nextjs/config');

/** @type {import('next').NextConfig} */
const nextConfig = {};

module.exports = withBugTrackConfig(nextConfig, {
  debug: true,
  sourcemaps: {
    deleteSourcemapsAfterUpload: true,
  },
});

const { withBugTrackConfig } = require('@bugtrack/nextjs/config');

module.exports = withBugTrackConfig(
  { generateBuildId: () => 'bugtrack-size-fixture' },
  {
    silent: true,
    telemetry: false,
    sourcemaps: { disable: true },
    bundleSizeOptimizations: { excludeTracing: process.env.BUGTRACK_SIZE_EXCLUDE_TRACING === '1' },
  },
);

// Extends the Nest CLI's own webpack config (`nest build` with `"webpack": true` in nest-cli.json)
// with the BugTrack plugin from `@bugtrack/nestjs/webpack`. The injected release name shows up on
// every event, which is how the tests know the plugin ran. No auth, upload or telemetry.
const { bugtrackWebpackPlugin } = require('@bugtrack/nestjs/webpack');

module.exports = function (options) {
  return {
    ...options,
    plugins: [
      ...options.plugins,
      bugtrackWebpackPlugin({
        telemetry: false,
        sourcemaps: { disable: true },
        release: { name: 'nestjs-webpack-e2e', create: false, finalize: false },
      }),
    ],
  };
};

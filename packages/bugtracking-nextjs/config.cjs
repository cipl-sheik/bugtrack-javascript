'use strict';

const path = require('path');
const { withBugTrackConfig: baseWithBugTrackConfig } = require('@bugtrack/nextjs/config');

// The SDK is bundled inside this package, so the app can't resolve `@bugtrack/nextjs` from its own files. With
// webpack, the SDK wraps pages, routes and middleware in code that imports it from there.
const bundledModules = path.join(__dirname, 'node_modules');

function addBundledModules(webpackConfig) {
  webpackConfig.resolve = webpackConfig.resolve || {};
  const modules = webpackConfig.resolve.modules || ['node_modules'];
  if (!modules.includes(bundledModules)) {
    webpackConfig.resolve.modules = [...modules, bundledModules];
  }
  return webpackConfig;
}

function patchConfig(config) {
  if (typeof config === 'function') {
    return (...args) => patchConfig(config(...args));
  }
  if (config && typeof config.then === 'function') {
    return config.then(patchConfig);
  }
  // Only set for webpack builds. Adding `webpack` to a Turbopack build would make Next.js warn about it.
  if (!config || typeof config.webpack !== 'function') {
    return config;
  }
  const webpack = config.webpack;
  return {
    ...config,
    webpack: (webpackConfig, context) => addBundledModules(webpack(webpackConfig, context)),
  };
}

/**
 * Adds BugTrack to your Next.js build, so that errors from pages, route handlers, server components and middleware
 * are reported. Wrap the config you export from `next.config.(js|mjs|ts)`.
 *
 * Source maps are only uploaded when you pass an `authToken`.
 *
 * @example
 * export default withBugTrackConfig(nextConfig);
 */
function withBugTrackConfig(nextConfig, options) {
  return patchConfig(
    baseWithBugTrackConfig(nextConfig || {}, {
      silent: true,
      telemetry: false,
      buildTimeInstrumentation: false,
      ...options,
    }),
  );
}

exports.withBugTrackConfig = withBugTrackConfig;

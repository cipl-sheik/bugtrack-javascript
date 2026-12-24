import { resolveSourceMapsFeatures, warnOnConflictingSourceMapOptions } from '@bugtrack/core';
import type { Plugin } from 'vite';
import { makeOrchestrionPlugin } from './orchestrionPlugin';
import { makeReleasePlugin } from './releasePlugin';
import { makeRouteManifestPlugin } from './routeManifestPlugin';
import type { SourceMapState } from './sourceMaps';
import { makeAddBugTrackVitePlugin, makeEnableSourceMapsPlugin } from './sourceMaps';
import type { BugTrackRemixVitePluginOptions } from './types';

export type { BugTrackRemixVitePluginOptions };

/**
 * BugTrack Vite plugins for Remix.
 *
 * Add these to your Vite configuration to
 * - inject the Remix route manifest, so client-side transactions are parameterized,
 * - build-time instrument supported server-side dependencies (such as database clients),
 * - inject debug IDs and upload source maps to BugTrack, and
 * - pass the release to the browser SDK through the rendered page instead of the client chunks.
 *
 * @example
 * ```typescript
 * // vite.config.ts
 * import { vitePlugin as remix } from '@remix-run/dev';
 * import { bugtrackRemixVitePlugin } from '@bugtrack/remix/vite';
 * import { defineConfig } from 'vite';
 *
 * export default defineConfig({
 *   plugins: [
 *     remix(),
 *     bugtrackRemixVitePlugin({
 *       appDirPath: './app',
 *       org: 'your-org',
 *       project: 'your-project',
 *       authToken: process.env.BUGTRACK_AUTH_TOKEN,
 *     }),
 *   ],
 * });
 * ```
 */
export function bugtrackRemixVitePlugin(options: BugTrackRemixVitePluginOptions = {}): Plugin[] {
  const plugins: Plugin[] = [makeRouteManifestPlugin(options), makeOrchestrionPlugin(options)];

  // Uploading from the dev server would create a new set of artifacts on every restart.
  if (process.env.NODE_ENV === 'development') {
    return plugins;
  }

  // The bundler plugin does not get `sourcemaps.deleteSourcemapsAfterUpload`.
  warnOnConflictingSourceMapOptions(options.sourcemaps);

  const sourceMapState: SourceMapState = { sdkEnabledSourceMaps: false };

  // `'disable-upload'` still generates them - debug IDs are injected and the user uploads by hand.
  //
  // Order matters: the bundler plugin decides on the `build.sourcemap` it finds in its own
  // `config` hook, so this plugin has to set it first.
  if (resolveSourceMapsFeatures(options.sourcemaps).legacyDisable !== true) {
    plugins.push(makeEnableSourceMapsPlugin(options, sourceMapState));
  }

  // Added even when source maps are disabled: the bundler plugin also applies bundle size
  // optimizations, module metadata, the application key and release management, and it already
  // skips the upload itself.
  if (options.release?.inject !== false) {
    plugins.push(
      ...makeAddBugTrackVitePlugin({ ...options, release: { ...options.release, inject: false } }, sourceMapState),
    );
    plugins.push(makeReleasePlugin(options));
  } else {
    plugins.push(...makeAddBugTrackVitePlugin(options, sourceMapState));
  }

  return plugins;
}

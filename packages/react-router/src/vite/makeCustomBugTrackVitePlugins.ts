import { bugtrackVitePlugin } from '@bugtrack/bundler-plugins/vite';
import { resolveSourceMapsFeatures, warnOnConflictingSourceMapOptions, warnOnRemovedBuildOptions } from '@bugtrack/core';
import { type Plugin } from 'vite';
import type { BugTrackReactRouterBuildOptions } from './types';

/**
 * Create a custom subset of bugtrack's vite plugins
 */
export async function makeCustomBugTrackVitePlugins(options: BugTrackReactRouterBuildOptions): Promise<Plugin[]> {
  warnOnRemovedBuildOptions(options, ['unstable_bugtrackVitePluginOptions']);
  // The Vite plugin does not get the user's source map options.
  warnOnConflictingSourceMapOptions(options.sourcemaps);

  const {
    debug,
    bundleSizeOptimizations,
    applicationKey,
    authToken,
    errorHandler,
    headers,
    moduleMetadata,
    org,
    project,
    bugtrackUrl,
    silent,
    telemetry,
    reactComponentAnnotation,
    release,
  } = options;

  const bugtrackVitePlugins = bugtrackVitePlugin({
    applicationKey,
    authToken: authToken ?? process.env.BUGTRACK_AUTH_TOKEN,
    bundleSizeOptimizations,
    debug: debug ?? false,
    errorHandler,
    headers,
    moduleMetadata,
    org: org ?? process.env.BUGTRACK_ORG,
    project: project ?? process.env.BUGTRACK_PROJECT,
    reactComponentAnnotation,
    // A release in the chunks changes their hashes on every release. `makeClientReleasePlugin` gives the server build
    // the release itself and has the server pass it to the browser SDK in the page.
    release: { ...release, inject: false },
    silent,
    telemetry: telemetry ?? true,
    // Release creation runs in the plugin's `writeBundle` even with the source map handling switched
    // off below, so the plugin needs its own URL rather than relying on the `bugtrackOnBuildEnd` CLI instance.
    url: bugtrackUrl,
    _metaOptions: {
      telemetry: {
        metaFramework: 'react-router',
      },
    },
    sourcemaps: {
      // React Router hashes the client files for Subresource Integrity before `bugtrackOnBuildEnd`
      // runs, so the debug IDs must be in the files by then. `bugtrackOnBuildEnd` uploads, and its
      // CLI inject step leaves files that already carry a debug ID unchanged.
      upload: false,
      injectDebugIds: resolveSourceMapsFeatures(options.sourcemaps).injectDebugIds,
      // `makeEnableSourceMapsPlugin` decides whether there are source maps, and `bugtrackOnBuildEnd`
      // deletes them after the upload, so the plugin must neither turn them on nor remove them.
      sdkDeleteSourceMaps: false,
      // oxlint-disable-next-line typescript/no-deprecated
      filesToDeleteAfterUpload: undefined,
    },
  }) as Plugin[];

  return bugtrackVitePlugins;
}

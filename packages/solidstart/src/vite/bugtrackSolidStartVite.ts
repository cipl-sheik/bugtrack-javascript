import { getDisabledSourcemapsOptions } from '@bugtrack/bundler-plugins/core';
import { bugtrackVitePlugin } from '@bugtrack/bundler-plugins/vite';
import {
  resolveSourceMapsFeatures,
  stringifyForCodeInjection,
  warnOnConflictingSourceMapOptions,
  warnOnRemovedBuildOptions,
} from '@bugtrack/core';
import type { Plugin, UserConfig } from 'vite';
import { makeBuildInstrumentationFilePlugin } from './buildInstrumentationFile';
import type { SourceMapState } from './sourceMaps';
import { makeAddBugTrackVitePlugin, makeEnableSourceMapsVitePlugin } from './sourceMaps';
import type { BugTrackSolidStartPluginOptions } from './types';

/**
 * Various BugTrack vite plugins to be used for SolidStart.
 */
export const bugtrackSolidStartVite = (
  options: BugTrackSolidStartPluginOptions = {},
  tunnelBasePath = '',
  runtimeRelease?: string,
): Plugin[] => {
  warnOnRemovedBuildOptions(options, ['unstable_bugtrackVitePluginOptions']);
  // The BugTrack plugin is not added with `sourcemaps.disable: true`.
  warnOnConflictingSourceMapOptions(options.sourcemaps);

  const bugtrackPlugins: Plugin[] = [
    {
      name: 'bugtrack-solidstart-tunnel-base-path',
      // Serves the browser's managed tunnel under `server.baseURL`, like every other route of the app.
      config: () => ({
        define: { __BUGTRACK_SOLIDSTART_TUNNEL_BASE_PATH__: stringifyForCodeInjection(tunnelBasePath) },
      }),
    },
  ];

  if (options.autoInjectServerBugTrack !== 'experimental_dynamic-import') {
    bugtrackPlugins.push(makeBuildInstrumentationFilePlugin(options, tunnelBasePath));
  }

  if (process.env.NODE_ENV !== 'development') {
    // TODO(v12): Add the BugTrack plugin with `sourcemaps.disable: true` too, like with the options that replace it.
    if (resolveSourceMapsFeatures(options.sourcemaps).legacyDisable !== true) {
      const sourceMapState: SourceMapState = { sdkEnabledSourceMaps: false };

      // The bundler plugin decides on the `build.sourcemap` it finds in its own `config` hook,
      // so the plugin that sets it has to come first.
      bugtrackPlugins.push(
        ...makeEnableSourceMapsVitePlugin(options, sourceMapState),
        ...makeAddBugTrackVitePlugin(options, sourceMapState, runtimeRelease),
      );
    } else {
      // TODO: Revisit which features the plugin should run when source maps are off. For now it only injects module
      // versions, so `modulesIntegration` reports them when `node_modules` is missing at runtime.
      bugtrackPlugins.push(...bugtrackVitePlugin(getDisabledSourcemapsOptions({ debug: options.debug })));
    }
  }

  return bugtrackPlugins;
};

/**
 * Helper to add the BugTrack SolidStart vite plugin to a vite config.
 */
export const addBugTrackPluginToVite = (
  config: UserConfig = {},
  options: BugTrackSolidStartPluginOptions,
  tunnelBasePath?: string,
  runtimeRelease?: string,
): UserConfig => {
  const plugins = Array.isArray(config.plugins) ? [...config.plugins] : [];
  plugins.unshift(bugtrackSolidStartVite(options, tunnelBasePath, runtimeRelease));

  return {
    ...config,
    plugins,
  };
};

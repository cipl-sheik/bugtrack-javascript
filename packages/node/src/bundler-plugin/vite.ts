import { createBugTrackBuildPluginManager } from '@bugtrack/bundler-plugins/core';
import { createTransformPlugin, createVoidMiddlewareRule } from '@bugtrack/bundler-plugins/rewriter';
import { bugtrackVitePlugin as bugtrackViteBundlerPlugin } from '@bugtrack/bundler-plugins/vite';
import type { BugTrackVitePluginOptions as BugTrackVitePluginOptionsBase } from '@bugtrack/bundler-plugins/vite';
import type { InstrumentationConfig } from '@bugtrack/server-utils';
import { bugtrackOrchestrionPlugin } from '@bugtrack/server-utils/orchestrion/vite';
import type { VitePlugin } from '@bugtrack/server-utils/orchestrion/vite';
import { bugtrackNitroVitePlugins } from '@bugtrack/server-utils/nitro/vite';
import type { BugTrackNitroOptions } from '@bugtrack/server-utils/nitro';
import type { BugTrackNitroVitePluginOptions } from '@bugtrack/server-utils/nitro/vite';

export type BugTrackVitePluginOptions = BugTrackVitePluginOptionsBase & {
  /**
   * @ignore This is for internal use only when this plugin is consumed by a framework SDK
   */
  instrumentations?: InstrumentationConfig[];

  /**
   * Automatic instrumentation of server-side dependencies at build time.
   *
   * Set to `false` to turn it off.
   *
   * @default true
   */
  buildTimeInstrumentation?: boolean;

  /**
   * Options for a Nitro app (`nitro/vite`). Other apps ignore them.
   */
  nitro?: BugTrackNitroVitePluginOptions;
};

/**
 * Vite plugin that bundles the BugTrack Vite bundler plugin (source maps, release
 * injection, bundle size optimizations, …) together with the code
 * transformer (build-time `diagnostics_channel` instrumentation for Node
 * libraries).
 *
 * It is a drop-in replacement for `@bugtrack/bundler-plugins/vite` and accepts the
 * same options.
 *
 * In a Nitro app (`nitro/vite`), it also sets up BugTrack on the Nitro server, so the app needs no `bugtrackNitro()`
 * module in its Nitro config.
 *
 * @example
 * ```ts
 * // vite.config.ts
 * import { bugtrackVitePlugin } from '@bugtrack/node/vite';
 * export default { plugins: [bugtrackVitePlugin({ org: '…', project: '…' })] };
 * ```
 */
export function bugtrackVitePlugin(options?: BugTrackVitePluginOptions): VitePlugin[] {
  const bundlerPlugins = bugtrackViteBundlerPlugin(options);
  return [
    ...bundlerPlugins,
    bugtrackOrchestrionPlugin(options),
    createTransformPlugin('vite', [createVoidMiddlewareRule('@bugtrack/node')]) as VitePlugin,
    // Without a build plugin manager, the Nitro module leaves the server source maps and release alone, like
    // `disable: true` does for the client.
    ...bugtrackNitroVitePlugins(getNitroOptions(options), options?.disable ? undefined : createBugTrackBuildPluginManager),
  ];
}

function getNitroOptions(options: BugTrackVitePluginOptions = {}): BugTrackNitroOptions {
  const { org, project, authToken, url, headers, telemetry, silent, errorHandler, debug, release, sourcemaps } =
    options;
  return {
    org,
    project,
    authToken,
    bugtrackUrl: url,
    headers,
    telemetry,
    silent,
    errorHandler,
    debug,
    // The Nitro module passes both to the build plugin manager, which takes the bundler plugins' types.
    release: release as BugTrackNitroOptions['release'],
    sourcemaps: sourcemaps as BugTrackNitroOptions['sourcemaps'],
    serverConfigFile: options.nitro?.serverConfigFile,
  };
}

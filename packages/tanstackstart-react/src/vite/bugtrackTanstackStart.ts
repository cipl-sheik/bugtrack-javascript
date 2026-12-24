import { type AutoInstrumentOption, warnOnIgnoredAutoInstrumentOption } from '@bugtrack/bundler-plugins/core';
import type { BuildTimeOptionsBase, ReactComponentAnnotationOptions } from '@bugtrack/core';
import { resolveSourceMapsFeatures, warnOnConflictingSourceMapOptions } from '@bugtrack/core';
import { bugtrackOrchestrionPlugin } from '@bugtrack/server-utils/orchestrion/vite';
import type { Plugin } from 'vite';
import { makeTransformPlugin } from './autoInstrumentMiddleware';
import { makeComposeNitroServiceSourceMapsPlugin, makeEnableNitroSourceMapsPlugin } from './nitroSourceMaps';
import { getRuntimeRelease } from './release';
import { makeRoutePatternPlugin } from './routePatterns';
import { makeServerInstrumentationPlugin } from './serverInstrumentation';
import { createSourceMapState, makeAddBugTrackVitePlugin, makeEnableSourceMapsVitePlugin } from './sourceMaps';
import type { TunnelRouteOptions } from './tunnelRoute';
import { makeServerEntryTunnelPlugin, makeTunnelBasePathPlugin, makeTunnelRoutePlugin } from './tunnelRoute';

let showedDeprecatedTunnelRouteWarning = false;

/**
 * Build-time options for the BugTrack TanStack Start SDK.
 */
export interface BugTrackTanstackStartOptions extends BuildTimeOptionsBase {
  /**
   * If this flag is `true`, the BugTrack plugins will automatically instrument TanStack Start middlewares.
   *
   * This wraps global middlewares (`requestMiddleware` and `functionMiddleware`) in `createStart()` with BugTrack
   * instrumentation to capture performance data.
   *
   * Set to `false` to disable automatic middleware instrumentation if you prefer to wrap middlewares manually
   * using `wrapMiddlewaresWithBugTrack`.
   *
   * @default true
   *
   * @deprecated Use `autoInstrument` instead, e.g. `autoInstrument: { middleware: false }`.
   */
  autoInstrumentMiddleware?: boolean;

  /**
   * Automatic instrumentation of your app code at build time, by target.
   *
   * - `middleware`: wraps global middlewares (`requestMiddleware` and `functionMiddleware`) in `createStart()`, and the
   *   middlewares of routes and server functions, with BugTrack instrumentation to capture performance data.
   *
   * Set to `false` to turn off all targets, or pass an object to turn single targets on or off. The targets that the
   * object does not name stay on. Turn off `middleware` if you prefer to wrap middlewares manually using
   * `wrapMiddlewaresWithBugTrack`.
   *
   * @default true
   */
  autoInstrument?: AutoInstrumentOption<{ middleware: boolean }>;

  /**
   * Options related to react component name annotations.
   * Disabled by default, unless a value is set for this option.
   * When enabled, your app's DOM will automatically be annotated during build-time with their respective component names.
   * This will unlock the capability to search for Replays in BugTrack by component name, as well as see component names in breadcrumbs and performance monitoring.
   * Please note that this feature is not currently supported by the esbuild bundler plugins, and will only annotate React components
   */
  reactComponentAnnotation?: ReactComponentAnnotationOptions;

  /**
   * Configures a framework-managed same-origin tunnel route for BugTrack envelopes.
   *
   * The server entry answers the tunnel before Start's request middleware and routing, and the resulting path is
   * applied as the default `tunnel` option on the client.
   *
   * You can pass:
   * - `true` to serve the path derived from the DSN, the same one `BugTrack.init({ tunnel: true })` uses.
   * - `'/custom-path'` to use a fixed static route path.
   * - `{ allowedDsns, path }` for full control. The DSN of the active server BugTrack client is always allowed too.
   *
   * If you also pass `tunnel` to `BugTrack.init()`, that explicit runtime option wins and a warning is emitted because
   * the managed tunnel route is being bypassed.
   *
   * @deprecated Set `tunnel: true` in the browser `BugTrack.init` and add `serveTunnelIntegration()` to the server
   * `BugTrack.init` instead.
   */
  tunnelRoute?: TunnelRouteOptions;
}

/**
 * Vite plugins for the BugTrack TanStack Start SDK.
 *
 * @example
 * ```typescript
 * // vite.config.ts
 * import { defineConfig } from 'vite';
 * import { bugtrackTanstackStart } from '@bugtrack/tanstackstart-react/vite';
 * import { tanstackStart } from '@tanstack/react-start/plugin/vite';
 *
 * export default defineConfig({
 *   plugins: [
 *     tanstackStart(),
 *     bugtrackTanstackStart({
 *       org: 'your-org',
 *       project: 'your-project',
 *     }),
 *   ],
 * });
 * ```
 *
 * @param options - Options to configure the BugTrack Vite plugins
 * @returns An array of Vite plugins
 */
export function bugtrackTanstackStart(options: BugTrackTanstackStartOptions = {}): Plugin[] {
  // oxlint-disable-next-line typescript/no-deprecated -- reads the deprecated option to keep it working
  const { tunnelRoute } = options;
  if (tunnelRoute !== undefined && !showedDeprecatedTunnelRouteWarning) {
    showedDeprecatedTunnelRouteWarning = true;
    console.warn(
      '[@bugtrack/tanstackstart-react] The `tunnelRoute` option is deprecated. Set `tunnel: true` in the browser `BugTrack.init` and add `serveTunnelIntegration()` to the server `BugTrack.init` instead.',
    );
  }

  // TODO(v12): remove along with the deprecated option
  // oxlint-disable-next-line typescript/no-deprecated
  if (options.autoInstrument !== undefined && options.autoInstrumentMiddleware !== undefined) {
    warnOnIgnoredAutoInstrumentOption('autoInstrumentMiddleware', 'autoInstrument.middleware');
  }

  const isDevelopment = process.env.NODE_ENV === 'development';
  const release = isDevelopment ? undefined : getRuntimeRelease(options);

  const tunnelBasePath = makeTunnelBasePathPlugin();
  const plugins: Plugin[] = [
    makeRoutePatternPlugin(),
    tunnelBasePath.plugin,
    makeServerEntryTunnelPlugin(tunnelRoute, tunnelBasePath.getBasePath, release),
  ];

  if (tunnelRoute) {
    plugins.push(makeTunnelRoutePlugin(tunnelRoute, options.debug));
  }

  // Also in development, so that the dev server gives the same spans and attributes as a build.
  const transformPlugin = makeTransformPlugin(options);

  // only add build-time plugins in production builds
  if (isDevelopment) {
    return transformPlugin ? [...plugins, transformPlugin] : plugins;
  }

  // The bundler plugin does not get `sourcemaps.deleteSourcemapsAfterUpload`.
  warnOnConflictingSourceMapOptions(options.sourcemaps);

  plugins.push(makeServerInstrumentationPlugin({ debug: options.debug, release }));

  // Runs the orchestrion code transform over the server bundle so instrumented DB drivers get
  // `diagnostics_channel` publishers injected. Production-only: it force-bundles the instrumented
  // (CommonJS) deps via `ssr.noExternal`, which the `vite dev` SSR module runner can't evaluate.
  plugins.push(bugtrackOrchestrionPlugin({ buildTimeInstrumentation: options.buildTimeInstrumentation }));

  // The bundler plugin decides on the source map setting in its own `config` hook, so the plugins that enable source
  // maps come first.
  const sourceMapState = createSourceMapState();
  const { injectDebugIds, upload } = resolveSourceMapsFeatures(options.sourcemaps);
  // BugTrack turns source maps on to upload them, or when `sourcemaps.delete: false` keeps them for a manual upload.
  if (upload || (options.sourcemaps?.delete === false && injectDebugIds)) {
    plugins.push(
      ...makeEnableSourceMapsVitePlugin(options, sourceMapState),
      makeEnableNitroSourceMapsPlugin(options, sourceMapState),
    );
  }

  // The server entry hands the release to the SDK at runtime, so it changes no content hash of the startup chunks.
  const bundlerPluginOptions = release
    ? { ...options, release: { ...options.release, name: release, inject: false } }
    : options;
  plugins.push(
    ...makeAddBugTrackVitePlugin(bundlerPluginOptions, sourceMapState),
    makeComposeNitroServiceSourceMapsPlugin(),
  );

  if (transformPlugin) {
    plugins.push(transformPlugin);
  }

  return plugins;
}

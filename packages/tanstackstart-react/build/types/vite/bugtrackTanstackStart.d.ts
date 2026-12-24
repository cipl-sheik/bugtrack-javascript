import { type AutoInstrumentOption } from '@bugtrack/bundler-plugins/core';
import type { BuildTimeOptionsBase, ReactComponentAnnotationOptions } from '@bugtrack/core';
import type { Plugin } from 'vite';
import type { TunnelRouteOptions } from './tunnelRoute';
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
    autoInstrument?: AutoInstrumentOption<{
        middleware: boolean;
    }>;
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
export declare function bugtrackTanstackStart(options?: BugTrackTanstackStartOptions): Plugin[];
//# sourceMappingURL=bugtrackTanstackStart.d.ts.map
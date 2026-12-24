import type { VercelCronsConfig } from '../../common/types';
import type { RouteManifest } from '../manifest/types';
import type { NextConfigObject, BugTrackBuildOptions } from '../types';
/**
 * Sets `experimental.turbopackPluginRuntimeStrategy` to `'workerThreads'` for Turbopack builds on Bun.
 *
 * With the default `'childProcesses'`, Next.js runs Turbopack loaders in `node` processes and puts `process.execArgv`
 * into their `NODE_OPTIONS`. On Bun, `execArgv` contains `--bun`, which Node.js does not accept, so the build fails or
 * hangs. `withBugTrackConfig` always adds loaders.
 *
 * `next dev` keeps the Next.js default. With worker threads, the loaders run in the dev server process, and Bun caches
 * that `.next/dev` has no `node_modules` folder. The server then cannot load the externals that Turbopack links into
 * `.next/dev/node_modules` later.
 */
export declare function maybeSetTurbopackPluginRuntimeStrategyOption(incomingUserNextConfigObject: NextConfigObject, nextJsVersion: string | undefined, isTurbopack: boolean, silent?: boolean): void;
/**
 * Resolves the BugTrack release name to use for build-time behavior.
 *
 * Note: if `release.create === false`, we avoid falling back to git to preserve build determinism.
 */
export declare function resolveReleaseName(userBugTrackOptions: BugTrackBuildOptions): string | undefined;
/**
 * Sets up the route of the managed tunnel on Vercel. A `tunnelRoute` turns on the managed tunnel at its path, or at
 * the path derived from the DSN for `true`, which the client, server and edge SDKs read from the injected values.
 *
 * Note: this mutates `incomingUserNextConfigObject`.
 */
export declare function maybeSetUpTunnelRouteRewriteRules(incomingUserNextConfigObject: NextConfigObject, userBugTrackOptions: BugTrackBuildOptions): void;
/**
 * Handles Next's experimental build-mode warning/early return behavior.
 *
 * @returns `true` if BugTrack config processing should be skipped for the current process invocation
 */
export declare function shouldReturnEarlyInExperimentalBuildMode(silent?: boolean): boolean;
/**
 * Creates the route manifest used for client-side route name normalization, unless disabled.
 */
export declare function maybeCreateRouteManifest(incomingUserNextConfigObject: NextConfigObject, userBugTrackOptions: BugTrackBuildOptions): RouteManifest | undefined;
type ExcludeFilter = ((route: string) => boolean) | (string | RegExp)[] | undefined;
/**
 * Filters routes from the manifest based on the exclude filter.
 * (Exported only for testing)
 */
export declare function filterRouteManifest(manifest: RouteManifest, excludeFilter: ExcludeFilter): RouteManifest;
/**
 * Adds `experimental.clientTraceMetadata` for supported Next.js versions.
 */
export declare function maybeSetClientTraceMetadataOption(incomingUserNextConfigObject: NextConfigObject, nextJsVersion: string | undefined, silent?: boolean): void;
/**
 * Ensures Next.js' `experimental.instrumentationHook` is set for versions which require it.
 */
export declare function maybeSetInstrumentationHookOption(incomingUserNextConfigObject: NextConfigObject, nextJsVersion: string | undefined, silent?: boolean): void;
/**
 * Warns if the project has an `instrumentation-client` file but doesn't export `onRouterTransitionStart`.
 */
export declare function warnIfMissingOnRouterTransitionStartHook(userBugTrackOptions: BugTrackBuildOptions): void;
/**
 * Warns if there is no `instrumentation` file next to the `app` or `pages` directory.
 * `next build` only looks there, even though dev and Turbopack also find the file in other places.
 */
export declare function warnIfMissingInstrumentationFile(incomingUserNextConfigObject: NextConfigObject, userBugTrackOptions: BugTrackBuildOptions): void;
/**
 * Parses the major Next.js version number from a semver string.
 */
export declare function getNextMajor(nextJsVersion: string | undefined): number | undefined;
/** Strategy for Vercel cron monitoring instrumentation */
export type VercelCronsStrategy = 'spans' | 'wrapper';
export type VercelCronsConfigResult = {
    /** The crons configuration from vercel.json, if available */
    config: VercelCronsConfig;
    /**
     * The instrumentation strategy to use:
     * - `spans`: New span-based approach (works for both App Router and Pages Router)
     * - `wrapper`: Old wrapper-based approach (Pages Router only)
     * - `undefined`: No cron monitoring enabled
     */
    strategy: VercelCronsStrategy | undefined;
};
/**
 * Reads and returns the Vercel crons configuration from vercel.json along with
 * information about which instrumentation approach to use.
 *
 * - `_experimental.vercelCronsMonitoring`: New span-based approach (works for both App Router and Pages Router)
 * - `webpack.automaticVercelMonitors`: Old wrapper-based approach (Pages Router only)
 *
 * If both are enabled, the new approach is preferred and a warning is logged.
 */
export declare function maybeGetVercelCronsConfig(userBugTrackOptions: BugTrackBuildOptions): VercelCronsConfigResult;
export {};
//# sourceMappingURL=getFinalConfigObjectUtils.d.ts.map
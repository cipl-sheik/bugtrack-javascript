import type { RouteManifest } from '../manifest/types';
import type { NextConfigObject, BugTrackBuildOptions, TurbopackOptions } from '../types';
import type { VercelCronsConfigResult } from './getFinalConfigObjectUtils';
/**
 * Information about the active bundler and feature support based on Next.js version.
 */
export type BundlerInfo = {
    isTurbopack: boolean;
    isWebpack: boolean;
    isTurbopackSupported: boolean;
};
/**
 * Detects which bundler is active (webpack vs turbopack) and whether turbopack features are supported.
 */
export declare function getBundlerInfo(nextJsVersion: string | undefined): BundlerInfo;
/**
 * Warns if turbopack is in use but the detected Next.js version is unsupported.
 */
export declare function maybeWarnAboutUnsupportedTurbopack(nextJsVersion: string | undefined, bundlerInfo: BundlerInfo, silent?: boolean): void;
/**
 * Warns if `moduleMetadata` is set on a Turbopack build, where it currently has no effect.
 *
 * The Turbopack metadata loader only injects `applicationKey`; arbitrary `moduleMetadata` is
 * webpack-only for now. Without this warning the option would be a silent no-op on Next.js 16+,
 * where Turbopack is the default.
 */
export declare function maybeWarnAboutTurbopackModuleMetadata(userBugTrackOptions: BugTrackBuildOptions, bundlerInfo: BundlerInfo): void;
/**
 * Warns if `useRunAfterProductionCompileHook` is enabled in webpack mode but the Next.js version is unsupported.
 */
export declare function maybeWarnAboutUnsupportedRunAfterProductionCompileHook(nextJsVersion: string | undefined, userBugTrackOptions: BugTrackBuildOptions, bundlerInfo: BundlerInfo): void;
/**
 * Constructs turbopack config when turbopack is active.
 */
export declare function maybeConstructTurbopackConfig(incomingUserNextConfigObject: NextConfigObject, userBugTrackOptions: BugTrackBuildOptions, routeManifest: RouteManifest | undefined, nextJsVersion: string | undefined, bundlerInfo: BundlerInfo, vercelCronsConfigResult: VercelCronsConfigResult, releaseName: string | undefined): TurbopackOptions | undefined;
/**
 * Resolves whether to wire up orchestrion build-time instrumentation.
 *
 * Only on when the transform can actually run: Turbopack needs rule `condition`s (Next.js 16+), and
 * webpack needs BugTrack's config. Otherwise un-externalizing the bundle-safe packages would leave
 * them bundled *and* uninstrumented, so keep the feature off.
 */
export declare function resolveBuildTimeInstrumentationOption(userBugTrackOptions: BugTrackBuildOptions, bundlerInfo: BundlerInfo, nextJsVersion: string | undefined): boolean;
/**
 * Resolves whether to use the `runAfterProductionCompile` hook based on options and bundler.
 */
export declare function resolveUseRunAfterProductionCompileHookOption(userBugTrackOptions: BugTrackBuildOptions, bundlerInfo: BundlerInfo): boolean;
/**
 * Hooks into Next.js' `compiler.runAfterProductionCompile` to run BugTrack release/sourcemap handling.
 *
 * Note: this mutates `incomingUserNextConfigObject`.
 *
 * @returns Whether the hook is set up.
 */
export declare function maybeSetUpRunAfterProductionCompileHook({ incomingUserNextConfigObject, userBugTrackOptions, releaseName, nextJsVersion, bundlerInfo, turboPackConfig, shouldUseRunAfterProductionCompileHook, }: {
    incomingUserNextConfigObject: NextConfigObject;
    userBugTrackOptions: BugTrackBuildOptions;
    releaseName: string | undefined;
    nextJsVersion: string | undefined;
    bundlerInfo: BundlerInfo;
    turboPackConfig: TurbopackOptions | undefined;
    shouldUseRunAfterProductionCompileHook: boolean;
}): boolean;
/**
 * For supported turbopack builds, auto-enables browser sourcemaps and defaults to deleting them after upload.
 *
 * Note: this mutates `incomingUserNextConfigObject`.
 *
 * @param hookIsSetUp Whether the `runAfterProductionCompile` hook is set up. Only this hook uploads and
 * deletes the source maps of a turbopack build. Without it they would stay in `.next/static`, where
 * they are served publicly.
 */
export declare function maybeEnableTurbopackSourcemaps(incomingUserNextConfigObject: NextConfigObject, userBugTrackOptions: BugTrackBuildOptions, bundlerInfo: BundlerInfo, hookIsSetUp: boolean): void;
/**
 * Returns the patch which ensures server-side auto-instrumented packages are externalized.
 */
export declare function getServerExternalPackagesPatch(incomingUserNextConfigObject: NextConfigObject, nextMajor: number | undefined, buildTimeInstrumentation?: boolean): Partial<NextConfigObject>;
/**
 * Returns the patch for injecting BugTrack's webpack config function (if enabled and applicable).
 */
export declare function getWebpackPatch({ incomingUserNextConfigObject, userBugTrackOptions, releaseName, routeManifest, nextJsVersion, shouldUseRunAfterProductionCompileHook, hookIsSetUp, bundlerInfo, vercelCronsConfigResult, }: {
    incomingUserNextConfigObject: NextConfigObject;
    userBugTrackOptions: BugTrackBuildOptions;
    releaseName: string | undefined;
    routeManifest: RouteManifest | undefined;
    nextJsVersion: string | undefined;
    shouldUseRunAfterProductionCompileHook: boolean;
    hookIsSetUp: boolean;
    bundlerInfo: BundlerInfo;
    vercelCronsConfigResult: VercelCronsConfigResult;
}): Partial<NextConfigObject>;
/**
 * Applies the `bundleSizeOptimizations` flags to Turbopack builds through `compiler.define`.
 *
 * Note: this mutates `incomingUserNextConfigObject`.
 */
export declare function maybeSetTurbopackTreeshakeDefines(incomingUserNextConfigObject: NextConfigObject, userBugTrackOptions: BugTrackBuildOptions, bundlerInfo: BundlerInfo): void;
/**
 * Returns the patch that replaces the `__BUGTRACK_SERVER_MODULES__` placeholder in Turbopack server builds through
 * `compiler.defineServer`, like the BugTrack webpack plugin does for webpack builds.
 */
export declare function getTurbopackServerModulesPatch(incomingUserNextConfigObject: NextConfigObject, bundlerInfo: BundlerInfo): Partial<NextConfigObject>;
/**
 * Returns the patch for adding turbopack config (if enabled and supported).
 */
export declare function getTurbopackPatch(bundlerInfo: BundlerInfo, turboPackConfig: TurbopackOptions | undefined): Partial<NextConfigObject>;
//# sourceMappingURL=getFinalConfigObjectBundlerUtils.d.ts.map
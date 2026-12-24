import type { InternalOptions as BugTrackBuildPluginOptions } from '@bugtrack/bundler-plugins/core';
import type { BugTrackBuildOptions } from './types';
type SourceMapsOptions = BugTrackBuildOptions['sourcemaps'];
/**
 * Whether BugTrack turns source maps on that the user did not set: when it can upload them, or when
 * `sourcemaps.delete: false` keeps them for a manual upload.
 *
 * @param uploadStepRuns Whether a build step runs that uploads and deletes the source maps.
 */
export declare function bugtrackEnablesSourceMaps(options: BugTrackBuildOptions, uploadStepRuns: boolean): boolean;
export declare const SDK_DELETES_SOURCE_MAPS_MESSAGE = "[@bugtrack/nextjs] Source maps will be deleted after the upload to BugTrack. To keep them, set `sourcemaps.delete: false` in `withBugTrackConfig()`. To neither generate nor upload source maps, set `sourcemaps.upload: false`.";
/**
 * Makes the SDK delete the source maps after the upload when the user set neither `sourcemaps.delete`
 * nor `sourcemaps.deleteSourcemapsAfterUpload`.
 */
export declare function setSdkDeletesSourceMaps(options: BugTrackBuildOptions): void;
/**
 * Reads `sourcemaps.delete`. When it is unset, `sourcemaps.deleteSourcemapsAfterUpload` decides, and
 * then `setSdkDeletesSourceMaps`.
 */
export declare function getDeleteSourceMapsOption(options: BugTrackBuildOptions): boolean | undefined;
/**
 * The user's `filesToDeleteAfterUpload` replace the SDK's patterns. With `sourcemaps.delete: true` both apply.
 */
export declare function mergeFilesToDeleteAfterUpload(defaultFiles: string[] | undefined, userFiles: string | string[] | undefined, userFilesReplaceDeletion: boolean): string[] | undefined;
/**
 * `disable`, `upload` and `injectDebugIds` for the bundler plugin. `disable` is only ever the user's own value.
 */
export declare function getSourceMapFeatureOptions(userSourcemaps: SourceMapsOptions, skipSourcemapsUpload: boolean): Pick<NonNullable<BugTrackBuildPluginOptions['sourcemaps']>, 'disable' | 'upload' | 'injectDebugIds'>;
export {};
//# sourceMappingURL=sourceMapOptions.d.ts.map
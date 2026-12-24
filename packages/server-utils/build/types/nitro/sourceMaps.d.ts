import type { NitroLike, BugTrackNitroOptions } from './module';
type SourceMapKind = 'unset' | 'off' | 'visible' | 'hidden' | 'inline';
type SourceMapDecision = {
    enableHidden: boolean;
    deleteAfterUpload: boolean;
    log?: {
        level: 'info' | 'warn';
        message: string;
    };
};
/** The options of `createBugTrackBuildPluginManager` from `@bugtrack/bundler-plugins/core` that the Nitro module sets. */
type NitroBuildPluginOptions = Pick<BugTrackNitroOptions, 'org' | 'project' | 'authToken' | 'headers' | 'telemetry' | 'silent' | 'errorHandler' | 'debug' | 'release' | 'sourcemaps'> & {
    url?: string;
    _metaOptions: {
        telemetry: {
            metaFramework: string;
        };
    };
};
/** The parts of `@bugtrack/bundler-plugins/core`'s `BugTrackBuildPluginManager` that the Nitro module uses. */
interface NitroBuildPluginManager {
    normalizedOptions: {
        release: {
            name: string | undefined;
            inject: boolean | 'html';
        };
    };
    logger: {
        debug(message: string): void;
        error(message: string): void;
    };
    telemetry: {
        emitBundlerPluginExecutionSignal(): Promise<void>;
    };
    createRelease(): Promise<void>;
    injectDebugIds(buildArtifactPaths: string[]): Promise<void>;
    uploadSourcemaps(buildArtifactPaths: string[], opts?: {
        prepareArtifacts?: boolean;
    }): Promise<{
        uploaded: boolean;
    }>;
    deleteArtifacts(): Promise<void>;
    sourceMaps: {
        uploadPossible: boolean;
        decide(kind: SourceMapKind, options?: {
            log?: boolean;
        }): SourceMapDecision;
        logDecision(decision: SourceMapDecision): void;
        deleteFromOutput(sourceMapPaths: string[]): Promise<void>;
    };
}
/**
 * `createBugTrackBuildPluginManager` from `@bugtrack/bundler-plugins/core`. The runtime SDK passes it in, so this
 * package does not depend on the bundler plugins.
 */
export type CreateNitroBuildPluginManager = (options: NitroBuildPluginOptions, context: {
    buildTool: string;
    loggerPrefix: string;
}) => NitroBuildPluginManager;
/**
 * Makes Nitro emit the server source maps BugTrack needs, and uploads them from Nitro's server output on `compiled`.
 * Returns the release to set on the server, unless `release.inject` is `false`.
 *
 * The build plugin manager decides with the rules of the bundler plugins: BugTrack turns hidden source maps on only
 * when Nitro's `sourcemap` is unset and the maps can be uploaded (or `sourcemaps.delete: false` keeps them), and
 * removes the maps it turned on after the upload. A `sourcemap` the user set stays.
 */
export declare function setupNitroSourceMaps(nitro: NitroLike, options: BugTrackNitroOptions, createBuildPluginManager: CreateNitroBuildPluginManager): string | undefined;
export {};
//# sourceMappingURL=sourceMaps.d.ts.map
import type { BuildTimeOptionsBase } from '@bugtrack/core';
import type { CreateNitroBuildPluginManager } from './sourceMaps';
/**
 * Options of the BugTrack Nitro module. `BugTrack.init()` options go in `bugtrack.server.config.ts`.
 */
export type BugTrackNitroOptions = Pick<BuildTimeOptionsBase, 'org' | 'project' | 'authToken' | 'bugtrackUrl' | 'headers' | 'telemetry' | 'silent' | 'errorHandler' | 'debug' | 'release' | 'sourcemaps' | 'buildTimeInstrumentation'> & {
    /**
     * The file that calls `BugTrack.init()` on the server, relative to Nitro's root directory. The module imports it
     * from a Nitro plugin that runs before every other plugin. Set to `false` to import nothing, for example when
     * `BugTrack.init()` runs elsewhere.
     *
     * @default `bugtrack.server.config.{ts,js,mjs,cjs,mts,cts}` in Nitro's root directory, when it exists
     */
    serverConfigFile?: string | false;
};
export type NitroBundlerConfig = {
    plugins?: unknown;
};
type NitroBuildConfig = {
    builder?: string;
    rollup?: NitroBundlerConfig;
    rolldown?: NitroBundlerConfig;
};
/**
 * The parts of a Nitro instance that the module reads or changes. Nitro is not a dependency of this package, so
 * this stands in for `nitro/types`' `Nitro`, which must stay assignable to it.
 */
export interface NitroLike {
    options: {
        rootDir: string;
        dev?: boolean;
        preset?: string;
        modules?: unknown[];
        plugins: string[];
        scanDirs: string[];
        tracingChannel?: unknown;
        virtual: Record<string, string | (() => string | Promise<string>)>;
        sourcemap?: unknown;
        experimental?: {
            sourcemapMinify?: false;
        };
        output: {
            serverDir: string;
            dir?: string;
            publicDir?: string;
        };
        _c12?: {
            layers?: Array<{
                config?: object | null;
            }>;
        };
    };
    meta?: {
        version?: string;
    };
    logger: {
        warn: (message: string) => void;
    };
    hooks: {
        hook(name: 'build:config', callback: (nitro: unknown, config: NitroBuildConfig) => void): unknown;
        hook(name: 'rollup:before', callback: (nitro: unknown, config: NitroBundlerConfig) => void): unknown;
        hook(name: 'compiled', callback: (nitro: unknown) => Promise<void>): unknown;
    };
}
/** A Nitro module, in the shape Nitro installs from `modules` or from the `nitro` property of a Vite plugin. */
export interface BugTrackNitroModule {
    name: string;
    setup: (nitro: NitroLike) => void;
}
interface CreateBugTrackNitroModuleOptions {
    /**
     * Set by `bugtrackVitePlugin`, whose instance wins over the ones in `modules`, and which adds the transform itself.
     */
    installedBy?: 'module' | 'vite';
    /**
     * `createBugTrackBuildPluginManager` from `@bugtrack/bundler-plugins/core`, which the module uploads the server source
     * maps with. Without it, the module leaves source maps and the release alone.
     */
    createBuildPluginManager?: CreateNitroBuildPluginManager;
}
/**
 * Creates the BugTrack Nitro module. In one Nitro app, only one instance does anything; see {@link getActiveInstance}.
 */
export declare function createBugTrackNitroModule(options: BugTrackNitroOptions, { installedBy, createBuildPluginManager }?: CreateBugTrackNitroModuleOptions): BugTrackNitroModule;
/**
 * Calls `callback` with the Rollup or Rolldown config of the Nitro server build, or `onUnsupportedBuilder` with the
 * name of any other builder.
 *
 * Nitro 3 release candidates pass the config to `build:config` and warn that `rollup:before` is deprecated. Nitro 2
 * and the Nitro 3 betas have only `rollup:before`. Nightlies keep it too, because the older ones lack `build:config`.
 */
export declare function onNitroBundlerConfig(nitro: NitroLike, callback: (bundlerConfig: NitroBundlerConfig) => void, onUnsupportedBuilder?: (builder: string) => void): void;
export {};
//# sourceMappingURL=module.d.ts.map